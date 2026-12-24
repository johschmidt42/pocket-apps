import { formatEuro } from "@pocket-apps/core/euro";
import { ReceiptFileView } from "@pocket-apps/core/receipt-file";
import { Badge } from "@pocket-apps/ui/components/badge";
import { Button } from "@pocket-apps/ui/components/button";
import { Card, CardContent } from "@pocket-apps/ui/components/card";
import { ArrowLeft, CalendarDays, Clock, Pencil, Repeat, Trash2 } from "lucide-react";
import { formatDay, formatNumber, formatPrice, KIND_LABELS } from "./format.ts";
import { removeOrder } from "./orders.ts";
import { useDataFile, type Order } from "./schema.ts";
import { SettlementHint } from "./settlement-hint.tsx";

export type OrderDetailProps = {
  order: Order;
  onBack: () => void;
  onEdit: () => void;
  onDeleted: () => void;
};

/** One order with all its facts, and its statement. On a wide screen the statement is at the right. */
export function OrderDetail({ order, onBack, onEdit, onDeleted }: OrderDetailProps) {
  const { update, files } = useDataFile();
  const { file } = order;
  const title = `${KIND_LABELS[order.kind]} vom ${formatDay(order.date)}`;

  function remove() {
    const notice = file ? " Die Abrechnung wird auch gelöscht." : "";
    if (!window.confirm(`${title} löschen?${notice}`)) return;
    update((current) => removeOrder(current, order.id));
    // A failed delete only leaves a file behind.
    if (file) files?.remove(file.name).catch(() => undefined);
    onDeleted();
  }

  const facts = [
    ["Anteile", formatNumber(order.shares)],
    ["Kurs", formatPrice(order.price)],
    ["Gebühren", order.feesCents === 0 ? "" : formatEuro(order.feesCents)],
    ["Steuern", order.taxCents === 0 ? "" : formatEuro(order.taxCents)],
    ["ISIN", order.isin],
    ["WKN", order.wkn],
    ["Bank", order.broker],
    ["Handelsplatz", order.venue],
    ["Auftragsnummer", order.orderNumber],
    ["Valuta", order.settlementDate === null ? "" : formatDay(order.settlementDate)],
  ].filter(([, value]) => value !== "");

  return (
    <main className={`mx-auto flex w-full flex-col gap-4 p-4 ${file ? "max-w-6xl" : "max-w-3xl"}`}>
      <div className="flex flex-wrap items-start gap-x-2 gap-y-3">
        <Button variant="ghost" size="icon" aria-label="Zurück" onClick={onBack}>
          <ArrowLeft />
        </Button>
        <div className="flex min-w-0 flex-1 basis-56 flex-col gap-2 pt-0.5">
          <h2 className="text-2xl leading-tight font-semibold tracking-tight wrap-anywhere">
            {order.name}
          </h2>
          <ul aria-label="Angaben" className="flex flex-wrap gap-1.5">
            <li>
              <Badge>{KIND_LABELS[order.kind]}</Badge>
            </li>
            <li>
              <Badge variant="secondary">
                <CalendarDays aria-hidden="true" />
                {formatDay(order.date)}
              </Badge>
            </li>
            {order.time !== null && (
              <li>
                <Badge variant="secondary">
                  <Clock aria-hidden="true" />
                  {order.time} Uhr
                </Badge>
              </li>
            )}
            {order.savingsPlan && (
              <li>
                <Badge variant="outline">
                  <Repeat aria-hidden="true" />
                  Sparplan
                </Badge>
              </li>
            )}
          </ul>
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
        <Card>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">
                {order.kind === "buy" ? "Bezahlt" : "Erhalten"}
              </span>
              <span className="text-4xl font-semibold tracking-tight tabular-nums">
                {formatEuro(order.totalCents)}
              </span>
            </div>
            <dl className="flex flex-col divide-y border-t">
              {facts.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-2.5 last:pb-0">
                  <dt className="flex items-center gap-1 text-muted-foreground">
                    {label}
                    {label === "Valuta" && <SettlementHint />}
                  </dt>
                  <dd className="min-w-0 text-right font-medium wrap-anywhere tabular-nums">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
        {file && <ReceiptFileView files={files} file={file} title={title} />}
      </div>
    </main>
  );
}
