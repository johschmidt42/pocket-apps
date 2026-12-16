import type { ReactNode } from "react";

/** One message of a chat with the AI, as the screen shows it. */
export type AiChatTurn = { id: string; role: "user" | "assistant"; text: string };

export type AiChatTurnsProps<T extends AiChatTurn> = {
  turns: readonly T[];
  /** True while the chat runs: screen readers then read each new message. */
  live: boolean;
  /** More content under the text of a message, for example a photo. */
  extra?: ((turn: T) => ReactNode) | undefined;
};

/** The messages of a chat with the AI: the user at the right, the AI at the left. */
export function AiChatTurns<T extends AiChatTurn>({ turns, live, extra }: AiChatTurnsProps<T>) {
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
          {extra?.(turn)}
        </li>
      ))}
    </ol>
  );
}
