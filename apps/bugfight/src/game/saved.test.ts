import { describe, expect, it } from "vitest";
import { DEFAULT_ROUND } from "../content/rounds.ts";
import { recordsAfter, sameSetup } from "./saved.ts";
import type { SavedSetup } from "../schema.ts";

const SETUP: SavedSetup = {
  round: DEFAULT_ROUND,
  scene: "garden",
  primary: "seeds",
  special: "rocket",
  sevenColor: "red",
};
const RECORDS = { games: 3, wins: 1, bestPollen: 40 };

describe("the setup in the data file", () => {
  it("is the same only when all choices are the same", () => {
    expect(sameSetup(SETUP, { ...SETUP })).toBe(true);
    expect(sameSetup(SETUP, { ...SETUP, scene: "cave" })).toBe(false);
    expect(
      sameSetup(SETUP, {
        ...SETUP,
        round: { ...DEFAULT_ROUND, waves: [["wasps"], [], [], [], []] },
      }),
    ).toBe(false);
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
