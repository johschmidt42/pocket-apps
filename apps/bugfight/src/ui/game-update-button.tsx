import { reloadPage, useNewVersion } from "@pocket-apps/core/app-shell";
import { useState } from "react";
import { ActionButton } from "./action-button.tsx";
import { useTexts } from "./texts.ts";

/**
 * Loads the new version of the installed game. Its window has no header with the button "Update". It shows only when there
 * is a new version, and only on the title: an update never disturbs a fight.
 */
export function GameUpdateButton() {
  const texts = useTexts();
  const version = useNewVersion();
  const [loading, setLoading] = useState(false);
  if (version === null) return null;
  return (
    <ActionButton
      onClick={() => {
        setLoading(true);
        // The player can also stop the reload: the browser asks when a change is not saved yet.
        void reloadPage().finally(() => {
          setLoading(false);
        });
      }}
    >
      {loading ? texts.updating : texts.update(version)}
    </ActionButton>
  );
}
