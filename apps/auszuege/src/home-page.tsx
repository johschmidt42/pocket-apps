import { Badge } from "@pocket-apps/ui/components/badge";
import { Button } from "@pocket-apps/ui/components/button";
import { ChevronRight, FileStack, Plus, TriangleAlert } from "lucide-react";
import { AccountBadge } from "./account-badge.tsx";
import { isDepot, shortNumber } from "./accounts.ts";
import { countText, formatDay } from "./format.ts";
import { useDataFile } from "./schema.ts";
import { accountState, type AccountState } from "./statements.ts";

export type HomePageProps = { onAdd: () => void; onOpen: (accountId: string) => void };

type Row = AccountState & { index: number };

/** The main page: all accounts and depots with the number of their statements. No amounts: a statement is never up to date. */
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
              className="h-full w-full justify-start gap-3 rounded-3xl bg-card p-4 text-left font-normal whitespace-normal"
              onClick={() => {
                onOpen(account.id);
              }}
            >
              <AccountBadge kind={account.kind} index={index} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-semibold wrap-anywhere">{account.bank}</span>
                <span className="text-sm wrap-anywhere text-muted-foreground">
                  {account.name}{" "}
                  <span className="whitespace-nowrap">{shortNumber(account.number)}</span>
                </span>
                <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  {countText(statements.length, "Auszug", "Auszüge")}
                  {latest && ` bis ${formatDay(latest.to)}`}
                  {gaps.length > 0 && (
                    <Badge variant="outline">
                      <TriangleAlert aria-hidden="true" />
                      {countText(gaps.length, "Lücke", "Lücken")}
                    </Badge>
                  )}
                </span>
              </span>
              <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
