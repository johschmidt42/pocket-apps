import { isOneOf } from "./one-of.ts";

// Most apps are German only. An app that also offers English lets the user pick the language,
// and the browser remembers the choice in localStorage, as it remembers the theme.
// This is only a convenience: without storage, the app starts in its default language.

/** The languages that an app can offer. */
export const LANGUAGES = ["en", "de"] as const;

export type Language = (typeof LANGUAGES)[number];

/** One key for all apps: a choice in one app applies to all apps with the same languages. */
export const LANGUAGE_STORAGE_KEY = "pocket-apps-language";

/** The saved language. `fallback` if nothing is saved or the storage is not available. */
export function readSavedLanguage(fallback: Language): Language {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return saved !== null && isOneOf(LANGUAGES, saved) ? saved : fallback;
  } catch {
    return fallback;
  }
}

/** Saves the language. Does nothing if the storage is not available. */
export function saveLanguage(language: Language): void {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // The language is a convenience. Without storage, the app starts in its default language next time.
  }
}
