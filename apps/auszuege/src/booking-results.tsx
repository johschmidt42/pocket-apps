import { Button } from "@pocket-apps/ui/components/button";
import { Card, CardContent } from "@pocket-apps/ui/components/card";
import { ChevronRight } from "lucide-react";
import { FlowAmount } from "./flow-amount.tsx";
import { FlowTotals } from "./flow-totals.tsx";
import { countText, formatDay } from "./format.ts";
import { NoteLine } from "./note-line.tsx";
import type { Statement } from "./schema.ts";
import { flowOf, searchBookings } from "./statements.ts";

/** More rows make the page slow, and nobody reads them. */
const MAX_ROWS = 200;

export type BookingResultsProps = {
  statements: readonly Statement[];
  query: string;
  onOpen: (statementId: string) => void;
};

/** The bookings that fit the search, from all statements of the account. A click opens the statement. */
export function BookingResults({ statements, query, onOpen }: BookingResultsProps) {
  const found = searchBookings(statements, query);
  const flow = flowOf(found.map(({ booking }) => booking));
  if (found.length === 0) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Keine Buchung passt zu „{query.trim()}“.
      </p>
    );
  }
  return (
    <Card>
      <CardContent className="flex flex-col gap-3">
        <p
          role="status"
          className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm text-muted-foreground"
        >
          <span>
            {countText(found.length, "Buchung", "Buchungen")}
            {found.length > MAX_ROWS && `, die neuesten ${String(MAX_ROWS)} stehen hier`}
          </span>
          <FlowTotals flow={flow} />
        </p>
        <ul aria-label="Gefundene Buchungen" className="flex flex-col">
          {found.slice(0, MAX_ROWS).map(({ statement, booking }) => (
            <li key={booking.id}>
              <Button
                variant="ghost"
                className="-mx-3 h-auto w-[calc(100%+1.5rem)] justify-start gap-3 rounded-2xl px-3 py-2.5 text-left font-normal"
                onClick={() => {
                  onOpen(statement.id);
                }}
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate font-medium">
                    {booking.party || booking.type || "Buchung"}
                  </span>
                  <span className="line-clamp-2 text-xs whitespace-normal text-muted-foreground tabular-nums">
                    {formatDay(booking.date)}
                    {booking.purpose !== "" && ` · ${booking.purpose}`}
                  </span>
                  {booking.note !== "" && <NoteLine note={booking.note} />}
                </span>
                <FlowAmount cents={booking.amountCents} className="font-semibold" />
                <ChevronRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground"
                />
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
