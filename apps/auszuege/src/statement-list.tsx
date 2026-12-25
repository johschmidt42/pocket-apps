import { formatEuro } from "@pocket-apps/core/euro";
import { Button } from "@pocket-apps/ui/components/button";
import { ChevronRight, FileText, FileX, TriangleAlert } from "lucide-react";
import { FlowAmount } from "./flow-amount.tsx";
import { FlowTotals } from "./flow-totals.tsx";
import { countText, formatDay, formatPeriod } from "./format.ts";
import { NoteLine } from "./note-line.tsx";
import type { AccountKind, Statement } from "./schema.ts";
import { differenceOf, flowOf, type Gap } from "./statements.ts";

export type StatementListProps = {
  /** The newest first. */
  statements: readonly Statement[];
  gaps: readonly Gap[];
  kind: AccountKind;
  onOpen: (statementId: string) => void;
};

/** The statements by year, and the places where one is missing. */
export function StatementList({ statements, gaps, kind, onOpen }: StatementListProps) {
  const years = [...new Set(statements.map(({ to }) => to.slice(0, 4)))];
  return (
    <div className="flex flex-col gap-6">
      {years.map((year) => {
        const items = statements.filter(({ to }) => to.startsWith(year));
        return (
          <section key={year} className="flex flex-col gap-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h3 className="text-lg font-semibold tabular-nums">{year}</h3>
              {kind === "depot" ? (
                <span className="text-sm text-muted-foreground">
                  {countText(items.length, "Auszug", "Auszüge")}
                </span>
              ) : (
                <span className="text-sm">
                  <FlowTotals flow={flowOf(items.flatMap(({ bookings }) => bookings))} />
                </span>
              )}
            </div>
            <ul aria-label={`Auszüge ${year}`} className="flex flex-col gap-1">
              {items.map((statement) => {
                // The gap is before this statement: in the list, it comes below it.
                const gap = gaps.find(({ before }) => before === (statement.from ?? statement.to));
                const wrong = (differenceOf(kind, statement) ?? 0) !== 0;
                const Icon = statement.file ? FileText : FileX;
                return (
                  <li key={statement.id} className="flex flex-col gap-1">
                    <Button
                      variant="ghost"
                      className="h-auto w-full justify-start gap-3 rounded-2xl px-3 py-3 text-left font-normal"
                      onClick={() => {
                        onOpen(statement.id);
                      }}
                    >
                      <Icon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="font-medium whitespace-normal tabular-nums">
                          {formatPeriod(statement)}
                        </span>
                        <span className="flex flex-wrap items-center gap-x-2 text-xs whitespace-normal text-muted-foreground">
                          {kind === "depot"
                            ? countText(statement.holdings.length, "Wertpapier", "Wertpapiere")
                            : `Endstand ${formatEuro(statement.closingCents)}`}
                          {wrong && (
                            <span className="flex items-center gap-1 font-medium text-foreground">
                              <TriangleAlert aria-hidden="true" className="size-3.5" />
                              Summe passt nicht
                            </span>
                          )}
                        </span>
                        {statement.note !== "" && <NoteLine note={statement.note} />}
                      </span>
                      {kind === "depot" ? (
                        <span className="shrink-0 font-semibold tabular-nums">
                          {formatEuro(statement.closingCents)}
                        </span>
                      ) : (
                        <StatementFlow statement={statement} />
                      )}
                      <ChevronRight
                        aria-hidden="true"
                        className="size-4 shrink-0 text-muted-foreground"
                      />
                    </Button>
                    {gap && (
                      <p className="mx-3 flex items-start gap-2 rounded-xl border border-dashed px-3 py-2 text-sm text-muted-foreground">
                        <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                        Hier fehlt wahrscheinlich ein Auszug, zwischen {formatDay(
                          gap.after,
                        )} und {formatDay(gap.before)}.
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/** What came in and what went out, below each other. */
function StatementFlow({ statement }: { statement: Statement }) {
  const { inCents, outCents } = flowOf(statement.bookings);
  if (statement.bookings.length === 0) {
    return <span className="shrink-0 text-sm text-muted-foreground">Keine Buchung</span>;
  }
  return (
    <span className="flex shrink-0 flex-col items-end font-semibold">
      {inCents !== 0 && <FlowAmount cents={inCents} />}
      {outCents !== 0 && <FlowAmount cents={outCents} />}
    </span>
  );
}
