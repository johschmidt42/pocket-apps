import { describe, expect, it } from "vitest";
import {
  CAMPAIGN_LEVELS,
  progressOfAll,
  STOCK_OF_CHAPTER_3,
  STOCK_OF_CHAPTER_4,
  STOCKS_OF_CHAPTER_5,
} from "../content/campaign.ts";
import { FORK_WAYS, STONE_FORK } from "../content/forks.ts";
import { gearOf } from "../content/gear.ts";
import { TALISMAN_CHAPTERS, TALISMANS } from "../content/talismans.ts";
import { SPECIAL_WEAPONS } from "../content/weapons.ts";
import { offersIn, shopOf } from "../content/workshop.ts";
import type { CampaignProgress } from "../schema.ts";
import { BENCH_PLACES, CHOICE_MATS, matsOf, placed, shopLayoutOf, zoneOf } from "./bench-places.ts";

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
  // The bench of the gear has only five places for them. The bark doll (sold in chapter 6) has none yet, if Seven owns all
  // others. No workshop sells the whirl spring and the air vortex.
  specials: {
    owned: SPECIAL_WEAPONS.filter((special) => !["doll", "spring", "vortex"].includes(special)),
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
        const things = placed(items, shopLayoutOf(items));
        expect(things.map(({ item }) => item)).toEqual(items);
        expect(new Set(things.map(({ place }) => place)).size).toBe(items.length);
      }
    }
  });

  it.each([
    ["chapter 3", STOCK_OF_CHAPTER_3, "full"],
    ["chapter 4", STOCK_OF_CHAPTER_4, "layered"],
    ["chapter 5", STOCKS_OF_CHAPTER_5.third, "layered"],
  ] as const)(
    "have room for all things of a workshop of %s, and none lies over another one",
    (_, stock, layout) => {
      const shop = shopOf({ stock }, { ...ALL, shelf: TALISMANS.slice(0, stock.talismans) });
      const items = offersIn(shop, ALL).map(({ item }) => item);
      expect(shopLayoutOf(items)).toBe(layout);
      const things = placed(items, layout);
      expect(things.map(({ item }) => item)).toEqual(items);
      const places = things.map(({ place }) => BENCH_PLACES[place]);
      for (const [index, one] of places.entries()) {
        for (const other of places.slice(index + 1)) {
          expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(135);
        }
      }
      const mats = matsOf(items, layout);
      // The basics are no choice: they lie apart from the ways, on their own mat with room for the board at its left.
      const basics = mats.filter(({ zone }) => zone === "basics");
      expect(basics).toHaveLength(1);
      expect(things.find(({ item }) => item === "strength")?.place).toMatch(/1$/);
      // Each thing lies on a mat of its zone. (The pot of paint stands on the bench.)
      for (const { item, place } of things) {
        const zone = zoneOf(item);
        if (zone === null) continue;
        const { x, y } = BENCH_PLACES[place];
        const under = mats.filter(
          (mat) =>
            mat.zone === zone &&
            Math.abs(x - mat.x) < mat.width / 2 &&
            Math.abs(y - mat.y) < mat.height / 2,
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
      { item: "crank", place: "i2" },
    ]);
    const places = things.map(({ place }) => BENCH_PLACES[place]);
    for (const [index, one] of places.entries()) {
      for (const other of places.slice(index + 1)) {
        expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(140);
      }
    }
  });

  it("keep the place of each way: the coating lies under the stones in the workshop, and beside them in the gear", () => {
    expect(placed(["split", "chili", "resin"], "layered")).toEqual([
      { item: "split", place: "k2" },
      { item: "chili", place: "l1" },
      { item: "resin", place: "l2" },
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
    const [weapon, basics, special, ...others] = matsOf(
      ["strength", "magazine", "pierce", "double", "silk"],
      "shop",
    );
    expect(others).toEqual([]);
    expect([weapon?.zone, basics?.zone, special?.zone]).toEqual(["weapon", "basics", "special"]);
    for (const [mat, item] of [
      [weapon!, "a1"],
      // The tray of the barrel has room for both ways.
      [weapon!, "a4"],
      [basics!, "m2"],
      [special!, "c1"],
    ] as const) {
      const { x, y } = BENCH_PLACES[item];
      expect(Math.abs(x - mat.x)).toBeLessThan(mat.width / 2);
      expect(Math.abs(y - mat.y)).toBeLessThan(mat.height / 2);
    }
    // Two rows of the same width are one mat. A shorter row under them has its own one.
    const ways = matsOf(["pierce", "chili", "double", "refill", "fan"], "gear");
    expect(ways.map(({ zone }) => zone)).toEqual(["weapon", "weapon"]);
    expect(ways[0]!.height).toBeGreaterThan(ways[1]!.height);
    expect(ways[0]!.width).toBeGreaterThan(ways[1]!.width);
  });
});
