import { formatEuro } from "@pocket-apps/core/euro";
import { LinePhoto, ReceiptFileView, type ShrinkPhoto } from "@pocket-apps/core/receipt-file";
import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import { Badge } from "@pocket-apps/ui/components/badge";
import { Button } from "@pocket-apps/ui/components/button";
import { Card, CardContent } from "@pocket-apps/ui/components/card";
import { ArrowLeft, CalendarDays, Clock, MapPin, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { CATEGORY_INFO } from "./categories.ts";
import { CorrectItemDialog } from "./correct-item-dialog.tsx";
import { formatDay, notesText, unitPriceText } from "./format.ts";
import { ItemNote } from "./item-note.tsx";
import { amountOf, changeItem, noteCount, photosOf, removePurchase } from "./purchases.ts";
import { useDataFile, type Purchase } from "./schema.ts";

export type PurchaseDetailProps = {
  purchase: Purchase;
  onBack: () => void;
  onEdit: () => void;
  onDeleted: () => void;
  shrinkPhoto: ShrinkPhoto;
};

/** What goes with a purchase, for the question before the delete. */
function deleteNotice(hasFile: boolean, hasPhotos: boolean): string {
  if (hasFile && hasPhotos) return " Der Kassenbon und die Fotos werden auch gelöscht.";
  if (hasFile) return " Der Kassenbon wird auch gelöscht.";
  return hasPhotos ? " Die Fotos werden auch gelöscht." : "";
}

/** One purchase: its amount, its items and its receipt. On a wide screen the receipt is at the right. */
export function PurchaseDetail({
  purchase,
  onBack,
  onEdit,
  onDeleted,
  shrinkPhoto,
}: PurchaseDetailProps) {
  const { update, files } = useDataFile();
  // The item in the dialog "Position korrigieren".
  const [wrongId, setWrongId] = useState<string | null>(null);
  const wrongIndex = purchase.items.findIndex((item) => item.id === wrongId);
  const wrongItem = purchase.items[wrongIndex];
  const sum = amountOf(purchase);
  const notes = noteCount(purchase);
  const { file, totalCents } = purchase;

  function remove() {
    const question = `Einkauf bei ${purchase.store} vom ${formatDay(purchase.date)} löschen?`;
    const photos = photosOf(purchase);
    if (!window.confirm(question + deleteNotice(file !== null, photos.length > 0))) return;
    update((current) => removePurchase(current, purchase.id));
    // A failed delete only leaves a file behind.
    for (const name of [...(file ? [file.name] : []), ...photos]) {
      files?.remove(name).catch(() => undefined);
    }
    onDeleted();
  }

  return (
    <main className={`mx-auto flex w-full flex-col gap-4 p-4 ${file ? "max-w-6xl" : "max-w-3xl"}`}>
      <div className="flex flex-wrap items-start gap-x-2 gap-y-3">
        <Button variant="ghost" size="icon" aria-label="Zurück" onClick={onBack}>
          <ArrowLeft />
        </Button>
        <div className="flex min-w-0 flex-1 basis-56 flex-col gap-2 pt-0.5">
          <h2 className="text-2xl leading-tight font-semibold tracking-tight wrap-anywhere">
            {purchase.store}
          </h2>
          <ul aria-label="Angaben" className="flex flex-wrap gap-1.5">
            <li>
              <Badge variant="secondary">
                <CalendarDays aria-hidden="true" />
                {formatDay(purchase.date)}
              </Badge>
            </li>
            {purchase.time !== null && (
              <li>
                <Badge variant="secondary">
                  <Clock aria-hidden="true" />
                  {purchase.time} Uhr
                </Badge>
              </li>
            )}
            {purchase.branch !== "" && (
              <li className="max-w-full">
                <Badge variant="outline" className="max-w-full">
                  <MapPin aria-hidden="true" />
                  <span className="truncate">{purchase.branch}</span>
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
                {purchase.items.length === 1
                  ? "1 Position"
                  : `${String(purchase.items.length)} Positionen`}
                {notes > 0 && ` · ${notesText(notes)}`}
              </span>
              <span className="text-4xl font-semibold tracking-tight tabular-nums">
                {formatEuro(sum)}
              </span>
            </div>
            {totalCents !== null && totalCents !== sum && (
              <Alert variant="destructive">
                <AlertDescription>
                  Auf dem Bon stehen {formatEuro(totalCents)}. Prüfe die Positionen.
                </AlertDescription>
              </Alert>
            )}
            <ul aria-label="Positionen" className="flex flex-col divide-y border-t">
              {purchase.items.map((item) => {
                const info = CATEGORY_INFO[item.category];
                const price = unitPriceText(item);
                return (
                  <li key={item.id} className="flex flex-col gap-2 py-2.5 last:pb-0">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={`size-2.5 shrink-0 rounded-full ${info.dot}`}
                      />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="font-medium wrap-anywhere">{item.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {price === null ? info.label : `${info.label} · ${price}`}
                        </span>
                      </span>
                      <span className="shrink-0 font-medium tabular-nums">
                        {formatEuro(item.amountCents)}
                      </span>
                      {/* A discount is no thing to take a photo of. */}
                      {(item.amountCents >= 0 || item.photo !== null) && (
                        <LinePhoto
                          files={files}
                          text={item.name}
                          photo={item.photo}
                          shrinkPhoto={shrinkPhoto}
                          onChange={(photo) => {
                            update((current) =>
                              changeItem(current, purchase.id, item.id, { photo }),
                            );
                          }}
                        />
                      )}
                    </div>
                    {item.note !== "" && (
                      <ItemNote
                        note={item.note}
                        itemName={item.name}
                        onAccept={() => {
                          update((current) =>
                            changeItem(current, purchase.id, item.id, { note: "" }),
                          );
                        }}
                        onReject={() => {
                          setWrongId(item.id);
                        }}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
        {file && (
          <ReceiptFileView
            files={files}
            file={file}
            title={`${purchase.store}, ${formatDay(purchase.date)}`}
          />
        )}
      </div>
      {wrongItem && (
        <CorrectItemDialog
          key={wrongItem.id}
          item={wrongItem}
          number={wrongIndex + 1}
          onSave={(item) => {
            update((current) => changeItem(current, purchase.id, item.id, item));
            setWrongId(null);
          }}
          onClose={() => {
            setWrongId(null);
          }}
        />
      )}
    </main>
  );
}
