import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Check, CircleAlert, ClipboardList } from "lucide-react";
import { useState } from "react";
import { CHOICE_ITEM } from "./choice-style.ts";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/** Copies the log of the play (`?log`, `game/play-log.ts`) to the clipboard. Its name and its icon show the result. */
export function LogButton({ textOf }: { textOf: () => string }) {
  const texts = useTexts();
  const play = useUiSound();
  const [result, setResult] = useState<"none" | "copied" | "failed">("none");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(textOf());
      setResult("copied");
    } catch {
      setResult("failed");
    }
  };
  const label = { none: texts.copyLog, copied: texts.logCopied, failed: texts.logNotCopied }[
    result
  ];
  const Icon = { none: ClipboardList, copied: Check, failed: CircleAlert }[result];
  return (
    <Button
      variant="secondary"
      size="sm"
      className={cn(CHOICE_ITEM, "h-8 rounded-lg border-2 px-2 text-xs")}
      onClick={() => {
        play("uiClick");
        void copy();
      }}
    >
      <Icon aria-hidden="true" />
      {label}
    </Button>
  );
}
