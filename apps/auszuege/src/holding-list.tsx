import { formatEuro } from "@pocket-apps/core/euro";
import { formatPrice, formatShares } from "./format.ts";
import type { Holding } from "./schema.ts";

/** The securities of a depot on the day of the statement. */
export function HoldingList({ holdings }: { holdings: readonly Holding[] }) {
  return (
    <ul aria-label="Bestände" className="flex flex-col divide-y">
      {holdings.map((holding) => (
        <li key={holding.id} className="flex items-start gap-4 py-3 first:pt-0 last:pb-0">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="font-medium wrap-anywhere">{holding.name}</span>
            <span className="text-sm text-muted-foreground tabular-nums">
              {formatShares(holding.shares)} {holding.shares === 1 ? "Anteil" : "Anteile"}
              {holding.price !== null && ` zu ${formatPrice(holding.price)}`}
            </span>
            <span className="text-xs text-muted-foreground">
              {[holding.isin, holding.wkn].filter(Boolean).join(" · ")}
              {holding.page !== null && ` · Seite ${String(holding.page)}`}
            </span>
          </div>
          <span className="shrink-0 font-semibold tabular-nums">
            {formatEuro(holding.valueCents)}
          </span>
        </li>
      ))}
    </ul>
  );
}
