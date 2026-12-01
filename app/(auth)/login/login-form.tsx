"use client";

import Link from "next/link";
import { useActionState } from "react";

import { AuthHeading, authSocialClass, authSubmitClass, FieldBox, OrSeparator, PasswordBox } from "@/components/auth/sign-in";
import { GoogleButton } from "@/components/google-button";
import { SubmitButton } from "@/components/submit-button";
import { FormError } from "@/components/ui";

import { login } from "../actions";

export function LoginForm({ next, google, notice }: { next: string; google: string | null; notice: string | null }) {
  const [state, action] = useActionState(login, undefined);
  return (
    <div>
      <AuthHeading title="Welcome back" description="Log in to see new hiring posts that match you." />

      {google ? (
        <>
          <div className="animate-element animate-delay-300 mt-10">
            <GoogleButton href={google} className={authSocialClass} />
          </div>
          <OrSeparator delay="animate-delay-300 my-8" />
        </>
      ) : null}

      <form action={action} className={google ? "space-y-5" : "mt-10 space-y-5"}>
        <FormError message={state?.errors?.form ?? notice ?? undefined} />
        <input type="hidden" name="next" value={next} />
        <FieldBox label="Email" name="email" type="email" autoComplete="email" required defaultValue={state?.values?.email} delay="animate-delay-400" />
        <PasswordBox label="Password" name="password" autoComplete="current-password" required delay="animate-delay-500" />
        <div className="animate-element animate-delay-600 pt-4">
          <SubmitButton className={authSubmitClass} pendingText="Logging in…">
            Log in
          </SubmitButton>
        </div>
      </form>

      <p className="animate-element animate-delay-700 mt-8 text-center text-[15px] text-black/50">
        New here?{" "}
        <Link href="/register" className="font-medium text-black underline underline-offset-2">
          Create an account
        </Link>
      </p>
    </div>
  );
}
