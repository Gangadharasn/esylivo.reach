import type { Metadata } from "next";

import { googleConfigured } from "@/lib/google";

import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

const GOOGLE_ERRORS: Record<string, string> = {
  "google-cancelled": "Google sign-in was cancelled.",
  "google-expired": "That sign-in link expired. Please try again.",
  "google-failed": "Google sign-in didn't work. Please try again.",
  "google-unverified": "Your Google email isn't verified.",
  "google-unavailable": "Google sign-in isn't set up yet. Use your email and password.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const googleHref = `/api/auth/google${next ? `?next=${encodeURIComponent(next)}` : ""}`;
  return <LoginForm next={next ?? ""} google={googleConfigured() ? googleHref : null} notice={error ? (GOOGLE_ERRORS[error] ?? null) : null} />;
}
