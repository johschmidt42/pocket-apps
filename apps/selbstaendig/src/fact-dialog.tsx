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
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { FactValue } from "./fact-value.tsx";
import { earlierRangeText, type FactInput } from "./facts.ts";
import type { Fact } from "./schema.ts";
import { formatDay, toLink } from "./values.ts";

/** What the dialog does. */
export type FactDialogState =
  | { kind: "closed" }
  | { kind: "new"; groupId: string; groupTitle: string }
  | { kind: "edit"; fact: Fact };

export type FactDialogProps = {
  state: FactDialogState;
  /** Today as an ISO day: the first day of a new value after a change. */
  today: string;
  /** `keepOldValue`: the old value goes into the list of earlier values. */
  onSave: (input: FactInput, keepOldValue: boolean) => void;
  /** Removes the fact of the dialog. */
  onRemove: () => void;
  onRemoveEarlier: (earlierId: string) => void;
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

function FactForm({ fact, groupTitle, today, onSave, onRemove, onRemoveEarlier }: FactFormProps) {
  const [label, setLabel] = useState(fact?.label ?? "");
  const [value, setValue] = useState(fact?.value ?? "");
  // The day that the user typed. `null`: the user did not change the day field.
  const [typedDay, setTypedDay] = useState<string | null>(null);
  const [link, setLink] = useState(fact?.link ?? "");
  const [note, setNote] = useState(fact?.note ?? "");
  const [keepOldValue, setKeepOldValue] = useState(false);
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
  const linkAddress = toLink(link);
  const errors = {
    label: label.trim() === "" ? "Gib eine Bezeichnung ein." : null,
    validFrom:
      keep && validFrom !== null && oldDay !== null && validFrom < oldDay
        ? `Der alte Wert gilt seit ${formatDay(oldDay)}. Wähle diesen Tag oder einen späteren.`
        : null,
    link:
      link.trim() === "" || linkAddress !== null
        ? null
        : "Gib eine Web-Adresse ein, zum Beispiel https://example.com, oder lass das Feld leer.",
  };
  const visibleError = (error: string | null) => (triedSave ? error : null);

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTriedSave(true);
        if (errors.label !== null || errors.validFrom !== null || errors.link !== null) return;
        onSave(
          {
            label: label.trim(),
            value: value.trim(),
            validFrom,
            link: linkAddress ?? "",
            note: note.trim(),
          },
          keep,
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
              Alten Wert im Verlauf behalten
            </Label>
            <p className="text-xs text-muted-foreground">
              Für eine echte Änderung, zum Beispiel nach einem Umzug. Für einen Tippfehler bleibt
              das Feld leer.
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
      <Field id="fact-link" label="Link (optional)" error={visibleError(errors.link)}>
        <Input
          id="fact-link"
          inputMode="url"
          value={link}
          placeholder="https://… (wo dieser Wert steht)"
          aria-invalid={visibleError(errors.link) !== null}
          onChange={(event) => {
            setLink(event.target.value);
          }}
        />
      </Field>
      <Field id="fact-note" label="Notiz (optional)">
        <Input
          id="fact-note"
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
          }}
        />
      </Field>
      {fact && fact.earlier.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Verlauf</h3>
          <ul aria-label="Frühere Werte" className="flex flex-col divide-y rounded-lg border px-3">
            {fact.earlier.map((earlier, index) => (
              <li key={earlier.id} className="flex items-start gap-2 py-2">
                <div className="flex min-w-0 flex-1 flex-col text-sm wrap-anywhere">
                  <span className="text-xs text-muted-foreground">
                    {earlierRangeText(fact, index)}
                  </span>
                  <FactValue value={earlier.value} />
                </div>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Früheren Wert ${earlier.value} löschen`}
                  onClick={() => {
                    onRemoveEarlier(earlier.id);
                  }}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        </div>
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
