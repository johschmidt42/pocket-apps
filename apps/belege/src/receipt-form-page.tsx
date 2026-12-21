import {
  addUsage,
  AiDataNotice,
  aiMessage,
  AiSetupNotice,
  AiUsageSummary,
  imageForAi,
  imageMessage,
  pdfForAi,
  pdfMessage,
  useAi,
  type AiMessage,
  type AiUsage,
  type AskAi,
} from "@pocket-apps/core/ai";
import { CameraButton } from "@pocket-apps/core/camera-button";
import { errorText } from "@pocket-apps/core/error-text";
import { FileButton } from "@pocket-apps/core/file-button";
import { newId } from "@pocket-apps/core/new-id";
import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import { Button } from "@pocket-apps/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@pocket-apps/ui/components/card";
import { Input } from "@pocket-apps/ui/components/input";
import { Label } from "@pocket-apps/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@pocket-apps/ui/components/native-select";
import { Textarea } from "@pocket-apps/ui/components/textarea";
import {
  ArrowLeft,
  Camera,
  CircleCheck,
  FileText,
  LoaderCircle,
  Paperclip,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import {
  checkDraft,
  checkedSum,
  linePartId,
  moveDraft,
  sameField,
  type Draft,
  type DraftField,
  type DraftLine,
  type LinePart,
} from "./draft.ts";
import { LineRow } from "./line-row.tsx";
import { formatEuro } from "./money.ts";
import { DropHint } from "./drop-hint.tsx";
import { EuroInput } from "./euro-input.tsx";
import { useFileDrop } from "./file-drop.ts";
import { fileNameFor, newReceiptFile, takenNames } from "./file-names.ts";
import {
  aiAnswerSchema,
  buildInstructions,
  buildTitleInstructions,
  canSuggestTitle,
  draftFromAnswer,
  FILE_TEXT,
  titleAnswerSchema,
  titleRequest,
} from "./receipt-ai.ts";
import { linePhoto, photosGone, photosOf, saveReceipt } from "./receipts.ts";
import { useDataFile, type Receipt, type ReceiptFile } from "./schema.ts";

export type ReceiptFormPageProps = {
  /** The saved receipt, or `null` for a new one. */
  receipt: Receipt | null;
  /** A file that the user dropped or pasted on another page. The AI reads it at once. */
  initialFile: File | null;
  /** The AI starts to read `initialFile`: the app forgets it, so that it is read only once. */
  onInitialFileRead: () => void;
  /** The form. It comes from the browser history, so it stays over a reload. */
  draft: Draft;
  /** Only for tests: a fake for the requests to the AI. */
  ask: AskAi | undefined;
  onDraft: (draft: Draft) => void;
  onSaved: (receipt: Receipt) => void;
  onCancel: () => void;
};

/** What runs: the AI reads the file, the AI gives a title, or the file goes to the folder. */
type Phase = { kind: "idle" } | { kind: "reading" } | { kind: "naming" } | { kind: "saving" };

/** The size of a file for the screen: "240 KB" or "3,4 MB". */
function fileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${String(Math.max(1, Math.round(bytes / 1024)))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

/** The message to the AI with the file, or the problem with the file as a German sentence. */
async function fileMessage(file: File): Promise<AiMessage | string> {
  if (file.type === "application/pdf") {
    const check = await pdfForAi(file);
    if (check.kind !== "ok") return pdfMessage(check);
    return { role: "user", text: FILE_TEXT, pdfs: [check.pdf] };
  }
  if (file.type.startsWith("image/")) {
    const check = await imageForAi(file);
    if (check.kind !== "ok") return imageMessage(check);
    return { role: "user", text: FILE_TEXT, images: [check.image] };
  }
  return "Die KI liest nur Fotos und PDF-Dateien.";
}

const ADD_LINE_ID = "receipt-add-line";

/** The id of the input of a field: the form focuses it after a failed save. */
function fieldId(field: DraftField, draft: Draft): string {
  switch (field.kind) {
    case "group":
      return "receipt-group";
    case "date":
      return "receipt-date";
    case "title":
      return "receipt-title";
    case "total":
      return "receipt-total";
    case "lines": {
      const first = draft.lines[0];
      return first ? linePartId(first.id, "check") : ADD_LINE_ID;
    }
    case "text":
    case "amount":
    case "category":
      return linePartId(field.lineId, field.kind);
  }
}

/** The part of a line with the problem `field`, or `null`. */
function linePart(field: DraftField | undefined, lineId: string): LinePart | null {
  if (!field) return null;
  switch (field.kind) {
    case "group":
    case "date":
    case "title":
    case "total":
      return null;
    case "lines":
      return "check";
    case "text":
    case "amount":
    case "category":
      return field.lineId === lineId ? field.kind : null;
  }
}

/**
 * The form of a new or a saved receipt. The user picks a photo or a PDF file, lets the AI read
 * it, checks the lines that count and saves. Without the AI, the user types the lines.
 */
export function ReceiptFormPage({
  receipt,
  initialFile,
  onInitialFileRead,
  draft,
  ask,
  onDraft,
  onSaved,
  onCancel,
}: ReceiptFormPageProps) {
  const { data, update, files } = useDataFile();
  const { state: ai, reload } = useAi(ask);
  // The picked file. It is not in the browser history: it is gone after a reload.
  const [file, setFile] = useState<File | null>(initialFile);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [error, setError] = useState<string | null>(null);
  // The field with the problem of the last save. It has a red frame until the user fixes it.
  const [problem, setProblem] = useState<DraftField | null>(null);
  const [usage, setUsage] = useState<AiUsage | null>(null);
  // True after the AI read the picked file. Then a new read is a quiet button with a question.
  const [readDone, setReadDone] = useState(false);
  const request = useRef<AbortController | null>(null);
  const group = data.groups.find((item) => item.id === draft.groupId) ?? data.groups[0];

  // A file from the main page: the AI reads it once, as soon as its settings are loaded.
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

  // A file that the user drops onto the form or pastes replaces the picked file.
  const dragging = useFileDrop(
    phase.kind === "idle"
      ? (dropped) => {
          pickFile(dropped);
        }
      : null,
  );

  // Cancel a running request when the page closes.
  useEffect(() => {
    return () => {
      request.current?.abort();
    };
  }, []);

  if (!group) return null;
  const busy = phase.kind !== "idle";
  /** The photo of a line in the saved receipt. Only the page of the receipt changes photos. */
  const photoOf = (lineId: string) => (receipt ? linePhoto(receipt, lineId) : null);
  const lostFile = file === null && receipt === null && draft.fileName !== null;

  function changeLine(changed: DraftLine) {
    onDraft({
      ...draft,
      lines: draft.lines.map((line) => (line.id === changed.id ? changed : line)),
    });
  }

  function pickFile(picked: File) {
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
    if (!group) return;
    setError(null);
    const message = await fileMessage(source);
    if (typeof message === "string") {
      setError(message);
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setPhase({ kind: "reading" });
    const result = await askAi({
      instructions: buildInstructions(group),
      messages: [message],
      schema: aiAnswerSchema,
      signal: controller.signal,
    });
    setPhase({ kind: "idle" });
    if (result.kind === "canceled") return;
    if (result.kind !== "ok") {
      setError(aiMessage(result));
      return;
    }
    setUsage((current) => addUsage(current, result.usage));
    if (result.data.status === "no_receipt") {
      setError(result.data.message ?? "Die KI hat in der Datei keinen Beleg gefunden.");
      return;
    }
    onDraft(draftFromAnswer(base, result.data, group));
    setReadDone(true);
  }

  /** The AI gives a title for the checked lines. Only their texts and the vendor go to it. */
  async function suggestTitle(askAi: AskAi) {
    if (!group) return;
    setError(null);
    const controller = new AbortController();
    request.current = controller;
    setPhase({ kind: "naming" });
    const result = await askAi({
      instructions: buildTitleInstructions(group),
      messages: [{ role: "user", text: titleRequest(draft) }],
      schema: titleAnswerSchema,
      signal: controller.signal,
    });
    setPhase({ kind: "idle" });
    if (result.kind === "canceled") return;
    if (result.kind !== "ok") {
      setError(aiMessage(result));
      return;
    }
    setUsage((current) => addUsage(current, result.usage));
    const title = result.data.title.trim();
    if (title !== "") onDraft({ ...draft, title });
  }

  /**
   * Writes the file of the receipt with its name of day, vendor and title: the picked file, or
   * the saved file under a new name. Gives the file for the data, or `undefined` if the picked
   * file could not be written (the page then shows the message). A failed rename keeps the old
   * name: the name is only for the folder.
   */
  async function saveFile(
    id: string,
    fields: Pick<Receipt, "date" | "vendor" | "title">,
    oldFile: ReceiptFile | null,
  ): Promise<ReceiptFile | null | undefined> {
    if (!files) {
      if (file) setError("Die App hat keinen Speicherort für die Datei.");
      return file ? undefined : oldFile;
    }
    const taken = takenNames(data.receipts, id);
    setPhase({ kind: "saving" });
    try {
      if (file) {
        const picked = newReceiptFile(fields, file, taken);
        try {
          await files.write(picked.name, file);
        } catch (writeError) {
          setError(`Die Datei wurde nicht gespeichert: ${errorText(writeError)}`);
          return undefined;
        }
        return picked;
      }
      if (!oldFile) return null;
      const name = fileNameFor(fields, oldFile, taken);
      if (name === oldFile.name) return oldFile;
      try {
        const blob = await files.read(oldFile.name);
        if (!blob) return oldFile;
        await files.write(name, blob);
        return { ...oldFile, name };
      } catch {
        return oldFile;
      }
    } finally {
      setPhase({ kind: "idle" });
    }
  }

  async function save() {
    if (lostFile) {
      setError("Die Datei fehlt. Wähle sie noch einmal, oder speichere ohne Datei.");
      return;
    }
    const check = checkDraft(draft, data.groups, photoOf);
    if (check.kind === "error") {
      setError(null);
      setProblem(check.field);
      // The focus scrolls the page to the field. On a phone, the keyboard opens for it.
      document.getElementById(fieldId(check.field, draft))?.focus();
      return;
    }
    setError(null);
    setProblem(null);
    const id = receipt?.id ?? newId();
    const oldFile = receipt?.file ?? null;
    const savedFile = await saveFile(id, check.fields, oldFile);
    if (savedFile === undefined) return;
    const saved: Receipt = { id, file: savedFile, ...check.fields };
    update((current) => saveReceipt(current, saved));
    // The old file goes after a new file or a new name. A failed remove only leaves a file behind.
    if (files && oldFile && savedFile && oldFile.name !== savedFile.name) {
      files.remove(oldFile.name).catch(() => undefined);
    }
    // The photos of removed lines go too.
    if (files && receipt) {
      for (const name of photosGone(receipt, saved)) files.remove(name).catch(() => undefined);
    }
    onSaved(saved);
  }

  const sum = checkedSum(draft);
  // The problem of the last save, as long as the form still has it.
  const recheck = problem ? checkDraft(draft, data.groups) : null;
  const open =
    problem && recheck?.kind === "error" && sameField(recheck.field, problem) ? recheck : null;
  const invalid = (kind: DraftField["kind"]) => open?.field.kind === kind;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4">
      <DropHint show={dragging} />
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label="Zurück" onClick={onCancel}>
          <ArrowLeft />
        </Button>
        <h2 className="text-xl font-semibold">{receipt ? "Beleg bearbeiten" : "Neuer Beleg"}</h2>
      </div>

      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <Card>
          <CardHeader>
            <CardTitle>
              <h3>Datei</h3>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {file ? (
              <div className="flex min-w-0 items-center gap-2 rounded-xl border p-2 text-sm">
                <FileText aria-hidden="true" className="size-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate">{file.name}</span>
                <span className="shrink-0 text-muted-foreground">{fileSize(file.size)}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="pointer-coarse:size-8"
                  aria-label={`${file.name} abwählen`}
                  disabled={busy}
                  onClick={() => {
                    setFile(null);
                    setReadDone(false);
                    onDraft({ ...draft, fileName: receipt?.file?.originalName ?? null });
                  }}
                >
                  <X />
                </Button>
              </div>
            ) : receipt?.file ? (
              <p className="flex min-w-0 items-center gap-2 text-sm">
                <Paperclip aria-hidden="true" className="size-4 shrink-0" />
                <span className="truncate">{receipt.file.originalName || receipt.file.name}</span>
              </p>
            ) : lostFile ? (
              <Alert>
                <AlertDescription className="flex flex-col items-start gap-2">
                  Die Datei „{draft.fileName}“ ist nach dem Neuladen weg. Wähle sie noch einmal.
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setError(null);
                      onDraft({ ...draft, fileName: null });
                    }}
                  >
                    Ohne Datei weiter
                  </Button>
                </AlertDescription>
              </Alert>
            ) : (
              <p className="text-sm text-muted-foreground">
                Ein Foto oder ein PDF der Rechnung. Ohne Datei trägst du die Positionen von Hand
                ein.
              </p>
            )}
            <div className="grid grid-cols-1 gap-2 sm:flex">
              <CameraButton variant="outline" inputLabel="Kamera" disabled={busy} onFile={pickFile}>
                <Camera data-icon="inline-start" />
                Foto aufnehmen
              </CameraButton>
              <FileButton
                variant="outline"
                accept="image/*,application/pdf"
                inputLabel="Beleg-Datei"
                disabled={busy}
                onFile={pickFile}
              >
                <Paperclip data-icon="inline-start" />
                {receipt?.file || file ? "Andere Datei wählen" : "Datei wählen"}
              </FileButton>
            </div>

            {file && aiPart(file)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <h3>Angaben</h3>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Gruppe" id="receipt-group">
              <NativeSelect
                id="receipt-group"
                aria-invalid={invalid("group")}
                className="w-full"
                value={group.id}
                disabled={busy}
                onChange={(event) => {
                  const next = data.groups.find((item) => item.id === event.target.value);
                  if (next) onDraft(moveDraft(draft, next));
                }}
              >
                {data.groups.map((item) => (
                  <NativeSelectOption key={item.id} value={item.id}>
                    {item.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Datum der Zahlung" id="receipt-date">
              <Input
                id="receipt-date"
                aria-invalid={invalid("date")}
                type="date"
                value={draft.date}
                disabled={busy}
                onChange={(event) => {
                  onDraft({ ...draft, date: event.target.value });
                }}
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Titel" id="receipt-title">
                <div className="relative">
                  <Input
                    id="receipt-title"
                    aria-invalid={invalid("title")}
                    className={ai.status === "ready" ? "pr-11" : ""}
                    value={draft.title}
                    placeholder="z. B. Fachbuch TypeScript"
                    disabled={busy}
                    onChange={(event) => {
                      onDraft({ ...draft, title: event.target.value });
                    }}
                  />
                  {ai.status === "ready" && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="absolute top-1/2 right-1 -translate-y-1/2 rounded-full pointer-coarse:size-8"
                      aria-label="Titel mit KI vorschlagen"
                      title="Titel mit KI vorschlagen"
                      disabled={busy || !canSuggestTitle(draft)}
                      onClick={() => void suggestTitle(ai.ask)}
                    >
                      {phase.kind === "naming" ? (
                        <LoaderCircle className="animate-spin" />
                      ) : (
                        <Sparkles />
                      )}
                    </Button>
                  )}
                </div>
                {ai.status === "ready" &&
                  (phase.kind === "naming" ? (
                    <div className="flex items-center justify-between gap-2">
                      <p role="status" className="text-xs text-muted-foreground">
                        Die KI schlägt einen Titel vor …
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        className="pointer-coarse:h-8"
                        onClick={() => {
                          request.current?.abort();
                        }}
                      >
                        Abbrechen
                      </Button>
                    </div>
                  ) : (
                    <AiDataNotice
                      provider={ai.provider}
                      data="die angehakten Positionen, der Händler und der Name der Gruppe"
                    />
                  ))}
              </Field>
            </div>
            <Field label="Händler" id="receipt-vendor">
              <Input
                id="receipt-vendor"
                value={draft.vendor}
                placeholder="z. B. Thalia"
                disabled={busy}
                onChange={(event) => {
                  onDraft({ ...draft, vendor: event.target.value });
                }}
              />
            </Field>
            <Field label="Summe der ganzen Rechnung (optional)" id="receipt-total">
              <EuroInput
                id="receipt-total"
                aria-invalid={invalid("total")}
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
                Noch keine Positionen. Lass die KI die Datei lesen, oder füge eine Position hinzu.
              </p>
            ) : (
              <ul aria-label="Positionen" className="flex flex-col gap-2">
                {draft.lines.map((line, index) => (
                  <LineRow
                    key={line.id}
                    line={line}
                    number={index + 1}
                    categories={group.categories}
                    disabled={busy}
                    invalid={linePart(open?.field, line.id)}
                    onChange={changeLine}
                    onRemove={() => {
                      const question = `„${line.text.trim() || `Position ${String(index + 1)}`}“ hat ein Foto. Es wird beim Speichern gelöscht.`;
                      if (photoOf(line.id) !== null && !window.confirm(question)) return;
                      onDraft({
                        ...draft,
                        lines: draft.lines.filter((item) => item.id !== line.id),
                      });
                    }}
                  />
                ))}
              </ul>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                id={ADD_LINE_ID}
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => {
                  const line: DraftLine = {
                    id: newId(),
                    checked: true,
                    text: "",
                    amount: "",
                    categoryId: group.categories[0]?.id ?? "",
                  };
                  onDraft({ ...draft, lines: [...draft.lines, line] });
                }}
              >
                <Plus data-icon="inline-start" />
                Position hinzufügen
              </Button>
              <p className="text-sm">
                Angehakt: <span className="font-semibold tabular-nums">{formatEuro(sum)}</span>
              </p>
            </div>
          </CardContent>
        </Card>

        <Field label="Notiz" id="receipt-note">
          <Textarea
            id="receipt-note"
            value={draft.note}
            disabled={busy}
            onChange={(event) => {
              onDraft({ ...draft, note: event.target.value });
            }}
          />
        </Field>

        {usage && <AiUsageSummary usage={usage} label="KI bisher" />}

        {(error ?? open) && (
          <Alert variant="destructive">
            <AlertDescription>{error ?? open?.message}</AlertDescription>
          </Alert>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" disabled={busy} onClick={onCancel}>
            Abbrechen
          </Button>
          <Button type="submit" disabled={busy}>
            {phase.kind === "saving" && (
              <LoaderCircle data-icon="inline-start" className="animate-spin" />
            )}
            Speichern
          </Button>
        </div>
      </form>
    </main>
  );

  /** The AI part under the file: the notice and the button, or what the AI needs first. */
  function aiPart(picked: File): ReactNode {
    switch (ai.status) {
      case "loading":
        return null;
      case "not-set-up":
        return <AiSetupNotice feature="liest deine Belege" onClose={reload} />;
      case "error":
        return (
          <Alert variant="destructive">
            <AlertDescription>{ai.message}</AlertDescription>
          </Alert>
        );
      case "ready": {
        const askAi = ai.ask;
        return (
          <div className="flex flex-col gap-3 border-t pt-3">
            <AiDataNotice
              provider={ai.provider}
              data="die Datei und die Namen der Gruppe und ihrer Kategorien"
            />
            {phase.kind === "reading" ? (
              <div className="flex items-center justify-between gap-2">
                <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                  <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                  Die KI liest den Beleg …
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    request.current?.abort();
                  }}
                >
                  Abbrechen
                </Button>
              </div>
            ) : readDone ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CircleCheck aria-hidden="true" className="size-4 text-chart-3" />
                  Die KI hat den Beleg gelesen.
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => {
                    const photos =
                      receipt && photosOf(receipt).length > 0
                        ? " Ein Foto bleibt nur an einer Position mit gleichem Text."
                        : "";
                    const question = `Die KI liest den Beleg noch einmal. Deine Änderungen an den Positionen gehen verloren.${photos}`;
                    if (window.confirm(question)) void read(askAi, picked, draft);
                  }}
                >
                  <RotateCcw data-icon="inline-start" />
                  Noch einmal lesen
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                className="self-start"
                disabled={busy}
                onClick={() => void read(askAi, picked, draft)}
              >
                <Sparkles data-icon="inline-start" />
                Mit KI lesen
              </Button>
            )}
          </div>
        );
      }
    }
  }
}

/** A label above an input. */
function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
