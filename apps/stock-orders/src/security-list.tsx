import { formatEuro } from "@pocket-apps/core/euro";
import { securityColor } from "./colors.ts";
import { formatShares, kindText } from "./format.ts";
import type { Security, Sums } from "./orders.ts";

/** The securities of a period: how many shares, for how much, and at which price on average. */
export function SecurityList({ items }: { items: readonly { security: Security; sums: Sums }[] }) {
  return (
    <ul aria-label="Wertpapiere" className="flex flex-col divide-y">
      {items.map(({ security, sums }) => (
        <li key={security.key} className="flex gap-3 py-3 first:pt-0 last:pb-0">
          <span
            aria-hidden="true"
            className={`mt-1.5 size-2.5 shrink-0 rounded-full ${securityColor(security.index).dot}`}
          />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="font-medium wrap-anywhere">{security.name}</span>
            {sums.buys > 0 && (
              <Row
                text={`${kindText("buy", sums.buys)} · ${formatShares(sums.boughtShares)} · Ø ${formatEuro(Math.round(sums.boughtCents / sums.boughtShares))}`}
                cents={sums.boughtCents}
              />
            )}
            {sums.sells > 0 && (
              <Row
                text={`${kindText("sell", sums.sells)} · ${formatShares(sums.soldShares)} · Ø ${formatEuro(Math.round(sums.soldCents / sums.soldShares))}`}
                cents={sums.soldCents}
              />
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Row({ text, cents }: { text: string; cents: number }) {
  return (
    <span className="flex flex-wrap items-baseline justify-between gap-x-3">
      <span className="text-sm text-muted-foreground tabular-nums">{text}</span>
      <span className="ml-auto shrink-0 font-medium tabular-nums">{formatEuro(cents)}</span>
    </span>
  );
}
