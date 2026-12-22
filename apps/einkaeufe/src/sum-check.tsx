import { formatEuro, parseEuro } from "@pocket-apps/core/euro";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { draftSum, type Draft } from "./draft.ts";

/** The sum of the lines of the form, and if it fits the amount on the receipt. */
export function SumCheck({ draft }: { draft: Draft }) {
  const sum = draftSum(draft);
  const total = parseEuro(draft.total);
  const difference = total === null ? null : total - sum;
  return (
    <div className="flex flex-col items-end gap-1 text-sm">
      <p>
        Summe: <span className="font-semibold tabular-nums">{formatEuro(sum)}</span>
      </p>
      {difference === 0 && (
        <p className="flex items-center gap-1.5 text-muted-foreground">
          <CircleCheck aria-hidden="true" className="size-4 text-chart-3" />
          Passt zum Bon
        </p>
      )}
      {difference !== null && difference !== 0 && (
        <p className="flex items-center gap-1.5 text-destructive">
          <TriangleAlert aria-hidden="true" className="size-4" />
          {formatEuro(Math.abs(difference))} {difference > 0 ? "weniger" : "mehr"} als auf dem Bon
        </p>
      )}
    </div>
  );
}
