import {
  addUsage,
  aiMessage,
  AiUsageSummary,
  useAi,
  type AiUsage,
  type AskAi,
} from "@pocket-apps/core/ai";
import { errorText } from "@pocket-apps/core/error-text";
import { EuroInput } from "@pocket-apps/core/euro";
import { newId } from "@pocket-apps/core/new-id";
import {
  DropHint,
  ReceiptFileCard,
  receiptFileMessage,
  removeOldFile,
  slugWords,
  storeReceiptFile,
  useFileDrop,
  type ReceiptFileTexts,
} from "@pocket-apps/core/receipt-file";
import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import { Button } from "@pocket-apps/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@pocket-apps/ui/components/card";
import { Input } from "@pocket-apps/ui/components/input";
import { Label } from "@pocket-apps/ui/components/label";
import { ArrowLeft, LoaderCircle, Plus } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import {
  ADD_LINE_ID,
  checkDraft,
  DATE_ID,
  emptyLine,
  STORE_ID,
  TOTAL_ID,
  type Draft,
} from "./draft.ts";
import { formatDay } from "./format.ts";
import { LineRow } from "./line-row.tsx";
import { aiAnswerSchema, draftFromAnswer, FILE_TEXT, READ_INSTRUCTIONS } from "./purchase-ai.ts";
import { duplicateOf, photosGone, photosOf, savePurchase, takenNames } from "./purchases.ts";
import { useDataFile, type Purchase, type PurchaseFile } from "./schema.ts";
import { SumCheck } from "./sum-check.tsx";

export type PurchaseFormPageProps = {
  /** The saved purchase, or `null` for a new one. */
  purchase: Purchase | null;
  /** A file that the user dropped or pasted on another page. The AI reads it at once. */
  initialFile: File | null;
  /** The AI starts to read `initialFile`: the app forgets it, so that it is read only once. */
  onInitialFileRead: () => void;
  /** The form. It comes from the browser history, so it stays over a reload. */
  draft: Draft;
  /** Only for tests: a fake for the requests to the AI. */
  ask: AskAi | undefined;
  onDraft: (draft: Draft) => void;
  onSaved: (purchase: Purchase) => void;
  onCancel: () => void;
};

const FILE_TEXTS: ReceiptFileTexts = {
  title: "Kassenbon",
  empty: (
    <>
      Ein Foto, ein Bildschirmfoto oder ein PDF. Die KI liest den Bon und trägt alles ein.
      {/* Only with a mouse: a phone has no drag and drop of files. */}
      <span className="hidden pointer-fine:inline">
        {" "}
        Du kannst die Datei auch auf die Seite ziehen oder mit Strg+V einfügen (Mac: ⌘V).
      </span>
    </>
  ),
  inputLabel: "Bon-Datei",
  feature: "liest deine Kassenbons",
  data: "der Kassenbon",
  reading: "Die KI liest den Kassenbon …",
  read: "Die KI hat den Kassenbon gelesen.",
  readAgainQuestion:
    "Die KI liest den Kassenbon noch einmal. Deine Änderungen an den Positionen gehen verloren.",
};

type Phase = "idle" | "reading" | "saving";

/**
 * The form of a new or a saved purchase. The user picks a photo or a PDF file, the AI fills the
 * form, and the user saves. Without the AI, the user types the items.
 */
export function PurchaseFormPage({
  purchase,
  initialFile,
  onInitialFileRead,
  draft,
  ask,
  onDraft,
  onSaved,
  onCancel,
}: PurchaseFormPageProps) {
  const { data, update, files } = useDataFile();
  const { state: ai, reload } = useAi(ask);
  // The picked file. It is not in the browser history: it is gone after a reload.
  const [file, setFile] = useState<File | null>(initialFile);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  // The input with the problem of the last save. It has a red frame until the user fixes it.
  const [problemId, setProblemId] = useState<string | null>(null);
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
  const savedName = purchase?.file ? purchase.file.originalName || purchase.file.name : null;
  const savedFileName = purchase?.file?.originalName ?? null;
  // After a reload, the form still has the name of a picked file, but not the file.
  const lostName = file === null && draft.fileName !== savedFileName ? draft.fileName : null;
  /** The photo of a line in the saved purchase. Only the page of the purchase changes photos. */
  const photoOf = (lineId: string) =>
    purchase?.items.find((item) => item.id === lineId)?.photo ?? null;
  const check = checkDraft(draft, photoOf);
  // The problem of the last save, as long as the form still has it.
  const problem = check.kind === "error" && check.fieldId === problemId ? check : null;
  const duplicate =
    check.kind === "ok" ? duplicateOf(data, check.fields, purchase?.id ?? null) : null;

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
      instructions: READ_INSTRUCTIONS,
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
    if (result.data.status === "no_receipt") {
      setError(result.data.message ?? "Die KI hat in der Datei keinen Kassenbon gefunden.");
      return;
    }
    onDraft(draftFromAnswer(base, result.data));
    setReadDone(true);
  }

  async function save() {
    if (lostName !== null) {
      setError("Die Datei fehlt. Wähle sie noch einmal, oder geh ohne sie weiter.");
      return;
    }
    setError(null);
    if (check.kind === "error") {
      setProblemId(check.fieldId);
      // The focus scrolls the page to the input. On a phone, the keyboard opens for it.
      document.getElementById(check.fieldId)?.focus();
      return;
    }
    // The user removed a line, or the AI read another text: then the photo of the old line goes.
    const lost = purchase ? photosGone(purchase, check.fields) : [];
    const question =
      lost.length === 1
        ? "Eine Position mit Foto ist nicht mehr da. Speichern und das Foto löschen?"
        : `${String(lost.length)} Positionen mit Foto sind nicht mehr da. Speichern und die Fotos löschen?`;
    if (lost.length > 0 && !window.confirm(question)) return;
    const id = purchase?.id ?? newId();
    const oldFile = purchase?.file ?? null;
    let savedFile: PurchaseFile | null;
    setPhase("saving");
    try {
      savedFile = await storeReceiptFile({
        files,
        baseName: [check.fields.date, ...slugWords(check.fields.store)].join("-"),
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
    const saved: Purchase = { id, file: savedFile, ...check.fields };
    update((current) => savePurchase(current, saved));
    removeOldFile(files, oldFile, savedFile);
    // A failed delete only leaves a file behind.
    for (const name of lost) files?.remove(name).catch(() => undefined);
    onSaved(saved);
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4">
      <DropHint show={dragging} />
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label="Zurück" onClick={onCancel}>
          <ArrowLeft />
        </Button>
        <h2 className="text-xl font-semibold">
          {purchase ? "Einkauf bearbeiten" : "Neuer Einkauf"}
        </h2>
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
          texts={
            purchase && photosOf(purchase).length > 0
              ? {
                  ...FILE_TEXTS,
                  readAgainQuestion: `${FILE_TEXTS.readAgainQuestion} Ein Foto bleibt nur an einer Position mit gleichem Text.`,
                }
              : FILE_TEXTS
          }
          file={file}
          savedName={savedName}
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

        <Card>
          <CardHeader>
            <CardTitle>
              <h3>Angaben</h3>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Laden" id={STORE_ID}>
              <Input
                id={STORE_ID}
                aria-invalid={problem?.fieldId === STORE_ID}
                value={draft.store}
                placeholder="z. B. Edeka"
                disabled={busy}
                onChange={(event) => {
                  onDraft({ ...draft, store: event.target.value });
                }}
              />
            </Field>
            <Field label="Filiale (optional)" id="purchase-branch">
              <Input
                id="purchase-branch"
                value={draft.branch}
                disabled={busy}
                onChange={(event) => {
                  onDraft({ ...draft, branch: event.target.value });
                }}
              />
            </Field>
            <div className="grid grid-cols-1 gap-3 min-[24rem]:grid-cols-2">
              <Field label="Datum" id={DATE_ID}>
                <Input
                  id={DATE_ID}
                  aria-invalid={problem?.fieldId === DATE_ID}
                  type="date"
                  value={draft.date}
                  disabled={busy}
                  onChange={(event) => {
                    onDraft({ ...draft, date: event.target.value });
                  }}
                />
              </Field>
              <Field label="Uhrzeit (optional)" id="purchase-time">
                <Input
                  id="purchase-time"
                  type="time"
                  value={draft.time}
                  disabled={busy}
                  onChange={(event) => {
                    onDraft({ ...draft, time: event.target.value });
                  }}
                />
              </Field>
            </div>
            <Field label="Bezahlt laut Bon (optional)" id={TOTAL_ID}>
              <EuroInput
                id={TOTAL_ID}
                aria-invalid={problem?.fieldId === TOTAL_ID}
                value={draft.total}
                placeholder="0,00"
                disabled={busy}
                onChange={(event) => {
                  onDraft({ ...draft, total: event.target.value });
                }}
              />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <h3>Positionen</h3>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {draft.lines.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Noch keine Positionen. Die KI trägt sie ein, oder du fügst sie von Hand hinzu.
              </p>
            ) : (
              <ul aria-label="Positionen" className="flex flex-col gap-2">
                {draft.lines.map((line, index) => (
                  <LineRow
                    key={line.id}
                    line={line}
                    number={index + 1}
                    disabled={busy}
                    invalidId={problem?.fieldId ?? null}
                    onChange={(changed) => {
                      onDraft({
                        ...draft,
                        lines: draft.lines.map((item) => (item.id === changed.id ? changed : item)),
                      });
                    }}
                    onRemove={() => {
                      onDraft({
                        ...draft,
                        lines: draft.lines.filter((item) => item.id !== line.id),
                      });
                    }}
                  />
                ))}
              </ul>
            )}
            <div className="flex flex-wrap items-start justify-between gap-2">
              <Button
                id={ADD_LINE_ID}
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => {
                  onDraft({ ...draft, lines: [...draft.lines, emptyLine()] });
                }}
              >
                <Plus data-icon="inline-start" />
                Position hinzufügen
              </Button>
              {draft.lines.length > 0 && <SumCheck draft={draft} />}
            </div>
          </CardContent>
        </Card>

        {usage && <AiUsageSummary usage={usage} label="KI bisher" />}

        {duplicate && (
          <Alert>
            <AlertDescription>
              Diesen Einkauf gibt es wahrscheinlich schon: {duplicate.store},{" "}
              {formatDay(duplicate.date)}, mit demselben Betrag.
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

/** A label above an input. */
function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
