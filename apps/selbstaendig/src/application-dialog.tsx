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
import { FIRST_STEP_KINDS, type FirstStepKind } from "./applications.ts";
import type { DocumentInput } from "./documents.ts";
import { NewDocumentFields } from "./new-document-fields.tsx";
import type { Application, Partner } from "./schema.ts";
import { SENT_DOCUMENT_EXAMPLE, SENT_DOCUMENT_HINT } from "./sent-document-texts.ts";
import { useNewDocument } from "./use-new-document.ts";

/** What the dialog does. `today` is the day of the first step at the start. */
export type ApplicationDialogState =
  { kind: "closed" } | { kind: "new"; today: string } | { kind: "edit"; application: Application };

/** The platform that the user picked: none, one of the list, or a new one with its name. */
export type PlatformChoice =
  { kind: "none" } | { kind: "existing"; id: string } | { kind: "new"; title: string };

/** The first step of a new application. */
export type FirstStepInput = {
  kind: FirstStepKind;
  day: string;
  /** The document that the other side got, or `null`. */
  document: DocumentInput | null;
};

/** What the user typed in the dialog. */
export type ApplicationDialogResult = {
  title: string;
  company: string;
  platform: PlatformChoice;
  rate: string;
  note: string;
  /** `null` for an application that the user changed: it keeps its steps. */
  firstStep: FirstStepInput | null;
};

export type ApplicationDialogProps = {
  state: ApplicationDialogState;
  /** The platforms that the user can pick. */
  platforms: readonly Partner[];
  onSave: (result: ApplicationDialogResult) => void;
  /** Removes the application of the dialog. */
  onRemove: () => void;
  onClose: () => void;
};

/** The value of the select box for a platform that is not in the list yet. */
const NEW_PLATFORM = "new";

const FIRST_STEP_TEXTS: Record<FirstStepKind, string> = {
  applied: "Ich habe mich beworben",
  contacted: "Ich habe eine Anfrage erhalten",
};

/** Adds an application with its first step, or changes the fields of an application. */
export function ApplicationDialog({ state, onClose, ...props }: ApplicationDialogProps) {
  return (
    // The dialog has no trigger. Thus it calls onOpenChange only to close.
    <Dialog open={state.kind !== "closed"} onOpenChange={onClose}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        {state.kind !== "closed" && (
          <ApplicationForm
            key={state.kind === "edit" ? state.application.id : "new"}
            state={state}
            {...props}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

type ApplicationFormProps = Omit<ApplicationDialogProps, "state" | "onClose"> & {
  state: Exclude<ApplicationDialogState, { kind: "closed" }>;
};

function ApplicationForm({ state, platforms, onSave, onRemove }: ApplicationFormProps) {
  const application = state.kind === "edit" ? state.application : null;
  const [title, setTitle] = useState(application?.title ?? "");
  const [company, setCompany] = useState(application?.company ?? "");
  // An empty text in the select box: no platform. `NEW_PLATFORM`: the user types a new name.
  const [platformValue, setPlatformValue] = useState(application?.platformId ?? "");
  const [platformTitle, setPlatformTitle] = useState("");
  const [rate, setRate] = useState(application?.rate ?? "");
  const [note, setNote] = useState(application?.note ?? "");
  const [firstKind, setFirstKind] = useState<FirstStepKind>("applied");
  const [day, setDay] = useState(state.kind === "new" ? state.today : "");
  const newDocument = useNewDocument();
  // The errors show only after the first try to save.
  const [triedSave, setTriedSave] = useState(false);

  const isNew = application === null;
  const parsedDay = z.iso.date().safeParse(day);
  const errors = {
    title: title.trim() === "" ? "Gib einen Titel ein." : null,
    platformTitle:
      platformValue === NEW_PLATFORM && platformTitle.trim() === ""
        ? "Gib den Namen des Vermittlers ein."
        : null,
    day: isNew && !parsedDay.success ? "Wähle einen Tag." : null,
    document: isNew ? newDocument.typed.error : null,
  };
  const visibleError = (error: string | null) => (triedSave ? error : null);

  function platformChoice(): PlatformChoice {
    if (platformValue === "") return { kind: "none" };
    if (platformValue === NEW_PLATFORM) return { kind: "new", title: platformTitle.trim() };
    return { kind: "existing", id: platformValue };
  }

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTriedSave(true);
        if (Object.values(errors).some((error) => error !== null)) return;
        onSave({
          title: title.trim(),
          company: company.trim(),
          platform: platformChoice(),
          rate: rate.trim(),
          note: note.trim(),
          firstStep:
            isNew && parsedDay.success
              ? { kind: firstKind, day: parsedDay.data, document: newDocument.typed.document }
              : null,
        });
      }}
    >
      <DialogHeader>
        <DialogTitle>{isNew ? "Neue Bewerbung" : "Bewerbung bearbeiten"}</DialogTitle>
        <DialogDescription>
          Ein Projekt, für das du dich beworben hast oder für das dich jemand angefragt hat.
        </DialogDescription>
      </DialogHeader>
      <Field id="application-title" label="Titel" error={visibleError(errors.title)}>
        <Input
          id="application-title"
          value={title}
          placeholder="z. B. Data Engineer für eine Datenplattform"
          aria-invalid={visibleError(errors.title) !== null}
          onChange={(event) => {
            setTitle(event.target.value);
          }}
        />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="application-company" label="Firma (optional)">
          <Input
            id="application-company"
            value={company}
            placeholder="z. B. Muster AG"
            onChange={(event) => {
              setCompany(event.target.value);
            }}
          />
        </Field>
        <Field id="application-platform" label="Vermittler">
          <NativeSelect
            id="application-platform"
            className="w-full"
            value={platformValue}
            onChange={(event) => {
              setPlatformValue(event.target.value);
            }}
          >
            <NativeSelectOption value="">Direkt, ohne Vermittler</NativeSelectOption>
            {platforms.map((platform) => (
              <NativeSelectOption key={platform.id} value={platform.id}>
                {platform.title}
              </NativeSelectOption>
            ))}
            <NativeSelectOption value={NEW_PLATFORM}>Neuer Vermittler …</NativeSelectOption>
          </NativeSelect>
        </Field>
      </div>
      {platformValue === NEW_PLATFORM && (
        <>
          <Field
            id="application-platform-title"
            label="Name des neuen Vermittlers"
            error={visibleError(errors.platformTitle)}
          >
            <Input
              id="application-platform-title"
              value={platformTitle}
              aria-invalid={visibleError(errors.platformTitle) !== null}
              aria-describedby="application-platform-hint"
              onChange={(event) => {
                setPlatformTitle(event.target.value);
              }}
            />
          </Field>
          <p id="application-platform-hint" className="-mt-2 text-xs text-muted-foreground">
            Die App legt den Vermittler im Tab „Plattformen“ an. Dort trägst du später mehr ein.
          </p>
        </>
      )}
      <Field id="application-rate" label="Stundensatz (optional)">
        <Input
          id="application-rate"
          value={rate}
          placeholder="z. B. 95 € pro Stunde"
          onChange={(event) => {
            setRate(event.target.value);
          }}
        />
      </Field>
      <Field id="application-note" label="Notiz (optional)">
        <Textarea
          id="application-note"
          rows={3}
          value={note}
          placeholder="z. B. Laufzeit, Ort, Inhalt"
          onChange={(event) => {
            setNote(event.target.value);
          }}
        />
      </Field>
      {isNew && (
        <>
          <div className="grid grid-cols-1 gap-4 border-t pt-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            <Field id="application-first-step" label="Wie fing es an?">
              <NativeSelect
                id="application-first-step"
                className="w-full"
                value={firstKind}
                onChange={(event) => {
                  if (isOneOf(FIRST_STEP_KINDS, event.target.value)) {
                    setFirstKind(event.target.value);
                  }
                }}
              >
                {FIRST_STEP_KINDS.map((option) => (
                  <NativeSelectOption key={option} value={option}>
                    {FIRST_STEP_TEXTS[option]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field id="application-day" label="Tag" error={visibleError(errors.day)}>
              <Input
                id="application-day"
                type="date"
                value={day}
                aria-invalid={visibleError(errors.day) !== null}
                onChange={(event) => {
                  setDay(event.target.value);
                }}
              />
            </Field>
          </div>
          <NewDocumentFields
            idPrefix="application-document"
            heading="Gesendetes Dokument (optional)"
            hint={SENT_DOCUMENT_HINT}
            titleExample={SENT_DOCUMENT_EXAMPLE}
            error={triedSave ? errors.document : null}
            {...newDocument.fields}
          />
        </>
      )}
      <DialogFooter className="sm:justify-between">
        {isNew ? (
          <span />
        ) : (
          <Button type="button" variant="destructive" onClick={onRemove}>
            <Trash2 data-icon="inline-start" />
            Bewerbung löschen
          </Button>
        )}
        <Button type="submit">Speichern</Button>
      </DialogFooter>
    </form>
  );
}
