import { describe, expect, it } from "vitest";
import { NEW_PROGRESS } from "./campaign.ts";
import { NO_FORKS, STONE_FORK, WAY_PRICE, WAY_STEP_PRICES } from "./forks.ts";
import { TALISMAN_PRICES } from "./talismans.ts";
import { NO_UPGRADES, UPGRADES } from "./upgrades.ts";
import {
  canTake,
  offersIn,
  ONLY_SPOTS,
  progressAfterBuy,
  SPECIAL_PLACE_PRICE,
  SPECIAL_PRICES,
  type Shop,
  type WorkbenchItem,
} from "./workshop.ts";
import type { CampaignProgress } from "../schema.ts";

/** A workshop of an early chapter: two steps of the strength, one step of the ways, one place for a special weapon. */
const EARLY: Shop = {
  stock: {
    upgrades: { strength: 2, magazine: 1, blast: 1, charges: 0 },
    waySteps: { core: 1, barrel: 0 },
    specials: ["silk"],
    specialPlaces: 1,
    talismans: ["pouch", "eggshell"],
  },
};
/** The same workshop at the fork of the stones. */
const FORK: Shop = { ...EARLY, fork: STONE_FORK };
/** A workshop of a later chapter: one more step of each thing, and the second place. */
const LATE: Shop = {
  stock: {
    upgrades: { strength: 3, magazine: 2, blast: 2, charges: 1 },
    waySteps: { core: 2, barrel: 1 },
    specials: ["silk"],
    specialPlaces: 2,
    talismans: ["amber"],
  },
};

const progressWith = (part: Partial<CampaignProgress>): CampaignProgress => ({
  ...NEW_PROGRESS,
  ...part,
});

/** The state of the offer of a thing, or undefined: not for sale. */
const stateOf = (shop: Shop, progress: CampaignProgress, item: WorkbenchItem, free = false) =>
  offersIn(shop, progress, free).find((offer) => offer.item === item)?.state;

describe("the offers of a workshop", () => {
  it("show all things, also the ones that Seven cannot buy now, with the pollen that he lacks", () => {
    const progress = progressWith({ pollen: 130 });
    expect(offersIn(EARLY, progress, false).map(({ item }) => item)).toEqual([
      "strength",
      "magazine",
      "blast",
      "silk",
      "pouch",
      "eggshell",
      "spot",
    ]);
    const price = UPGRADES.strength.prices[0]!;
    expect(stateOf(EARLY, progress, "strength")).toEqual({
      kind: "price",
      price,
      missing: price - 130,
    });
    expect(stateOf(EARLY, progress, "pouch")).toEqual({
      kind: "price",
      price: TALISMAN_PRICES.pouch,
      missing: 0,
    });
    expect(stateOf(EARLY, progress, "spot")).toEqual({ kind: "all" });
  });

  it("tell a step that a later chapter sells from a thing that is at its end", () => {
    const some = progressWith({ upgrades: { strength: 2, magazine: 2, blast: 0, charges: 0 } });
    expect(stateOf(EARLY, some, "strength")).toEqual({ kind: "most" });
    expect(stateOf(LATE, some, "strength")).toMatchObject({ kind: "price", price: 300 });
    expect(stateOf(LATE, some, "magazine")).toEqual({ kind: "all" });
    const strength = offersIn(EARLY, some, false).find(({ item }) => item === "strength");
    expect(strength?.steps).toEqual({ has: 2, here: 2, all: 3 });
  });

  it("are only spots in the tutorial", () => {
    const few = progressWith({ spots: 3, pollen: 20 });
    expect(offersIn({ stock: ONLY_SPOTS }, few, false)).toEqual([
      { item: "spot", steps: null, state: { kind: "price", price: 15, missing: 0 } },
    ]);
  });

  it("have the ways of a fork only at the fork or after it", () => {
    expect(stateOf(EARLY, NEW_PROGRESS, "pierce")).toBeUndefined();
    expect(stateOf(FORK, NEW_PROGRESS, "pierce", true)).toEqual({ kind: "free" });
    const split = progressWith({ ways: { split: 1 }, forks: { ...NO_FORKS, core: "split" } });
    expect(stateOf(FORK, split, "split", true)).toEqual({ kind: "taken" });
    expect(stateOf(FORK, split, "pierce", true)).toEqual({ kind: "free" });
    // Later: the second way for many pollen, and the next step of the own way when the chapter sells it.
    expect(stateOf(EARLY, split, "pierce")).toMatchObject({ kind: "price", price: WAY_PRICE });
    expect(stateOf(EARLY, split, "split")).toEqual({ kind: "most" });
    expect(stateOf(LATE, split, "split")).toMatchObject({ price: WAY_STEP_PRICES[0] });
    const full = progressWith({ ...split, ways: { split: 3 } });
    expect(stateOf(LATE, full, "split")).toEqual({ kind: "all" });
  });

  it("have the second place for a special weapon only after Seven has two of them", () => {
    expect(stateOf(LATE, NEW_PROGRESS, "special-place")).toBeUndefined();
    const specials = { owned: ["rocket" as const, "silk" as const], worn: [], places: 1 };
    const both = progressWith({ specials });
    expect(stateOf(LATE, both, "silk")).toEqual({ kind: "all" });
    expect(stateOf(LATE, both, "special-place")).toMatchObject({ price: SPECIAL_PLACE_PRICE });
    expect(
      stateOf(LATE, progressWith({ specials: { ...specials, places: 2 } }), "special-place"),
    ).toEqual({ kind: "all" });
    // Chapter 1 sells no second place: the silk bomb stays there as bought.
    expect(stateOf(EARLY, both, "silk")).toEqual({ kind: "all" });
    expect(stateOf(EARLY, both, "special-place")).toBeUndefined();
  });

  it("can be taken when they are free, or when Seven has the pollen", () => {
    const offer = (item: WorkbenchItem, pollen: number, free = false) =>
      offersIn(FORK, progressWith({ pollen }), free).find((one) => one.item === item)!;
    expect(canTake(offer("pierce", 0, true))).toBe(true);
    expect(canTake(offer("silk", SPECIAL_PRICES.silk))).toBe(true);
    expect(canTake(offer("silk", SPECIAL_PRICES.silk - 1))).toBe(false);
    expect(canTake(offer("spot", 1000))).toBe(false);
  });
});

describe("a purchase", () => {
  const RICH = progressWith({ pollen: 1000 });

  it("takes the pollen and gives the next step of an upgrade", () => {
    expect(progressAfterBuy(EARLY, RICH, "strength", false)).toEqual({
      ...RICH,
      pollen: 1000 - UPGRADES.strength.prices[0]!,
      upgrades: { ...NO_UPGRADES, strength: 1 },
    });
  });

  it("gives a spot, and each next one costs more", () => {
    const few = progressWith({ spots: 3, pollen: 40 });
    const one = progressAfterBuy(EARLY, few, "spot", false);
    expect(one).toEqual({ ...few, spots: 4, pollen: 25 });
    const two = progressAfterBuy(EARLY, one, "spot", false);
    expect(two).toEqual({ ...few, spots: 5, pollen: 5 });
    // 5 pollen are too few for the third one.
    expect(progressAfterBuy(EARLY, two, "spot", false)).toBe(two);
  });

  it("puts a new talisman and a new special weapon on at once, and the second place holds both weapons", () => {
    const pouch = progressAfterBuy(EARLY, RICH, "pouch", false);
    expect(pouch.talismans).toEqual({ owned: ["pouch"], worn: ["pouch"], places: 1 });
    const shell = progressAfterBuy(EARLY, pouch, "eggshell", false);
    expect(shell.talismans).toEqual({
      owned: ["pouch", "eggshell"],
      worn: ["eggshell"],
      places: 1,
    });
    const silk = progressAfterBuy(LATE, RICH, "silk", false);
    expect(silk.specials).toEqual({ owned: ["rocket", "silk"], worn: ["silk"], places: 1 });
    const two = progressAfterBuy(LATE, silk, "special-place", false);
    expect(two.specials).toEqual({
      owned: ["rocket", "silk"],
      worn: ["silk", "rocket"],
      places: 2,
    });
    expect(two.pollen).toBe(1000 - SPECIAL_PRICES.silk - SPECIAL_PLACE_PRICE);
  });

  it("changes the free way at the fork as often as the player wants, and he keeps only the last one", () => {
    const pierce = progressAfterBuy(FORK, RICH, "pierce", true);
    expect(pierce).toEqual({
      ...RICH,
      ways: { pierce: 1 },
      forks: { ...NO_FORKS, core: "pierce" },
    });
    expect(progressAfterBuy(FORK, pierce, "pierce", true)).toBe(pierce);
    const split = progressAfterBuy(FORK, pierce, "split", true);
    expect(split).toEqual({ ...RICH, ways: { split: 1 }, forks: { ...NO_FORKS, core: "split" } });
  });

  it("keeps both ways after a purchase of the second one, and a step of the other way puts it into use", () => {
    const split = progressWith({
      pollen: 1000,
      ways: { split: 1 },
      forks: { ...NO_FORKS, core: "split" },
    });
    const both = progressAfterBuy(LATE, split, "pierce", false);
    expect(both).toMatchObject({
      pollen: 1000 - WAY_PRICE,
      ways: { split: 1, pierce: 1 },
      forks: { core: "pierce" },
    });
    const more = progressAfterBuy(LATE, both, "split", false);
    expect(more).toMatchObject({ ways: { split: 2, pierce: 1 }, forks: { core: "split" } });
  });

  it("gives nothing that the workshop does not sell", () => {
    expect(progressAfterBuy(EARLY, RICH, "horn", false)).toBe(RICH);
    expect(progressAfterBuy(EARLY, RICH, "spot", false)).toBe(RICH);
  });
});
