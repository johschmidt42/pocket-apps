import { Dialog, DialogContent } from "@pocket-apps/ui/components/dialog";
import type { ReactNode } from "react";
import { AiChat, type AiChatProps } from "./ai-chat.tsx";
import { AiGate } from "./ai-gate.tsx";
import type { AskAi } from "./ask.ts";

export type AiChatDialogProps = Omit<AiChatProps, "ask" | "provider"> & {
  open: boolean;
  onClose: () => void;
  /** Only for tests: a fake for the requests to the AI. */
  ask?: AskAi | undefined;
  /** The title of the dialog, for example "Frag die KI". */
  title: string;
  /** What the user can ask, for example "Pfannkuchen: Frag nach Ersatz für eine Zutat …". */
  description: ReactNode;
  /** The German verb phrase after "Die KI …" in the setup notice. */
  feature: string;
};

/**
 * A dialog with a chat with the AI (`AiChat`), with the setup of the AI first if needed. Use it
 * inside `DataFileProvider`. A new chat starts each time the dialog opens. Keep the props after
 * "close": then the content stays while the dialog fades out.
 */
export function AiChatDialog({
  open,
  onClose,
  ask,
  title,
  description,
  feature,
  ...chat
}: AiChatDialogProps) {
  return (
    // The dialog has no trigger. Thus it calls onOpenChange only to close.
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
        // A click outside must not end the chat by mistake. Escape and × still close it.
        onInteractOutside={(event) => {
          event.preventDefault();
        }}
      >
        <AiGate ask={ask} title={title} description={description} feature={feature}>
          {(ai) => <AiChat ask={ai.ask} provider={ai.provider} {...chat} />}
        </AiGate>
      </DialogContent>
    </Dialog>
  );
}
