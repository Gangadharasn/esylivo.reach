"use client";

import Link from "next/link";
import { useActionState } from "react";

import { AuthHeading, authSocialClass, authSubmitClass, FieldBox, OrSeparator, PasswordBox } from "@/components/auth/sign-in";
import { GoogleButton } from "@/components/google-button";
import { SubmitButton } from "@/components/submit-button";
import { FormError } from "@/components/ui";

import { register } from "../actions";

export function RegisterForm({ referral, google }: { referral: string; google: string | null }) {
  const [state, action] = useActionState(register, undefined);
  const e = state?.errors ?? {};
  const v = state?.values ?? {};
  return (
    <div>
      <AuthHeading title="Create an account" description="Find jobs and apply with a tailored resume." />

      {referral ? (
        <p className="animate-element animate-delay-200 mt-6 rounded-[10px] bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
          🎉 You were invited by a friend. Your referral code <strong>{referral}</strong> is applied.
        </p>
      ) : null}

      {google ? (
        <>
          <div className="animate-element animate-delay-300 mt-10">
            <GoogleButton href={google} label="Sign up with Google" className={authSocialClass} />
          </div>
          <OrSeparator delay="animate-delay-300 my-8" />
        </>
      ) : null}

      <form action={action} className={google ? "space-y-5" : "mt-10 space-y-5"}>
        <FormError message={e.form} />
        <input type="hidden" name="ref" value={referral} />
        <FieldBox label="Full name" name="name" autoComplete="name" required error={e.name} defaultValue={v.name} delay="animate-delay-400" />
        <FieldBox label="Email" name="email" type="email" autoComplete="email" required error={e.email} defaultValue={v.email} delay="animate-delay-500" />
        <PasswordBox label="Password" name="password" autoComplete="new-password" required minLength={8} error={e.password} hint="At least 8 characters" delay="animate-delay-600" />
        <p className="animate-element animate-delay-700 pt-1 text-sm leading-5 text-black/40 sm:text-[15px]">
          By creating an account, you agree to our{" "}
          <Link href="/terms" className="font-medium text-black/60 underline underline-offset-2">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="font-medium text-black/60 underline underline-offset-2">
            Privacy Policy
          </Link>
          .
        </p>
        <div className="animate-element animate-delay-800 pt-4">
          <SubmitButton className={authSubmitClass} pendingText="Creating account…">
            Create account
          </SubmitButton>
        </div>
      </form>

      <p className="animate-element animate-delay-900 mt-8 text-center text-[15px] text-black/50">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-black underline underline-offset-2">
          Log in
        </Link>
      </p>
    </div>
  );
}
