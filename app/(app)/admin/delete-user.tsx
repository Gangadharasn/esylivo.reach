"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useTransition } from "react";

import { deleteUserAction } from "./actions";

/** Deletes one user after the admin types their email to confirm (it can't be undone). */
export function DeleteUserButton({ userId, email, name }: { userId: string; email: string; name: string }) {
  const [pending, start] = useTransition();

  const remove = () => {
    const typed = window.prompt(
      `Delete ${name} (${email})?\n\nThis permanently removes the account and all its data: job posts, applications, credit history, study notes and interviews. It can't be undone.\n\nType the email address to confirm:`,
    );
    if (typed === null) return;
    if (typed.trim().toLowerCase() !== email.toLowerCase()) {
      window.alert("The email didn't match. Nothing was deleted.");
      return;
    }
    start(async () => {
      const r = await deleteUserAction(userId);
      if (r.error) window.alert(r.error);
    });
  };

  return (
    <button
      type="button"
      onClick={remove}
      disabled={pending}
      aria-label={`Delete ${email}`}
      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-60"
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
      {pending ? "Deleting…" : "Delete"}
    </button>
  );
}
