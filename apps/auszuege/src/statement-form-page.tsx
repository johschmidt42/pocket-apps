import {
  addUsage,
  aiMessage,
  AiUsageSummary,
  useAi,
  type AiUsage,
  type AskAi,
} from "@pocket-apps/core/ai";
import { errorText } from "@pocket-apps/core/error-text";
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
import { flushSync } from "react-dom";
import { fieldId, type Draft, type DraftProblem } from "./draft.ts";
import { itemsOf } from "./save-draft.ts";
import { useDataFile, type Statement, type StatementFile } from "./schema.ts";
import { aiAnswerSchema, draftFromAnswer, FILE_TEXT, INSTRUCTIONS } from "./statement-ai.ts";
import { StatementFields } from "./statement-fields.tsx";
import { duplicateOf, fileBaseName, saveStatements, takenNames } from "./statements.ts";

export type StatementFormPageProps = {
  /** The saved statement, or `null` for new ones. */
  saved: Statement | null;
  /** A file that the user dropped or pasted on another page. The AI reads it at once. */
  initialFile: File | null;
  /** The AI starts to read `initialFile`: the app forgets it, so that it is read only once. */
  onInitialFileRead: () => void;
  /** The form. It comes from the browser history, so it stays over a reload. */
  draft: Draft;
  /** Only for tests: a fake for the requests to the AI. */
  ask: AskAi | undefined;
  onDraft: (draft: Draft) => void;
  /** Gets the first statement of the form. */
  onSaved: (statement: Statement) => void;
  onCancel: () => void;
};

const FILE_TEXTS: ReceiptFileTexts = {
  title: "Auszug",
  empty: (
    <>
      Das PDF deiner Bank oder ein Foto. Die KI liest den Auszug und trägt alles ein.
      {/* Only with a mouse: a phone has no drag and drop of files. */}
      <span className="hidden pointer-fine:inline">
        {" "}
        Du kannst die Datei auch auf die Seite ziehen oder mit Strg+V einfügen (Mac: ⌘V).
      </span>
    </>
  ),
  inputLabel: "Auszug-Datei",
  feature: "liest deine Auszüge",
  data: "der ganze Auszug, auch dein Name, deine Adresse, die Kontonummern und alle Buchungen darauf",
  reading: "Die KI liest den Auszug …",
  read: "Die KI hat den Auszug gelesen. Prüfe die Werte.",
  readAgainQuestion: "Die KI liest den Auszug noch einmal. Deine Änderungen gehen verloren.",
};

type Phase = "idle" | "reading" | "saving";

/**
 * The form of new statements or of a saved one. The user picks the file of the bank, the AI fills
 * the form, and the user saves. One file can have the statements of several accounts: they share it.
 */
export function StatementFormPage({
  saved,
  initialFile,
  onInitialFileRead,
  draft,
  ask,
  onDraft,
  onSaved,
  onCancel,
}: StatementFormPageProps) {
  const { data, update, files } = useDataFile();
  const { state: ai, reload } = useAi(ask);
  // The picked file. It is not in the browser history: it is gone after a reload.
  const [file, setFile] = useState<File | null>(initialFile);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  // The problem of the last save. Its input has a red frame until the user fixes it.
  const [lastProblem, setLastProblem] = useState<DraftProblem | null>(null);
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
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
      request.current?.abort();
    };
  }, []);

  const busy = phase !== "idle";
  const savedFileName = saved?.file?.originalName ?? null;
  // After a reload, the form still has the name of a picked file, but not the file.
  const lostName = file === null && draft.fileName !== savedFileName ? draft.fileName : null;
  const items = itemsOf(data, draft);
  // The problem of the last save, as long as the form still has it.
  const problem =
    items.kind === "error" &&
    lastProblem?.field === items.field &&
    lastProblem.statementId === items.statementId &&
    lastProblem.rowKey === items.rowKey
      ? items
      : null;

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
    if (result.data.status === "no_statement") {
      setError(result.data.message ?? "Die KI hat in der Datei keinen Auszug gefunden.");
      return;
    }
    const next = draftFromAnswer(base, result.data, data, saved);
    if (!next) {
      setError("In der Datei ist kein Auszug von diesem Konto.");
      return;
    }
    onDraft(next);
    setReadDone(true);
  }

  async function save() {
    if (lostName !== null) {
      setError("Die Datei fehlt. Wähle sie noch einmal, oder geh ohne sie weiter.");
      return;
    }
    setError(null);
    if (items.kind === "error") {
      // The row with the problem opens first: its input must be there for the focus.
      flushSync(() => {
        setLastProblem(items);
      });
      // The focus scrolls the page to the input. On a phone, the keyboard opens for it.
      document.getElementById(fieldId(items.rowKey ?? items.statementId, items.field))?.focus();
      return;
    }
    const [first] = items.statements;
    const account = [...data.accounts, ...items.accounts].find(({ id }) => id === first?.accountId);
    if (!first || !account) return;
    const oldFile = saved?.file ?? null;
    // Another account can have its statement in the same file: this file stays as it is.
    const shared = data.statements.some(
      ({ id, file: other }) => id !== saved?.id && other !== null && other.name === oldFile?.name,
    );
    let savedFile: StatementFile | null;
    setPhase("saving");
    try {
      savedFile =
        shared && !file
          ? oldFile
          : await storeReceiptFile({
              files,
              baseName: fileBaseName(account, first.to),
              taken: takenNames(data, saved?.id ?? null),
              picked: file,
              old: oldFile,
            });
    } catch (writeError) {
      setError(`Die Datei wurde nicht gespeichert: ${errorText(writeError)}`);
      return;
    } finally {
      setPhase("idle");
    }
    // The bank writes the number of the account into the name of its file. The data does not keep it.
    const stored = savedFile && { ...savedFile, originalName: savedFile.name };
    const withFile = items.statements.map((item) => ({ ...item, file: stored }));
    update((current) => saveStatements(current, items.accounts, withFile));
    if (!shared) removeOldFile(files, oldFile, savedFile);
    // The user can leave the page while the file goes to the cloud. Then the app stays where it is.
    if (open.current) onSaved({ ...first, file: stored });
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4">
      <DropHint show={dragging} />
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label="Zurück" onClick={onCancel}>
          <ArrowLeft />
        </Button>
        <h2 className="text-xl font-semibold">{saved ? "Auszug bearbeiten" : "Neuer Auszug"}</h2>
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
          savedName={saved?.file ? saved.file.originalName || saved.file.name : null}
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

        {draft.statements.map((statement, index) => (
          <StatementFields
            key={statement.id}
            draft={statement}
            title={
              draft.statements.length === 1
                ? "Angaben"
                : `Auszug ${String(index + 1)} von ${String(draft.statements.length)}`
            }
            accounts={data.accounts}
            disabled={busy}
            problem={problem?.statementId === statement.id ? problem : null}
            duplicate={duplicateOf(data, statement, statement.id)}
            onDraft={(changed) => {
              onDraft({
                ...draft,
                statements: draft.statements.map((item) =>
                  item.id === changed.id ? changed : item,
                ),
              });
            }}
            onRemove={
              draft.statements.length === 1
                ? null
                : () => {
                    onDraft({
                      ...draft,
                      statements: draft.statements.filter(({ id }) => id !== statement.id),
                    });
                  }
            }
          />
        ))}

        {usage && <AiUsageSummary usage={usage} label="KI bisher" />}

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
