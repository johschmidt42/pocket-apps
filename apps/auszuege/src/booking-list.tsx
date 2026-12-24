import { Badge } from "@pocket-apps/ui/components/badge";
import { FlowAmount } from "./flow-amount.tsx";
import { FlowIcon } from "./flow-icon.tsx";
import { formatDay } from "./format.ts";
import type { Booking } from "./schema.ts";

/** Bookings below each other: the day, who, for what, and the amount. */
export function BookingList({ bookings }: { bookings: readonly Booking[] }) {
  return (
    <ul aria-label="Buchungen" className="flex flex-col divide-y">
      {bookings.map((booking) => (
        <li key={booking.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
          <FlowIcon cents={booking.amountCents} />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="font-medium wrap-anywhere">
              {booking.party || booking.type || "Buchung"}
            </span>
            {booking.purpose !== "" && (
              <span className="text-sm wrap-anywhere text-muted-foreground">{booking.purpose}</span>
            )}
            <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
              {formatDay(booking.date)}
              {booking.page !== null && ` · Seite ${String(booking.page)}`}
              {booking.type !== "" && booking.party !== "" && (
                <Badge variant="secondary">{booking.type}</Badge>
              )}
            </span>
          </div>
          <FlowAmount cents={booking.amountCents} className="font-semibold" />
        </li>
      ))}
    </ul>
  );
}
