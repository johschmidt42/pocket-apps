import { formatEuro } from "@pocket-apps/core/euro";
import { isOneOf } from "@pocket-apps/core/one-of";
import { ReceiptFileView } from "@pocket-apps/core/receipt-file";
import { Button } from "@pocket-apps/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@pocket-apps/ui/components/card";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { isDepot } from "./accounts.ts";
import { BookingList } from "./booking-list.tsx";
import { countText, formatPeriod } from "./format.ts";
import { FlowSummary } from "./flow-summary.tsx";
import { HoldingList } from "./holding-list.tsx";
import { NoteButton } from "./note-button.tsx";
import { useDataFile, type Account, type Statement } from "./schema.ts";
import { differenceOf, flowOf, removeStatement, setNote } from "./statements.ts";
import { SumCheck } from "./sum-check.tsx";

export type StatementPageProps = {
  statement: Statement;
  account: Account;
  onBack: () => void;
  onEdit: () => void;
  /** `accountLeft`: false if this was the last statement, so the account is gone too. */
  onDeleted: (accountLeft: boolean) => void;
};

const FILTERS = ["all", "in", "out"] as const;
type Filter = (typeof FILTERS)[number];

/** One statement: what came in and went out, its bookings, and the file. On a wide screen the file is at the right. */
export function StatementPage({
  statement,
  account,
  onBack,
  onEdit,
  onDeleted,
}: StatementPageProps) {
  const { data, update, files } = useDataFile();
  const { file, openingCents, closingCents, bookings, holdings } = statement;
  const depot = isDepot(account.kind);
  const { inCents, outCents } = flowOf(bookings);
  const [filter, setFilter] = useState<Filter>("all");
  const shown = bookings.filter(
    ({ amountCents }) => filter === "all" || amountCents > 0 === (filter === "in"),
  );
  const title = `${account.bank} ${account.name}, ${formatPeriod(statement)}`;

  function remove() {
    // Another account can have its statement in the same file.
    const shared = data.statements.some(
      (other) => other.id !== statement.id && other.file?.name === file?.name,
    );
    const goes = file && !shared;
    const notice = goes ? " Die Datei wird auch gelöscht." : "";
    if (!window.confirm(`Auszug „${title}“ löschen?${notice}`)) return;
    update((current) => removeStatement(current, statement.id));
    // A failed delete only leaves a file behind.
    if (goes) files?.remove(file.name).catch(() => undefined);
    onDeleted(
      data.statements.some(({ id, accountId }) => id !== statement.id && accountId === account.id),
    );
  }

  const rows = depot ? holdings.length : shown.length;
  return (
    <main className={`mx-auto flex w-full flex-col gap-4 p-4 ${file ? "max-w-6xl" : "max-w-3xl"}`}>
      <div className="flex flex-wrap items-start gap-x-2 gap-y-3">
        <Button variant="ghost" size="icon" aria-label="Zurück zum Konto" onClick={onBack}>
          <ArrowLeft />
        </Button>
        <div className="flex min-w-0 flex-1 basis-56 flex-col pt-0.5">
          <h2 className="text-xl leading-tight font-semibold tracking-tight tabular-nums">
            {formatPeriod(statement)}
          </h2>
          <span className="text-sm wrap-anywhere text-muted-foreground">
            {account.bank} {account.name}
            {statement.label !== "" && ` · Auszug ${statement.label}`}
          </span>
        </div>
        {/* On a phone, the buttons go to their own row under the title. */}
        <div className="flex shrink-0 gap-1 max-sm:w-full max-sm:pl-11">
          <Button variant="outline" onClick={onEdit}>
            <Pencil data-icon="inline-start" />
            Bearbeiten
          </Button>
          <Button variant="ghost" onClick={remove}>
            <Trash2 data-icon="inline-start" />
            Löschen
          </Button>
        </div>
      </div>

      <div
        className={`grid grid-cols-1 gap-4 ${
          file ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start" : ""
        }`}
      >
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardContent className="flex flex-col gap-4">
              {depot ? (
                <div className="flex flex-col">
                  <span className="text-sm text-muted-foreground">Depotwert</span>
                  <span className="text-3xl font-semibold tracking-tight tabular-nums">
                    {formatEuro(closingCents)}
                  </span>
                </div>
              ) : (
                <FlowSummary
                  bookings={bookings}
                  openingCents={openingCents}
                  closingCents={closingCents}
                />
              )}
              <SumCheck difference={differenceOf(account.kind, statement)} depot={depot} />
              <NoteButton
                note={statement.note}
                about={title}
                onSave={(note) => {
                  update((current) =>
                    setNote(current, { statementId: statement.id, bookingId: null }, note),
                  );
                }}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>
                <h3>
                  {depot
                    ? countText(rows, "Wertpapier", "Wertpapiere")
                    : countText(rows, "Buchung", "Buchungen")}
                </h3>
              </CardTitle>
              {inCents !== 0 && outCents !== 0 && (
                <ToggleGroup
                  type="single"
                  variant="outline"
                  size="sm"
                  aria-label="Buchungen filtern"
                  className="pointer-coarse:*:h-8"
                  value={filter}
                  onValueChange={(value) => {
                    // A click on the chosen item gives "".
                    if (isOneOf(FILTERS, value)) setFilter(value);
                  }}
                >
                  <ToggleGroupItem value="all">Alle</ToggleGroupItem>
                  <ToggleGroupItem value="in">Eingang</ToggleGroupItem>
                  <ToggleGroupItem value="out">Ausgang</ToggleGroupItem>
                </ToggleGroup>
              )}
            </CardHeader>
            <CardContent>
              {rows === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {depot ? "Das Depot war leer." : "In diesem Zeitraum gab es keine Buchung."}
                </p>
              ) : depot ? (
                <HoldingList holdings={holdings} />
              ) : (
                <BookingList
                  bookings={shown}
                  onNote={(bookingId, note) => {
                    update((current) =>
                      setNote(current, { statementId: statement.id, bookingId }, note),
                    );
                  }}
                />
              )}
            </CardContent>
          </Card>
        </div>
        {file && <ReceiptFileView files={files} file={file} title={title} />}
      </div>
    </main>
  );
}
