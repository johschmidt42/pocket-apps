import { isOneOf } from "@pocket-apps/core/one-of";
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
import { NativeSelect, NativeSelectOption } from "@pocket-apps/ui/components/native-select";
import { Textarea } from "@pocket-apps/ui/components/textarea";
import { Field } from "@pocket-apps/ui/field";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { STEP_LABELS, type StepInput } from "./applications.ts";
import type { DocumentInput } from "./documents.ts";
import { NewDocumentFields } from "./new-document-fields.tsx";
import { STEP_KINDS, type ApplicationStep, type StepKind } from "./schema.ts";
import { SENT_DOCUMENT_EXAMPLE, SENT_DOCUMENT_HINT } from "./sent-document-texts.ts";
import { useNewDocument } from "./use-new-document.ts";

/** What the dialog does. */
export type StepDialogState =
  | { kind: "closed" }
  /** A new step. `suggested` is the kind at the start, `today` the day at the start. */
  | { kind: "new"; applicationTitle: string; suggested: StepKind; today: string }
  /** `canRemove` is false for the only step of an application. */
  | { kind: "edit"; applicationTitle: string; step: ApplicationStep; canRemove: boolean };

export type StepDialogProps = {
  state: StepDialogState;
  /**
   * `document` is the document that the user typed, or `null`. A new step starts with it. A
   * changed step keeps its documents and gets it as one more.
   */
  onSave: (input: StepInput, document: DocumentInput | null) => void;
  /** Removes the step of the dialog. */
  onRemove: () => void;
  onClose: () => void;
};

/** Adds a step to an application, or changes or removes a step. */
export function StepDialog({ state, onClose, ...props }: StepDialogProps) {
  return (
    // The dialog has no trigger. Thus it calls onOpenChange only to close.
    <Dialog open={state.kind !== "closed"} onOpenChange={onClose}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        {state.kind !== "closed" && (
          <StepForm key={state.kind === "edit" ? state.step.id : "new"} state={state} {...props} />
        )}
      </DialogContent>
    </Dialog>
  );
}

type StepFormProps = Omit<StepDialogProps, "state" | "onClose"> & {
  state: Exclude<StepDialogState, { kind: "closed" }>;
};

function StepForm({ state, onSave, onRemove }: StepFormProps) {
  const step = state.kind === "edit" ? state.step : null;
  const [kind, setKind] = useState<StepKind>(
    state.kind === "edit" ? state.step.kind : state.suggested,
  );
  const [day, setDay] = useState(state.kind === "edit" ? state.step.day : state.today);
  const [note, setNote] = useState(step?.note ?? "");
  const newDocument = useNewDocument();
  // The errors show only after the first try to save.
  const [triedSave, setTriedSave] = useState(false);

  const parsedDay = z.iso.date().safeParse(day);
  const dayError = parsedDay.success ? null : "Wähle einen Tag.";

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTriedSave(true);
        if (!parsedDay.success || newDocument.typed.error !== null) return;
        onSave({ kind, day: parsedDay.data, note: note.trim() }, newDocument.typed.document);
      }}
    >
      <DialogHeader>
        <DialogTitle>{step ? "Schritt bearbeiten" : "Neuer Schritt"}</DialogTitle>
        <DialogDescription>
          Ein Schritt der Bewerbung „{state.applicationTitle}“. Der neueste Schritt ist ihr Stand.
        </DialogDescription>
      </DialogHeader>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        <Field id="step-kind" label="Was ist passiert?">
          <NativeSelect
            id="step-kind"
            className="w-full"
            value={kind}
            onChange={(event) => {
              if (isOneOf(STEP_KINDS, event.target.value)) setKind(event.target.value);
            }}
          >
            {STEP_KINDS.map((option) => (
              <NativeSelectOption key={option} value={option}>
                {STEP_LABELS[option]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field id="step-day" label="Tag" error={triedSave ? dayError : null}>
          <Input
            id="step-day"
            type="date"
            value={day}
            aria-invalid={triedSave && dayError !== null}
            aria-describedby="step-day-hint"
            onChange={(event) => {
              setDay(event.target.value);
            }}
          />
        </Field>
      </div>
      <p id="step-day-hint" className="-mt-2 text-xs text-muted-foreground">
        Ein geplantes Gespräch kann in der Zukunft liegen.
      </p>
      <Field id="step-note" label="Notiz (optional)">
        <Textarea
          id="step-note"
          rows={2}
          value={note}
          placeholder="z. B. mit wem, was als Nächstes kommt"
          onChange={(event) => {
            setNote(event.target.value);
          }}
        />
      </Field>
      <NewDocumentFields
        idPrefix="step-document"
        heading={step ? "Weiteres Dokument (optional)" : "Gesendetes Dokument (optional)"}
        hint={
          step
            ? "Ein Dokument, das der Empfänger bei diesem Schritt auch bekommen hat. Die App speichert nur den Link."
            : SENT_DOCUMENT_HINT
        }
        titleExample={SENT_DOCUMENT_EXAMPLE}
        error={triedSave ? newDocument.typed.error : null}
        {...newDocument.fields}
      />
      <DialogFooter className="sm:justify-between">
        {state.kind === "edit" && state.canRemove ? (
          <Button type="button" variant="destructive" onClick={onRemove}>
            <Trash2 data-icon="inline-start" />
            Schritt löschen
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit">Speichern</Button>
      </DialogFooter>
    </form>
  );
}
