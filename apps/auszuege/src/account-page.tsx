import { formatEuro } from "@pocket-apps/core/euro";
import { NameDialog } from "@pocket-apps/core/name-dialog";
import { Badge } from "@pocket-apps/ui/components/badge";
import { Button } from "@pocket-apps/ui/components/button";
import { Card, CardContent } from "@pocket-apps/ui/components/card";
import { Input } from "@pocket-apps/ui/components/input";
import { Label } from "@pocket-apps/ui/components/label";
import { ArrowLeft, Pencil, Plus, Search } from "lucide-react";
import { useState } from "react";
import { AccountBadge } from "./account-badge.tsx";
import { formatNumber, isDepot, renameAccount } from "./accounts.ts";
import { BalanceChart } from "./balance-chart.tsx";
import { BookingResults } from "./booking-results.tsx";
import { accountColor } from "./colors.ts";
import { FlowChart } from "./flow-chart.tsx";
import { FlowTiles } from "./flow-tiles.tsx";
import { countText, formatDay, formatPeriod, KIND_LABELS } from "./format.ts";
import { useDataFile, type Account } from "./schema.ts";
import { StatementList } from "./statement-list.tsx";
import { accountState, balancePoints, flowOf, flowPoints } from "./statements.ts";

export type AccountPageProps = {
  account: Account;
  onBack: () => void;
  onAdd: () => void;
  onOpen: (statementId: string) => void;
};

/** One account: what came in and went out (a depot: its value), a search in all bookings, and its statements. */
export function AccountPage({ account, onBack, onAdd, onOpen }: AccountPageProps) {
  const { data, update } = useDataFile();
  const [renaming, setRenaming] = useState(false);
  const [query, setQuery] = useState("");
  const { statements, latest, gaps } = accountState(data, account);
  const index = data.accounts.findIndex(({ id }) => id === account.id);
  const oldest = statements.at(-1);
  const points = balancePoints(statements);
  const depot = isDepot(account.kind);
  const hasBookings = statements.some(({ bookings }) => bookings.length > 0);
  const searching = query.trim() !== "";

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
        <Button variant="ghost" size="icon" aria-label="Zurück" onClick={onBack}>
          <ArrowLeft />
        </Button>
        <AccountBadge kind={account.kind} index={index} />
        <div className="flex min-w-0 flex-1 basis-40 flex-col">
          <div className="flex min-w-0 items-center gap-1">
            <h2 className="min-w-0 text-xl leading-tight font-semibold tracking-tight wrap-break-word hyphens-auto">
              {account.bank} {account.name}
            </h2>
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground pointer-coarse:size-8"
              aria-label="Konto umbenennen"
              onClick={() => {
                setRenaming(true);
              }}
            >
              <Pencil />
            </Button>
          </div>
          <span className="text-sm wrap-anywhere text-muted-foreground tabular-nums">
            {account.number === "" ? KIND_LABELS[account.kind] : formatNumber(account.number)}
          </span>
        </div>
        <Button className="max-sm:w-full" onClick={onAdd}>
          <Plus data-icon="inline-start" />
          Auszug hinzufügen
        </Button>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-auto text-sm text-muted-foreground">
              {depot
                ? latest && `Depotwert am ${formatDay(latest.to)}`
                : oldest &&
                  latest &&
                  formatPeriod({ from: oldest.from ?? oldest.to, to: latest.to })}
            </span>
            <Badge variant="secondary">{countText(statements.length, "Auszug", "Auszüge")}</Badge>
            {gaps.length > 0 && (
              <Badge variant="outline">{countText(gaps.length, "Lücke", "Lücken")}</Badge>
            )}
          </div>
          {depot && (
            <>
              <span className="text-4xl font-semibold tracking-tight tabular-nums">
                {formatEuro(latest?.closingCents ?? 0)}
              </span>
              {points.length > 1 && (
                <BalanceChart
                  points={points}
                  color={accountColor(index).stroke}
                  label="Depotwert"
                />
              )}
            </>
          )}
          {!depot && hasBookings && (
            <>
              <FlowTiles flow={flowOf(statements.flatMap(({ bookings }) => bookings))} />
              <FlowChart points={flowPoints(statements)} />
            </>
          )}
          {!depot && !hasBookings && (
            <p className="text-sm text-muted-foreground">
              In diesen Auszügen gibt es keine Buchung.
            </p>
          )}
        </CardContent>
      </Card>

      {hasBookings && (
        <div className="relative">
          <Label htmlFor="booking-search" className="sr-only">
            Buchungen suchen
          </Label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="booking-search"
            type="search"
            className="pl-10"
            placeholder="Buchungen aus allen Jahren suchen"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
            }}
          />
        </div>
      )}

      {searching ? (
        <BookingResults statements={statements} query={query} onOpen={onOpen} />
      ) : (
        <StatementList statements={statements} gaps={gaps} kind={account.kind} onOpen={onOpen} />
      )}

      <NameDialog
        request={renaming ? { kind: "rename", name: account.name } : null}
        texts={{
          newTitle: "Neues Konto",
          renameTitle: "Konto umbenennen",
          label: "Name des Kontos",
          placeholder: "z. B. Tagesgeld",
        }}
        onSave={(name) => {
          update((current) => renameAccount(current, account.id, name));
          setRenaming(false);
        }}
        onClose={() => {
          setRenaming(false);
        }}
      />
    </main>
  );
}
