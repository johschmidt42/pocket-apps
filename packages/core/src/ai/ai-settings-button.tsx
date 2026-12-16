import { Button } from "@pocket-apps/ui/components/button";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { AiSettingsDialog } from "./ai-settings-dialog.tsx";
import {
  AI_PROVIDER_LABELS,
  aiReadiness,
  daysLeftText,
  formatDay,
  KEY_WARNING_DAYS,
  type AiReadiness,
} from "./settings.ts";
import { useAiSettings } from "./use-ai-settings.ts";

/** The look of the button: the color of the icon, the dot and the hint. */
function look(readiness: AiReadiness | null): { ready: boolean; dot: boolean; hint: string } {
  switch (readiness?.kind) {
    case undefined:
    case "none":
      return { ready: false, dot: false, hint: "Die KI ist noch nicht eingerichtet." };
    case "expired":
      return {
        ready: false,
        dot: true,
        hint: `Der Key ist am ${formatDay(readiness.expires)} abgelaufen.`,
      };
    case "ready": {
      const { access, daysLeft } = readiness;
      const ai = `KI: ${AI_PROVIDER_LABELS[access.provider]} · ${access.model}`;
      if (daysLeft === null || daysLeft > KEY_WARNING_DAYS)
        return { ready: true, dot: false, hint: ai };
      return { ready: true, dot: true, hint: `${ai}. Der Key läuft ${daysLeftText(daysLeft)} ab.` };
    }
  }
}

/**
 * The button "KI einrichten" in the header of an app with AI. It opens `AiSettingsDialog`. Give it
 * to `createDataFileStore()` as `headerButton`: then it shows when the data folder is ready.
 * The icon has the color of the AI (violet) when the AI is ready. A red dot shows when the key is
 * past its last day, or has 14 days or fewer left. The hint (tooltip and accessible description)
 * tells the provider, the model and the last day.
 */
export function AiSettingsButton() {
  const [open, setOpen] = useState(false);
  const { state } = useAiSettings();
  const { ready, dot, hint } = look(state.status === "ready" ? aiReadiness(state.setup) : null);
  return (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        className="relative"
        aria-label="KI einrichten"
        title={hint}
        onClick={() => {
          setOpen(true);
        }}
      >
        <Sparkles className={ready ? "text-ai" : undefined} />
        {dot && (
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 size-2 rounded-full bg-destructive"
          />
        )}
      </Button>
      <AiSettingsDialog
        open={open}
        onClose={() => {
          setOpen(false);
        }}
      />
    </>
  );
}
