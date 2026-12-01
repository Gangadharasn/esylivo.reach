"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/*
 * Building blocks for the login and sign-up pages, adapted from the 21st.dev "auth-section-1"
 * block: outlined fields with gray placeholders, black buttons and the
 * staggered .animate-element entrance from app/globals.css. The page shell with the orange
 * grain hero lives in app/(auth)/layout.tsx.
 */

const boxClass = (invalid?: boolean) =>
  cn(
    "flex h-14 items-center gap-4 rounded-[10px] border bg-white px-5 text-lg leading-none transition-colors xl:text-xl",
    "focus-within:border-black/70 focus-within:ring-4 focus-within:ring-black/5",
    invalid ? "border-red-400" : "border-black/25 hover:border-black/40",
  );

const inputClass = "min-w-0 flex-1 bg-transparent text-base text-black outline-none placeholder:text-black/35 sm:text-lg xl:text-xl";

function FieldMessage({ error, hint }: { error?: string; hint?: ReactNode }) {
  if (error) return <p className="mt-1.5 text-sm text-red-600">{error}</p>;
  if (hint) return <p className="mt-1.5 text-sm text-black/40">{hint}</p>;
  return null;
}

type FieldProps = Omit<ComponentProps<"input">, "placeholder"> & { label: string; error?: string; hint?: ReactNode; delay: string };

export function FieldBox({ label, error, hint, delay, className, ...props }: FieldProps) {
  return (
    <div className={cn("animate-element", delay)}>
      <label className={boxClass(!!error)}>
        <input placeholder={label} aria-label={label} aria-invalid={error ? true : undefined} className={cn(inputClass, className)} {...props} />
      </label>
      <FieldMessage error={error} hint={hint} />
    </div>
  );
}

export function PasswordBox({ label, error, hint, delay, className, ...props }: Omit<FieldProps, "type">) {
  const [show, setShow] = useState(false);
  const Icon = show ? EyeOff : Eye;
  return (
    <div className={cn("animate-element", delay)}>
      <label className={boxClass(!!error)}>
        <input type={show ? "text" : "password"} placeholder={label} aria-label={label} aria-invalid={error ? true : undefined} className={cn(inputClass, className)} {...props} />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
          className="-mr-1 rounded-md p-1 text-black/40 transition-colors hover:text-black focus-visible:outline-2 focus-visible:outline-black"
        >
          <Icon className="size-5" />
        </button>
      </label>
      <FieldMessage error={error} hint={hint} />
    </div>
  );
}

export function AuthHeading({ title, description }: { title: ReactNode; description: ReactNode }) {
  return (
    <div>
      <h1 className="animate-element animate-delay-100 text-3xl font-medium tracking-[-0.04em] sm:text-4xl lg:text-[42px] lg:leading-[1.05] xl:text-[50px]">{title}</h1>
      <p className="animate-element animate-delay-200 mt-3 text-lg leading-snug text-black/60 sm:text-xl">{description}</p>
    </div>
  );
}

export function OrSeparator({ delay }: { delay: string }) {
  return <div className={cn("animate-element text-center text-lg font-medium text-black/50", delay)}>or</div>;
}

/** Black, full-width submit look shared with SubmitButton via className. */
export const authSubmitClass =
  "h-12 w-full rounded-[10px] border border-black/40 bg-black py-0 text-lg font-medium text-white shadow-none hover:bg-black/85 focus-visible:outline-black";

/** Outlined look for the Google button (passed to GoogleButton's className). */
export const authSocialClass = "h-11 rounded-[10px] border-black/25 py-0 font-normal text-black shadow-none hover:border-black/40 hover:bg-black/[0.03]";
