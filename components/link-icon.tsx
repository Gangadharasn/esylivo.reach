"use client";

import type { LucideIcon } from "lucide-react";
import { Loader2 } from "lucide-react";
import { useLinkStatus } from "next/link";

/** A nav link's icon that turns into a spinner while that link's page is loading. Must be rendered inside <Link>. */
export function LinkIcon({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  const { pending } = useLinkStatus();
  return pending ? <Loader2 className={className + " animate-spin text-brand-600"} /> : <Icon className={className} />;
}
