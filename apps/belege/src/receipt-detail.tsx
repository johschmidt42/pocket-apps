import { formatEuro } from "@pocket-apps/core/euro";
import { LinePhoto, ReceiptFileView, type ShrinkPhoto } from "@pocket-apps/core/receipt-file";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@pocket-apps/ui/components/accordion";
import { Badge } from "@pocket-apps/ui/components/badge";
import { Button } from "@pocket-apps/ui/components/button";
import { Card, CardContent } from "@pocket-apps/ui/components/card";
import { Progress } from "@pocket-apps/ui/components/progress";
import { ArrowLeft, CalendarDays, Folder, Pencil, StickyNote, Store, Trash2 } from "lucide-react";
import { formatDay } from "./format.ts";
import { lineCategory, photosOf, receiptSum, removeReceipt, setLinePhoto } from "./receipts.ts";
import { useDataFile, type Receipt } from "./schema.ts";

export type ReceiptDetailProps = {
  receipt: Receipt;
  onBack: () => void;
  onEdit: () => void;
  onDeleted: () => void;
  shrinkPhoto: ShrinkPhoto;
};

/** The question before the delete of a receipt. It names what goes with it. */
function deleteQuestion(title: string, hasFile: boolean, hasPhotos: boolean): string {
  const goes =
    hasFile && hasPhotos
      ? " Die Datei und die Fotos werden auch gelöscht."
      : hasFile
        ? " Die Datei wird auch gelöscht."
        : hasPhotos
          ? " Die Fotos werden auch gelöscht."
          : "";
  return `Beleg „${title}“ löschen?${goes}`;
}

/**
 * One receipt: the amount that counts, its lines, its note and its file. On a wide screen the
 * file is at the right of the data.
 */
export function ReceiptDetail({
  receipt,
  onBack,
  onEdit,
  onDeleted,
  shrinkPhoto,
}: ReceiptDetailProps) {
  const { data, update, files } = useDataFile();
  const group = data.groups.find((item) => item.id === receipt.groupId);
  const sum = receiptSum(receipt);
  const total = receipt.invoiceTotalCents;

  function remove() {
    const photos = photosOf(receipt);
    if (!window.confirm(deleteQuestion(receipt.title, receipt.file !== null, photos.length > 0))) {
      return;
    }
    update((current) => removeReceipt(current, receipt.id));
    if (files) {
      // A failed delete only leaves a file behind.
      for (const name of [...(receipt.file ? [receipt.file.name] : []), ...photos]) {
        files.remove(name).catch(() => undefined);
      }
    }
    onDeleted();
  }

  return (
    <main
      className={`mx-auto flex w-full flex-col gap-4 p-4 ${receipt.file ? "max-w-6xl" : "max-w-3xl"}`}
    >
      <div className="flex flex-wrap items-start gap-x-2 gap-y-3">
        <Button variant="ghost" size="icon" aria-label="Zurück" onClick={onBack}>
          <ArrowLeft />
        </Button>
        <div className="flex min-w-0 flex-1 basis-56 flex-col gap-2 pt-0.5">
          <h2 className="text-2xl leading-tight font-semibold tracking-tight wrap-anywhere">
            {receipt.title}
          </h2>
          <ul aria-label="Angaben" className="flex flex-wrap gap-1.5">
            <li>
              <Badge variant="secondary">
                <CalendarDays aria-hidden="true" />
                {formatDay(receipt.date)}
              </Badge>
            </li>
            {receipt.vendor !== "" && (
              <li className="max-w-full">
                <Badge variant="secondary" className="max-w-full">
                  <Store aria-hidden="true" />
                  <span className="truncate">{receipt.vendor}</span>
                </Badge>
              </li>
            )}
            {group && (
              <li>
                <Badge variant="outline">
                  <Folder aria-hidden="true" />
                  {group.name}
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
          receipt.file ? "lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start" : ""
        }`}
      >
        <div className="flex flex-col gap-4 lg:sticky lg:top-4">
          <Card>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <span className="text-sm text-muted-foreground">Zählt</span>
                <span className="text-4xl font-semibold tracking-tight tabular-nums">
                  {formatEuro(sum)}
                </span>
                {total !== null && total > 0 && (
                  <>
                    <Progress
                      value={Math.min(100, Math.max(0, (sum / total) * 100))}
                      aria-label="Anteil an der Rechnung"
                      className="h-2"
                    />
                    {sum > total ? (
                      <span className="text-sm text-destructive">
                        Mehr als die ganze Rechnung von {formatEuro(total)}. Prüfe die Beträge.
                      </span>
                    ) : (
                      <span className="text-sm text-muted-foreground">
                        von {formatEuro(total)} der ganzen Rechnung
                      </span>
                    )}
                  </>
                )}
              </div>
              <ul aria-label="Positionen" className="flex flex-col divide-y border-t">
                {receipt.items.map((item) => {
                  const found = lineCategory(group, item.categoryId);
                  return (
                    <li key={item.id} className="flex items-center gap-3 py-3 first:pt-3 last:pb-0">
                      <span
                        aria-hidden="true"
                        className={`size-2.5 shrink-0 rounded-full ${found?.color ?? "bg-chart-other"}`}
                      />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="font-medium wrap-anywhere">{item.text}</span>
                        {found && (
                          <span className="text-xs text-muted-foreground">
                            {found.category.name}
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 font-medium tabular-nums">
                        {formatEuro(item.amountCents)}
                      </span>
                      <LinePhoto
                        files={files}
                        text={item.text}
                        photo={item.photo}
                        shrinkPhoto={shrinkPhoto}
                        onChange={(photo) => {
                          update((current) => setLinePhoto(current, receipt.id, item.id, photo));
                        }}
                      />
                    </li>
                  );
                })}
              </ul>
              {receipt.skipped.length > 0 && (
                <Accordion type="single" collapsible className="rounded-xl border-dashed">
                  <AccordionItem value="skipped">
                    <AccordionTrigger className="py-2.5 text-muted-foreground">
                      Nicht übernommen ({receipt.skipped.length})
                    </AccordionTrigger>
                    <AccordionContent className="pb-3">
                      <ul aria-label="Nicht übernommen" className="flex flex-col gap-2">
                        {receipt.skipped.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center gap-3 text-muted-foreground"
                          >
                            <span className="min-w-0 flex-1 wrap-anywhere">
                              {item.text === "" ? "Ohne Text" : item.text}
                            </span>
                            <span className="shrink-0 tabular-nums">
                              {item.amountCents === null ? "–" : formatEuro(item.amountCents)}
                            </span>
                            {item.photo !== null && (
                              <LinePhoto
                                files={files}
                                text={item.text}
                                photo={item.photo}
                                shrinkPhoto={shrinkPhoto}
                                onChange={(photo) => {
                                  update((current) =>
                                    setLinePhoto(current, receipt.id, item.id, photo),
                                  );
                                }}
                              />
                            )}
                          </li>
                        ))}
                      </ul>
                      <p className="mt-3 text-xs text-muted-foreground">
                        Sie zählen nicht. Unter „Bearbeiten“ kannst du sie anhaken.
                      </p>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              )}
            </CardContent>
          </Card>

          {receipt.note !== "" && (
            <div className="flex gap-3 rounded-2xl bg-muted/60 p-4 text-sm">
              <StickyNote
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
              <p className="min-w-0 wrap-anywhere whitespace-pre-line">
                <span className="sr-only">Notiz: </span>
                {receipt.note}
              </p>
            </div>
          )}
        </div>

        {receipt.file && (
          <ReceiptFileView files={files} file={receipt.file} title={receipt.title} />
        )}
      </div>
    </main>
  );
}
