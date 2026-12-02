import { createHmac } from "node:crypto";

import { describe, expect, it } from "vitest";

import { paymentCoversCredit, planFromSubscription, TOPUP_PURPOSE, topupCreditUsd, verifyWebhook } from "@/lib/dodo";
import { TOPUP_MIN_USD, validTopup } from "@/lib/pricing";

// A Standard Webhooks secret: "whsec_" + base64 key.
const key = Buffer.from("super-secret-test-key-0123456789");
const secret = `whsec_${key.toString("base64")}`;

function sign(id: string, ts: number, body: string) {
  return `v1,${createHmac("sha256", key).update(`${id}.${ts}.${body}`).digest("base64")}`;
}

describe("Dodo webhook signature", () => {
  const body = JSON.stringify({ type: "payment.succeeded", data: { payment_id: "pay_1" } });
  const now = 1_764_600_000_000;
  const ts = Math.floor(now / 1000);

  it("accepts a correctly signed delivery", () => {
    expect(verifyWebhook(body, { id: "msg_1", timestamp: String(ts), signature: sign("msg_1", ts, body) }, secret, now)).toBe(true);
  });

  it("accepts when one of several signatures matches (secret rotation)", () => {
    const header = `v1,AAAAinvalidAAAA= ${sign("msg_1", ts, body)}`;
    expect(verifyWebhook(body, { id: "msg_1", timestamp: String(ts), signature: header }, secret, now)).toBe(true);
  });

  it("rejects a changed body, a wrong id, a wrong secret, or missing headers", () => {
    const sig = sign("msg_1", ts, body);
    expect(verifyWebhook(body.replace("pay_1", "pay_2"), { id: "msg_1", timestamp: String(ts), signature: sig }, secret, now)).toBe(false);
    expect(verifyWebhook(body, { id: "msg_2", timestamp: String(ts), signature: sig }, secret, now)).toBe(false);
    expect(verifyWebhook(body, { id: "msg_1", timestamp: String(ts), signature: sig }, `whsec_${Buffer.from("other").toString("base64")}`, now)).toBe(false);
    expect(verifyWebhook(body, { id: null, timestamp: String(ts), signature: sig }, secret, now)).toBe(false);
  });

  it("rejects replays older than 5 minutes", () => {
    const old = ts - 10 * 60;
    expect(verifyWebhook(body, { id: "msg_1", timestamp: String(old), signature: sign("msg_1", old, body) }, secret, now)).toBe(false);
  });
});

describe("Dodo subscription → plan", () => {
  const base = { subscription_id: "sub_1", customer: { customer_id: "cus_1" }, next_billing_date: "2027-01-01T00:00:00Z" };

  it("active is Pro and remembers the subscription and customer", () => {
    expect(planFromSubscription({ ...base, status: "active" })).toMatchObject({ plan: "PRO", planStatus: "active", subscriptionId: "sub_1", customerId: "cus_1" });
  });
  it("cancelled at period end stays Pro until then", () => {
    expect(planFromSubscription({ ...base, status: "active", cancel_at_next_billing_date: true })).toMatchObject({ plan: "PRO", planStatus: "cancelled" });
  });
  it("failed payments put it on hold, still Pro", () => {
    expect(planFromSubscription({ ...base, status: "on_hold" })).toMatchObject({ plan: "PRO", planStatus: "past_due" });
  });
  it("expired or cancelled goes back to Free", () => {
    expect(planFromSubscription({ ...base, status: "expired" })).toMatchObject({ plan: "FREE", planRenewsAt: null });
    expect(planFromSubscription({ ...base, status: "cancelled" })).toMatchObject({ plan: "FREE" });
  });
});

describe("Wallet top-ups", () => {
  it("accepts any whole-dollar amount from $1, with no maximum", () => {
    expect(TOPUP_MIN_USD).toBe(1);
    for (const ok of [1, 2, 7, 15, 999, 1000, 25_000, 1_000_000]) expect(validTopup(ok)).toBe(true);
  });

  it("rejects zero, negatives, cents, and amounts too big for Dodo (cents as int32)", () => {
    for (const bad of [0, -10, 2.5, 10.99, Number.NaN, 30_000_000]) expect(validTopup(bad)).toBe(false);
  });

  it("reads the credit a paid top-up buys from the checkout metadata", () => {
    expect(topupCreditUsd({ purpose: TOPUP_PURPOSE, credit_usd: "2", user_id: "u1" })).toBe(2);
    expect(topupCreditUsd({ purpose: TOPUP_PURPOSE, credit_usd: "37", user_id: "u1" })).toBe(37);
  });

  it("ignores payments that aren't valid top-ups", () => {
    expect(topupCreditUsd(null)).toBe(0);
    expect(topupCreditUsd({ user_id: "u1" })).toBe(0); // a subscription payment
    expect(topupCreditUsd({ purpose: "something_else", credit_usd: "50" })).toBe(0);
    expect(topupCreditUsd({ purpose: TOPUP_PURPOSE, credit_usd: "0" })).toBe(0);
    expect(topupCreditUsd({ purpose: TOPUP_PURPOSE, credit_usd: "2.5" })).toBe(0);
    expect(topupCreditUsd({ purpose: TOPUP_PURPOSE })).toBe(0);
  });

  it("only credits a USD payment that covers the credit (tax on top is fine)", () => {
    expect(paymentCoversCredit({ total_amount: 200, currency: "USD" }, 2)).toBe(true);
    expect(paymentCoversCredit({ total_amount: 236, currency: "USD" }, 2)).toBe(true); // + tax
    expect(paymentCoversCredit({ total_amount: 100, currency: "USD" }, 2)).toBe(false); // 50% discount code
    expect(paymentCoversCredit({ total_amount: 0, currency: "USD" }, 2)).toBe(false);
    // Another currency can't be compared to USD credit; Dodo enforces the price there.
    expect(paymentCoversCredit({ total_amount: 17000, currency: "INR" }, 2)).toBe(true);
  });
});
