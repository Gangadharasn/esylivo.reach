"use client";

import type { ComponentProps } from "react";

/** A filter dropdown that applies as soon as you pick an option (submits its form). */
export function FilterSelect(props: ComponentProps<"select">) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
