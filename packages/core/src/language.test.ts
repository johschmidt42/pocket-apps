import { afterEach, describe, expect, it, vi } from "vitest";
import { LANGUAGE_STORAGE_KEY, readSavedLanguage, saveLanguage } from "./language.ts";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

function breakStorage() {
  vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("Storage is not available.", "SecurityError");
  });
}

describe("readSavedLanguage", () => {
  it("gives the default language when nothing is saved", () => {
    expect(readSavedLanguage("en")).toBe("en");
    expect(readSavedLanguage("de")).toBe("de");
  });

  it("gives the saved language", () => {
    saveLanguage("de");

    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("de");
    expect(readSavedLanguage("en")).toBe("de");
  });

  it("gives the default language when the saved value is no known language", () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "fr");

    expect(readSavedLanguage("en")).toBe("en");
  });

  it("gives the default language when the storage is not available", () => {
    breakStorage();

    expect(readSavedLanguage("en")).toBe("en");
  });
});

describe("saveLanguage", () => {
  it("does nothing when the storage is not available", () => {
    breakStorage();

    expect(() => {
      saveLanguage("de");
    }).not.toThrow();
  });
});
