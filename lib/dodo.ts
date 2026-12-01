import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

// Dodo Payments handles the Pro subscription (cards, UPI, tax, invoices). Setup:
// one subscription product priced at PRO_PRICE_USD per month, and a webhook to
// https://<domain>/api/billing/webhook for the subscription.* and payment.* events.
// Docs: https://docs.dodopayments.com

export function dodoConfig() {
  const live = (process.env.DODO_ENVIRONMENT ?? "test_mode").startsWith("live");
  return {
    apiKey: process.env.DODO_API_KEY ?? "",
    productId: process.env.DODO_PRODUCT_ID ?? "",
    webhookSecret: process.env.DODO_WEBHOOK_SECRET ?? "",
    baseUrl: live ? "https://live.dodopayments.com" : "https://test.dodopayments.com",
    // Optional: lock the checkout currency/country (e.g. "USD" / "IN"); otherwise Dodo detects them.
    currency: process.env.DODO_BILLING_CURRENCY ?? "",
    country: process.env.DODO_BILLING_COUNTRY ?? "",
  };
}

/** Testing only: "Upgrade" activates Pro and adds credit without taking payment. */
export function paymentsBypassed() {
  return process.env.SKIP_PAYMENT_GATEWAY === "true";
}

export function paymentsConfigured() {
  const c = dodoConfig();
  return Boolean(c.apiKey && c.productId);
}

async function dodo<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { apiKey, baseUrl } = dodoConfig();
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("[dodo]", init.method ?? "GET", path, res.status, JSON.stringify(body));
    throw new Error("The payment provider rejected the request.");
  }
  return body as T;
}

/** A hosted checkout page for the Pro subscription. `user_id` comes back on the webhooks. */
export async function createCheckout(input: { userId: string; email: string; name: string; returnUrl: string }) {
  const c = dodoConfig();
  const body = await dodo<{ session_id: string; checkout_url: string }>("/checkouts", {
    method: "POST",
    body: JSON.stringify({
      product_cart: [{ product_id: c.productId, quantity: 1 }],
      customer: { email: input.email, name: input.name },
      return_url: input.returnUrl,
      metadata: { user_id: input.userId },
      ...(c.currency ? { billing_currency: c.currency } : {}),
      ...(c.country ? { billing_address: { country: c.country } } : {}),
    }),
  });
  if (!body.checkout_url) throw new Error("No checkout URL returned.");
  return body.checkout_url;
}

export type DodoSubscription = {
  subscription_id: string;
  status: "pending" | "active" | "on_hold" | "paused" | "cancelled" | "failed" | "expired" | "past_due";
  customer?: { customer_id?: string; email?: string; name?: string } | null;
  next_billing_date?: string | null;
  cancel_at_next_billing_date?: boolean | null;
  expires_at?: string | null;
  metadata?: Record<string, unknown> | null;
};

export async function getSubscription(id: string) {
  return dodo<DodoSubscription>(`/subscriptions/${encodeURIComponent(id)}`);
}

/** Dodo's customer portal: change card, download invoices, cancel. Link valid for 24 hours. */
export async function customerPortalLink(customerId: string, returnUrl: string) {
  const q = new URLSearchParams({ return_url: returnUrl });
  return (await dodo<{ link: string }>(`/customers/${encodeURIComponent(customerId)}/customer-portal/session?${q}`, { method: "POST" })).link;
}

/**
 * Standard Webhooks signature check: HMAC-SHA256 over "id.timestamp.body" with the
 * base64 key (the part after "whsec_"), compared against every "v1,<sig>" in the header.
 * Rejects deliveries older or newer than 5 minutes (replays).
 */
export function verifyWebhook(rawBody: string, headers: { id: string | null; timestamp: string | null; signature: string | null }, secret: string, now = Date.now()) {
  const { id, timestamp, signature } = headers;
  if (!id || !timestamp || !signature || !secret) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(now / 1000 - ts) > 5 * 60) return false;
  const key = Buffer.from(secret.startsWith("whsec_") ? secret.slice(6) : secret, "base64");
  const expected = Buffer.from(createHmac("sha256", key).update(`${id}.${timestamp}.${rawBody}`).digest("base64"));
  return signature.split(" ").some((part) => {
    const [version, sig] = part.split(",");
    if (version !== "v1" || !sig) return false;
    const received = Buffer.from(sig);
    return received.length === expected.length && timingSafeEqual(received, expected);
  });
}

/** User fields for a subscription's current state. Ended = back to the free plan. */
export function planFromSubscription(sub: DodoSubscription) {
  const date = (v: string | null | undefined) => (v ? new Date(v) : null);
  const link = { subscriptionId: sub.subscription_id, ...(sub.customer?.customer_id ? { customerId: sub.customer.customer_id } : {}) };
  switch (sub.status) {
    case "active":
      // Cancelled but paid until the end of the period: stays Pro until then.
      return sub.cancel_at_next_billing_date
        ? { ...link, plan: "PRO", planStatus: "cancelled", planRenewsAt: date(sub.next_billing_date) }
        : { ...link, plan: "PRO", planStatus: "active", planRenewsAt: date(sub.next_billing_date) };
    case "on_hold":
    case "past_due":
      return { ...link, plan: "PRO", planStatus: "past_due", planRenewsAt: date(sub.next_billing_date) };
    case "pending":
    case "paused":
      return { ...link, planStatus: sub.status };
    default:
      // cancelled, failed, expired
      return { ...link, plan: "FREE", planStatus: sub.status, planRenewsAt: null };
  }
}
