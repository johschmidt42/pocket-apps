import type { ReactNode } from "react";

/** One line of a `<dl>` that the user only reads: the label and the content. */
export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-x-3 py-1.5 sm:grid-cols-[10rem_minmax(0,1fr)]">
      <dt className="text-xs text-muted-foreground sm:text-sm">{label}</dt>
      <dd className="text-sm font-medium wrap-anywhere whitespace-pre-line">{children}</dd>
    </div>
  );
}
