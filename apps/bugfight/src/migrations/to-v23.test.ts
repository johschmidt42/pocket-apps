import { expect, it } from "vitest";
import { toV23 } from "./to-v23.ts";

/** Data of schema version 22, as Bugfight 99.0 wrote it. */
const V22 = {
  setup: { scene: "cellar", primary: "seeds", special: "cork", talismans: ["amber"] },
  records: { games: 80, wins: 51, bestPollen: 260 },
  campaign: {
    cleared: ["first-wings", "drum-workshop", "picnic-lawn", "potting-workshop"],
    pollen: 340,
    upgrades: { strength: 5, magazine: 4, charges: 2 },
    spots: 7,
    forks: { core: "split", coat: "resin", barrel: "long", drum: "finale", top: "sight" },
    ways: { split: 3, long: 3, resin: 2, finale: 2, sight: 2 },
    specials: { owned: ["silk", "rocket", "berries"], worn: ["berries"], places: 1 },
    powers: {},
    talismans: { owned: ["pouch"], worn: ["pouch"], places: 2 },
    shelf: null,
    seenTalismans: ["pouch"],
    earned: { "first-wings": 23 },
    bonuses: { noDamage: [], allPollen: [] },
  },
  flow: "levels",
};

it("gives both gifts to a player who was in their workshops: he carries a second special weapon, and keeps his drum", () => {
  expect(toV23(V22)).toEqual({
    ...V22,
    campaign: {
      ...V22.campaign,
      gifts: ["firefly", "holster"],
      specials: {
        owned: ["silk", "rocket", "berries"],
        worn: ["berries", "silk"],
        places: 2,
      },
    },
  });
});

it("gives only the firefly in chapter 4, and nothing in chapter 2", () => {
  const at = (cleared: string[]) => ({ ...V22, campaign: { ...V22.campaign, cleared } });
  const picnic = at(["drum-workshop"]);
  expect(toV23(picnic)).toEqual({
    ...picnic,
    campaign: { ...picnic.campaign, gifts: ["firefly"] },
  });
  const forest = at(["first-wings"]);
  expect(toV23(forest)).toEqual({ ...forest, campaign: { ...forest.campaign, gifts: [] } });
});

it("keeps two places of an old save, and gives a second weapon only to a player who owns one", () => {
  const withSpecials = (specials: object) => ({
    ...V22,
    campaign: { ...V22.campaign, specials },
  });
  const two = { owned: ["silk", "rocket"], worn: ["silk"], places: 2 };
  expect(toV23(withSpecials(two))).toMatchObject({ campaign: { specials: two } });
  const one = { owned: ["silk"], worn: ["silk"], places: 1 };
  expect(toV23(withSpecials(one))).toMatchObject({
    campaign: { specials: { ...one, places: 2 } },
  });
});

it("rejects data without a campaign", () => {
  expect(() => toV23({ setup: V22.setup })).toThrow();
});
