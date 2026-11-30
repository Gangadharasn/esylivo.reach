import "server-only";

import { startSession } from "@/lib/auth";
import { grantCredits } from "@/lib/credits";
import { FREE_CREDIT_USD } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import { attachReferral, ensureReferralCode, referrerFor } from "@/lib/referrals";

/** Records a login for the admin view and starts the session. */
export async function completeLogin(userId: string, via: "LOGIN_PASSWORD" | "LOGIN_GOOGLE") {
  const user = await prisma.user.update({
    where: { id: userId },
    data: { lastLoginAt: new Date(), loginCount: { increment: 1 }, lastLoginVia: via },
  });
  await ensureReferralCode(user);
  await startSession(userId);
}

/** Everything a brand-new account gets: free credit, a referral code, and its referrer. */
export async function onNewAccount(user: { id: string; email: string; referralCode: string }, refCode: string) {
  await grantCredits(user.id, FREE_CREDIT_USD, "SIGNUP_BONUS", "Welcome credit", `signup:${user.id}`);
  await ensureReferralCode(user);
  await attachReferral(user.id, await referrerFor(refCode, user.email));
}
