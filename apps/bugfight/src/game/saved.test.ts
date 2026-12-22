import { describe, expect, it } from "vitest";
import { DEFAULT_ROUND } from "../content/rounds.ts";
import { NO_FREE_GEAR, gearWithStep } from "../content/forks.ts";
import { NO_FREE_UPGRADES } from "../content/upgrades.ts";
import { recordsAfter, sameSetup } from "./saved.ts";
import type { SavedSetup } from "../schema.ts";

const SETUP: SavedSetup = {
  round: DEFAULT_ROUND,
  scene: "garden",
  primary: "seeds",
  special: "rocket",
  specialStep: 0,
  sevenColor: "red",
  firePower: 1,
  talismans: ["maple"],
  gear: NO_FREE_GEAR,
  upgrades: NO_FREE_UPGRADES,
};
const RECORDS = { games: 3, wins: 1, bestPollen: 40 };

describe("the setup in the data file", () => {
  it("is the same only when all choices are the same", () => {
    expect(sameSetup(SETUP, { ...SETUP })).toBe(true);
    expect(sameSetup(SETUP, { ...SETUP, scene: "cave" })).toBe(false);
    expect(sameSetup(SETUP, { ...SETUP, firePower: 3 })).toBe(false);
    expect(sameSetup(SETUP, { ...SETUP, talismans: ["maple", "rubber"] })).toBe(false);
    expect(sameSetup(SETUP, { ...SETUP, talismans: ["maple"] })).toBe(true);
    expect(sameSetup(SETUP, { ...SETUP, gear: gearWithStep(NO_FREE_GEAR, "core", 2) })).toBe(false);
    expect(sameSetup(SETUP, { ...SETUP, gear: { ...NO_FREE_GEAR } })).toBe(true);
    expect(sameSetup(SETUP, { ...SETUP, specialStep: 3 })).toBe(false);
    expect(sameSetup(SETUP, { ...SETUP, upgrades: { magazine: 1, charges: 0 } })).toBe(false);
    expect(sameSetup(SETUP, { ...SETUP, upgrades: { ...NO_FREE_UPGRADES } })).toBe(true);
    expect(
      sameSetup(SETUP, {
        ...SETUP,
        round: { ...DEFAULT_ROUND, waves: [["wasps"], [], [], [], []] },
      }),
    ).toBe(false);
    expect(
      sameSetup(SETUP, {
        ...SETUP,
        round: { ...DEFAULT_ROUND, waves: [["ants", "wasps"], [], [], [], []] },
      }),
    ).toBe(false);
    expect(
      sameSetup(SETUP, { ...SETUP, round: { ...DEFAULT_ROUND, waves: [["ants"], [], [], []] } }),
    ).toBe(false);
    expect(
      sameSetup(SETUP, {
        ...SETUP,
        round: { ...DEFAULT_ROUND, settings: { ...DEFAULT_ROUND.settings, amount: "high" } },
      }),
    ).toBe(false);
    // A copy of the round, as the data file gives it, is the same round.
    const copy = { ...DEFAULT_ROUND, waves: DEFAULT_ROUND.waves.map((wave) => [...wave]) };
    expect(sameSetup(SETUP, { ...SETUP, round: copy })).toBe(true);
    expect(sameSetup(SETUP, { ...SETUP, primary: "lens" })).toBe(false);
    // A boss fight is another round, with the same waves.
    expect(sameSetup(SETUP, { ...SETUP, round: { ...DEFAULT_ROUND, fight: "boss" } })).toBe(false);
  });
});

describe("the records", () => {
  it("count a game that Seven won, and keep the most pollen", () => {
    expect(recordsAfter(RECORDS, "playing", "won", 55)).toEqual({
      games: 4,
      wins: 2,
      bestPollen: 55,
    });
  });

  it("count a game that Seven lost, and keep the best pollen of an earlier game", () => {
    expect(recordsAfter(RECORDS, "playing", "lost", 12)).toEqual({
      games: 4,
      wins: 1,
      bestPollen: 40,
    });
  });

  it("stay the same while the game runs, and when the screen does not change", () => {
    expect(recordsAfter(RECORDS, "title", "playing", 0)).toBe(RECORDS);
    expect(recordsAfter(RECORDS, "won", "won", 99)).toBe(RECORDS);
  });
});
