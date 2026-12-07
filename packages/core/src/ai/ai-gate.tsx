import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import type { ReactNode } from "react";
import { AiSetupNotice } from "./ai-setup-notice.tsx";
import type { AskAi } from "./ask.ts";
import type { AiProvider } from "./settings.ts";
import { useAi } from "./use-ai.ts";

/** The AI when it is ready: `ask()` and the choice of the user. */
export type ReadyAi = { ask: AskAi; provider: AiProvider; model: string };

export type AiGateProps = {
  /** Only for tests: a fake for the requests to the AI. */
  ask?: AskAi | undefined;
  /** The German verb phrase after "Die KI …" in the setup notice, for example "liest Rezepte". */
  feature: string;
  /** The content when the AI is ready. */
  children: (ai: ReadyAi) => ReactNode;
};

/**
 * Shows the content of an AI feature only when the AI is ready. Before that, it shows a short
 * "Lädt …", the setup notice (no AI or no key in this browser), or the error of the settings.
 * Use it inside `DataFileProvider`, for example in the dialog of an AI feature.
 */
export function AiGate({ ask, feature, children }: AiGateProps) {
  const { state, reload } = useAi(ask);
  switch (state.status) {
    case "loading":
      return (
        <p role="status" className="text-sm text-muted-foreground">
          Lädt die KI-Einstellungen …
        </p>
      );
    case "not-set-up":
      return <AiSetupNotice feature={feature} onClose={reload} />;
    case "error":
      return (
        <Alert variant="destructive">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      );
    case "ready":
      return children({ ask: state.ask, provider: state.provider, model: state.model });
  }
}
