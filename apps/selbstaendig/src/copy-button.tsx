import { Button } from "@pocket-apps/ui/components/button";
import { Check, CircleAlert, Copy } from "lucide-react";
import { useEffect, useState } from "react";

/** How long the button shows the result of a copy, in ms. */
const RESULT_TIME = 1500;

type CopyButtonProps = {
  /** The text for the clipboard. */
  text: string;
  /** The name of the value, for example "IBAN". The button is "IBAN kopieren". */
  name: string;
};

/** Copies a text to the clipboard. For a short time, the icon and the name show the result. */
export function CopyButton({ text, name }: CopyButtonProps) {
  const [result, setResult] = useState<"none" | "copied" | "failed">("none");

  useEffect(() => {
    if (result === "none") return;
    const timer = window.setTimeout(() => {
      setResult("none");
    }, RESULT_TIME);
    return () => {
      window.clearTimeout(timer);
    };
  }, [result]);

  async function copy() {
    try {
      // The browser has no clipboard on a page without https. Then this line throws too.
      await navigator.clipboard.writeText(text);
      setResult("copied");
    } catch {
      setResult("failed");
    }
  }

  const label = {
    none: `${name} kopieren`,
    copied: `${name} kopiert`,
    failed: `${name}: Kopieren nicht möglich`,
  }[result];

  return (
    <>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={label}
        title={label}
        onClick={() => {
          void copy();
        }}
      >
        {result === "none" && <Copy />}
        {result === "copied" && <Check className="text-primary" />}
        {result === "failed" && <CircleAlert className="text-destructive" />}
      </Button>
      {/* A screen reader does not read a new name of a button that has the focus. */}
      <span className="sr-only" aria-live="polite">
        {result === "none" ? "" : label}
      </span>
    </>
  );
}
