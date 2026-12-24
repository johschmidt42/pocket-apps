import { formatEuro } from "@pocket-apps/core/euro";
import { ArrowRight } from "lucide-react";
import { FlowTiles } from "./flow-tiles.tsx";
import type { Statement } from "./schema.ts";
import { flowOf } from "./statements.ts";

/** What came in and what went out in one statement, and how the balance changed. */
export function FlowSummary({
  bookings,
  openingCents,
  closingCents,
}: Pick<Statement, "bookings" | "openingCents" | "closingCents">) {
  const { inCents, outCents } = flowOf(bookings);
  const moved = inCents - outCents;
  const share = moved === 0 ? 0 : (inCents / moved) * 100;
  return (
    <div className="flex flex-col gap-4">
      <FlowTiles flow={{ inCents, outCents }} />
      {moved > 0 && (
        // The part of each side. The numbers above say the same as text.
        <svg
          aria-hidden="true"
          viewBox="0 0 100 2"
          preserveAspectRatio="none"
          className="h-2 w-full overflow-hidden rounded-full"
        >
          <rect width="100" height="2" fill="var(--expense)" />
          <rect width={share} height="2" fill="var(--income)" />
        </svg>
      )}
      <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground tabular-nums">
        {openingCents !== null && (
          <>
            Anfangsstand {formatEuro(openingCents)}
            <ArrowRight aria-hidden="true" className="size-4" />
          </>
        )}
        <span className="font-medium text-foreground">Endstand {formatEuro(closingCents)}</span>
      </p>
    </div>
  );
}
