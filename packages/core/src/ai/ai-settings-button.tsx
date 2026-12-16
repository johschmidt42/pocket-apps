import { Button } from "@pocket-apps/ui/components/button";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { AiSettingsDialog } from "./ai-settings-dialog.tsx";
import { AI_PROVIDER_LABELS, keyEndText } from "./settings.ts";
import { useAiReadiness, type AiReadinessState } from "./use-ai-readiness.ts";

/** The look of the button: the color of the icon, the dot and the hint. */
function look(readiness: AiReadinessState): { ready: boolean; dot: boolean; hint: string } {
  switch (readiness.kind) {
    case "loading":
      return { ready: false, dot: false, hint: "KI einrichten" };
    case "none":
      return { ready: false, dot: false, hint: "Die KI ist noch nicht eingerichtet." };
    case "error":
      return { ready: false, dot: true, hint: "Die App kann die KI-Einstellungen nicht lesen." };
    case "ready": {
      const { access, expires, daysLeft } = readiness;
      const ai = `KI: ${AI_PROVIDER_LABELS[access.provider]} · ${access.model}`;
      const warning = expires !== null && daysLeft !== null ? keyEndText(expires, daysLeft) : null;
      return warning
        ? { ready: true, dot: true, hint: `${ai}. ${warning}` }
        : { ready: true, dot: false, hint: ai };
    }
  }
}

/**
 * The button "KI einrichten" in the header of an app with AI. It opens `AiSettingsDialog`. Give it
 * to `createDataFileStore()` as `headerButton`: then it shows when the data folder is ready.
 * The icon has the color of the AI (violet) when the AI is ready. A red dot shows when the key is
 * past its last day or has `KEY_WARNING_DAYS` days or fewer left, and when the settings file is
 * broken. The hint (tooltip and accessible description)
 * tells the provider, the model and the last day.
 */
export function AiSettingsButton() {
  const [open, setOpen] = useState(false);
  const { ready, dot, hint } = look(useAiReadiness());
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
