import { describe, expect, it } from "vitest";
import {
  CAMPAIGN_LEVELS,
  progressOfAll,
  STOCK_OF_CHAPTER_3,
  STOCK_OF_CHAPTER_4,
  STOCKS_OF_CHAPTER_5,
} from "../content/campaign.ts";
import { FORK_WAYS, FORKS, STONE_FORK } from "../content/forks.ts";
import { gearOf } from "../content/gear.ts";
import { TALISMAN_CHAPTERS, TALISMANS } from "../content/talismans.ts";
import { SPECIAL_WEAPONS } from "../content/weapons.ts";
import { offersIn, shopOf, type Offer, type WorkbenchItem } from "../content/workshop.ts";
import type { CampaignProgress } from "../schema.ts";
import {
  BENCH_PLACES,
  CHOICE_MATS,
  firstPageOf,
  matsOf,
  pageOf,
  placed,
  saleOn,
  SHOP_PAGES,
  shopLayoutOf,
  zoneOf,
} from "./bench-places.ts";

/** Seven with all things of the campaign. */
/**
 * The talismans that Seven can own now: the ones of the built chapters (1 to 6), and the river pearl of a save game from
 * before 78.0 (then chapter 4 sold it). The talismans of chapters 7 and 8 need a larger bench when those chapters come.
 */
const OWNABLE = TALISMANS.filter(
  (talisman) => TALISMAN_CHAPTERS[talisman] <= 6 || talisman === "pearl",
);

const ALL: CampaignProgress = {
  ...progressOfAll(),
  ways: Object.fromEntries(FORK_WAYS.map((way) => [way, 3])),
  // No workshop sells the whirl spring and the air vortex yet: the bench of the gear has no places for them.
  specials: {
    owned: SPECIAL_WEAPONS.filter((special) => !["spring", "vortex"].includes(special)),
    worn: ["silk", "rocket"],
    places: 2,
  },
  talismans: { owned: OWNABLE, worn: ["horn"], places: 1 },
};

describe("the places on the workbench", () => {
  it("give each thing of each workshop its own place", () => {
    for (const { level } of CAMPAIGN_LEVELS) {
      if (level.kind !== "workshop") continue;
      for (const progress of [progressOfAll(), ALL]) {
        const shop = shopOf(level, {
          ...progress,
          shelf: TALISMANS.slice(0, level.stock.talismans),
        });
        const items = offersIn(shop, progress).map(({ item }) => item);
        // A large workshop opens with its first page: each one sells something there.
        const large = shopLayoutOf(items, "spitter") !== "shop";
        expect(!large || items.some((item) => pageOf(item) === SHOP_PAGES[0])).toBe(true);
        for (const page of SHOP_PAGES) {
          const layout = shopLayoutOf(items, page);
          const things = placed(items, layout);
          const own = items.filter(
            (item) => layout === "shop" || pageOf(item) === page || pageOf(item) === null,
          );
          expect(things.map(({ item }) => item)).toEqual(own);
          expect(new Set(things.map(({ place }) => place)).size).toBe(own.length);
        }
      }
    }
  });

  const STOCKS = [
    ["chapter 3", STOCK_OF_CHAPTER_3],
    ["chapter 4", STOCK_OF_CHAPTER_4],
    ["chapter 5", STOCKS_OF_CHAPTER_5.third],
  ] as const;
  it.each(
    STOCKS.flatMap(([name, stock]) => SHOP_PAGES.map((page) => [page, name, stock] as const)),
  )(
    "have room on the page %s for all its things of a workshop of %s, and none lies over another one",
    (page, _, stock) => {
      const shop = shopOf({ stock }, { ...ALL, shelf: TALISMANS.slice(0, stock.talismans) });
      const items = offersIn(shop, ALL).map(({ item }) => item);
      expect(shopLayoutOf(items, page)).toBe(page);
      const things = placed(items, page);
      // The pot of paint for a spot stands on each page.
      expect(things.map(({ item }) => item)).toEqual(
        items.filter((item) => item === "spot" || pageOf(item) === page),
      );
      const places = things.map(({ place }) => BENCH_PLACES[place]);
      for (const [index, one] of places.entries()) {
        for (const other of places.slice(index + 1)) {
          expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(135);
        }
      }
      const mats = matsOf(items, page);
      // Each decision between two ways has its own mat. The other pages have one.
      const forks = new Set(
        things.flatMap(({ item }) => FORKS.filter((fork) => fork.ways.some((way) => way === item))),
      );
      expect(mats).toHaveLength(page === "spitter" ? forks.size : 1);
      // Each thing lies on the mat. (The pot of paint stands on the bench.)
      for (const { item, place } of things) {
        if (zoneOf(item) === null) continue;
        const { x, y } = BENCH_PLACES[place];
        const under = mats.filter(
          (mat) => Math.abs(x - mat.x) < mat.width / 2 && Math.abs(y - mat.y) < mat.height / 2,
        );
        expect(under.length).toBeGreaterThan(0);
      }
    },
  );

  it("have room for all the gear that Seven can own", () => {
    const items = gearOf(ALL).map(({ item }) => item);
    const things = placed(items, "gear");
    expect(things.map(({ item }) => item)).toEqual(items);
    expect(new Set(things.map(({ place }) => place)).size).toBe(items.length);
    // The stones and their coating lie side by side in one row, the pairs of the barrel and the drum in the next one, and the
    // pair of the attachment under them.
    expect(things.slice(0, 10)).toEqual([
      { item: "pierce", place: "g1" },
      { item: "split", place: "g2" },
      { item: "double", place: "h1" },
      { item: "long", place: "h2" },
      { item: "refill", place: "h3" },
      { item: "finale", place: "h4" },
      { item: "chili", place: "g3" },
      { item: "resin", place: "g4" },
      { item: "fan", place: "i1" },
      { item: "sight", place: "i2" },
    ]);
    const places = things.map(({ place }) => BENCH_PLACES[place]);
    for (const [index, one] of places.entries()) {
      for (const other of places.slice(index + 1)) {
        expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(135);
      }
    }
  });

  it("keep the place of each way: the coating lies under the stones in the workshop, and beside them in the gear", () => {
    expect(placed(["split", "chili", "resin", "silk"], "spitter")).toEqual([
      { item: "split", place: "p2" },
      { item: "chili", place: "q1" },
      { item: "resin", place: "q2" },
    ]);
    expect(placed(["split", "resin"], "gear")).toEqual([
      { item: "split", place: "g2" },
      { item: "resin", place: "g4" },
    ]);
  });

  it("are the two big ones at a fork, each in the middle of its mat", () => {
    const things = placed(STONE_FORK.ways, "choice");
    expect(things).toEqual([
      { item: "pierce", place: "left" },
      { item: "split", place: "right" },
    ]);
    for (const place of ["left", "right"] as const) {
      expect(BENCH_PLACES[place].x).toBe(CHOICE_MATS[place].x);
    }
    expect(placed([], "choice")).toEqual([]);
  });

  it("leave out a thing without a place in the layout", () => {
    expect(placed(["strength", "pierce", "spot"], "gear")).toEqual([
      { item: "pierce", place: "g1" },
    ]);
  });

  it("lie on the mats: one for each zone with things, as high as its rows", () => {
    expect(matsOf(["spot"], "shop")).toEqual([]);
    const [stones, barrel, basics, special, ...others] = matsOf(
      ["strength", "magazine", "pierce", "double", "silk"],
      "shop",
    );
    expect(others).toEqual([]);
    for (const [mat, item] of [
      [stones!, "a1"],
      // The tray of the barrel has room for both ways.
      [barrel!, "a4"],
      [basics!, "m2"],
      [special!, "c1"],
    ] as const) {
      const { x, y } = BENCH_PLACES[item];
      expect(Math.abs(x - mat.x)).toBeLessThan(mat.width / 2);
      expect(Math.abs(y - mat.y)).toBeLessThan(mat.height / 2);
    }
    // Each decision has its own mat, also with only one of its ways, and none lies over another one.
    for (const layout of ["spitter", "gear"] as const) {
      const ways = matsOf(["pierce", "chili", "double", "refill", "fan"], layout);
      expect(ways).toHaveLength(5);
      ways.forEach((one, index) => {
        for (const other of ways.slice(index + 1)) {
          const beside = Math.abs(one.x - other.x) >= (one.width + other.width) / 2;
          const under = Math.abs(one.y - other.y) >= (one.height + other.height) / 2;
          expect(beside || under).toBe(true);
        }
      });
    }
  });
});

it("opens a workshop on the first page with something to buy, and on the colors with nothing left", () => {
  const offer = (item: WorkbenchItem, state: Offer["state"]): Offer => ({
    item,
    steps: null,
    state,
  });
  const strength = offer("strength", { kind: "most" });
  const pierce = offer("pierce", { kind: "all" });
  const silk = offer("silk", { kind: "price", price: 120, missing: 120 });
  expect(firstPageOf([strength, pierce, silk])).toBe("specials");
  expect(firstPageOf([strength, pierce])).toBe("colors");
  expect(saleOn([strength, pierce], "basics")).toBe("later");
  expect(saleOn([strength, pierce], "spitter")).toBe("done");
});
