import { describe, expect, it } from "vitest";
import {
  CAMPAIGN_LEVELS,
  progressOfAll,
  STOCK_OF_CHAPTER_3,
  STOCK_OF_CHAPTER_4,
} from "../content/campaign.ts";
import { FORK_WAYS, STONE_FORK } from "../content/forks.ts";
import { gearOf } from "../content/gear.ts";
import { TALISMANS } from "../content/talismans.ts";
import { SPECIAL_WEAPONS } from "../content/weapons.ts";
import { offersIn, shopOf } from "../content/workshop.ts";
import type { CampaignProgress } from "../schema.ts";
import { BENCH_PLACES, FORK_MATS, matsOf, placed, shopLayoutOf } from "./bench-places.ts";

/** Seven with all things of the campaign. */
const ALL: CampaignProgress = {
  ...progressOfAll(),
  ways: Object.fromEntries(FORK_WAYS.map((way) => [way, 3])),
  specials: { owned: [...SPECIAL_WEAPONS], worn: ["silk", "rocket"], places: 2 },
  talismans: { owned: [...TALISMANS], worn: ["horn"], places: 1 },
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
    ["chapter 3", STOCK_OF_CHAPTER_3, "full", "m1"],
    ["chapter 4", STOCK_OF_CHAPTER_4, "coated", "x1"],
  ] as const)(
    "have room for all things of a workshop of %s, and none lies over another one",
    (_, stock, layout, strength) => {
      const shop = shopOf({ stock }, { ...ALL, shelf: TALISMANS.slice(0, stock.talismans) });
      const items = offersIn(shop, ALL).map(({ item }) => item);
      expect(shopLayoutOf(items)).toBe(layout);
      const things = placed(items, layout);
      expect(things.map(({ item }) => item)).toEqual(items);
      const places = things.map(({ place }) => BENCH_PLACES[place]);
      for (const [index, one] of places.entries()) {
        for (const other of places.slice(index + 1)) {
          expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(150);
        }
      }
      // The strength and the magazine have their own mat, without a name.
      const mats = matsOf(items, layout);
      expect(mats.map(({ zone }) => zone)).toEqual(["weapon", "special", "talisman", null]);
      const { x, y } = BENCH_PLACES[strength];
      const mat = mats.at(-1)!;
      expect(Math.abs(x - mat.x)).toBeLessThan(mat.width / 2);
      expect(Math.abs(y - mat.y)).toBeLessThan(mat.height / 2);
    },
  );

  it("have room for all the gear that Seven can own", () => {
    const items = gearOf(ALL).map(({ item }) => item);
    const things = placed(items, "gear");
    expect(things.map(({ item }) => item)).toEqual(items);
    expect(new Set(things.map(({ place }) => place)).size).toBe(items.length);
    // The stones and their coating lie side by side in one row, the pairs of the barrel and the drum in the next one.
    expect(things.slice(0, 8)).toEqual([
      { item: "pierce", place: "g1" },
      { item: "split", place: "g2" },
      { item: "double", place: "h1" },
      { item: "long", place: "h2" },
      { item: "refill", place: "h3" },
      { item: "finale", place: "h4" },
      { item: "chili", place: "g3" },
      { item: "resin", place: "g4" },
    ]);
    const places = things.map(({ place }) => BENCH_PLACES[place]);
    for (const [index, one] of places.entries()) {
      for (const other of places.slice(index + 1)) {
        expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(140);
      }
    }
  });

  it("keep the place of each way: the coating lies beside the stones, in the workshop and in the gear", () => {
    expect(placed(["split", "chili", "resin"], "coated")).toEqual([
      { item: "split", place: "v2" },
      { item: "chili", place: "v3" },
      { item: "resin", place: "v4" },
    ]);
    expect(placed(["split", "resin"], "gear")).toEqual([
      { item: "split", place: "g2" },
      { item: "resin", place: "g4" },
    ]);
  });

  it("are the two big ones at a fork, each in the middle of its mat", () => {
    const things = placed(STONE_FORK.ways, "fork");
    expect(things).toEqual([
      { item: "pierce", place: "left" },
      { item: "split", place: "right" },
    ]);
    for (const place of ["left", "right"] as const) {
      expect(BENCH_PLACES[place].x).toBe(FORK_MATS[place].x);
    }
    expect(placed([], "fork")).toEqual([]);
  });

  it("leave out a thing without a place in the layout", () => {
    expect(placed(["strength", "pierce", "spot"], "gear")).toEqual([
      { item: "pierce", place: "g1" },
    ]);
  });

  it("lie on the mats: one for each zone with things, as high as its rows", () => {
    expect(matsOf(["spot"], "shop")).toEqual([]);
    const [weapon, special, ...more] = matsOf(["strength", "pierce", "silk"], "shop");
    expect(more).toEqual([]);
    expect([weapon?.zone, special?.zone]).toEqual(["weapon", "special"]);
    expect(weapon!.height).toBeGreaterThan(special!.height);
    for (const [mat, item] of [
      [weapon!, "a2"],
      [special!, "c1"],
    ] as const) {
      const { x, y } = BENCH_PLACES[item];
      expect(Math.abs(x - mat.x)).toBeLessThan(mat.width / 2);
      expect(Math.abs(y - mat.y)).toBeLessThan(mat.height / 2);
    }
  });
});
