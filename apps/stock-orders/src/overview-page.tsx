import { formatEuro } from "@pocket-apps/core/euro";
import { Button } from "@pocket-apps/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@pocket-apps/ui/components/card";
import { Label } from "@pocket-apps/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@pocket-apps/ui/components/native-select";
import { Landmark, Plus } from "lucide-react";
import { kindText, monthHeadingId, ordersText } from "./format.ts";
import { OrderList } from "./order-list.tsx";
import { ordersIn, securitiesOf, sumsBySecurity, sumsOf, yearsOf, type Period } from "./orders.ts";
import { useDataFile } from "./schema.ts";
import { SecurityList } from "./security-list.tsx";
import { Timeline } from "./timeline.tsx";

export type OverviewPageProps = {
  period: Period;
  onPeriod: (period: Period) => void;
  onAdd: () => void;
  onOpen: (orderId: string) => void;
};

/** The main page: the sums of a period, its timeline, its securities and its orders. */
export function OverviewPage({ period: chosen, onPeriod, onAdd, onOpen }: OverviewPageProps) {
  const { data } = useDataFile();
  const securities = securitiesOf(data);
  const years = yearsOf(data);
  // The last order of the chosen year or security can be gone: then all show.
  const period: Period = {
    year: chosen.year !== null && years.includes(chosen.year) ? chosen.year : null,
    security: securities.some(({ key }) => key === chosen.security) ? chosen.security : null,
  };
  const orders = ordersIn(data, period);
  const sums = sumsOf(orders);

  const addButton = (
    <Button onClick={onAdd}>
      <Plus data-icon="inline-start" />
      Order hinzufügen
    </Button>
  );

  if (data.orders.length === 0) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 px-4 py-16 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-muted">
          <Landmark aria-hidden="true" className="size-7 text-muted-foreground" />
        </span>
        <h2 className="text-2xl font-semibold tracking-tight">Noch keine Orders</h2>
        <p className="max-w-sm text-muted-foreground">
          Wähle die Abrechnung deiner Bank als PDF. Die KI trägt den Kauf oder Verkauf ein. Du
          kannst ihn auch von Hand eintragen.
        </p>
        {addButton}
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-semibold tabular-nums">{period.year ?? "Alle Jahre"}</h2>
        {addButton}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[11rem_minmax(0,1fr)]">
        <Label htmlFor="period-year" className="sr-only">
          Zeitraum
        </Label>
        <NativeSelect
          id="period-year"
          className="w-full"
          value={period.year === null ? "" : String(period.year)}
          onChange={(event) => {
            const { value } = event.target;
            onPeriod({ ...period, year: value === "" ? null : Number(value) });
          }}
        >
          <NativeSelectOption value="">Alle Jahre</NativeSelectOption>
          {years.map((year) => (
            <NativeSelectOption key={year} value={String(year)}>
              {year}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {securities.length > 1 && (
          <>
            <Label htmlFor="period-security" className="sr-only">
              Wertpapier
            </Label>
            <NativeSelect
              id="period-security"
              className="w-full"
              value={period.security ?? ""}
              onChange={(event) => {
                const { value } = event.target;
                onPeriod({ ...period, security: value === "" ? null : value });
              }}
            >
              <NativeSelectOption value="">Alle Wertpapiere</NativeSelectOption>
              {securities.map(({ key, name }) => (
                <NativeSelectOption key={key} value={key}>
                  {name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </>
        )}
      </div>

      {orders.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          In diesem Zeitraum gibt es keine Order für dieses Wertpapier.
        </p>
      ) : (
        <>
          <Card>
            <CardContent className="flex flex-col gap-5">
              <div className="flex flex-wrap items-end gap-x-10 gap-y-3">
                <div className="flex flex-col">
                  <span className="text-sm text-muted-foreground">Gekauft</span>
                  <span className="text-4xl font-semibold tracking-tight tabular-nums">
                    {formatEuro(sums.boughtCents)}
                  </span>
                  <span className="mt-1 text-sm text-muted-foreground">
                    {kindText("buy", sums.buys)}
                  </span>
                </div>
                {sums.sells > 0 && (
                  <div className="flex flex-col">
                    <span className="text-sm text-muted-foreground">Verkauft</span>
                    <span className="text-2xl font-semibold tracking-tight tabular-nums">
                      {formatEuro(sums.soldCents)}
                    </span>
                    <span className="mt-1 text-sm text-muted-foreground">
                      {kindText("sell", sums.sells)}
                    </span>
                  </div>
                )}
              </div>
              <Timeline
                orders={orders}
                securities={securities}
                onYear={(year) => {
                  onPeriod({ ...period, year });
                }}
                onMonth={(month) => {
                  // The focus scrolls the page to the orders of the month.
                  document.getElementById(monthHeadingId(month))?.focus();
                }}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                <h3>Wertpapiere</h3>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <SecurityList items={sumsBySecurity(securities, orders)} />
            </CardContent>
          </Card>

          <section aria-label={ordersText(orders.length)}>
            <OrderList orders={orders} securities={securities} onOpen={onOpen} />
          </section>
        </>
      )}
    </main>
  );
}
