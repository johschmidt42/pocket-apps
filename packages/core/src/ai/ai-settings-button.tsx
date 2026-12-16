import { Button } from "@pocket-apps/ui/components/button";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { AiSettingsDialog } from "./ai-settings-dialog.tsx";

/**
 * The button "KI einrichten" in the header of an app with AI. It opens `AiSettingsDialog`. Give it
 * to `createDataFileStore()` as `headerButton`: then it shows when the data folder is ready.
 */
export function AiSettingsButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="KI einrichten"
        title="KI einrichten"
        onClick={() => {
          setOpen(true);
        }}
      >
        <Sparkles />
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
