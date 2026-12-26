import { describe, expect, it } from "vitest";
import {
  NEW_PROGRESS,
  STOCK_OF_CHAPTER_3,
  STOCK_OF_CHAPTER_4,
  STOCKS_OF_CHAPTER_5,
  STOCKS_OF_CHAPTER_7,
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
import { COMPANIONS, openGiftsIn } from "./gifts.ts";
import { TALISMAN_PRICES, TALISMANS } from "./talismans.ts";
import { NO_UPGRADES, POWER_PRICES, UPGRADE_NAMES, UPGRADES } from "./upgrades.ts";
import {
  canBuy,
  offersIn,
  isOpenIn,
  openChoiceIn,
  openForkIn,
  progressAfterBuy,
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
  withGift,
} from "./workshop.ts";
import type { CampaignProgress } from "../schema.ts";
import { NO_SPECIALS } from "./gear.ts";

/** A workshop of an early chapter: two steps of the strength, one step of the ways. */
const EARLY: Shop = {
  stock: {
    upgrades: { strength: 2, magazine: 1, charges: 0 },
    waySteps: { stones: 1, barrel: 0, drum: 0, coating: 0, top: 0, trigger: 0 },
    specials: ["rocket", "silk"],
    powerSteps: 1,
    talismans: ["pouch", "acorn"],
    talismanPlaces: 1,
  },
};
/** The workshop of the tutorial sells only spots. */
const SPOTS = shopOf({ stock: ONLY_SPOTS }, NEW_PROGRESS);
/** The same workshop at the fork of the stones. */
const FORK: Shop = { ...EARLY, fork: STONE_FORK };
/** A workshop of a later chapter: one more step of each thing. */
const LATE: Shop = {
  stock: {
    upgrades: { strength: 3, magazine: 2, charges: 1 },
    waySteps: { stones: 2, barrel: 1, drum: 0, coating: 0, top: 0, trigger: 0 },
    specials: ["rocket", "silk"],
    powerSteps: 2,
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
    expect(dealTalismans(owner, 2, always(0.99), 6)).toEqual(["scarab", "tooth"]);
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
    // From chapter 6 on: the ones for 250 or more (the river pearl, the thistle head, the tooth of the stag beetle,
    // the scarab amulet).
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
      missing: Math.max(price - 130, 0),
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
    const full = progressWith({ upgrades: { strength: 8, magazine: 5, charges: 2 } });
    for (const name of UPGRADE_NAMES) {
      expect(stateOf(LATE, full, name)).toEqual({ kind: "all" });
    }
    const strength = offersIn(EARLY, some).find(({ item }) => item === "strength");
    expect(strength?.steps).toEqual({ has: 2, here: 2, all: 8 });
  });

  it("are only spots in the tutorial, with no choice: Seven has the silk bomb from the start", () => {
    const drawings: Shop = { ...SPOTS, drawings: true };
    const guest = { ...NEW_PROGRESS, spots: 5, pollen: 30 };
    expect(guest.specials).toEqual({ owned: ["silk"], worn: ["silk"], places: 1 });
    expect(openChoiceIn(drawings, guest)).toBeNull();
    expect(progressAfterBuy(drawings, guest, "silk")).toBe(guest);
    expect(progressAfterBuy(drawings, guest, "spot").spots).toBe(6);
  });

  it("are only spots in the tutorial", () => {
    const few = progressWith({ spots: 3, pollen: 20 });
    expect(offersIn(SPOTS, few)).toEqual([
      { item: "spot", steps: null, state: { kind: "price", price: 15, missing: 0 } },
    ]);
  });

  it("cost half on easy, and the spots are not for sale there", () => {
    const poor = progressWith({ pollen: 60, spots: 3 });
    const price = UPGRADES.magazine.prices[0]!;
    const offer = offersIn(EARLY, poor, "easy").find(({ item }) => item === "magazine");
    const half = Math.ceil(price / 2);
    expect(offer?.state).toEqual({ kind: "price", price: half, missing: Math.max(half - 60, 0) });
    expect(offersIn(SPOTS, poor, "easy")).toEqual([
      { item: "spot", steps: null, state: { kind: "all" } },
    ]);
    expect(progressAfterBuy(SPOTS, poor, "spot", "easy")).toBe(poor);
    const rich = progressWith({ pollen: price });
    expect(progressAfterBuy(EARLY, rich, "magazine", "easy").pollen).toBe(price - half);
  });

  it("sell a spot that counts also after a change from hard with only one spot left", () => {
    const left = progressWith({ pollen: 15, spots: 1 });
    expect(progressAfterBuy(SPOTS, left, "spot", "normal")).toMatchObject({ spots: 4, pollen: 0 });
    expect(progressAfterBuy(SPOTS, left, "spot", "hard")).toMatchObject({ spots: 2, pollen: 0 });
  });

  it("have the ways of a fork only after the choice at it", () => {
    expect(stateOf(EARLY, NEW_PROGRESS, "pierce")).toBeUndefined();
    const split = progressWith({ ways: { split: 1 }, forks: { ...NO_FORKS, core: "split" } });
    // After the choice: the second way for many pollen, and the next step of the own way when the stock has it.
    expect(stateOf(FORK, split, "pierce")).toMatchObject({ kind: "price", price: WAY_PRICE });
    expect(stateOf(EARLY, split, "split")).toEqual({ kind: "most" });
    expect(stateOf(LATE, split, "split")).toMatchObject({ price: WAY_STEP_PRICES.stones[0] });
    const full = progressWith({ ...split, ways: { split: 4 } });
    expect(stateOf(LATE, full, "split")).toEqual({ kind: "all" });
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

  it("puts a new talisman and a new special weapon on at once", () => {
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
    expect(silk.pollen).toBe(1000 - SPECIAL_PRICES.silk);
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

describe("the workshops with the fork of the drum", () => {
  const plan = { stock: STOCKS_OF_CHAPTER_7.first, fork: DRUM_FORK };
  /** Seven at the first workshop of chapter 7, with these pollen. */
  const guest = (pollen: number) =>
    progressWith({
      pollen,
      shelf: ["maple", "nettle"],
      forks: {
        core: "pierce",
        coat: "chili",
        barrel: "long",
        drum: "plain",
        top: "fan",
        trigger: "plain",
      },
      ways: { pierce: 2, long: 1, chili: 1, fan: 1 },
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
    expect(stateOf(shopOf(plan, chosen), chosen, "refill")).toMatchObject({
      price: WAY_STEP_PRICES.drum[0],
    });
    const rich = buy({ ...chosen, pollen: WAY_PRICE + 120 }, "finale", "berries");
    expect(rich).toMatchObject({
      pollen: 0,
      forks: { drum: "finale" },
      ways: { refill: 1, finale: 1 },
      specials: { owned: ["rocket", "berries"], worn: ["berries"] },
    });
  });

  it("sell the third place for a talisman one time: then Seven wears three", () => {
    const ready = { ...buy(guest(0), "finale"), pollen: TALISMAN_PLACE_PRICE + 200 + 140 };
    const worn = buy(
      { ...ready, talismans: { owned: ["amber"], worn: ["amber"], places: 2 } },
      "talisman-place",
      "maple",
      "nettle",
    );
    expect(worn.talismans.worn).toEqual(["amber", "maple", "nettle"]);
    expect(worn).toMatchObject({ pollen: 0, talismans: { places: 3 } });
    expect(stateOf(shopOf(plan, worn), worn, "talisman-place")).toEqual({ kind: "all" });
    expect(stateOf(LATE, worn, "talisman-place")).toBeUndefined();
  });
});

describe("the workshops of chapter 4", () => {
  const plan = { stock: STOCK_OF_CHAPTER_4, fork: TOP_FORK };
  const PIERCER = progressWith({
    pollen: 0,
    shelf: ["pearl", "airbell"],
    forks: {
      core: "pierce",
      coat: "none",
      barrel: "double",
      drum: "refill",
      top: "none",
      trigger: "plain",
    },
    ways: { pierce: 3, double: 2, refill: 1 },
    upgrades: { strength: 4, magazine: 3, charges: 1 },
  });

  it("have the fork of the attachment: the way goes on top of his barrel", () => {
    const shop = shopOf(plan, PIERCER);
    expect(openForkIn(shop, PIERCER)).toBe(TOP_FORK);
    const chosen = progressAfterBuy(shop, PIERCER, "fan");
    expect(chosen).toMatchObject({
      forks: {
        core: "pierce",
        coat: "none",
        barrel: "double",
        drum: "refill",
        top: "fan",
        trigger: "plain",
      },
      ways: { pierce: 3, fan: 1, double: 2, refill: 1 },
      pollen: 0,
    });
    expect(openForkIn(shop, chosen)).toBeNull();
  });

  it("sell the other attachment for many pollen, and all steps of the stones", () => {
    const one = progressWith({
      ...PIERCER,
      pollen: 1000,
      ways: { ...PIERCER.ways, pierce: 1, fan: 1 },
      forks: { ...PIERCER.forks, top: "fan" },
    });
    const shop = shopOf(plan, one);
    expect(openForkIn(shop, one)).toBeNull();
    expect(stateOf(shop, one, "fan")).toMatchObject({ price: WAY_STEP_PRICES.top[0] });
    expect(stateOf(shop, one, "sight")).toMatchObject({ price: WAY_PRICE });
    expect(stateOf(shop, one, "split")).toMatchObject({ price: WAY_PRICE });
    // He uses the new attachment at once, on the same barrel, and owns both.
    expect(progressAfterBuy(shop, one, "sight")).toMatchObject({
      pollen: 1000 - WAY_PRICE,
      forks: { core: "pierce", top: "sight" },
      ways: { pierce: 1, fan: 1, sight: 1 },
    });
    const second = progressAfterBuy(shop, one, "pierce");
    expect(second).toMatchObject({ ways: { pierce: 2 }, forks: { core: "pierce", top: "fan" } });
    const third = progressAfterBuy(shop, second, "pierce");
    expect(third.ways.pierce).toBe(3);
    expect(stateOf(shop, third, "pierce")).toMatchObject({ price: WAY_STEP_PRICES.stones[2] });
  });

  it("sell one more step of the strength, the magazine and the barrel, and the touch-me-not, but no drum", () => {
    const rich = progressWith({ ...PIERCER, pollen: 2000, ways: { ...PIERCER.ways, sight: 1 } });
    const shop = shopOf(plan, rich);
    expect(stateOf(shop, rich, "strength")).toMatchObject({ price: 500 });
    expect(stateOf(shop, rich, "magazine")).toMatchObject({ price: 450 });
    expect(stateOf(shop, rich, "double")).toMatchObject({ price: WAY_STEP_PRICES.barrel[1] });
    // The fork of the drum is in chapter 7: also a player with a drum of an old save finds its steps only there.
    expect(stateOf(shop, rich, "refill")).toBeUndefined();
    expect(stateOf(shop, rich, "airbell")).toMatchObject({ price: TALISMAN_PRICES.airbell });
    const armed = progressAfterBuy(shop, rich, "balsam");
    expect(armed).toMatchObject({ pollen: 1880, specials: { worn: ["balsam"] } });
    const strong = progressAfterBuy(shop, armed, "strength");
    // Its last step comes in chapter 6.
    expect(stateOf(shop, strong, "strength")).toEqual({ kind: "most" });
  });

  it("have no attachment before its fork", () => {
    const early = shopOf({ stock: STOCK_OF_CHAPTER_3 }, PIERCER);
    const items = offersIn(early, PIERCER).map(({ item }) => item);
    expect(items).toContain("split");
    expect(items).not.toContain("fan");
  });
});

describe("the workshops of chapter 5", () => {
  const shopWith = (name: keyof typeof STOCKS_OF_CHAPTER_5): Shop => ({
    stock: { ...STOCKS_OF_CHAPTER_5[name], talismans: ["amber", "rubber"] },
  });
  const owner = progressWith({
    pollen: 2000,
    ways: { pierce: 3, double: 3, refill: 2, fan: 1 },
    forks: {
      core: "pierce",
      barrel: "double",
      drum: "refill",
      coat: "none",
      top: "fan",
      trigger: "plain",
    },
  });

  it("have the fork of the coating first: the way goes on top of all other parts", () => {
    const fork: Shop = { ...shopWith("fork"), fork: COATING_FORK };
    expect(openForkIn(fork, owner)).toBe(COATING_FORK);
    const resin = progressAfterBuy(fork, owner, "resin");
    expect(resin.pollen).toBe(2000);
    expect(resin.forks).toEqual({ ...owner.forks, coat: "resin" });
    expect(stateOf(fork, resin, "chili")).toMatchObject({ kind: "price", price: WAY_PRICE });
  });

  it("sell all steps of the coating in each workshop, and the cork after the fork", () => {
    let progress = progressAfterBuy({ ...shopWith("fork"), fork: COATING_FORK }, owner, "chili");
    expect(stateOf(shopWith("fork"), progress, "cork")).toBeUndefined();
    expect(stateOf(shopWith("first"), progress, "cork")).toMatchObject({ kind: "price" });
    progress = progressAfterBuy(shopWith("first"), progress, "chili");
    progress = progressAfterBuy(shopWith("first"), progress, "chili");
    progress = progressAfterBuy(shopWith("first"), progress, "chili");
    expect(progress.ways.chili).toBe(4);
    expect(progress.pollen).toBe(
      2000 - WAY_STEP_PRICES.coating.reduce((sum, price) => sum + price, 0),
    );
    expect(stateOf(shopWith("third"), progress, "chili")).toEqual({ kind: "all" });
  });

  it("give the attachment to a save from before 102.0 that took the coating in chapter 4", () => {
    const fork: Shop = { ...shopWith("fork"), fork: COATING_FORK };
    const old = progressWith({
      ...owner,
      ways: { pierce: 3, double: 3, chili: 1 },
      forks: { ...owner.forks, coat: "chili", top: "none" },
    });
    expect(openForkIn(fork, old)).toBe(TOP_FORK);
    const chosen = progressAfterBuy(fork, old, "sight");
    expect(chosen.forks).toMatchObject({ coat: "chili", top: "sight" });
    expect(openForkIn(fork, chosen)).toBeNull();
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
    expect(chapter1.pouch).toBeUndefined();
    expect(soldIn({ ...LATE.stock, talismans: 0 })).toMatchObject({
      charges: 1,
      double: 1,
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

describe("the gift of a workshop", () => {
  const shop: Shop = { ...EARLY, gifts: ["holster"] };
  const two: CampaignProgress = {
    ...NEW_PROGRESS,
    pollen: 500,
    specials: { owned: ["rocket", "silk"], worn: ["silk"], places: 1 },
  };

  it("is open until Seven takes it, and the workshop sells nothing before", () => {
    expect(isOpenIn(EARLY, two)).toBe(false);
    expect(isOpenIn(shop, two)).toBe(true);
    expect(progressAfterBuy(shop, two, "strength")).toBe(two);
    const taken = progressAfterBuy(shop, two, "holster");
    expect(isOpenIn(shop, taken)).toBe(false);
    expect(progressAfterBuy(shop, taken, "holster")).toBe(taken);
    expect(progressAfterBuy(shop, taken, "strength").upgrades.strength).toBe(1);
  });

  it("costs nothing: the holster gives a second place, and Seven carries the weapon that he left at home", () => {
    expect(progressAfterBuy(shop, two, "holster")).toEqual({
      ...two,
      gifts: ["holster"],
      specials: { owned: ["rocket", "silk"], worn: ["silk", "rocket"], places: 2 },
    });
  });

  it("does not give a third place to a player who has two already", () => {
    const old = { ...two, specials: { ...two.specials, places: 2 } };
    expect(withGift(old, "holster").specials).toEqual(old.specials);
  });

  it("is the little firefly in chapter 3: it changes nothing else", () => {
    expect(progressAfterBuy({ ...EARLY, gifts: ["firefly"] }, two, "firefly")).toEqual({
      ...two,
      gifts: ["firefly"],
    });
    expect(withGift({ ...two, gifts: ["firefly"] }, "firefly").gifts).toEqual(["firefly"]);
    // Of the two companions, only one flies with him.
    const friends: Shop = { ...EARLY, gifts: COMPANIONS };
    const taken = progressAfterBuy(friends, two, "butterfly");
    expect(taken.gifts).toEqual(["butterfly"]);
    expect(openGiftsIn(friends, taken)).toBeNull();
    expect(withGift(taken, "firefly")).toBe(taken);
  });

  it("is a part of the shop of its level", () => {
    expect(shopOf({ stock: ONLY_SPOTS, gifts: COMPANIONS }, NEW_PROGRESS).gifts).toBe(COMPANIONS);
  });
});
