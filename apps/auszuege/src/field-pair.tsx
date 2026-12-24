import type { ReactNode } from "react";

/** Two inputs side by side, on a small phone one below the other. */
export function FieldPair({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 min-[24rem]:grid-cols-2">{children}</div>;
}
