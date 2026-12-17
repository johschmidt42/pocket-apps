import { describe, expect, it } from "vitest";
import {
  NEW_PROGRESS,
  STOCK_OF_CHAPTER_3,
  STOCK_OF_CHAPTER_4,
  STOCKS_OF_CHAPTER_5,
} from "./campaign.ts";
import {
  COATING_FORK,
  DRUM_FORK,
  NO_FORKS,
  STONE_FORK,
  TOP_FORK,
  WAY_PRICE,
  WAY_STEP_PRICES,
} from "./forks.ts";
import { TALISMAN_PRICES, TALISMANS } from "./talismans.ts";
import { NO_UPGRADES, POWER_PRICES, UPGRADE_NAMES, UPGRADES } from "./upgrades.ts";
import {
  canBuy,
  offersIn,
  openChoiceIn,
  openForkIn,
  priceFor,
  progressAfterBuy,
  SPECIAL_PLACE_PRICE,
  SPECIAL_PRICES,
  type Shop,
  type Sold,
  type WorkbenchItem,
  dealTalismans,
  newsOf,
  progressAfterWorkshop,
  soldIn,
  soldInAll,
  ONLY_SPOTS,
  TALISMAN_PLACE_PRICE,
  shopOf,
} from "./workshop.ts";
import type { CampaignProgress } from "../schema.ts";
import { NO_SPECIALS } from "./gear.ts";

/** A workshop of an early chapter: two steps of the strength, one step of the ways, one place for a special weapon. */
const EARLY: Shop = {
  stock: {
    upgrades: { strength: 2, magazine: 1, charges: 0 },
    waySteps: { stones: 1, barrel: 0, drum: 0, coating: 0, top: 0 },
    specials: ["rocket", "silk"],
    powerSteps: 1,
    specialPlaces: 1,
    talismans: ["pouch", "acorn"],
    talismanPlaces: 1,
  },
};
/** The workshop of the tutorial sells only spots. */
const SPOTS = shopOf({ stock: ONLY_SPOTS }, NEW_PROGRESS);
/** The same workshop at the fork of the stones. */
const FORK: Shop = { ...EARLY, fork: STONE_FORK };
/** A workshop of a later chapter: one more step of each thing, and the second place. */
const LATE: Shop = {
  stock: {
    upgrades: { strength: 3, magazine: 2, charges: 1 },
    waySteps: { stones: 2, barrel: 1, drum: 0, coating: 0, top: 0 },
    specials: ["rocket", "silk"],
    powerSteps: 2,
    specialPlaces: 2,
    talismans: ["amber"],
    talismanPlaces: 1,
  },
};

/** Seven took the rocket in the workshop of the tutorial. */
const ROCKET: CampaignProgress["specials"] = { owned: ["rocket"], worn: ["rocket"], places: 1 };
const progressWith = (part: Partial<CampaignProgress>): CampaignProgress => ({
  ...NEW_PROGRESS,
  specials: ROCKET,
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
    // In chapter 6, all talismans can come.
    expect(dealTalismans(owner, 2, always(0), 6)).toEqual(["acorn", "amber"]);
    expect(dealTalismans(owner, 2, always(0.99), 6)).toEqual(["tooth", "thistle"]);
    expect(dealTalismans(owner, 0, always(0), 8)).toEqual([]);
    const collector = progressWith({
      talismans: { owned: TALISMANS.filter((one) => one !== "wing"), worn: [], places: 2 },
    });
    // He owns nearly all of them: there is only one left.
    expect(dealTalismans(collector, 2, always(0.5), 6)).toEqual(["wing"]);
  });

  it("come only from their chapter on: the cheap ones first, the dear ones later", () => {
    const deck = (chapter: number) =>
      dealTalismans(progressWith({}), TALISMANS.length, always(0), chapter);
    // From chapter 1 on: the ones for less than 200 pollen.
    expect(deck(1)).toEqual(TALISMANS.filter((one) => TALISMAN_PRICES[one] < 200));
    expect(deck(2)).toEqual(deck(1));
    // From chapter 3 on: the ones for 200 too. Chapters 4 and 5 add nothing.
    expect(deck(3)).toEqual(TALISMANS.filter((one) => TALISMAN_PRICES[one] <= 200));
    expect(deck(5)).toEqual(deck(3));
    // From chapter 6 on: the ones for 250 or more (the river pearl, the thistle head, the tooth of the stag beetle).
    expect(deck(6)).toEqual([...TALISMANS]);
    expect(deck(7)).toEqual(deck(6));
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
      "rocket",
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
    const some = progressWith({ upgrades: { strength: 2, magazine: 2, charges: 0 } });
    expect(stateOf(EARLY, some, "strength")).toEqual({ kind: "most" });
    expect(stateOf(LATE, some, "strength")).toMatchObject({ kind: "price", price: 300 });
    expect(stateOf(LATE, some, "magazine")).toEqual({ kind: "most" });
    const full = progressWith({ upgrades: { strength: 5, magazine: 4, charges: 2 } });
    for (const name of UPGRADE_NAMES) {
      expect(stateOf(LATE, full, name)).toEqual({ kind: "all" });
    }
    const strength = offersIn(EARLY, some).find(({ item }) => item === "strength");
    expect(strength?.steps).toEqual({ has: 2, here: 2, all: 5 });
  });

  it("come in the tutorial after a gift: the rocket or the silk bomb for free, and then only spots", () => {
    const gift: Shop = { ...SPOTS, gift: true };
    const guest = { ...NEW_PROGRESS, spots: 5, pollen: 30 };
    expect(openChoiceIn(gift, guest)).toEqual(["rocket", "silk"]);
    expect(progressAfterBuy(gift, guest, "spot")).toBe(guest);
    const chosen = progressAfterBuy(gift, guest, "silk");
    expect(chosen).toEqual({
      ...guest,
      specials: { owned: ["silk"], worn: ["silk"], places: 1 },
    });
    expect(openChoiceIn(gift, chosen)).toBeNull();
    expect(progressAfterBuy(gift, chosen, "spot").spots).toBe(6);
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
    expect(stateOf(LATE, split, "split")).toMatchObject({ price: WAY_STEP_PRICES.stones[0] });
    const full = progressWith({ ...split, ways: { split: 3 } });
    expect(stateOf(LATE, full, "split")).toEqual({ kind: "all" });
  });

  it("have the second place for a special weapon only after Seven has two of them", () => {
    expect(stateOf(LATE, progressWith({}), "special-place")).toBeUndefined();
    const specials = { owned: ["rocket" as const, "silk" as const], worn: [], places: 1 };
    const both = progressWith({ specials });
    expect(stateOf(LATE, both, "special-place")).toMatchObject({ price: SPECIAL_PLACE_PRICE });
    expect(
      stateOf(LATE, progressWith({ specials: { ...specials, places: 2 } }), "special-place"),
    ).toEqual({ kind: "all" });
    // Chapter 1 sells no second place.
    expect(stateOf(EARLY, both, "special-place")).toBeUndefined();
  });

  it("sell the power of each special weapon as its next steps", () => {
    const steps = (shop: Shop, progress: CampaignProgress) =>
      offersIn(shop, progress).find(({ item }) => item === "rocket");
    expect(steps(EARLY, progressWith({ pollen: 500 }))).toEqual({
      item: "rocket",
      steps: { has: 1, here: 2, all: 4 },
      state: { kind: "price", price: POWER_PRICES[0], missing: 0 },
    });
    const strong = progressWith({ pollen: 500, powers: { rocket: 1 } });
    expect(steps(EARLY, strong)?.state).toEqual({ kind: "most" });
    expect(steps(LATE, strong)?.state).toMatchObject({ price: POWER_PRICES[1] });
    expect(steps(LATE, progressWith({ powers: { rocket: 3 } }))?.state).toEqual({ kind: "all" });
    // The steps of the rocket do not count for the silk bomb.
    expect(stateOf(EARLY, strong, "silk")).toMatchObject({ price: SPECIAL_PRICES.silk });
    const bought = progressAfterBuy(LATE, strong, "rocket");
    expect(bought).toMatchObject({ pollen: 500 - 200, powers: { rocket: 2 }, specials: ROCKET });
    expect(progressAfterBuy(LATE, strong, "silk").powers).toEqual({ rocket: 1 });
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
    // Two places, from a workshop of chapter 3.
    const roomy = { ...RICH, talismans: { ...RICH.talismans, places: 2 } };
    const pouch = progressAfterBuy(EARLY, roomy, "pouch");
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

describe("the workshops of chapter 3", () => {
  const plan = { stock: STOCK_OF_CHAPTER_3, fork: DRUM_FORK };
  /** Seven at the first workshop of chapter 3, with these pollen. */
  const guest = (pollen: number) =>
    progressWith({
      pollen,
      shelf: ["maple", "nettle"],
      forks: { core: "pierce", coat: "none", barrel: "long", drum: "plain", top: "none" },
      ways: { pierce: 2, long: 1 },
    });
  const buy = (progress: CampaignProgress, ...items: WorkbenchItem[]) =>
    items.reduce((now, item) => progressAfterBuy(shopOf(plan, now), now, item), progress);

  it("give one drum at the fork, and sell the other one and all new things after it", () => {
    const chosen = buy(guest(0), "refill");
    expect(chosen).toMatchObject({ forks: { drum: "refill" }, ways: { refill: 1 }, pollen: 0 });
    const items = offersIn(shopOf(plan, chosen), chosen).map(({ item }) => item);
    expect(items).toEqual(
      expect.arrayContaining(["refill", "finale", "berries", "maple", "nettle", "talisman-place"]),
    );
    expect(stateOf(shopOf(plan, chosen), chosen, "refill")).toEqual({ kind: "most" });
    const rich = buy({ ...chosen, pollen: WAY_PRICE + 120 }, "finale", "berries");
    expect(rich).toMatchObject({
      pollen: 0,
      forks: { drum: "finale" },
      ways: { refill: 1, finale: 1 },
      specials: { owned: ["rocket", "berries"], worn: ["berries"] },
    });
  });

  it("sell the second place for a talisman one time: then Seven wears two", () => {
    const ready = { ...buy(guest(0), "finale"), pollen: TALISMAN_PLACE_PRICE + 200 + 140 };
    const worn = buy(
      { ...ready, talismans: { owned: ["amber"], worn: ["amber"], places: 1 } },
      "talisman-place",
      "maple",
      "nettle",
    );
    expect(worn.talismans.worn).toEqual(["maple", "nettle"]);
    expect(worn).toMatchObject({ pollen: 0, talismans: { places: 2 } });
    expect(stateOf(shopOf(plan, worn), worn, "talisman-place")).toEqual({ kind: "all" });
    expect(stateOf(LATE, worn, "talisman-place")).toBeUndefined();
  });
});

describe("the workshops of chapter 4", () => {
  const plan = { stock: STOCK_OF_CHAPTER_4, fork: COATING_FORK };
  const PIERCER = progressWith({
    pollen: 0,
    shelf: ["pearl", "airbell"],
    forks: { core: "pierce", coat: "none", barrel: "double", drum: "refill", top: "none" },
    ways: { pierce: 3, double: 2, refill: 1 },
    upgrades: { strength: 4, magazine: 3, charges: 1 },
  });

  it("have the fork of the coating: the way goes on top of his stones", () => {
    const shop = shopOf(plan, PIERCER);
    expect(openForkIn(shop, PIERCER)).toBe(COATING_FORK);
    const chosen = progressAfterBuy(shop, PIERCER, "chili");
    expect(chosen).toMatchObject({
      forks: { core: "pierce", coat: "chili", barrel: "double", drum: "refill", top: "none" },
      ways: { pierce: 3, chili: 1, double: 2, refill: 1 },
      pollen: 0,
    });
    expect(openForkIn(shop, chosen)).toBeNull();
  });

  it("sell the other coating for many pollen, and all steps of the stones under it", () => {
    const one = progressWith({
      ...PIERCER,
      pollen: 1000,
      ways: { ...PIERCER.ways, pierce: 1, chili: 1 },
      forks: { ...PIERCER.forks, coat: "chili" },
    });
    const shop = shopOf(plan, one);
    expect(openForkIn(shop, one)).toBeNull();
    expect(stateOf(shop, one, "chili")).toEqual({ kind: "most" });
    expect(stateOf(shop, one, "resin")).toMatchObject({ price: WAY_PRICE });
    expect(stateOf(shop, one, "split")).toMatchObject({ price: WAY_PRICE });
    // He uses the new coating at once, on the same stones, and owns both.
    expect(progressAfterBuy(shop, one, "resin")).toMatchObject({
      pollen: 1000 - WAY_PRICE,
      forks: { core: "pierce", coat: "resin" },
      ways: { pierce: 1, chili: 1, resin: 1 },
    });
    const second = progressAfterBuy(shop, one, "pierce");
    expect(second).toMatchObject({ ways: { pierce: 2 }, forks: { core: "pierce", coat: "chili" } });
    const third = progressAfterBuy(shop, second, "pierce");
    expect(third.ways.pierce).toBe(3);
    expect(stateOf(shop, third, "pierce")).toEqual({ kind: "all" });
  });

  it("sell one more step of the strength, the magazine, the barrel and the drum, and the touch-me-not", () => {
    const rich = progressWith({ ...PIERCER, pollen: 2000, ways: { ...PIERCER.ways, resin: 1 } });
    const shop = shopOf(plan, rich);
    expect(stateOf(shop, rich, "strength")).toMatchObject({ price: 500 });
    expect(stateOf(shop, rich, "magazine")).toMatchObject({ price: 450 });
    expect(stateOf(shop, rich, "double")).toMatchObject({ price: WAY_STEP_PRICES.stones[1] });
    expect(stateOf(shop, rich, "refill")).toMatchObject({ price: WAY_STEP_PRICES.stones[0] });
    expect(stateOf(shop, rich, "airbell")).toMatchObject({ price: TALISMAN_PRICES.airbell });
    const armed = progressAfterBuy(shop, rich, "balsam");
    expect(armed).toMatchObject({ pollen: 1880, specials: { worn: ["balsam"] } });
    const strong = progressAfterBuy(shop, armed, "strength");
    expect(stateOf(shop, strong, "strength")).toEqual({ kind: "all" });
  });

  it("have no coating before its fork", () => {
    const early = shopOf({ stock: STOCK_OF_CHAPTER_3 }, PIERCER);
    const items = offersIn(early, PIERCER).map(({ item }) => item);
    expect(items).toContain("split");
    expect(items).not.toContain("chili");
  });
});

describe("the old key", () => {
  const worn = { owned: ["key"], worn: ["key"], places: 2 } satisfies CampaignProgress["talismans"];
  const rich = progressWith({ pollen: 1000, ways: { pierce: 1 } });

  it("takes 10 % off each price in the workshop, and only while Seven wears it", () => {
    const pricesWith = (talismans: CampaignProgress["talismans"]) =>
      offersIn(LATE, { ...rich, talismans }).flatMap(({ item, state }) =>
        state.kind === "price" ? [[item, state.price] as const] : [],
      );
    const full = new Map<string, number>(pricesWith({ ...worn, worn: [] }));
    expect(full.size).toBeGreaterThan(6);
    expect(pricesWith(worn)).toEqual(
      [...full].map(([item, price]) => [item, Math.round(price * 0.9)]),
    );
    expect(priceFor({ talismans: worn }, 10)).toBe(9);
  });

  it("costs its full price, and the next purchase is cheaper at once", () => {
    const shop: Shop = { stock: { ...LATE.stock, talismans: ["key", "amber"] } };
    const bought = progressAfterBuy(shop, rich, "key");
    expect(bought.pollen).toBe(1000 - TALISMAN_PRICES.key);
    const next = progressAfterBuy(shop, bought, "amber");
    expect(bought.pollen - next.pollen).toBe(Math.round(TALISMAN_PRICES.amber * 0.9));
    // Also the second way of a fork: he pays less, and has both ways.
    const second = progressAfterBuy(shop, bought, "split");
    expect(bought.pollen - second.pollen).toBe(Math.round(WAY_PRICE * 0.9));
    expect(second.ways).toEqual({ pierce: 1, split: 1 });
  });

  it("lets Seven buy a thing that he cannot pay without it", () => {
    const poor = progressWith({ pollen: 110, talismans: { owned: ["key"], worn: [], places: 2 } });
    expect(stateOf(LATE, poor, "amber")).toEqual({ kind: "price", price: 120, missing: 10 });
    expect(stateOf(LATE, { ...poor, talismans: worn }, "amber")).toMatchObject({ missing: 0 });
  });
});

describe("the workshops of chapter 5", () => {
  const shopWith = (name: keyof typeof STOCKS_OF_CHAPTER_5): Shop => ({
    stock: { ...STOCKS_OF_CHAPTER_5[name], talismans: ["key", "rubber"] },
  });
  const owner = progressWith({
    pollen: 2000,
    ways: { pierce: 3, double: 3, refill: 2, chili: 1 },
    forks: { core: "pierce", barrel: "double", drum: "refill", coat: "chili", top: "none" },
  });

  it("have the fork of the attachment first: the way goes on top of all other parts", () => {
    const fork: Shop = { ...shopWith("fork"), fork: TOP_FORK };
    expect(openForkIn(fork, owner)).toBe(TOP_FORK);
    const crank = progressAfterBuy(fork, owner, "crank");
    expect(crank.pollen).toBe(2000);
    expect(crank.forks).toEqual({ ...owner.forks, top: "crank" });
    expect(stateOf(fork, crank, "fan")).toMatchObject({ kind: "price", price: WAY_PRICE });
  });

  it("sell one more step of the attachment in each workshop, and the cork after the fork", () => {
    let progress = progressAfterBuy({ ...shopWith("fork"), fork: TOP_FORK }, owner, "fan");
    expect(stateOf(shopWith("fork"), progress, "cork")).toBeUndefined();
    expect(stateOf(shopWith("first"), progress, "cork")).toMatchObject({ kind: "price" });
    expect(stateOf(shopWith("first"), progress, "fan")).toEqual({ kind: "most" });
    for (const name of ["second", "third"] as const) {
      progress = progressAfterBuy(shopWith(name), progress, "fan");
    }
    expect(progress.ways.fan).toBe(3);
    expect(progress.pollen).toBe(2000 - WAY_STEP_PRICES.top[0] - WAY_STEP_PRICES.top[1]);
    expect(stateOf(shopWith("third"), progress, "fan")).toEqual({ kind: "all" });
  });
});

describe("the news of a workshop", () => {
  /** Why each offer of the shop is news, for the things that are news. */
  const newsIn = (shop: Shop, before: Sold | null, progress: CampaignProgress) =>
    Object.fromEntries(
      offersIn(shop, progress).flatMap((offer) => {
        const news = newsOf(offer, before, progress);
        return news === null ? [] : [[offer.item, news]];
      }),
    );
  /** Seven took the piercing stones and the rocket in chapter 1, and he has many pollen. */
  const ARMED: CampaignProgress = {
    ...NEW_PROGRESS,
    pollen: 5000,
    spots: 3,
    ways: { pierce: 1 },
    specials: { owned: ["rocket"], worn: ["rocket"], places: 1 },
  };

  it("knows the most steps of each thing that a workshop sells, without the random talismans", () => {
    const chapter1 = soldIn({ ...EARLY.stock, talismans: 2, talismanPlaces: 2 });
    expect(chapter1).toMatchObject({ strength: 2, magazine: 1, pierce: 1, split: 1, rocket: 2 });
    expect(chapter1["talisman-place"]).toBe(1);
    expect(chapter1.charges).toBeUndefined();
    expect(chapter1["special-place"]).toBeUndefined();
    expect(chapter1.pouch).toBeUndefined();
    expect(soldIn({ ...LATE.stock, talismans: 0 })).toMatchObject({
      charges: 1,
      double: 1,
      "special-place": 1,
    });
    expect(soldInAll([])).toEqual({});
    expect(soldInAll([{ strength: 2, rocket: 1 }, { strength: 3 }])).toEqual({
      strength: 3,
      rocket: 1,
    });
  });

  it("marks nothing in the first workshop that sells things: all things there are new", () => {
    expect(newsIn(EARLY, null, ARMED)).toEqual({});
  });

  it("marks the things that no workshop before sold, and the step of a special weapon that Seven got as a gift", () => {
    expect(newsIn(EARLY, { strength: 1 }, ARMED)).toEqual({
      magazine: "new",
      split: "new",
      rocket: "step",
      silk: "new",
      pouch: "new",
      acorn: "new",
    });
  });

  it("marks nothing in a workshop that sells the same things as the one before, with talismans that Seven saw", () => {
    const before = soldIn({ ...EARLY.stock, talismans: 2 });
    const seen: CampaignProgress = { ...ARMED, seenTalismans: ["pouch", "acorn"] };
    expect(newsIn(EARLY, before, seen)).toEqual({});
    // A thing that Seven did not buy before is not news, also when he has none of it.
    expect(newsIn(EARLY, before, { ...seen, specials: NO_SPECIALS })).toEqual({});
    // A talisman that no workshop laid out for him is new.
    expect(newsIn(EARLY, before, { ...seen, seenTalismans: ["pouch"] })).toEqual({ acorn: "new" });
  });

  it("marks the new steps of the things that Seven has in a later chapter, also when he did not buy all steps before", () => {
    const before = soldIn({ ...EARLY.stock, talismans: 2 });
    const progress: CampaignProgress = {
      ...ARMED,
      upgrades: { strength: 1, magazine: 0, charges: 0 },
      // He took the double barrel at the fork of this workshop: the long barrel is new.
      ways: { pierce: 1, double: 1 },
      seenTalismans: ["amber"],
      specials: { owned: ["rocket", "silk"], worn: ["rocket"], places: 1 },
    };
    expect(newsIn(LATE, before, progress)).toEqual({
      strength: "step",
      charges: "new",
      pierce: "step",
      rocket: "step",
      silk: "step",
      long: "new",
      "special-place": "new",
    });
  });

  it("marks a place for a talisman as new while Seven has all the places that were for sale before", () => {
    const shop: Shop = { stock: { ...EARLY.stock, talismans: [], talismanPlaces: 3 } };
    const before: Sold = { ...soldIn({ ...EARLY.stock, talismans: 0 }), "talisman-place": 1 };
    const places = (count: number) => ({ ...ARMED.talismans, places: count });
    expect(newsIn(shop, before, { ...ARMED, talismans: places(2) })["talisman-place"]).toBe("new");
    expect(
      newsIn(shop, before, { ...ARMED, talismans: places(1) })["talisman-place"],
    ).toBeUndefined();
  });

  it("does not mark a thing that Seven has in full, a talisman that he owns, or the spots", () => {
    const progress: CampaignProgress = {
      ...ARMED,
      spots: 1,
      upgrades: { strength: 2, magazine: 1, charges: 0 },
      powers: { rocket: 1 },
      talismans: { owned: ["pouch"], worn: ["pouch"], places: 1 },
    };
    expect(newsIn(EARLY, { strength: 1 }, progress)).toEqual({
      split: "new",
      silk: "new",
      acorn: "new",
    });
  });

  it("knows the talismans of a workshop as seen when Seven leaves it", () => {
    const after = progressAfterWorkshop({
      ...ARMED,
      shelf: ["acorn", "pouch"],
      seenTalismans: ["pouch"],
    });
    expect(after.shelf).toBeNull();
    expect(after.seenTalismans).toEqual(["pouch", "acorn"]);
    expect(progressAfterWorkshop({ ...ARMED, shelf: null }).seenTalismans).toEqual([]);
  });
});
