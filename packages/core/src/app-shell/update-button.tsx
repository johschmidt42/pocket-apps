import { Button } from "@pocket-apps/ui/components/button";
import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { reloadPage, useNewVersion } from "./update.ts";

/**
 * Loads the new version of the app. Shows only when the web server has a newer version than this
 * page. If a change is not saved yet, the browser asks before the page reloads.
 */
export function UpdateButton() {
  const version = useNewVersion();
  // On a slow connection, the reload needs up to 3 s (see the service worker). The icon turns as
  // the answer to the click. Then it stops: the user can also stop the reload.
  const [clicks, setClicks] = useState(0);
  if (version === null) return null;

  return (
    <Button
      size="sm"
      variant="secondary"
      className="shrink-0"
      aria-label={`Update auf ${version}`}
      onClick={() => {
        setClicks((count) => count + 1);
        void reloadPage();
      }}
    >
      <RefreshCw
        data-icon="inline-start"
        key={clicks}
        className={clicks > 0 ? "animate-[spin_1s_linear_4]" : ""}
      />
      Update
      <span className="hidden sm:inline">auf {version}</span>
    </Button>
  );
}
