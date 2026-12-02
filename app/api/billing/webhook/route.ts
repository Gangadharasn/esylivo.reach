import { NextResponse } from "next/server";

import { grantCredits } from "@/lib/credits";
import { dodoConfig, getSubscription, paymentCoversCredit, planFromSubscription, topupCreditUsd, verifyWebhook, type DodoSubscription } from "@/lib/dodo";
import { PRO_CREDIT_USD } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import { rewardReferrer } from "@/lib/referrals";

type Envelope = { type?: string; timestamp?: string; data?: Record<string, unknown> };

type Payment = {
  payment_id?: string;
  subscription_id?: string | null;
  subscription_ids?: string[] | null;
  /** Lowest denomination (cents for USD), including tax. */
  total_amount?: number;
  currency?: string | null;
  charge_type?: string;
  metadata?: Record<string, unknown> | null;
  customer?: { customer_id?: string; email?: string } | null;
};

/**
 * Dodo Payments → Esylivo JobHunt.
 *  - payment.succeeded for a wallet top-up adds the credit it bought, once per payment_id,
 *    and pays the referrer on the user's first payment.
 *  - subscription.* keeps a (legacy) Pro subscriber's plan in sync (active, cancelled, …).
 *  - payment.succeeded for a subscription (first charge and every renewal) adds a month
 *    of credit, once per payment_id, and pays the referrer on the user's first payment.
 * Non-2xx makes Dodo retry, so only bad requests get 4xx.
 */
export async function POST(request: Request) {
  const { webhookSecret } = dodoConfig();
  if (!webhookSecret) return NextResponse.json({ error: "Webhook secret not configured" }, { status: 503 });

  const raw = await request.text();
  const ok = verifyWebhook(
    raw,
    { id: request.headers.get("webhook-id"), timestamp: request.headers.get("webhook-timestamp"), signature: request.headers.get("webhook-signature") },
    webhookSecret,
  );
  if (!ok) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });

  let event: Envelope;
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const type = event.type ?? "";
  const data = event.data ?? {};

  try {
    if (type.startsWith("subscription.")) {
      const sub = data as unknown as DodoSubscription;
      const user = await findUser(sub.metadata, sub.subscription_id, sub.customer);
      if (!user) return NextResponse.json({ received: true, applied: "no-matching-user" });
      // Webhooks can arrive out of order; never let an older one win.
      const at = event.timestamp ? new Date(event.timestamp) : new Date();
      if (user.subscriptionId === sub.subscription_id && user.subscriptionUpdatedAt && at < user.subscriptionUpdatedAt) {
        return NextResponse.json({ received: true, applied: "stale" });
      }
      await prisma.user.update({ where: { id: user.id }, data: { ...planFromSubscription(sub), subscriptionUpdatedAt: at } });
      return NextResponse.json({ received: true, applied: "plan" });
    }

    if (type === "payment.succeeded") {
      const p = data as Payment;

      // Wallet top-up: one-time payment whose checkout we tagged with the credit it buys.
      const topupUsd = topupCreditUsd(p.metadata);
      if (topupUsd) {
        if (!p.payment_id || !(Number(p.total_amount) > 0)) return NextResponse.json({ received: true, ignored: "unpaid-topup" });
        if (!paymentCoversCredit(p, topupUsd)) {
          console.error("[billing webhook] payment smaller than its credit", p.payment_id, p.total_amount, p.currency, topupUsd);
          return NextResponse.json({ received: true, ignored: "underpaid-topup" });
        }
        const user = await findUser(p.metadata, "", p.customer);
        if (!user) return NextResponse.json({ received: true, applied: "no-matching-user" });
        const granted = await grantCredits(user.id, topupUsd, "TOPUP", `Added $${topupUsd} credit`, `dodo-payment:${p.payment_id}`);
        if (granted) await rewardReferrer(user.id);
        return NextResponse.json({ received: true, applied: granted ? "topup" : "already-credited" });
      }

      const subscriptionId = p.subscription_id || p.subscription_ids?.[0] || "";
      // Only subscription charges with real money (not a $0 trial start, not one-off payments).
      if (!p.payment_id || !subscriptionId || !(Number(p.total_amount) > 0)) {
        return NextResponse.json({ received: true, ignored: "not-a-subscription-charge" });
      }
      if (p.charge_type && !["new", "renewal"].includes(p.charge_type)) return NextResponse.json({ received: true, ignored: p.charge_type });

      const user = await findUser(p.metadata, subscriptionId, p.customer);
      if (!user) return NextResponse.json({ received: true, applied: "no-matching-user" });
      const granted = await grantCredits(user.id, PRO_CREDIT_USD, "SUBSCRIPTION", "Pro plan: monthly credit", `dodo-payment:${p.payment_id}`);
      // Their first successful payment pays whoever referred them (once, ever).
      if (granted) await rewardReferrer(user.id);
      // The payment can arrive before subscription.active; make sure the plan shows as Pro.
      if (user.subscriptionId !== subscriptionId || user.plan !== "PRO") {
        try {
          await prisma.user.update({ where: { id: user.id }, data: planFromSubscription(await getSubscription(subscriptionId)) });
        } catch (err) {
          console.error("[billing webhook] couldn't read subscription", subscriptionId, err);
        }
      }
      return NextResponse.json({ received: true, applied: granted ? "credit" : "already-credited" });
    }

    return NextResponse.json({ received: true, ignored: type });
  } catch (err) {
    console.error("[billing webhook]", type, err);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}

/** The user a webhook is about: by our user_id in metadata, then subscription, customer, or email. */
async function findUser(
  metadata: Record<string, unknown> | null | undefined,
  subscriptionId: string,
  customer: { customer_id?: string; email?: string } | null | undefined,
) {
  const userId = typeof metadata?.user_id === "string" ? metadata.user_id : null;
  if (userId) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (user) return user;
  }
  if (subscriptionId) {
    const user = await prisma.user.findFirst({ where: { subscriptionId } });
    if (user) return user;
  }
  if (customer?.customer_id) {
    const user = await prisma.user.findFirst({ where: { customerId: customer.customer_id } });
    if (user) return user;
  }
  return customer?.email ? prisma.user.findUnique({ where: { email: customer.email.toLowerCase() } }) : null;
}
