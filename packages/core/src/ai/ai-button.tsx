import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import type { ComponentProps } from "react";
import { useAiReadiness } from "./use-ai-readiness.ts";

/** The hint of a gray AI button: a tooltip, and the accessible description. */
export const AI_NOT_READY_HINT = "Richte zuerst die KI ein.";

/**
 * A button that starts an AI feature, for example "Frag die KI". Use it inside `DataFileProvider`.
 * When the AI is not ready (no key, or a broken settings file), the button is gray and has the
 * hint "Richte zuerst die KI ein.". It still works: the dialog of the feature then shows the
 * setup notice (`AiGate`) with the button "KI einrichten". While the app reads the settings, the
 * button looks as usual.
 */
export function AiButton({ className, title, ...props }: ComponentProps<typeof Button>) {
  const { kind } = useAiReadiness();
  const gray = kind === "none" || kind === "error";
  return (
    <Button
      {...props}
      className={cn(className, gray && "opacity-50")}
      title={gray ? AI_NOT_READY_HINT : title}
    />
  );
}
