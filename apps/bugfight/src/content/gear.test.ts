import { expect, it } from "vitest";
import { NEW_PROGRESS } from "./campaign.ts";
import { NO_FORKS } from "./forks.ts";
import { gearOf, progressWearing } from "./gear.ts";
import type { CampaignProgress } from "../schema.ts";

/** Seven with both ways of the stones, one barrel, both special weapons, and two talismans. */
const RICH: CampaignProgress = {
  ...NEW_PROGRESS,
  ways: { pierce: 2, split: 1, long: 1 },
  forks: { ...NO_FORKS, core: "pierce", barrel: "long" },
  specials: { owned: ["rocket", "silk"], worn: ["silk"], places: 1 },
  talismans: { owned: ["horn", "amber"], worn: ["horn"], places: 1 },
};

it("starts with the chestnut rocket alone", () => {
  expect(gearOf(NEW_PROGRESS)).toEqual([{ item: "rocket", worn: true }]);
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
  expect(progressWearing(RICH, "split")).toEqual({
    ...RICH,
    forks: { ...RICH.forks, core: "split" },
  });
  expect(progressWearing(RICH, "rocket").specials.worn).toEqual(["rocket"]);
  expect(progressWearing(RICH, "amber").talismans.worn).toEqual(["amber"]);
});

it("changes nothing for a thing that he uses already, or that he does not own", () => {
  expect(progressWearing(RICH, "pierce")).toBe(RICH);
  expect(progressWearing(RICH, "double")).toBe(RICH);
  expect(progressWearing(RICH, "clover")).toBe(RICH);
});
