import { z } from "zod";

/** The AI providers that the apps can use. */
export const AI_PROVIDERS = ["anthropic", "openai"] as const;
export type AiProvider = (typeof AI_PROVIDERS)[number];

export const AI_PROVIDER_LABELS: Record<AiProvider, string> = {
  anthropic: "Claude (Anthropic)",
  openai: "OpenAI",
};

/** An example of the start of a key, for the empty input. */
export const AI_KEY_PLACEHOLDERS: Record<AiProvider, string> = {
  anthropic: "sk-ant-…",
  openai: "sk-…",
};

/** Where the user creates a key for the provider. */
export const AI_KEY_PAGES: Record<AiProvider, string> = {
  anthropic: "https://platform.claude.com/settings/keys",
  openai: "https://platform.openai.com/api-keys",
};

/**
 * The AI settings in the data folder (`ai/ai.json`). They sync to other computers with the
 * folder. They have no API key: the key stays in the browser (see `ai-keys.ts`).
 */
export const aiSettingsSchema = z.object({
  /** The provider that the apps use. `null`: the apps use no AI. */
  active: z.enum(AI_PROVIDERS).nullable(),
  /** The model for each provider. `null`: not chosen yet. */
  models: z.object({
    anthropic: z.string().min(1).nullable(),
    openai: z.string().min(1).nullable(),
  }),
});

export type AiSettings = z.infer<typeof aiSettingsSchema>;

/** The API key for each provider in this browser. `null`: no key on this computer. */
export type AiKeys = Record<AiProvider, string | null>;

/**
 * The last day of the key of each provider in this browser, for example "2027-03-31". The user
 * types it (optional). `null`: not known. It stays in the browser with the key.
 */
export type AiKeyDates = Record<AiProvider, string | null>;

/**
 * The AI setup on this computer: the settings from the data folder, and the keys and their last
 * days from the browser.
 */
export type AiSetup = { settings: AiSettings; keys: AiKeys; expires: AiKeyDates };

/** The access that an app uses for a request. */
export type AiAccess = { provider: AiProvider; apiKey: string; model: string };

/** No provider yet. */
export function initialAiSettings(): AiSettings {
  return { active: null, models: { anthropic: null, openai: null } };
}

/** No key in this browser yet. */
export function noAiKeys(): AiKeys {
  return { anthropic: null, openai: null };
}

/** No last day of a key in this browser yet. */
export function noAiKeyDates(): AiKeyDates {
  return { anthropic: null, openai: null };
}

/**
 * The provider, key and model that the apps use. `null` if the user set up no AI, or if this
 * computer has no key for the active provider.
 */
export function activeAccess(setup: AiSetup): AiAccess | null {
  const provider = setup.settings.active;
  if (provider === null) return null;
  const apiKey = setup.keys[provider];
  const model = setup.settings.models[provider];
  return apiKey === null || model === null ? null : { provider, apiKey, model };
}

/**
 * Saves the key, its last day (`null`: not known) and the model of a provider, and makes it the
 * active provider.
 */
export function withAccess(setup: AiSetup, access: AiAccess, expires: string | null): AiSetup {
  const { provider, apiKey, model } = access;
  return {
    settings: {
      active: provider,
      models: { ...setup.settings.models, [provider]: model },
    },
    keys: { ...setup.keys, [provider]: apiKey },
    expires: { ...setup.expires, [provider]: expires },
  };
}

/** Removes the key of a provider and its last day from this browser. The settings in the data folder stay. */
export function withoutKey(setup: AiSetup, provider: AiProvider): AiSetup {
  return {
    settings: setup.settings,
    keys: { ...setup.keys, [provider]: null },
    expires: { ...setup.expires, [provider]: null },
  };
}

/** The days from today to `day` ("2027-03-31"): 0 on the day itself, -1 on the day after. */
export function daysUntil(day: string, today: Date = new Date()): number {
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((Date.parse(day) - start) / 86_400_000);
}

/** The app warns when the key has this number of days left or fewer (a red dot, a text). */
export const KEY_WARNING_DAYS = 14;

/**
 * Whether the apps can use the AI:
 * - `none`: no provider, or no key or no model for it in this browser.
 * - `ready`: with the access, the last day of the key and the days that it has left (`null`: not
 *   known). A key past its last day stays ready (`daysLeft` < 0): the day is only a reminder. If
 *   the provider does not accept the key, the request shows the error.
 */
export type AiReadiness =
  | { kind: "none" }
  | { kind: "ready"; access: AiAccess; expires: string | null; daysLeft: number | null };

/** Whether the apps can use the AI today. */
export function aiReadiness(setup: AiSetup, today: Date = new Date()): AiReadiness {
  const access = activeAccess(setup);
  if (!access) return { kind: "none" };
  const expires = setup.expires[access.provider];
  return {
    kind: "ready",
    access,
    expires,
    daysLeft: expires === null ? null : daysUntil(expires, today),
  };
}

/**
 * The warning about the last day of a key: "Der Key ist am 09.03.2027 abgelaufen." or "Der Key
 * läuft in 5 Tagen ab.". `null` when the key has more than `KEY_WARNING_DAYS` days left.
 */
export function keyEndText(expires: string, daysLeft: number): string | null {
  if (daysLeft < 0) return `Der Key ist am ${formatDay(expires)} abgelaufen.`;
  if (daysLeft > KEY_WARNING_DAYS) return null;
  return `Der Key läuft ${daysLeftText(daysLeft)} ab.`;
}

/** A day as German text: "31.03.2027". */
export function formatDay(day: string): string {
  return day.split("-").reverse().join(".");
}

/** The days that a key has left, as German text: "heute", "morgen", "in 5 Tagen". */
export function daysLeftText(daysLeft: number): string {
  if (daysLeft === 0) return "heute";
  if (daysLeft === 1) return "morgen";
  return `in ${String(daysLeft)} Tagen`;
}

/** The model that the dialog selects after a check. Claude: Claude Opus 5.5, if the key has it. */
export function preferredModel(
  provider: AiProvider,
  models: readonly { id: string }[],
): string | null {
  if (provider === "anthropic" && models.some((model) => model.id === "claude-opus-5-5")) {
    return "claude-opus-5-5";
  }
  return models[0]?.id ?? null;
}
