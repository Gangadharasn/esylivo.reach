"use client";

import { Loader2, Settings2 } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui";

import { manageSubscriptionAction } from "./actions";

/** Dodo's customer portal, for people still on the old monthly Pro plan. */
export function ManageButton() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <Button
        variant="secondary"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await manageSubscriptionAction();
            if (r?.error) setError(r.error);
          })
        }
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Settings2 className="size-4" />} Manage subscription
      </Button>
      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
