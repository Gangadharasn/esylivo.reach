import "server-only";

import { randomInt } from "node:crypto";

import { grantCredits } from "@/lib/credits";
import { prisma } from "@/lib/prisma";

// Refer & earn: every user has a code. When someone who signed up with it makes their
// FIRST successful payment, the referrer gets REFERRAL_REWARD_USD of credit, once.

const num = (v: string | undefined, fallback: number) => (Number.isFinite(Number(v)) && v !== undefined && v !== "" ? Number(v) : fallback);

export const REFERRAL_REWARD_USD = num(process.env.REFERRAL_REWARD_USD, 10);
/** Optional extra credit for the invited friend at sign-up (0 = none). */
export const REFERRAL_FRIEND_BONUS_USD = num(process.env.REFERRAL_FRIEND_BONUS_USD, 0);
export const REFERRAL_COOKIE = "jh_ref";

// No 0/O/1/I so codes are easy to read out.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function newCode() {
  return Array.from({ length: 7 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
}

export const cleanCode = (code: unknown) => (typeof code === "string" ? code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12) : "");

/** The user's referral code, creating one the first time. */
export async function ensureReferralCode(user: { id: string; referralCode: string }) {
  if (user.referralCode) return user.referralCode;
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    if (!(await prisma.user.findFirst({ where: { referralCode: code }, select: { id: true } }))) {
      await prisma.user.update({ where: { id: user.id }, data: { referralCode: code } });
      return code;
    }
  }
  throw new Error("Couldn't create a referral code");
}

/** The referrer's id for a code, if valid. */
export async function referrerFor(code: string, newUserEmail?: string) {
  const c = cleanCode(code);
  if (!c) return null;
  const referrer = await prisma.user.findFirst({ where: { referralCode: c }, select: { id: true, email: true } });
  if (!referrer || (newUserEmail && referrer.email === newUserEmail)) return null;
  return referrer.id;
}

/** Called after a new account is created with a referral code. */
export async function attachReferral(newUserId: string, referrerId: string | null) {
  if (!referrerId || referrerId === newUserId) return;
  await prisma.user.update({ where: { id: newUserId }, data: { referredById: referrerId } });
  if (REFERRAL_FRIEND_BONUS_USD > 0) {
    await grantCredits(newUserId, REFERRAL_FRIEND_BONUS_USD, "REFERRAL", "Bonus for joining with a referral", `referral-friend:${newUserId}`);
  }
}

/**
 * After a successful payment: pays the referrer once per referred user (the unique
 * reference makes retries and later renewals no-ops). Returns true if a reward was paid.
 */
export async function rewardReferrer(payingUserId: string) {
  const user = await prisma.user.findUnique({ where: { id: payingUserId }, select: { id: true, name: true, referredById: true, referralRewardedAt: true } });
  if (!user?.referredById || user.referralRewardedAt) return false;
  const paid = await grantCredits(
    user.referredById,
    REFERRAL_REWARD_USD,
    "REFERRAL",
    `Referral reward: ${user.name.split(" ")[0] || "a friend"} upgraded to Pro`,
    `referral:${user.id}`,
  );
  await prisma.user.update({ where: { id: user.id }, data: { referralRewardedAt: new Date() } });
  return paid;
}
