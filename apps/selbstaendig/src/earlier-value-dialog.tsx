import { Button } from "@pocket-apps/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@pocket-apps/ui/components/dialog";
import { Input } from "@pocket-apps/ui/components/input";
import { Textarea } from "@pocket-apps/ui/components/textarea";
import { Field } from "@pocket-apps/ui/field";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import type { EarlierValueInput } from "./facts.ts";
import type { EarlierValue } from "./schema.ts";
import { dayError, linkError, toLink } from "./values.ts";

/** The earlier value that the open dialog changes. */
export type EarlierValueTarget = {
  earlier: EarlierValue;
  /** The label of the fact, for example "Steuernummer". */
  factLabel: string;
  /** The first and the last day that the first day of the value can be. `null`: no limit. */
  min: string | null;
  max: string | null;
};

type EarlierValueDialogProps = {
  /** `null`: the dialog is closed. */
  target: EarlierValueTarget | null;
  /** Saves the fields of the earlier value `earlierId`. */
  onSave: (earlierId: string, input: EarlierValueInput) => void;
  /** Removes the earlier value of the dialog. */
  onRemove: (earlier: EarlierValue) => void;
  onClose: () => void;
};

/** Changes or removes an earlier value of a fact, for example to add the link to an old letter. */
export function EarlierValueDialog({ target, onSave, onRemove, onClose }: EarlierValueDialogProps) {
  return (
    // The dialog has no trigger. Thus it calls onOpenChange only to close.
    <Dialog open={target !== null} onOpenChange={onClose}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        {target && (
          <EarlierValueForm
            key={target.earlier.id}
            target={target}
            onSave={onSave}
            onRemove={onRemove}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

type EarlierValueFormProps = Pick<EarlierValueDialogProps, "onSave" | "onRemove"> & {
  target: EarlierValueTarget;
};

function EarlierValueForm({ target, onSave, onRemove }: EarlierValueFormProps) {
  const [value, setValue] = useState(target.earlier.value);
  const [typedDay, setTypedDay] = useState(target.earlier.validFrom ?? "");
  const [link, setLink] = useState(target.earlier.link);
  const [note, setNote] = useState(target.earlier.note);
  // The errors show only after the first try to save.
  const [triedSave, setTriedSave] = useState(false);

  const day = z.iso.date().safeParse(typedDay);
  const validFrom = day.success ? day.data : null;
  const errors = {
    value: value.trim() === "" ? "Gib einen Wert ein." : null,
    validFrom: dayError(validFrom, target.min, target.max, "Wert"),
    link: linkError(link),
  };
  const visibleError = (error: string | null) => (triedSave ? error : null);

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTriedSave(true);
        if (errors.value !== null || errors.validFrom !== null || errors.link !== null) return;
        onSave(target.earlier.id, {
          value: value.trim(),
          validFrom,
          link: toLink(link) ?? "",
          note: note.trim(),
        });
      }}
    >
      <DialogHeader>
        <DialogTitle>Früheren Wert bearbeiten</DialogTitle>
        <DialogDescription>
          Ein früherer Wert der Angabe „{target.factLabel}“. Er endet am ersten Tag des nächsten
          Werts.
        </DialogDescription>
      </DialogHeader>
      <Field id="earlier-value" label="Wert" error={visibleError(errors.value)}>
        <Textarea
          id="earlier-value"
          rows={2}
          className="min-h-0"
          value={value}
          aria-invalid={visibleError(errors.value) !== null}
          onChange={(event) => {
            setValue(event.target.value);
          }}
        />
      </Field>
      <Field
        id="earlier-valid-from"
        label="Galt seit (optional)"
        error={visibleError(errors.validFrom)}
      >
        <Input
          id="earlier-valid-from"
          type="date"
          className="w-fit"
          value={typedDay}
          aria-invalid={visibleError(errors.validFrom) !== null}
          onChange={(event) => {
            setTypedDay(event.target.value);
          }}
        />
      </Field>
      <Field id="earlier-link" label="Link (optional)" error={visibleError(errors.link)}>
        <Input
          id="earlier-link"
          inputMode="url"
          value={link}
          placeholder="https://… (wo dieser Wert steht)"
          aria-invalid={visibleError(errors.link) !== null}
          onChange={(event) => {
            setLink(event.target.value);
          }}
        />
      </Field>
      <Field id="earlier-note" label="Notiz (optional)">
        <Input
          id="earlier-note"
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
          }}
        />
      </Field>
      <DialogFooter className="sm:justify-between">
        <Button
          type="button"
          variant="destructive"
          onClick={() => {
            onRemove(target.earlier);
          }}
        >
          <Trash2 data-icon="inline-start" />
          Früheren Wert löschen
        </Button>
        <Button type="submit">Speichern</Button>
      </DialogFooter>
    </form>
  );
}
