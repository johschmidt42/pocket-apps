import type { ReactNode } from "react";
import type { CardDocument } from "./document-check.ts";

/** One document in a list of results of a check: its name, where it is in the app, and more. */
export function ResultRow({ item, children }: { item: CardDocument; children: ReactNode }) {
  return (
    <li className="flex flex-col rounded-xl bg-muted/50 px-3 py-2 wrap-anywhere">
      <span className="font-medium">{item.document.title}</span>
      {item.where !== "" && <span className="text-xs text-muted-foreground">{item.where}</span>}
      {children}
    </li>
  );
}
