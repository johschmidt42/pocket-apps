import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import { DialogDescription, DialogHeader, DialogTitle } from "@pocket-apps/ui/components/dialog";
import { LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";
import { AiChoice } from "./ai-choice.tsx";
import { AiSetupNotice } from "./ai-setup-notice.tsx";
import type { AskAi } from "./ask.ts";
import type { AiProvider } from "./settings.ts";
import { useAi } from "./use-ai.ts";

/** The AI when it is ready: `ask()` and the choice of the user. */
export type ReadyAi = { ask: AskAi; provider: AiProvider; model: string };

export type AiGateProps = {
  /** Only for tests: a fake for the requests to the AI. */
  ask?: AskAi | undefined;
  /** The title of the dialog, for example "Rezept mit KI lesen". */
  title: string;
  /** What the user does in the dialog. The gate shows it only when the AI is ready. */
  description: ReactNode;
  /** The German verb phrase after "Die KI …" in the setup notice, for example "liest Rezepte". */
  feature: string;
  /** The content when the AI is ready. */
  children: (ai: ReadyAi) => ReactNode;
};

/**
 * The header and the content of the dialog of an AI feature. Use it inside `DialogContent` and
 * inside `DataFileProvider`. The title is always there. Before the AI is ready, the gate shows a
 * spinner with "Lädt die KI-Einstellungen …", the setup notice (no AI or no key in this browser),
 * or the error of the settings. Only when the AI is ready, it shows the description and the
 * content: the description tells the user what to do in the content. Under the content, it shows
 * `AiChoice`: the provider, the model and the button "KI einrichten".
 */
export function AiGate({ ask, title, description, feature, children }: AiGateProps) {
  const { state, reload } = useAi(ask);

  function body(): ReactNode {
    switch (state.status) {
      case "loading":
        return (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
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
        return (
          <>
            {children({ ask: state.ask, provider: state.provider, model: state.model })}
            <AiChoice provider={state.provider} model={state.model} onClose={reload} />
          </>
        );
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        {state.status === "ready" && <DialogDescription>{description}</DialogDescription>}
      </DialogHeader>
      {body()}
    </>
  );
}
