import { AiUsageSummary, type AiUsage } from "@pocket-apps/core/ai";
import { Alert, AlertDescription, AlertTitle } from "@pocket-apps/ui/components/alert";
import { Sparkles } from "lucide-react";

/** Above the form of a recipe that the AI read: check it, and the cost of the request. */
export function AiReadNotice({ usage }: { usage: AiUsage }) {
  return (
    <Alert>
      <Sparkles aria-hidden="true" />
      <AlertTitle>Von der KI gelesen</AlertTitle>
      <AlertDescription className="flex flex-col gap-2">
        <p>Prüfe alles, vor allem Mengen und Einheiten. Dann speichere.</p>
        <AiUsageSummary usage={usage} label="Diese Anfrage" />
      </AlertDescription>
    </Alert>
  );
}
