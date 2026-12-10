import { Badge } from "@pocket-apps/ui/components/badge";
import { Button } from "@pocket-apps/ui/components/button";
import { Card, CardContent } from "@pocket-apps/ui/components/card";
import { Progress } from "@pocket-apps/ui/components/progress";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { ChevronLeft, ChevronRight, Plus, Settings2 } from "lucide-react";
import { formatEuro } from "./money.ts";
import { ReceiptRow } from "./receipt-row.tsx";
import { allowanceFor, yearsToChoose, yearSummary } from "./receipts.ts";
import { useDataFile, type Group } from "./schema.ts";

export type YearViewProps = {
  year: number;
  group: Group;
  onYear: (year: number) => void;
  onGroup: (groupId: string) => void;
  onAdd: () => void;
  onOpen: (receiptId: string) => void;
  onGroups: () => void;
};

/** The main page: the sum of one group in one year, by category, and its receipts. */
export function YearView({ year, group, onYear, onGroup, onAdd, onOpen, onGroups }: YearViewProps) {
  const { data } = useDataFile();
  const summary = yearSummary(data, group, year);
  const allowance = allowanceFor(group, year);
  const years = yearsToChoose(data, new Date().getFullYear());
  const older = years.find((item) => item < year);
  const newer = years.toReversed().find((item) => item > year);
  const usedCategories = summary.categories.filter((item) => item.cents !== 0);
  const count = summary.receipts.length;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Jahr davor"
            disabled={older === undefined}
            onClick={() => {
              if (older !== undefined) onYear(older);
            }}
          >
            <ChevronLeft />
          </Button>
          <h2 className="min-w-16 text-center text-2xl font-semibold tabular-nums">{year}</h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Jahr danach"
            disabled={newer === undefined}
            onClick={() => {
              if (newer !== undefined) onYear(newer);
            }}
          >
            <ChevronRight />
          </Button>
        </div>
        <Button variant="outline" size="sm" onClick={onGroups}>
          <Settings2 data-icon="inline-start" />
          Gruppen
        </Button>
      </div>

      {data.groups.length > 1 && (
        <ToggleGroup
          type="single"
          variant="outline"
          aria-label="Gruppe"
          className="grid w-full grid-cols-2 sm:flex sm:w-fit"
          value={group.id}
          onValueChange={(value) => {
            if (value !== "") onGroup(value);
          }}
        >
          {data.groups.map((item) => (
            <ToggleGroupItem key={item.id} value={item.id} className="min-w-0">
              <span className="truncate">{item.name}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}

      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">
                {group.name} {year}
              </span>
              <span className="text-4xl font-semibold tracking-tight tabular-nums">
                {formatEuro(summary.totalCents)}
              </span>
            </div>
            <span className="text-sm text-muted-foreground">
              {count === 1 ? "1 Beleg" : `${String(count)} Belege`}
            </span>
          </div>
          {allowance !== null && (
            <AllowanceBar totalCents={summary.totalCents} allowanceCents={allowance} />
          )}
          {usedCategories.length > 0 && (
            <ul aria-label="Summen nach Kategorie" className="flex flex-col gap-2 border-t pt-3">
              {usedCategories.map((item) => (
                <li key={item.category.id} className="flex items-center gap-2 text-sm">
                  <span
                    aria-hidden="true"
                    className={`size-3 shrink-0 rounded-full ${item.color}`}
                  />
                  <span className="min-w-0 flex-1 truncate">{item.category.name}</span>
                  <span className="tabular-nums">{formatEuro(item.cents)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Belege</h2>
        <Button onClick={onAdd}>
          <Plus data-icon="inline-start" />
          Beleg hinzufügen
        </Button>
      </div>
      {count === 0 ? (
        <p className="text-sm text-muted-foreground">
          Noch keine Belege in {group.name} {year}.
        </p>
      ) : (
        <Card size="sm" className="py-1">
          <ul className="flex flex-col divide-y">
            {summary.receipts.map((receipt) => (
              <li key={receipt.id}>
                <ReceiptRow
                  receipt={receipt}
                  onOpen={() => {
                    onOpen(receipt.id);
                  }}
                />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </main>
  );
}

/** The sum compared with the lump sum: the receipts pay off only above it. */
function AllowanceBar({
  totalCents,
  allowanceCents,
}: {
  totalCents: number;
  allowanceCents: number;
}) {
  const percent = allowanceCents === 0 ? 100 : Math.min(100, (totalCents / allowanceCents) * 100);
  const over = totalCents - allowanceCents;
  return (
    <div className="flex flex-col gap-2">
      <Progress value={Math.max(0, percent)} aria-label="Anteil am Pauschbetrag" />
      <p className="flex flex-wrap items-center gap-2 text-sm">
        {over > 0 ? (
          <>
            <Badge>Lohnt sich</Badge>
            <span>
              {formatEuro(over)} über dem Pauschbetrag von {formatEuro(allowanceCents)}
            </span>
          </>
        ) : (
          <span className="text-muted-foreground">
            Noch {formatEuro(allowanceCents - totalCents)} bis zum Pauschbetrag von{" "}
            {formatEuro(allowanceCents)}
          </span>
        )}
      </p>
    </div>
  );
}
