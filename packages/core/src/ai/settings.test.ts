import { describe, expect, it } from "vitest";
import {
  activeAccess,
  aiReadiness,
  aiSettingsSchema,
  daysLeftText,
  daysUntil,
  formatDay,
  initialAiSettings,
  keyEndText,
  noAiKeyDates,
  noAiKeys,
  preferredModel,
  withAccess,
  withoutKey,
  type AiSetup,
} from "./settings.ts";

const EMPTY: AiSetup = { settings: initialAiSettings(), keys: noAiKeys(), expires: noAiKeyDates() };
const CLAUDE = { provider: "anthropic", apiKey: "sk-ant", model: "claude-opus-5-5" } as const;
/** A day in the local time of the test, at noon. */
const TODAY = new Date(2027, 2, 10, 12);

describe("AI settings", () => {
  it("starts without a provider and without keys", () => {
    expect(EMPTY).toEqual({
      settings: { active: null, models: { anthropic: null, openai: null } },
      keys: { anthropic: null, openai: null },
      expires: { anthropic: null, openai: null },
    });
    expect(activeAccess(EMPTY)).toBeNull();
  });

  it("keeps no key in the file", () => {
    expect(
      aiSettingsSchema.safeParse({ active: "openai", models: { anthropic: null, openai: "gpt-x" } })
        .success,
    ).toBe(true);
    expect(
      aiSettingsSchema.parse({
        active: null,
        models: { anthropic: null, openai: null },
        apiKey: "sk-secret",
      }),
    ).toEqual({ active: null, models: { anthropic: null, openai: null } });
    expect(aiSettingsSchema.safeParse({ active: "x", models: {} }).success).toBe(false);
  });

  it("gives the access of the active provider, if this computer has its key", () => {
    const setup = withAccess(
      EMPTY,
      { provider: "openai", apiKey: "sk-2", model: "gpt-x" },
      "2027-03-31",
    );
    expect(setup).toEqual({
      settings: { active: "openai", models: { anthropic: null, openai: "gpt-x" } },
      keys: { anthropic: null, openai: "sk-2" },
      expires: { anthropic: null, openai: "2027-03-31" },
    });
    expect(activeAccess(setup)).toEqual({ provider: "openai", apiKey: "sk-2", model: "gpt-x" });

    // Another computer: the settings came with the folder, but the key is missing.
    expect(activeAccess({ ...setup, keys: noAiKeys() })).toBeNull();
    // The active provider has no model.
    expect(
      activeAccess({
        settings: { ...setup.settings, models: { anthropic: null, openai: null } },
        keys: setup.keys,
        expires: setup.expires,
      }),
    ).toBeNull();
  });

  it("removes only the key and its last day in this browser", () => {
    const setup = withAccess(EMPTY, CLAUDE, "2027-03-31");
    expect(withoutKey(setup, "anthropic")).toEqual({
      settings: setup.settings,
      keys: noAiKeys(),
      expires: noAiKeyDates(),
    });
  });

  it("knows whether the key is ready, and how many days it has left", () => {
    expect(aiReadiness(EMPTY, TODAY)).toEqual({ kind: "none" });
    expect(aiReadiness(withAccess(EMPTY, CLAUDE, null), TODAY)).toEqual({
      kind: "ready",
      access: CLAUDE,
      expires: null,
      daysLeft: null,
    });
    // The last day itself still works.
    expect(aiReadiness(withAccess(EMPTY, CLAUDE, "2027-03-10"), TODAY)).toEqual({
      kind: "ready",
      access: CLAUDE,
      expires: "2027-03-10",
      daysLeft: 0,
    });
    // After the last day the key stays ready: the day is only a reminder.
    expect(aiReadiness(withAccess(EMPTY, CLAUDE, "2027-03-09"), TODAY)).toEqual({
      kind: "ready",
      access: CLAUDE,
      expires: "2027-03-09",
      daysLeft: -1,
    });
    // Without a date, the function uses today.
    expect(aiReadiness(withAccess(EMPTY, CLAUDE, "2000-01-01"))).toMatchObject({
      kind: "ready",
      daysLeft: expect.any(Number) as number,
    });
  });

  it("counts the days to a day, also over the change to summer time", () => {
    expect(daysUntil("2027-03-10", TODAY)).toBe(0);
    expect(daysUntil("2027-04-10", TODAY)).toBe(31);
    expect(daysUntil("2027-03-09", new Date(2027, 2, 10, 0, 5))).toBe(-1);
    expect(daysUntil("2027-03-11", new Date(2027, 2, 10, 23, 55))).toBe(1);
  });

  it("warns only when the key ends in 14 days or fewer, or has ended", () => {
    expect(keyEndText("2027-03-09", -1)).toBe("Der Key ist am 09.03.2027 abgelaufen.");
    expect(keyEndText("2027-03-10", 0)).toBe("Der Key läuft heute ab.");
    expect(keyEndText("2027-03-24", 14)).toBe("Der Key läuft in 14 Tagen ab.");
    expect(keyEndText("2027-03-25", 15)).toBeNull();
  });

  it("writes days in German", () => {
    expect(formatDay("2027-03-09")).toBe("09.03.2027");
    expect(daysLeftText(0)).toBe("heute");
    expect(daysLeftText(1)).toBe("morgen");
    expect(daysLeftText(5)).toBe("in 5 Tagen");
  });

  it("selects Claude Opus 5.5 if the key has it, else the first model", () => {
    expect(preferredModel("anthropic", [{ id: "claude-x" }, { id: "claude-opus-5-5" }])).toBe(
      "claude-opus-5-5",
    );
    expect(preferredModel("anthropic", [{ id: "claude-x" }])).toBe("claude-x");
    expect(preferredModel("openai", [{ id: "gpt-y" }, { id: "claude-opus-5-5" }])).toBe("gpt-y");
    expect(preferredModel("openai", [])).toBeNull();
  });
});
