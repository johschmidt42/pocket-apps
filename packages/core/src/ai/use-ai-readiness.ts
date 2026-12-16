import { aiReadiness, type AiReadiness } from "./settings.ts";
import { useAiSettings } from "./use-ai-settings.ts";

/**
 * Whether the apps can use the AI, for the look of the AI buttons:
 * - `loading`: the app reads the settings.
 * - `error`: the settings file is broken.
 * - `none` and `ready`: see `AiReadiness`. Without a data folder: `none`.
 */
export type AiReadinessState = { kind: "loading" } | { kind: "error" } | AiReadiness;

/** The readiness of the AI on this page. Use it inside `DataFileProvider`. */
export function useAiReadiness(): AiReadinessState {
  const { state } = useAiSettings();
  switch (state.status) {
    case "no-folder":
      return { kind: "none" };
    case "loading":
      return { kind: "loading" };
    case "error":
      return { kind: "error" };
    case "ready":
      return aiReadiness(state.setup);
  }
}
