import {
  addUsage,
  aiMessage,
  AiUsageSummary,
  useAi,
  type AiUsage,
  type AskAi,
} from "@pocket-apps/core/ai";
import { errorText } from "@pocket-apps/core/error-text";
import { newId } from "@pocket-apps/core/new-id";
import {
  DropHint,
  ReceiptFileCard,
  receiptFileMessage,
  removeOldFile,
  storeReceiptFile,
  useFileDrop,
  type ReceiptFileTexts,
} from "@pocket-apps/core/receipt-file";
import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import { Button } from "@pocket-apps/ui/components/button";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  checkDraft,
  fieldId,
  knownSecurity,
  withSecurity,
  type Draft,
  type TextField,
} from "./draft.ts";
import { formatDay, KIND_LABELS } from "./format.ts";
import { aiAnswerSchema, draftFromAnswer, FILE_TEXT, INSTRUCTIONS } from "./order-ai.ts";
import { OrderFields } from "./order-fields.tsx";
import { duplicateOf, fileBaseName, saveOrder, securitiesOf, takenNames } from "./orders.ts";
import { useDataFile, type Order, type OrderFile } from "./schema.ts";

export type OrderFormPageProps = {
  /** The saved order, or `null` for a new one. */
  order: Order | null;
  /** A file that the user dropped or pasted on another page. The AI reads it at once. */
  initialFile: File | null;
  /** The AI starts to read `initialFile`: the app forgets it, so that it is read only once. */
  onInitialFileRead: () => void;
  /** The form. It comes from the browser history, so it stays over a reload. */
  draft: Draft;
  /** Only for tests: a fake for the requests to the AI. */
  ask: AskAi | undefined;
  onDraft: (draft: Draft) => void;
  onSaved: (order: Order) => void;
  onCancel: () => void;
};

const FILE_TEXTS: ReceiptFileTexts = {
  title: "Abrechnung",
  empty: (
    <>
      Das PDF deiner Bank oder ein Foto. Die KI liest die Abrechnung und trägt alles ein.
      {/* Only with a mouse: a phone has no drag and drop of files. */}
      <span className="hidden pointer-fine:inline">
        {" "}
        Du kannst die Datei auch auf die Seite ziehen oder mit Strg+V einfügen (Mac: ⌘V).
      </span>
    </>
  ),
  inputLabel: "Abrechnung-Datei",
  feature: "liest deine Abrechnungen",
  data: "die ganze Abrechnung, auch dein Name, deine Adresse und die Kontonummern darauf",
  reading: "Die KI liest die Abrechnung …",
  read: "Die KI hat die Abrechnung gelesen. Prüfe die Werte.",
  readAgainQuestion: "Die KI liest die Abrechnung noch einmal. Deine Änderungen gehen verloren.",
};

type Phase = "idle" | "reading" | "saving";

/**
 * The form of a new or a saved order. The user picks the statement of the bank, the AI fills the
 * form, and the user saves. Without the AI, the user types the values.
 */
export function OrderFormPage({
  order,
  initialFile,
  onInitialFileRead,
  draft,
  ask,
  onDraft,
  onSaved,
  onCancel,
}: OrderFormPageProps) {
  const { data, update, files } = useDataFile();
  const { state: ai, reload } = useAi(ask);
  // The picked file. It is not in the browser history: it is gone after a reload.
  const [file, setFile] = useState<File | null>(initialFile);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  // The field with the problem of the last save. It has a red frame until the user fixes it.
  const [problemField, setProblemField] = useState<TextField | null>(null);
  const [usage, setUsage] = useState<AiUsage | null>(null);
  const [readDone, setReadDone] = useState(false);
  const request = useRef<AbortController | null>(null);

  // A file from another page: the AI reads it once, as soon as its settings are loaded.
  const autoRead = useRef(initialFile !== null);
  const readInitialFile = useEffectEvent((askAi: AskAi, source: File) => {
    onInitialFileRead();
    void read(askAi, source, draft);
  });
  useEffect(() => {
    if (!autoRead.current || ai.status !== "ready" || !initialFile) return;
    autoRead.current = false;
    readInitialFile(ai.ask, initialFile);
  }, [ai, initialFile]);

  const dragging = useFileDrop(phase === "idle" ? pickFile : null);

  // Cancel a running request when the page closes.
  useEffect(() => {
    return () => {
      request.current?.abort();
    };
  }, []);

  const busy = phase !== "idle";
  const securities = securitiesOf(data);
  const savedFileName = order?.file?.originalName ?? null;
  // After a reload, the form still has the name of a picked file, but not the file.
  const lostName = file === null && draft.fileName !== savedFileName ? draft.fileName : null;
  const check = checkDraft(draft);
  // The problem of the last save, as long as the form still has it.
  const problem = check.kind === "error" && check.field === problemField ? check : null;
  const duplicate = check.kind === "ok" ? duplicateOf(data, check.fields, order?.id ?? null) : null;

  function pickFile(picked: File) {
    // This file replaces a file that waits for the setup of the AI.
    autoRead.current = false;
    setFile(picked);
    setReadDone(false);
    setError(null);
    const next = { ...draft, fileName: picked.name };
    onDraft(next);
    // The AI reads the file at once, if it is set up.
    if (ai.status === "ready") void read(ai.ask, picked, next);
  }

  /** The AI reads `source`, and its answer fills `base`: the form at the start of the request. */
  async function read(askAi: AskAi, source: File, base: Draft) {
    setError(null);
    setPhase("reading");
    const controller = new AbortController();
    request.current = controller;
    const message = await receiptFileMessage(source, FILE_TEXT);
    if (typeof message === "string") {
      setPhase("idle");
      setError(message);
      return;
    }
    const result = await askAi({
      instructions: INSTRUCTIONS,
      messages: [message],
      schema: aiAnswerSchema,
      signal: controller.signal,
    });
    setPhase("idle");
    if (result.kind === "canceled") return;
    if (result.kind !== "ok") {
      setError(aiMessage(result));
      return;
    }
    setUsage((current) => addUsage(current, result.usage));
    if (result.data.status === "no_order") {
      setError(result.data.message ?? "Die KI hat in der Datei keine Abrechnung gefunden.");
      return;
    }
    const next = draftFromAnswer(base, result.data);
    // The AI can write the name of the same security in another way each time.
    const known = knownSecurity(next, securities);
    onDraft(known ? withSecurity(next, known) : next);
    setReadDone(true);
  }

  async function save() {
    if (lostName !== null) {
      setError("Die Datei fehlt. Wähle sie noch einmal, oder geh ohne sie weiter.");
      return;
    }
    setError(null);
    if (check.kind === "error") {
      setProblemField(check.field);
      // The focus scrolls the page to the input. On a phone, the keyboard opens for it.
      document.getElementById(fieldId(check.field))?.focus();
      return;
    }
    const id = order?.id ?? newId();
    const oldFile = order?.file ?? null;
    let savedFile: OrderFile | null;
    setPhase("saving");
    try {
      savedFile = await storeReceiptFile({
        files,
        baseName: fileBaseName(check.fields),
        taken: takenNames(data, id),
        picked: file,
        old: oldFile,
      });
    } catch (writeError) {
      setError(`Die Datei wurde nicht gespeichert: ${errorText(writeError)}`);
      return;
    } finally {
      setPhase("idle");
    }
    // The bank writes the number of the depot into the name of its file. The data does not keep it.
    const renamed = savedFile && { ...savedFile, originalName: savedFile.name };
    const saved: Order = { id, file: renamed, ...check.fields };
    update((current) => saveOrder(current, saved));
    removeOldFile(files, oldFile, savedFile);
    onSaved(saved);
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4">
      <DropHint show={dragging} />
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label="Zurück" onClick={onCancel}>
          <ArrowLeft />
        </Button>
        <h2 className="text-xl font-semibold">{order ? "Order bearbeiten" : "Neue Order"}</h2>
      </div>

      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <ReceiptFileCard
          texts={FILE_TEXTS}
          file={file}
          savedName={order?.file ? order.file.originalName || order.file.name : null}
          lostName={lostName}
          ai={ai}
          status={phase === "reading" ? "reading" : readDone ? "read" : "idle"}
          disabled={busy}
          onPick={pickFile}
          onClear={() => {
            autoRead.current = false;
            setFile(null);
            setReadDone(false);
            onDraft({ ...draft, fileName: savedFileName });
          }}
          onForget={() => {
            setError(null);
            onDraft({ ...draft, fileName: savedFileName });
          }}
          onRead={(askAi, source) => void read(askAi, source, draft)}
          onAbort={() => {
            request.current?.abort();
          }}
          onSetupClose={reload}
        />

        <OrderFields
          draft={draft}
          securities={securities}
          disabled={busy}
          invalid={problem?.field ?? null}
          onDraft={onDraft}
        />

        {usage && <AiUsageSummary usage={usage} label="KI bisher" />}

        {duplicate && (
          <Alert>
            <AlertDescription>
              Diese Order gibt es wahrscheinlich schon: {KIND_LABELS[duplicate.kind]} vom{" "}
              {formatDay(duplicate.date)}, mit denselben Anteilen und demselben Betrag.
            </AlertDescription>
          </Alert>
        )}

        {(error ?? problem) && (
          <Alert variant="destructive">
            <AlertDescription>{error ?? problem?.message}</AlertDescription>
          </Alert>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" disabled={busy} onClick={onCancel}>
            Abbrechen
          </Button>
          <Button type="submit" disabled={busy}>
            {phase === "saving" && (
              <LoaderCircle data-icon="inline-start" className="animate-spin" />
            )}
            Speichern
          </Button>
        </div>
      </form>
    </main>
  );
}
