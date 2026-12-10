import { ImageIcon } from "lucide-react";
import type { ChatTurn } from "./schema.ts";

export type ChatTurnsProps = {
  turns: readonly ChatTurn[];
  /** True while the chat runs: screen readers then read each new message. */
  live: boolean;
};

/** The messages of a chat with the AI: the user at the right, the AI at the left. */
export function ChatTurns({ turns, live }: ChatTurnsProps) {
  return (
    <ol
      aria-label="Gespräch"
      aria-live={live ? "polite" : undefined}
      className="flex flex-col gap-2"
    >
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
          {turn.photo !== null && (
            <span className="mt-1 flex items-center gap-1 text-xs opacity-80">
              <ImageIcon aria-hidden="true" className="size-3" />
              {turn.photo}
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}
