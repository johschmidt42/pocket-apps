import { describe, expect, it } from "vitest";
import { CAMPAIGN_LEVELS, progressOfAll } from "../content/campaign.ts";
import { FORK_WAYS, STONE_FORK } from "../content/forks.ts";
import { gearOf } from "../content/gear.ts";
import { TALISMANS } from "../content/talismans.ts";
import { offersIn, shopOf } from "../content/workshop.ts";
import type { CampaignProgress } from "../schema.ts";
import { BENCH_PLACES, FORK_MATS, matsOf, placed } from "./bench-places.ts";

/** Seven with all things of the campaign. */
const ALL: CampaignProgress = {
  ...progressOfAll(),
  ways: Object.fromEntries(FORK_WAYS.map((way) => [way, 3])),
  specials: { owned: ["rocket", "silk"], worn: ["silk", "rocket"], places: 2 },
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
        const things = placed(items, "shop");
        expect(things.map(({ item }) => item)).toEqual(items);
        expect(new Set(things.map(({ place }) => place)).size).toBe(items.length);
      }
    }
  });

  it("have room for all the gear that Seven can own", () => {
    const items = gearOf(ALL).map(({ item }) => item);
    const things = placed(items, "gear");
    expect(things.map(({ item }) => item)).toEqual(items);
    expect(new Set(things.map(({ place }) => place)).size).toBe(items.length);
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
      { item: "pierce", place: "a1" },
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
