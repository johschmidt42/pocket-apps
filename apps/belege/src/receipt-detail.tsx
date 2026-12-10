import { Button } from "@pocket-apps/ui/components/button";
import { Card, CardContent } from "@pocket-apps/ui/components/card";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { formatDay } from "./format.ts";
import { formatEuro } from "./money.ts";
import { ReceiptFileView } from "./receipt-file-view.tsx";
import { categoryColor, receiptSum, removeReceipt } from "./receipts.ts";
import { useDataFile, type Receipt } from "./schema.ts";

export type ReceiptDetailProps = {
  receipt: Receipt;
  onBack: () => void;
  onEdit: () => void;
  onDeleted: () => void;
};

/** One receipt: its file, its lines and its note. */
export function ReceiptDetail({ receipt, onBack, onEdit, onDeleted }: ReceiptDetailProps) {
  const { data, update, files } = useDataFile();
  const group = data.groups.find((item) => item.id === receipt.groupId);
  const sum = receiptSum(receipt);

  function remove() {
    if (!window.confirm(`Beleg „${receipt.title}“ löschen? Die Datei wird auch gelöscht.`)) return;
    update((current) => removeReceipt(current, receipt.id));
    if (files && receipt.file) {
      // A failed delete only leaves a file behind.
      files.remove(receipt.file.name).catch(() => undefined);
    }
    onDeleted();
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4">
      <div className="flex items-start gap-2">
        <Button variant="ghost" size="icon" aria-label="Zurück" onClick={onBack}>
          <ArrowLeft />
        </Button>
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="text-xl font-semibold wrap-anywhere">{receipt.title}</h2>
          <p className="text-sm text-muted-foreground">
            {[formatDay(receipt.date), receipt.vendor, group?.name]
              .filter((part) => part !== undefined && part !== "")
              .join(" · ")}
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3">
          <ul aria-label="Positionen" className="flex flex-col gap-2">
            {receipt.items.map((item) => {
              const index =
                group?.categories.findIndex((category) => category.id === item.categoryId) ?? -1;
              const category = group?.categories[index];
              return (
                <li key={item.id} className="flex items-start gap-2 text-sm">
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 size-2.5 shrink-0 rounded-full ${
                      category ? categoryColor(category, index) : "bg-chart-other"
                    }`}
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="wrap-anywhere">{item.text}</span>
                    <span className="text-xs text-muted-foreground">{category?.name}</span>
                  </span>
                  <span className="shrink-0 tabular-nums">{formatEuro(item.amountCents)}</span>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-t pt-3">
            <span className="text-sm text-muted-foreground">
              {receipt.invoiceTotalCents === null
                ? "Summe"
                : `Summe (Rechnung gesamt: ${formatEuro(receipt.invoiceTotalCents)})`}
            </span>
            <span className="text-lg font-semibold tabular-nums">{formatEuro(sum)}</span>
          </div>
          {receipt.note !== "" && (
            <p className="border-t pt-3 text-sm wrap-anywhere whitespace-pre-line">
              {receipt.note}
            </p>
          )}
        </CardContent>
      </Card>

      {receipt.file && <ReceiptFileView file={receipt.file} title={receipt.title} />}

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={remove}>
          <Trash2 data-icon="inline-start" />
          Löschen
        </Button>
        <Button onClick={onEdit}>
          <Pencil data-icon="inline-start" />
          Bearbeiten
        </Button>
      </div>
    </main>
  );
}
