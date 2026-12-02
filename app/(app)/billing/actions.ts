"use server";

import { randomUUID } from "node:crypto";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { grantCredits } from "@/lib/credits";
import { createTopupCheckout, customerPortalLink, paymentsBypassed, topupsConfigured } from "@/lib/dodo";
import { TOPUP_MAX_UNITS, TOPUP_UNIT_USD, topupUnits } from "@/lib/pricing";
import { rewardReferrer } from "@/lib/referrals";
import { appUrl } from "@/lib/utils";

/**
 * Adds `amountUsd` to the user's wallet: opens Dodo's checkout for a one-time payment
 * (the webhook adds the credit once it's paid), or adds it straight away in test mode.
 */
export async function addCreditAction(amountUsd: number) {
  const user = await requireUser();
  if (!topupUnits(amountUsd)) {
    return { error: `Choose an amount in steps of $${TOPUP_UNIT_USD}, from $${TOPUP_UNIT_USD} to $${TOPUP_UNIT_USD * TOPUP_MAX_UNITS}.` };
  }

  if (paymentsBypassed()) {
    // Test mode: add the credit without taking a payment.
    await grantCredits(user.id, amountUsd, "TOPUP", `Added $${amountUsd} credit (test mode)`, `test-topup:${randomUUID()}`);
    await rewardReferrer(user.id);
    revalidatePath("/", "layout");
    redirect(`/billing?added=${amountUsd}`);
  }

  if (!topupsConfigured()) return { error: "Payments aren't set up yet. Please try again later." };
  let url: string;
  try {
    url = await createTopupCheckout({ userId: user.id, email: user.email, name: user.name, amountUsd, returnUrl: appUrl(`/billing?added=${amountUsd}`) });
  } catch {
    return { error: "Couldn't open the payment page. Please try again." };
  }
  redirect(url);
}

/** Dodo's customer portal (for people still on the old Pro subscription): card, invoices, cancel. */
export async function manageSubscriptionAction() {
  const user = await requireUser();
  if (!user.customerId) return { error: "No subscription to manage." };
  let url: string | null | undefined;
  try {
    url = await customerPortalLink(user.customerId, appUrl("/billing"));
  } catch {
    return { error: "Couldn't open subscription settings. Please try again." };
  }
  if (!url) return { error: "Couldn't open subscription settings. Please try again." };
  redirect(url);
}
