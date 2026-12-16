import { AiChatTurns } from "@pocket-apps/core/ai";
import { ChatPhoto } from "./chat-photo.tsx";
import type { ChatTurn } from "./schema.ts";

export type ChatTurnsProps = {
  turns: readonly ChatTurn[];
  /** True while the chat runs: screen readers then read each new message. */
  live: boolean;
};

/** The messages of a chat with the AI, with the photos of the user. */
export function ChatTurns({ turns, live }: ChatTurnsProps) {
  return (
    <AiChatTurns
      turns={turns}
      live={live}
      extra={(turn) => turn.photo !== null && <ChatPhoto photo={turn.photo} saved={!live} />}
    />
  );
}
