import { Button } from "@pocket-apps/ui/components/button";
import { Settings } from "lucide-react";
import { useState } from "react";
import { AiSettingsDialog } from "./ai-settings-dialog.tsx";
import { AI_PROVIDER_LABELS, type AiProvider } from "./settings.ts";

export type AiChoiceProps = {
  provider: AiProvider;
  model: string;
  /** Called when the settings dialog closes. Pass `reload` of `useAi()`. */
  onClose: () => void;
};

/**
 * The provider and the model that the AI uses, with the button "KI einrichten". The button opens
 * the AI settings, so that the user can change the key or the model inside each app. An installed
 * app has no link to the launcher. `AiGate` shows it under its content. Use it inside
 * `DataFileProvider`.
 */
export function AiChoice({ provider, model, onClose }: AiChoiceProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
      <span>
        KI: {AI_PROVIDER_LABELS[provider]} · <span className="break-all">{model}</span>
      </span>
      <Button
        type="button"
        size="xs"
        variant="ghost"
        className="pointer-coarse:h-8"
        onClick={() => {
          setOpen(true);
        }}
      >
        <Settings data-icon="inline-start" />
        KI einrichten
      </Button>
      <AiSettingsDialog
        open={open}
        onClose={() => {
          setOpen(false);
          onClose();
        }}
      />
    </div>
  );
}
