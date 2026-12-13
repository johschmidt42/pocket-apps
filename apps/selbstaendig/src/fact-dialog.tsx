import { Button } from "@pocket-apps/ui/components/button";
import { Checkbox } from "@pocket-apps/ui/components/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@pocket-apps/ui/components/dialog";
import { Input } from "@pocket-apps/ui/components/input";
import { Label } from "@pocket-apps/ui/components/label";
import { Textarea } from "@pocket-apps/ui/components/textarea";
import { Field } from "@pocket-apps/ui/field";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import type { DocumentInput } from "./documents.ts";
import type { FactInput } from "./facts.ts";
import { NewDocumentFields } from "./new-document-fields.tsx";
import type { Fact } from "./schema.ts";
import { useNewDocument } from "./use-new-document.ts";
import { dayError, dayLimits } from "./values.ts";

/** What the dialog does. */
export type FactDialogState =
  | { kind: "closed" }
  | { kind: "new"; groupId: string; groupTitle: string }
  | { kind: "edit"; fact: Fact };

export type FactDialogProps = {
  state: FactDialogState;
  /** Today as an ISO day: the first day of a new value after a change. */
  today: string;
  /**
   * `keepOldValue`: the old value goes into the list of earlier values, with its note and its
   * documents. `document`: one more document for the value of the form, or `null`.
   */
  onSave: (input: FactInput, keepOldValue: boolean, document: DocumentInput | null) => void;
  /** Removes the fact of the dialog. */
  onRemove: () => void;
  onClose: () => void;
};

/** Adds a fact to a group, or changes or removes a fact. */
export function FactDialog({ state, ...props }: FactDialogProps) {
  return (
    // The dialog has no trigger. Thus it calls onOpenChange only to close.
    <Dialog open={state.kind !== "closed"} onOpenChange={props.onClose}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        {state.kind !== "closed" && (
          <FactForm
            key={state.kind === "edit" ? state.fact.id : "new"}
            fact={state.kind === "edit" ? state.fact : null}
            groupTitle={state.kind === "new" ? state.groupTitle : null}
            {...props}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

type FactFormProps = Omit<FactDialogProps, "state" | "onClose"> & {
  /** The fact to change, or `null` for a new fact. */
  fact: Fact | null;
  /** The group of a new fact. */
  groupTitle: string | null;
};

function FactForm({ fact, groupTitle, today, onSave, onRemove }: FactFormProps) {
  const [label, setLabel] = useState(fact?.label ?? "");
  const [value, setValue] = useState(fact?.value ?? "");
  // The day that the user typed. `null`: the user did not change the day field.
  const [typedDay, setTypedDay] = useState<string | null>(null);
  // The note that the user typed. `null`: the user did not change the note field.
  const [typedNote, setTypedNote] = useState<string | null>(null);
  const [keepOldValue, setKeepOldValue] = useState(false);
  // The fields of the document take much room: they show only on request.
  const [addsDocument, setAddsDocument] = useState(false);
  const newDocument = useNewDocument();
  // The errors show only after the first try to save.
  const [triedSave, setTriedSave] = useState(false);

  const oldValue = fact?.value.trim() ?? "";
  // Only a new value for a value that exists can be a change with a history.
  const canKeep = oldValue !== "" && value.trim() !== oldValue;
  const keep = canKeep && keepOldValue;
  const oldDay = fact?.validFrom ?? null;
  // A real change starts today, if the user gives no other day. A correction keeps the day.
  const shownDay = typedDay ?? (keep ? today : (oldDay ?? ""));
  const day = z.iso.date().safeParse(shownDay);
  const validFrom = day.success ? day.data : null;
  // The note belongs to the value: it goes with the old value into the list of earlier values,
  // and the new value starts without it.
  const note = typedNote ?? (keep ? "" : (fact?.note ?? ""));
  // The first days of the values before the value of the form, the newest first.
  const olderDays = [
    ...(keep ? [oldDay] : []),
    ...(fact?.earlier.map((earlier) => earlier.validFrom) ?? []),
  ];
  const errors = {
    label: label.trim() === "" ? "Gib eine Bezeichnung ein." : null,
    validFrom: dayError(validFrom, dayLimits([validFrom, ...olderDays], 0).min, null, "Wert"),
  };
  const visibleError = (error: string | null) => (triedSave ? error : null);

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTriedSave(true);
        if (
          errors.label !== null ||
          errors.validFrom !== null ||
          newDocument.typed.error !== null
        ) {
          return;
        }
        onSave(
          {
            label: label.trim(),
            value: value.trim(),
            validFrom,
            note: note.trim(),
          },
          keep,
          newDocument.typed.document,
        );
      }}
    >
      <DialogHeader>
        <DialogTitle>{fact ? "Angabe bearbeiten" : "Neue Angabe"}</DialogTitle>
        <DialogDescription>
          {fact
            ? "Alle Felder außer der Bezeichnung können leer bleiben."
            : `Die Angabe kommt in die Gruppe „${groupTitle ?? ""}“.`}
        </DialogDescription>
      </DialogHeader>
      <Field id="fact-label" label="Bezeichnung" error={visibleError(errors.label)}>
        <Input
          id="fact-label"
          value={label}
          placeholder="z. B. Steuernummer"
          aria-invalid={visibleError(errors.label) !== null}
          onChange={(event) => {
            setLabel(event.target.value);
          }}
        />
      </Field>
      <Field id="fact-value" label="Wert">
        <Textarea
          id="fact-value"
          rows={2}
          className="min-h-0"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
          }}
        />
      </Field>
      {canKeep && (
        <div className="flex items-start gap-2 rounded-lg bg-muted/60 p-3">
          <Checkbox
            id="fact-keep"
            className="mt-0.5 pointer-coarse:size-5"
            checked={keepOldValue}
            onCheckedChange={(checked) => {
              setKeepOldValue(checked === true);
            }}
          />
          <div className="flex flex-col gap-1">
            <Label htmlFor="fact-keep" className="cursor-pointer">
              Alten Wert als früheren Wert behalten
            </Label>
            <p className="text-xs text-muted-foreground">
              Für eine echte Änderung, zum Beispiel nach einem Umzug. Der alte Wert behält seine
              Notiz und seine Dokumente. Für einen Tippfehler bleibt das Feld leer.
            </p>
          </div>
        </div>
      )}
      <Field
        id="fact-valid-from"
        label="Gilt seit (optional)"
        error={visibleError(errors.validFrom)}
      >
        <Input
          id="fact-valid-from"
          type="date"
          className="w-fit"
          value={shownDay}
          aria-invalid={visibleError(errors.validFrom) !== null}
          onChange={(event) => {
            setTypedDay(event.target.value);
          }}
        />
      </Field>
      <Field id="fact-note" label="Notiz (optional)">
        <Input
          id="fact-note"
          value={note}
          onChange={(event) => {
            setTypedNote(event.target.value);
          }}
        />
      </Field>
      {addsDocument ? (
        <NewDocumentFields
          idPrefix="fact-document"
          heading="Dokument oder Link (optional)"
          hint="Die App speichert nur den Link."
          titleExample="z. B. Bescheid"
          error={triedSave ? newDocument.typed.error : null}
          {...newDocument.fields}
        />
      ) : (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="self-start"
          onClick={() => {
            setAddsDocument(true);
          }}
        >
          <Plus data-icon="inline-start" />
          Dokument oder Link
        </Button>
      )}
      <DialogFooter className="sm:justify-between">
        {fact ? (
          <Button type="button" variant="destructive" onClick={onRemove}>
            <Trash2 data-icon="inline-start" />
            Angabe löschen
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit">Speichern</Button>
      </DialogFooter>
    </form>
  );
}
