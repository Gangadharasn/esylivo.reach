import "server-only";

import { notFound } from "next/navigation";

import { requireUser } from "@/lib/auth";

/** Admin accounts, from ADMIN_EMAILS (comma-separated). */
export function adminEmails() {
  return (process.env.ADMIN_EMAILS || "esylivo@gmail.com")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * An admin must have signed in with Google at least once (googleId set), so Google has
 * verified they own the address. Otherwise anyone could register the admin email with a password.
 */
export function isAdmin(user: { email: string; googleId: string | null } | null | undefined) {
  return Boolean(user?.googleId && adminEmails().includes(user.email.toLowerCase()));
}

/** For admin pages: the admin user, or a 404 for everyone else (the page's existence stays hidden). */
export async function requireAdmin() {
  const user = await requireUser();
  if (!isAdmin(user)) notFound();
  return user;
}
