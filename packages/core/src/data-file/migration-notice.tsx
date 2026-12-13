import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import { useEffect, useState } from "react";

/**
 * Says that the app converted the data to the shape of the new version, and that the old file
 * is still there. It goes away by itself. It lies over the page at the bottom, so that the page
 * does not move when it goes, and a tap goes through it. On a phone, it stays above the tabs that
 * some apps have at the bottom. The status line is the only element with the role "status".
 */
export function MigrationNotice({ durationMs }: { durationMs: number }) {
  const [shown, setShown] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShown(false);
    }, durationMs);
    return () => {
      clearTimeout(timer);
    };
  }, [durationMs]);

  if (!shown) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-4 pb-24 sm:pb-4">
      <Alert role="note" aria-live="polite" className="max-w-md shadow-lg">
        <AlertDescription>
          Deine Daten passen jetzt zur neuen Version. Die alte Datei liegt als Backup daneben.
        </AlertDescription>
      </Alert>
    </div>
  );
}
