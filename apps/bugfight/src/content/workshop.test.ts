import { describe, expect, it } from "vitest";
import { NEW_PROGRESS } from "./campaign.ts";
import { NO_FORKS, STONE_FORK, WAY_PRICE, WAY_STEP_PRICES } from "./forks.ts";
import { TALISMAN_PRICES, TALISMANS } from "./talismans.ts";
import { NO_UPGRADES, UPGRADES } from "./upgrades.ts";
import {
  canBuy,
  offersIn,
  openForkIn,
  progressAfterBuy,
  SPECIAL_PLACE_PRICE,
  SPECIAL_PRICES,
  type Shop,
  type WorkbenchItem,
  dealTalismans,
  ONLY_SPOTS,
  shopOf,
} from "./workshop.ts";
import type { CampaignProgress } from "../schema.ts";

/** A workshop of an early chapter: two steps of the strength, one step of the ways, one place for a special weapon. */
const EARLY: Shop = {
  stock: {
    upgrades: { strength: 2, magazine: 1, blast: 1, charges: 0 },
    waySteps: { core: 1, barrel: 0, drum: 0 },
    specials: ["silk"],
    specialPlaces: 1,
    talismans: ["pouch", "acorn"],
    talismanPlaces: 2,
  },
};
/** The workshop of the tutorial sells only spots. */
const SPOTS = shopOf({ stock: ONLY_SPOTS }, NEW_PROGRESS);
/** The same workshop at the fork of the stones. */
const FORK: Shop = { ...EARLY, fork: STONE_FORK };
/** A workshop of a later chapter: one more step of each thing, and the second place. */
const LATE: Shop = {
  stock: {
    upgrades: { strength: 3, magazine: 2, blast: 2, charges: 1 },
    waySteps: { core: 2, barrel: 1, drum: 0 },
    specials: ["silk"],
    specialPlaces: 2,
    talismans: ["amber"],
    talismanPlaces: 2,
  },
};

const progressWith = (part: Partial<CampaignProgress>): CampaignProgress => ({
  ...NEW_PROGRESS,
  ...part,
});

/** The state of the offer of a thing, or undefined: not for sale. */
const stateOf = (shop: Shop, progress: CampaignProgress, item: WorkbenchItem) =>
  offersIn(shop, progress).find((offer) => offer.item === item)?.state;

describe("the talismans of a workshop", () => {
  /** Dice that always show the same part of the range. */
  const always = (value: number) => () => value;

  it("are a random hand of the ones that Seven does not own, and each one comes only once", () => {
    const owner = progressWith({ talismans: { owned: ["pouch", "horn"], worn: [], places: 2 } });
    expect(dealTalismans(owner, 2, always(0))).toEqual(["acorn", "amber"]);
    expect(dealTalismans(owner, 2, always(0.99))).toEqual(["jelly", "clover"]);
    expect(dealTalismans(owner, 0, always(0))).toEqual([]);
    const collector = progressWith({
      talismans: { owned: TALISMANS.filter((one) => one !== "wing"), worn: [], places: 2 },
    });
    // He owns nearly all of them: there is only one left.
    expect(dealTalismans(collector, 2, always(0.5))).toEqual(["wing"]);
  });

  it("stay the ones that the game dealt", () => {
    const plan = { stock: { ...EARLY.stock, talismans: 2 }, fork: STONE_FORK };
    expect(shopOf(plan, NEW_PROGRESS).stock.talismans).toEqual([]);
    const shop = shopOf(plan, progressWith({ shelf: ["jelly", "wing"] }));
    expect(shop).toEqual({ ...FORK, stock: { ...EARLY.stock, talismans: ["jelly", "wing"] } });
  });
});

describe("the offers of a workshop", () => {
  it("show all things, also the ones that Seven cannot buy now, with the pollen that he lacks", () => {
    const progress = progressWith({ pollen: 130 });
    expect(offersIn(EARLY, progress).map(({ item }) => item)).toEqual([
      "strength",
      "magazine",
      "blast",
      "silk",
      "pouch",
      "acorn",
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
    const strength = offersIn(EARLY, some).find(({ item }) => item === "strength");
    expect(strength?.steps).toEqual({ has: 2, here: 2, all: 3 });
  });

  it("are only spots in the tutorial", () => {
    const few = progressWith({ spots: 3, pollen: 20 });
    expect(offersIn(SPOTS, few)).toEqual([
      { item: "spot", steps: null, state: { kind: "price", price: 15, missing: 0 } },
    ]);
  });

  it("have the ways of a fork only after the choice at it", () => {
    expect(stateOf(EARLY, NEW_PROGRESS, "pierce")).toBeUndefined();
    const split = progressWith({ ways: { split: 1 }, forks: { ...NO_FORKS, core: "split" } });
    // After the choice: the second way for many pollen, and the next step of the own way when the chapter sells it.
    expect(stateOf(FORK, split, "pierce")).toMatchObject({ kind: "price", price: WAY_PRICE });
    expect(stateOf(EARLY, split, "split")).toEqual({ kind: "most" });
    expect(stateOf(LATE, split, "split")).toMatchObject({ price: WAY_STEP_PRICES[0] });
    const full = progressWith({ ...split, ways: { split: 3 } });
    expect(stateOf(LATE, full, "split")).toEqual({ kind: "all" });
  });

  it("have the second place for a special weapon only after Seven has two of them", () => {
    expect(stateOf(LATE, NEW_PROGRESS, "special-place")).toBeUndefined();
    const specials = { owned: ["rocket" as const, "silk" as const], worn: [], places: 1 };
    const both = progressWith({ specials });
    expect(stateOf(LATE, both, "silk")).toEqual({ kind: "owned", worn: false });
    expect(stateOf(LATE, both, "special-place")).toMatchObject({ price: SPECIAL_PLACE_PRICE });
    expect(
      stateOf(LATE, progressWith({ specials: { ...specials, places: 2 } }), "special-place"),
    ).toEqual({ kind: "all" });
    // Chapter 1 sells no second place: the silk bomb stays there as bought.
    expect(stateOf(EARLY, both, "silk")).toEqual({ kind: "owned", worn: false });
    expect(stateOf(EARLY, both, "special-place")).toBeUndefined();
  });

  it("tell the talisman that Seven wears from one that he only owns", () => {
    const some = progressWith({
      talismans: { owned: ["pouch", "acorn"], worn: ["pouch"], places: 1 },
    });
    expect(stateOf(EARLY, some, "pouch")).toEqual({ kind: "owned", worn: true });
    expect(stateOf(EARLY, some, "acorn")).toEqual({ kind: "owned", worn: false });
  });

  it("can be bought when Seven has the pollen", () => {
    const offer = (item: WorkbenchItem, pollen: number) =>
      offersIn(EARLY, progressWith({ pollen })).find((one) => one.item === item)!;
    expect(canBuy(offer("silk", SPECIAL_PRICES.silk))).toBe(true);
    expect(canBuy(offer("silk", SPECIAL_PRICES.silk - 1))).toBe(false);
    expect(canBuy(offer("spot", 1000))).toBe(false);
  });
});

describe("a purchase", () => {
  const RICH = progressWith({ pollen: 1000 });

  it("takes the pollen and gives the next step of an upgrade", () => {
    expect(progressAfterBuy(EARLY, RICH, "strength")).toEqual({
      ...RICH,
      pollen: 1000 - UPGRADES.strength.prices[0]!,
      upgrades: { ...NO_UPGRADES, strength: 1 },
    });
  });

  it("gives a spot, and each next one costs more", () => {
    const few = progressWith({ spots: 3, pollen: 40 });
    const one = progressAfterBuy(EARLY, few, "spot");
    expect(one).toEqual({ ...few, spots: 4, pollen: 25 });
    const two = progressAfterBuy(EARLY, one, "spot");
    expect(two).toEqual({ ...few, spots: 5, pollen: 5 });
    // 5 pollen are too few for the third one.
    expect(progressAfterBuy(EARLY, two, "spot")).toBe(two);
  });

  it("puts a new talisman and a new special weapon on at once, and the second place holds both weapons", () => {
    const pouch = progressAfterBuy(EARLY, RICH, "pouch");
    expect(pouch.talismans).toEqual({ owned: ["pouch"], worn: ["pouch"], places: 2 });
    const acorn = progressAfterBuy(EARLY, pouch, "acorn");
    expect(acorn.talismans).toEqual({
      owned: ["pouch", "acorn"],
      worn: ["pouch", "acorn"],
      places: 2,
    });
    const silk = progressAfterBuy(LATE, RICH, "silk");
    expect(silk.specials).toEqual({ owned: ["rocket", "silk"], worn: ["silk"], places: 1 });
    const two = progressAfterBuy(LATE, silk, "special-place");
    expect(two.specials).toEqual({
      owned: ["rocket", "silk"],
      worn: ["silk", "rocket"],
      places: 2,
    });
    expect(two.pollen).toBe(1000 - SPECIAL_PRICES.silk - SPECIAL_PLACE_PRICE);
  });

  it("is only a way of the fork while it is open: one way for free, then the other one costs many pollen", () => {
    expect(openForkIn(EARLY, RICH)).toBeNull();
    expect(openForkIn(FORK, RICH)).toBe(STONE_FORK);
    expect(progressAfterBuy(FORK, RICH, "strength")).toBe(RICH);
    const pierce = progressAfterBuy(FORK, RICH, "pierce");
    expect(pierce).toEqual({
      ...RICH,
      ways: { pierce: 1 },
      forks: { ...NO_FORKS, core: "pierce" },
    });
    expect(openForkIn(FORK, pierce)).toBeNull();
    expect(progressAfterBuy(FORK, pierce, "pierce")).toBe(pierce);
    expect(progressAfterBuy(FORK, pierce, "split")).toEqual({
      ...RICH,
      pollen: 1000 - WAY_PRICE,
      ways: { pierce: 1, split: 1 },
      forks: { ...NO_FORKS, core: "split" },
    });
  });

  it("keeps both ways after a purchase of the second one, and a step of the other way puts it into use", () => {
    const split = progressWith({
      pollen: 1000,
      ways: { split: 1 },
      forks: { ...NO_FORKS, core: "split" },
    });
    const both = progressAfterBuy(LATE, split, "pierce");
    expect(both).toMatchObject({
      pollen: 1000 - WAY_PRICE,
      ways: { split: 1, pierce: 1 },
      forks: { core: "pierce" },
    });
    const more = progressAfterBuy(LATE, both, "split");
    expect(more).toMatchObject({ ways: { split: 2, pierce: 1 }, forks: { core: "split" } });
  });

  it("gives nothing that the workshop does not sell", () => {
    expect(progressAfterBuy(EARLY, RICH, "horn")).toBe(RICH);
    expect(progressAfterBuy(EARLY, RICH, "spot")).toBe(RICH);
  });
});
