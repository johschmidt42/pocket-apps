import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import { Button } from "@pocket-apps/ui/components/button";
import { Label } from "@pocket-apps/ui/components/label";
import { Textarea } from "@pocket-apps/ui/components/textarea";
import { ExternalLink, LoaderCircle, Send } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { newId } from "../new-id.ts";
import { AiDataNotice } from "./ai-data-notice.tsx";
import { AiUsageSummary } from "./ai-usage-summary.tsx";
import { aiMessage, type AiMessage, type AskAi } from "./ask.ts";
import { aiChatAnswerSchema, aiChatInstructions, type AiChatPage } from "./ai-chat-answer.ts";
import { addUsage, type AiUsage } from "./pricing.ts";
import type { AiProvider } from "./settings.ts";

/** The first message: the context, the page and the question. Later messages are only the question. */
function firstMessage(context: string, page: AiChatPage | null, question: string): string {
  return [
    context,
    ...(page ? ["", `Page that you can read: ${page.url}`] : []),
    "",
    `Question of the user: ${question}`,
  ].join("\n");
}

export type AiChatProps = {
  ask: AskAi;
  provider: AiProvider;
  /** Who the AI is and the rules of the topic, in English. The chat adds the rules of the answer. */
  instructions: string;
  /** The facts for the AI, for example the recipe, at the start of the first message. */
  context: string;
  /** Questions that the user can tap before the first message. */
  suggestions: readonly string[];
  /** The example in the empty text field, for example "z. B. Womit ersetze ich die Sahne?". */
  placeholder: string;
  /** The data for `AiDataNotice`, without the page. The chat adds the address of the page. */
  data: string;
  /** A page that Claude can read. OpenAI cannot read pages: then the chat ignores it. */
  page?: AiChatPage | null | undefined;
};

type Turn = { id: string; role: "user" | "assistant"; text: string };

type Phase = { kind: "idle" } | { kind: "asking" } | { kind: "error"; message: string };

/**
 * A chat with the AI about one thing, for example a recipe or a workout. The user taps a
 * suggestion or writes a question. After each answer, the AI suggests the next questions. The
 * chat is not saved. Put it inside `AiGate`, or use `AiChatDialog`.
 */
export function AiChat({
  ask,
  provider,
  instructions,
  context,
  suggestions: firstSuggestions,
  placeholder,
  data,
  page: givenPage = null,
}: AiChatProps) {
  const inputId = useId();
  // Only Claude can read a page.
  const page = provider === "anthropic" ? givenPage : null;
  // The instructions and the first message stay the same in the whole chat (cache of the provider).
  const [start] = useState(() => ({
    instructions: aiChatInstructions(instructions, page),
    context,
    page,
  }));
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [suggestions, setSuggestions] = useState(firstSuggestions);
  const [readPage, setReadPage] = useState(false);
  const [usage, setUsage] = useState<AiUsage | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [text, setText] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);

  // Cancel a running request when the chat closes.
  useEffect(
    () => () => {
      request.current?.abort();
    },
    [],
  );

  async function send(question: string) {
    const turn: Turn = { id: newId(), role: "user", text: question };
    setTurns((current) => [...current, turn]);
    setInputError(null);
    setPhase({ kind: "asking" });
    const controller = new AbortController();
    request.current = controller;
    const conversation: AiMessage[] = [
      ...messages,
      {
        role: "user",
        text: messages.length === 0 ? firstMessage(start.context, start.page, question) : question,
      },
    ];
    const result = await ask({
      instructions: start.instructions,
      messages: conversation,
      schema: aiChatAnswerSchema,
      signal: controller.signal,
      ...(start.page && { readPages: { domains: [new URL(start.page.url).hostname] } }),
    });
    if (result.kind !== "ok") {
      // The question got no answer: give it back to the input, so that the user can send it again.
      setTurns((current) => current.filter((item) => item.id !== turn.id));
      // Do not overwrite a text that the user typed during the request.
      setText((current) => (current === "" ? question : current));
      setPhase(
        result.kind === "canceled"
          ? { kind: "idle" }
          : { kind: "error", message: aiMessage(result) },
      );
      return;
    }
    setMessages([...conversation, result.reply]);
    setUsage((current) => addUsage(current, result.usage));
    setTurns((current) => [
      ...current,
      { id: newId(), role: "assistant", text: result.data.answer },
    ]);
    setSuggestions(result.data.followUps.slice(0, 3));
    if ((result.pagesRead ?? []).length > 0) setReadPage(true);
    setPhase({ kind: "idle" });
  }

  const asking = phase.kind === "asking";

  return (
    <div className="flex flex-col gap-4">
      {turns.length > 0 && (
        <ol aria-label="Gespräch" aria-live="polite" className="flex flex-col gap-2">
          {turns.map((turn) => (
            <li
              key={turn.id}
              className={
                turn.role === "user"
                  ? "max-w-[85%] self-end rounded-lg bg-primary px-3 py-2 text-sm whitespace-pre-line text-primary-foreground"
                  : "max-w-[85%] self-start rounded-lg bg-muted px-3 py-2 text-sm whitespace-pre-line"
              }
            >
              <span className="sr-only">{turn.role === "user" ? "Du: " : "KI: "}</span>
              {turn.text}
            </li>
          ))}
        </ol>
      )}

      {readPage && start.page && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
          <span>
            Die KI hat die{" "}
            <a
              href={start.page.url}
              target="_blank"
              rel="noreferrer"
              className="text-foreground underline underline-offset-2"
            >
              Seite auf {start.page.site}
            </a>{" "}
            gelesen.
          </span>
        </p>
      )}

      {asking && (
        <div className="flex items-center justify-between gap-2">
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Die KI denkt nach …
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              request.current?.abort();
            }}
          >
            Abbrechen
          </Button>
        </div>
      )}

      {phase.kind === "error" && (
        <Alert variant="destructive">
          <AlertDescription>{phase.message}</AlertDescription>
        </Alert>
      )}

      {!asking && suggestions.length > 0 && (
        <ul aria-label="Vorschläge" className="flex flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <li key={suggestion}>
              <Button
                variant="outline"
                size="sm"
                className="h-auto min-h-8 rounded-full py-1.5 text-left whitespace-normal"
                onClick={() => void send(suggestion)}
              >
                {suggestion}
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form
        className="flex flex-col gap-2"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          // Ctrl+Enter submits the form also while "Senden" is off: one request at a time.
          if (asking) return;
          const trimmed = text.trim();
          if (trimmed === "") {
            setInputError("Schreib eine Frage.");
            return;
          }
          setText("");
          void send(trimmed);
        }}
      >
        <Label htmlFor={inputId}>{turns.length === 0 ? "Deine Frage" : "Noch eine Frage?"}</Label>
        <Textarea
          id={inputId}
          value={text}
          placeholder={turns.length === 0 ? placeholder : ""}
          onChange={(event) => {
            setText(event.target.value);
          }}
          onKeyDown={(event) => {
            // Enter makes a new line. Ctrl+Enter or Cmd+Enter sends, as in other chats.
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <div className="flex justify-end">
          <Button type="submit" size="sm" disabled={asking}>
            Senden
            <Send data-icon="inline-end" />
          </Button>
        </div>
        {inputError && (
          <p role="alert" className="text-sm text-destructive">
            {inputError}
          </p>
        )}
      </form>

      <div className="flex flex-col gap-2 border-t pt-3">
        <AiDataNotice
          provider={provider}
          data={start.page ? `${data} und die Adresse der Seite auf ${start.page.site}` : data}
        />
        {usage && <AiUsageSummary usage={usage} label="Bisher" />}
      </div>
    </div>
  );
}
