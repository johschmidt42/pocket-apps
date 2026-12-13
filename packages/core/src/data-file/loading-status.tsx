import { Button } from "@pocket-apps/ui/components/button";
import { Progress } from "@pocket-apps/ui/components/progress";
import { useEffect, useState } from "react";

export type LoadingStatusProps = {
  /** What the app does now, for example "Daten aus Dropbox werden geladen …". */
  text: string;
  /** True: show it only after a moment, so that a short wait does not flash. */
  delayed?: boolean;
  /** After this time, it says that the wait is long and offers a new try. */
  slowAfterMs?: number;
};

/**
 * The screen while the app loads the folder or the file: a bar and a text. Screen readers announce
 * the text. The bar shows no percent: most of the time, the app waits for the answer of the cloud
 * storage. The connection of a phone can hang after a long pause, and a request to a cloud storage
 * has no time limit. Thus a long wait offers a new try. The bar goes on: the answer can still come.
 */
export function LoadingStatus({ text, delayed = false, slowAfterMs = 8000 }: LoadingStatusProps) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSlow(true);
    }, slowAfterMs);
    return () => {
      clearTimeout(timer);
    };
  }, [slowAfterMs]);

  return (
    <div
      className={`mx-auto flex max-w-md flex-col gap-3 p-4 pt-12 ${
        delayed ? "animate-in delay-200 fill-mode-backwards fade-in" : ""
      }`}
    >
      <Progress
        aria-hidden="true"
        value={null}
        className="h-1.5 *:data-[slot=progress-indicator]:animate-loading-bar *:data-[slot=progress-indicator]:rounded-full"
      />
      <p role="status" className="text-center text-sm text-muted-foreground">
        {text}
        {slow && (
          <span className="mt-2 block">
            Das dauert länger als sonst. Die App wartet weiter. Prüfe deine Internetverbindung oder
            versuche es neu.
          </span>
        )}
      </p>
      {slow && (
        <Button
          variant="outline"
          className="self-center"
          onClick={() => {
            location.reload();
          }}
        >
          Neu versuchen
        </Button>
      )}
    </div>
  );
}
