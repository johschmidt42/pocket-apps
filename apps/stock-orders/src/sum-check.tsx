import { centsToInput, formatEuro } from "@pocket-apps/core/euro";
import { Button } from "@pocket-apps/ui/components/button";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { sumState, type Draft } from "./draft.ts";

export type SumCheckProps = {
  draft: Draft;
  disabled: boolean;
  /** Takes the computed amount into the form. */
  onTotal: (total: string) => void;
};

/** Says if shares × price and the costs fit the amount, and offers the computed amount. */
export function SumCheck({ draft, disabled, onTotal }: SumCheckProps) {
  const state = sumState(draft);
  if (state.kind === "open") return null;
  if (state.kind === "fits") {
    return (
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <CircleCheck aria-hidden="true" className="size-4 text-chart-3" />
        Anteile, Kurs und Betrag passen zusammen
      </p>
    );
  }
  const costs = draft.fees.trim() !== "" || draft.tax.trim() !== "";
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <p
        className={`flex items-center gap-1.5 ${state.kind === "different" ? "text-destructive" : "text-muted-foreground"}`}
      >
        {state.kind === "different" && (
          <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
        )}
        Anteile × Kurs{costs && " mit Gebühren und Steuern"} ergibt {formatEuro(state.expected)}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled}
        onClick={() => {
          onTotal(centsToInput(state.expected));
        }}
      >
        Übernehmen
      </Button>
    </div>
  );
}
