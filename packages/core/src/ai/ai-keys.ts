// The API keys stay in the browser (IndexedDB), not in the data folder. Then they are not in
// the cloud copy of the folder (for example Google Drive), not in its version history and not
// in shared folders. The user types the key once per computer and per web address.
// See "AI settings for all apps" in docs/decisions.md.
import { z } from "zod";
import { indexedDbStore, type KeyValueStore } from "../data-file/settings-store.ts";
import {
  AI_PROVIDERS,
  noAiKeyDates,
  noAiKeys,
  type AiKeyDates,
  type AiKeys,
  type AiProvider,
} from "./settings.ts";

function storeKey(provider: AiProvider): string {
  return `ai-key-${provider}`;
}

function dateKey(provider: AiProvider): string {
  return `ai-key-expires-${provider}`;
}

/** The keys in this browser. A value that is not a text counts as no key. */
export async function readAiKeys(store: KeyValueStore = indexedDbStore): Promise<AiKeys> {
  const keys = noAiKeys();
  for (const provider of AI_PROVIDERS) {
    const value = await store.get(storeKey(provider));
    keys[provider] = typeof value === "string" && value !== "" ? value : null;
  }
  return keys;
}

/** Saves the keys in this browser. `null` removes a key. */
export async function writeAiKeys(
  keys: AiKeys,
  store: KeyValueStore = indexedDbStore,
): Promise<void> {
  for (const provider of AI_PROVIDERS) {
    await store.set(storeKey(provider), keys[provider]);
  }
}

/** The last days of the keys in this browser. A value that is not a day counts as not known. */
export async function readAiKeyDates(store: KeyValueStore = indexedDbStore): Promise<AiKeyDates> {
  const dates = noAiKeyDates();
  for (const provider of AI_PROVIDERS) {
    const value = z.iso.date().safeParse(await store.get(dateKey(provider)));
    dates[provider] = value.success ? value.data : null;
  }
  return dates;
}

/** Saves the last days of the keys in this browser. `null` removes a day. */
export async function writeAiKeyDates(
  dates: AiKeyDates,
  store: KeyValueStore = indexedDbStore,
): Promise<void> {
  for (const provider of AI_PROVIDERS) {
    await store.set(dateKey(provider), dates[provider]);
  }
}
