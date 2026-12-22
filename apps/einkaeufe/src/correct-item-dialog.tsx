import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import { Button } from "@pocket-apps/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@pocket-apps/ui/components/dialog";
import { useState } from "react";
import { checkLine, lineFieldId, lineOfItem } from "./draft.ts";
import { LineFields } from "./line-fields.tsx";
import type { Item } from "./schema.ts";

export type CorrectItemDialogProps = {
  item: Item;
  /** The number of the item on the screen, from 1. */
  number: number;
  /** The corrected item, without a note. */
  onSave: (item: Omit<Item, "photo">) => void;
  onClose: () => void;
};

/** Corrects one item that the AI got wrong, without the form of the whole purchase. */
export function CorrectItemDialog({ item, number, onSave, onClose }: CorrectItemDialogProps) {
  const [line, setLine] = useState(() => lineOfItem(item));
  const [saved, setSaved] = useState(false);
  const check = checkLine(line, number);
  // The problem shows after the first save, as long as the line has it.
  const problem = saved && check.kind === "error" ? check : null;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        onOpenAutoFocus={(event) => {
          // Most doubts are about the category. A select also opens no keyboard on a phone.
          event.preventDefault();
          document.getElementById(lineFieldId(line.id, "category"))?.focus();
        }}
      >
        <form
          className="flex min-w-0 flex-col gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setSaved(true);
            if (check.kind === "error") document.getElementById(check.fieldId)?.focus();
            else onSave({ ...check.item, note: "" });
          }}
        >
          <DialogHeader>
            <DialogTitle>Position korrigieren</DialogTitle>
            <DialogDescription className="wrap-anywhere">
              {item.note}
              {item.text !== "" && ` Auf dem Bon: ${item.text}`}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <LineFields
              line={line}
              number={number}
              disabled={false}
              invalidId={problem?.fieldId ?? null}
              onChange={setLine}
            />
          </div>
          {problem && (
            <Alert variant="destructive">
              <AlertDescription>{problem.message}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                Abbrechen
              </Button>
            </DialogClose>
            <Button type="submit">Speichern</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
