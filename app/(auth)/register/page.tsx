import type { Metadata } from "next";
import { cookies } from "next/headers";

import { googleConfigured } from "@/lib/google";
import { cleanCode, REFERRAL_COOKIE } from "@/lib/referrals";

import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const referral = cleanCode((await searchParams).ref) || cleanCode((await cookies()).get(REFERRAL_COOKIE)?.value);
  const google = googleConfigured() ? `/api/auth/google${referral ? `?ref=${referral}` : ""}` : null;
  return <RegisterForm referral={referral} google={google} />;
}
