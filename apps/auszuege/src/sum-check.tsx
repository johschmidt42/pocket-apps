import { formatEuro } from "@pocket-apps/core/euro";
import { CircleCheck, Info, TriangleAlert } from "lucide-react";

/** Says if the balances fit the bookings, or the value of a depot its securities. */
export function SumCheck({ difference, depot }: { difference: number | null; depot: boolean }) {
  if (difference === null) {
    return (
      <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        Ohne alle Beträge kann die App die Summe nicht prüfen.
      </p>
    );
  }
  if (difference === 0) {
    return (
      <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
        <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-chart-3" />
        {depot
          ? "Die Werte der Bestände ergeben den Depotwert."
          : "Anfangsstand und Buchungen ergeben den Endstand."}
      </p>
    );
  }
  return (
    <p className="flex items-start gap-1.5 text-sm text-destructive">
      <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>
        {depot
          ? "Die Werte der Bestände ergeben nicht den Depotwert."
          : "Anfangsstand und Buchungen ergeben nicht den Endstand."}{" "}
        Der Unterschied ist {formatEuro(Math.abs(difference))}.
      </span>
    </p>
  );
}
