import type { ReactNode } from "react";

export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="t-small border-jh-night-line text-jh-muted inline-flex items-center rounded-lg border px-2 py-1">
      {children}
    </span>
  );
}
