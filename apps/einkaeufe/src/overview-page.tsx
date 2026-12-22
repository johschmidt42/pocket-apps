import { AiButton, AiChatDialog, type AskAi } from "@pocket-apps/core/ai";
import { formatEuro } from "@pocket-apps/core/euro";
import { Button } from "@pocket-apps/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@pocket-apps/ui/components/card";
import { Label } from "@pocket-apps/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@pocket-apps/ui/components/native-select";
import { ChevronLeft, ChevronRight, Plus, ShoppingCart, Sparkles } from "lucide-react";
import { useState } from "react";
import { CategoryList } from "./category-list.tsx";
import { countText, monthName, MONTHS } from "./format.ts";
import { FIRST_QUESTIONS, periodText, PURCHASE_ROLE, purchaseContext } from "./purchase-chat.ts";
import { PurchaseList } from "./purchase-list.tsx";
import {
  categorySums,
  purchasesIn,
  storesOf,
  totalOf,
  yearsToChoose,
  type Period,
} from "./purchases.ts";
import { useDataFile } from "./schema.ts";
import { Timeline } from "./timeline.tsx";

export type OverviewPageProps = {
  period: Period;
  /** Only for tests: a fake for the requests to the AI. */
  ask: AskAi | undefined;
  onPeriod: (period: Period) => void;
  onAdd: () => void;
  onOpen: (purchaseId: string) => void;
};

/** The main page: the sum of a period, its timeline, its categories and its purchases. */
export function OverviewPage({ period: chosen, ask, onPeriod, onAdd, onOpen }: OverviewPageProps) {
  const { data } = useDataFile();
  const [chatOpen, setChatOpen] = useState(false);
  const stores = storesOf(data);
  // The last purchase of the chosen store can be gone: then all stores show.
  const store = stores.some((item) => item.key === chosen.store) ? chosen.store : null;
  const period: Period = { ...chosen, store };
  const purchases = purchasesIn(data, period);
  const total = totalOf(purchases);
  const years = yearsToChoose(data, new Date().getFullYear());
  const older = years.find((year) => year < period.year);
  const newer = years.toReversed().find((year) => year > period.year);

  const addButton = (
    <Button onClick={onAdd}>
      <Plus data-icon="inline-start" />
      Einkauf hinzufügen
    </Button>
  );

  if (data.purchases.length === 0) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 px-4 py-16 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-muted">
          <ShoppingCart aria-hidden="true" className="size-7 text-muted-foreground" />
        </span>
        <h2 className="text-2xl font-semibold tracking-tight">Noch keine Einkäufe</h2>
        <p className="max-w-sm text-muted-foreground">
          Wähle ein Foto oder ein PDF von einem Kassenbon. Die KI liest alle Positionen und ordnet
          sie ein.
        </p>
        {addButton}
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Jahr davor"
            disabled={older === undefined}
            onClick={() => {
              if (older !== undefined) onPeriod({ ...period, year: older, month: null });
            }}
          >
            <ChevronLeft />
          </Button>
          <h2 className="min-w-16 text-center text-2xl font-semibold tabular-nums">
            {period.year}
          </h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Jahr danach"
            disabled={newer === undefined}
            onClick={() => {
              if (newer !== undefined) onPeriod({ ...period, year: newer, month: null });
            }}
          >
            <ChevronRight />
          </Button>
        </div>
        {addButton}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:flex">
        <Label htmlFor="period-month" className="sr-only">
          Monat
        </Label>
        <NativeSelect
          id="period-month"
          className="w-full sm:w-44"
          value={period.month === null ? "" : String(period.month)}
          onChange={(event) => {
            const { value } = event.target;
            onPeriod({ ...period, month: value === "" ? null : Number(value) });
          }}
        >
          <NativeSelectOption value="">Ganzes Jahr</NativeSelectOption>
          {MONTHS.map((name, index) => (
            <NativeSelectOption key={name} value={String(index + 1)}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {stores.length > 1 && (
          <>
            <Label htmlFor="period-store" className="sr-only">
              Laden
            </Label>
            <NativeSelect
              id="period-store"
              className="w-full sm:w-44"
              value={period.store ?? ""}
              onChange={(event) => {
                const { value } = event.target;
                onPeriod({ ...period, store: value === "" ? null : value });
              }}
            >
              <NativeSelectOption value="">Alle Läden</NativeSelectOption>
              {stores.map((store) => (
                <NativeSelectOption key={store.key} value={store.key}>
                  {store.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </>
        )}
      </div>

      <Card>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Ausgegeben</span>
              <span className="text-4xl font-semibold tracking-tight tabular-nums">
                {formatEuro(total)}
              </span>
              <span className="mt-1 text-sm text-muted-foreground">
                {countText(purchases.length)}
                {purchases.length > 1 &&
                  ` · im Schnitt ${formatEuro(Math.round(total / purchases.length))}`}
              </span>
            </div>
            {purchases.length > 0 && (
              <AiButton
                variant="outline"
                onClick={() => {
                  setChatOpen(true);
                }}
              >
                <Sparkles data-icon="inline-start" />
                Frag die KI
              </AiButton>
            )}
          </div>
          <Timeline
            period={period}
            purchases={purchases}
            onMonth={(month) => {
              onPeriod({ ...period, month });
            }}
            onOpen={onOpen}
          />
        </CardContent>
      </Card>

      {purchases.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Keine Einkäufe in {periodText(data, period)}.
        </p>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>
                <h3>Wofür</h3>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CategoryList sums={categorySums(purchases)} total={total} />
            </CardContent>
          </Card>
          <PurchaseList purchases={purchases} onOpen={onOpen} />
        </>
      )}

      <AiChatDialog
        open={chatOpen}
        onClose={() => {
          setChatOpen(false);
        }}
        ask={ask}
        title="Frag die KI"
        description={`Die KI kennt alle Produkte aus dem Zeitraum: ${periodText(data, period)}. Von anderen Monaten kennt sie nur die Summen.`}
        feature="beantwortet Fragen zu deinen Einkäufen"
        instructions={PURCHASE_ROLE}
        context={purchaseContext(data, period)}
        suggestions={FIRST_QUESTIONS}
        placeholder={`z. B. Wie viel habe ich ${period.month === null ? String(period.year) : `im ${monthName(period.month)}`} für Käse ausgegeben?`}
        data="deine Fragen, die Einkäufe aus dem Zeitraum und die Summen aller Monate"
      />
    </main>
  );
}
