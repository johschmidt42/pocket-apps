import { expect, it } from "vitest";
import { NEW_PROGRESS } from "./campaign.ts";
import { NO_FORKS } from "./forks.ts";
import { gearInLevel, gearOf, progressAfterPick, START_SPECIALS } from "./gear.ts";
import type { CampaignProgress } from "../schema.ts";

/** Seven with both ways of the stones, one barrel, both special weapons, and two talismans. */
const RICH: CampaignProgress = {
  ...NEW_PROGRESS,
  ways: { pierce: 2, split: 1, long: 1 },
  forks: { ...NO_FORKS, core: "pierce", barrel: "long" },
  specials: { owned: ["rocket", "silk"], worn: ["silk"], places: 1 },
  talismans: { owned: ["horn", "amber"], worn: ["horn"], places: 1 },
};

it("has only the silk bomb at the start", () => {
  expect(gearOf(NEW_PROGRESS)).toEqual([{ item: "silk", worn: true }]);
});

it("lists all things that Seven owns, and marks the ones that he uses", () => {
  expect(gearOf(RICH)).toEqual([
    { item: "pierce", worn: true },
    { item: "split", worn: false },
    { item: "long", worn: true },
    { item: "rocket", worn: false },
    { item: "silk", worn: true },
    { item: "amber", worn: false },
    { item: "horn", worn: true },
  ]);
});

it("changes between the things that he owns, for free, and keeps the steps of the ways", () => {
  expect(progressAfterPick(RICH, "split")).toEqual({
    ...RICH,
    forks: { ...RICH.forks, core: "split" },
  });
  expect(progressAfterPick(RICH, "rocket").specials.worn).toEqual(["rocket"]);
  expect(progressAfterPick(RICH, "amber").talismans.worn).toEqual(["amber"]);
});

it("changes nothing for a thing that he uses already, or that he does not own", () => {
  expect(progressAfterPick(RICH, "pierce")).toBe(RICH);
  expect(progressAfterPick(RICH, "double")).toBe(RICH);
  expect(progressAfterPick(RICH, "clover")).toBe(RICH);
});

it("takes a talisman off with a second click, and his last one too: its place stays empty", () => {
  const bare = progressAfterPick(RICH, "horn");
  expect(bare.talismans).toEqual({ owned: ["horn", "amber"], worn: [], places: 1 });
  expect(progressAfterPick(bare, "amber").talismans.worn).toEqual(["amber"]);
});

it("takes a special weapon off with a second click, and his last one too", () => {
  const bare = progressAfterPick(RICH, "silk");
  expect(bare.specials).toEqual({ owned: ["rocket", "silk"], worn: [], places: 1 });
  expect(progressAfterPick(bare, "rocket").specials.worn).toEqual(["rocket"]);
});

it("gives Seven only the silk bomb in a lesson, and his own gear in each other level", () => {
  const progress = {
    ...NEW_PROGRESS,
    specials: { owned: ["silk", "rocket"], worn: ["rocket"], places: 1 },
  } satisfies CampaignProgress;
  expect(gearInLevel({ kind: "lesson" }, progress).specials).toEqual(START_SPECIALS);
  expect(gearInLevel({ kind: "waves" }, progress)).toBe(progress);
  expect(gearInLevel(null, progress)).toBe(progress);
});
