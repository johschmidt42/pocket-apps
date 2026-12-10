import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@pocket-apps/ui/components/dialog";
import { ChatTurns } from "./chat-turns.tsx";
import { formatDay } from "./dates.ts";
import type { ChatTurn } from "./schema.ts";

export type AiChatDialogProps = {
  open: boolean;
  workoutName: string;
  /** The day of the result. */
  date: string;
  turns: readonly ChatTurn[];
  onClose: () => void;
};

/** The chat with the AI that led to a result. Only to read. */
export function AiChatDialog({ open, workoutName, date, turns, onClose }: AiChatDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Chat zum Eintrag</DialogTitle>
          <DialogDescription>
            {workoutName}, {formatDay(date)}. So hast du das Ergebnis mit der KI eingetragen. Fotos
            speichert die App nicht, nur ihren Namen.
          </DialogDescription>
        </DialogHeader>
        <ChatTurns turns={turns} live={false} />
      </DialogContent>
    </Dialog>
  );
}
