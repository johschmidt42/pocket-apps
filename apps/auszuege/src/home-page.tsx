import { formatEuro } from "@pocket-apps/core/euro";
import { Badge } from "@pocket-apps/ui/components/badge";
import { Button } from "@pocket-apps/ui/components/button";
import { Card, CardContent } from "@pocket-apps/ui/components/card";
import { FileStack, Plus, TriangleAlert } from "lucide-react";
import { AccountBadge } from "./account-badge.tsx";
import { isDepot, shortNumber } from "./accounts.ts";
import { accountColor } from "./colors.ts";
import { countText, formatDay } from "./format.ts";
import { useDataFile } from "./schema.ts";
import { Sparkline } from "./sparkline.tsx";
import { accountState, balancePoints, type AccountState } from "./statements.ts";

export type HomePageProps = { onAdd: () => void; onOpen: (accountId: string) => void };

type Row = AccountState & { index: number };

const sumOf = (rows: readonly Row[]) =>
  rows.reduce((sum, { latest }) => sum + (latest?.closingCents ?? 0), 0);

/** The main page: all accounts and depots with their newest balance. */
export function HomePage({ onAdd, onOpen }: HomePageProps) {
  const { data } = useDataFile();
  const rows = data.accounts.map((account, index) => ({ ...accountState(data, account), index }));
  const accounts = rows.filter(({ account }) => !isDepot(account.kind));
  const depots = rows.filter(({ account }) => isDepot(account.kind));

  const addButton = (
    <Button onClick={onAdd}>
      <Plus data-icon="inline-start" />
      Auszug hinzufügen
    </Button>
  );

  if (rows.length === 0) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 px-4 py-16 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-muted">
          <FileStack aria-hidden="true" className="size-7 text-muted-foreground" />
        </span>
        <h2 className="text-2xl font-semibold tracking-tight">Noch keine Auszüge</h2>
        <p className="max-w-sm text-muted-foreground">
          Wähle einen Kontoauszug oder einen Depotauszug als PDF. Die KI liest ihn, und die App legt
          das Konto an.
        </p>
        {addButton}
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-semibold">Übersicht</h2>
        {addButton}
      </div>
      <Card>
        <CardContent className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div className="flex flex-col">
            <span className="text-sm text-muted-foreground">Zusammen</span>
            <span className="text-4xl font-semibold tracking-tight tabular-nums">
              {formatEuro(sumOf(rows))}
            </span>
            <span className="mt-1 text-sm text-muted-foreground">
              Laut dem neuesten Auszug von jedem Konto
            </span>
          </div>
          {accounts.length > 0 && depots.length > 0 && (
            <dl className="flex gap-8">
              {[
                { label: "Konten", rows: accounts },
                { label: "Depots", rows: depots },
              ].map((group) => (
                <div key={group.label} className="flex flex-col">
                  <dt className="text-sm text-muted-foreground">{group.label}</dt>
                  <dd className="text-lg font-semibold tabular-nums">
                    {formatEuro(sumOf(group.rows))}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </CardContent>
      </Card>
      {accounts.length > 0 && <AccountGroup title="Konten" rows={accounts} onOpen={onOpen} />}
      {depots.length > 0 && <AccountGroup title="Depots" rows={depots} onOpen={onOpen} />}
    </main>
  );
}

function AccountGroup({
  title,
  rows,
  onOpen,
}: {
  title: string;
  rows: readonly Row[];
  onOpen: (accountId: string) => void;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-lg font-semibold">{title}</h3>
      <ul aria-label={title} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {rows.map(({ account, statements, latest, gaps, index }) => (
          <li key={account.id} className="min-w-0">
            <Button
              variant="outline"
              className="h-auto w-full flex-col items-stretch gap-4 rounded-3xl bg-card p-4 text-left font-normal whitespace-normal"
              onClick={() => {
                onOpen(account.id);
              }}
            >
              <span className="flex min-w-0 items-center gap-3">
                <AccountBadge kind={account.kind} index={index} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-semibold">{account.bank}</span>
                  <span className="truncate text-sm text-muted-foreground">
                    {account.name} {shortNumber(account.number)}
                  </span>
                </span>
                <Sparkline points={balancePoints(statements)} color={accountColor(index).stroke} />
              </span>
              <span className="flex flex-col gap-1">
                <span className="text-2xl font-semibold tracking-tight tabular-nums">
                  {formatEuro(latest?.closingCents ?? 0)}
                </span>
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  {latest && `Stand ${formatDay(latest.to)} · `}
                  {countText(statements.length, "Auszug", "Auszüge")}
                  {gaps.length > 0 && (
                    <Badge variant="outline">
                      <TriangleAlert aria-hidden="true" />
                      {countText(gaps.length, "Lücke", "Lücken")}
                    </Badge>
                  )}
                </span>
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
