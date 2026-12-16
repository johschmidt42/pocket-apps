import {
  addUsage,
  AiDataNotice,
  AiGate,
  aiMessage,
  AiUsageSummary,
  type AiMessage,
  type AiProvider,
  type AiUsage,
  type AskAi,
} from "@pocket-apps/core/ai";
import { newId } from "@pocket-apps/core/new-id";
import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import { Button } from "@pocket-apps/ui/components/button";
import { Dialog, DialogContent } from "@pocket-apps/ui/components/dialog";
import { Label } from "@pocket-apps/ui/components/label";
import { Textarea } from "@pocket-apps/ui/components/textarea";
import { ExternalLink, LoaderCircle, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ChatTurns } from "./chat-turns.tsx";
import { isoDay } from "./dates.ts";
import { workoutLink } from "./links.ts";
import type { ChatTurn, Result } from "./schema.ts";
import type { TextDisplay } from "./units.ts";
import {
  chatAnswerSchema,
  chatContext,
  chatInstructions,
  firstMessage,
  starterQuestions,
} from "./workout-chat.ts";
import type { Workout } from "./workouts.ts";

export type WorkoutChatDialogProps = {
  open: boolean;
  /** The workout of the chat. It stays after "close", so that the content stays while it fades out. */
  workout: Workout | null;
  /** The results of this workout, newest first. */
  results: readonly Result[];
  display: TextDisplay;
  /** Only for tests: a fake for the requests to the AI. */
  ask?: AskAi | undefined;
  onClose: () => void;
};

/**
 * "Frag die KI": a chat about one workout, for example about a strategy or scaling. The AI
 * knows the workout and the results of the user. The chat is not saved.
 */
export function WorkoutChatDialog({
  open,
  workout,
  results,
  display,
  ask,
  onClose,
}: WorkoutChatDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
        // A click outside must not end the chat by mistake. Escape and × still close it.
        onInteractOutside={(event) => {
          event.preventDefault();
        }}
      >
        {/* A new chat starts each time the dialog opens. */}
        {workout && (
          <AiGate
            ask={ask}
            title="Frag die KI"
            description={`${workout.name}: Frag nach Strategie, Skalierung oder deinem Ziel. Die KI kennt das Workout und deine Ergebnisse.`}
            feature="beantwortet deine Fragen zum Workout"
          >
            {(ai) => (
              <Chat
                workout={workout}
                results={results}
                display={display}
                ask={ai.ask}
                provider={ai.provider}
              />
            )}
          </AiGate>
        )}
      </DialogContent>
    </Dialog>
  );
}

type Phase = { kind: "idle" } | { kind: "asking" } | { kind: "error"; message: string };

function Chat({
  workout,
  results,
  display,
  ask,
  provider,
}: {
  workout: Workout;
  results: readonly Result[];
  display: TextDisplay;
  ask: AskAi;
  provider: AiProvider;
}) {
  // Only Claude can read a page, and only the pages of crossfit.com have the text without
  // JavaScript. See "A link to the page of each workout" in docs/decisions.md.
  const link = workoutLink(workout);
  const page = provider === "anthropic" && link?.site === "crossfit.com" ? link : null;
  // The context and the instructions stay the same in the whole chat (cache of the provider).
  const [start] = useState(() => ({
    instructions: chatInstructions(page !== null),
    context: chatContext({ workout, results, display, page, today: isoDay(new Date()) }),
  }));
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [suggestions, setSuggestions] = useState(() =>
    starterQuestions(workout, results.length > 0),
  );
  const [readPage, setReadPage] = useState(false);
  const [usage, setUsage] = useState<AiUsage | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [text, setText] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);

  // Cancel a running request when the dialog closes.
  useEffect(
    () => () => {
      request.current?.abort();
    },
    [],
  );

  async function send(question: string) {
    const turn: ChatTurn = { id: newId(), role: "user", text: question, photo: null };
    setTurns((current) => [...current, turn]);
    setInputError(null);
    setPhase({ kind: "asking" });
    const controller = new AbortController();
    request.current = controller;
    const conversation: AiMessage[] = [
      ...messages,
      {
        role: "user",
        text: messages.length === 0 ? firstMessage(start.context, question) : question,
      },
    ];
    const result = await ask({
      instructions: start.instructions,
      messages: conversation,
      schema: chatAnswerSchema,
      signal: controller.signal,
      ...(page && { readPages: { domains: [new URL(page.url).hostname] } }),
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
      { id: newId(), role: "assistant", text: result.data.answer, photo: null },
    ]);
    setSuggestions(result.data.followUps.slice(0, 3));
    if ((result.pagesRead ?? []).length > 0) setReadPage(true);
    setPhase({ kind: "idle" });
  }

  const asking = phase.kind === "asking";

  return (
    <div className="flex flex-col gap-4">
      {turns.length > 0 && <ChatTurns turns={turns} live />}

      {readPage && link && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
          <span>
            Die KI hat die{" "}
            <a
              href={link.url}
              target="_blank"
              rel="noreferrer"
              className="text-foreground underline underline-offset-2"
            >
              Seite auf {link.site}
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
        <Label htmlFor="workout-chat-text">
          {turns.length === 0 ? "Deine Frage" : "Noch eine Frage?"}
        </Label>
        <Textarea
          id="workout-chat-text"
          value={text}
          placeholder={turns.length === 0 ? "z. B. Wie teile ich die Pull-ups auf?" : ""}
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
          data={`deine Fragen, das Workout „${workout.name}“, deine Ergebnisse dabei mit Notizen, das Datum von heute, kg oder lb, Männer oder Frauen${page ? " und die Adresse der Seite auf crossfit.com" : ""}`}
        />
        {usage && <AiUsageSummary usage={usage} label="Bisher" />}
      </div>
    </div>
  );
}
