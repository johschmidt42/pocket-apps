import { isOneOf } from "@pocket-apps/core/one-of";
import { FORK_WAYS } from "../content/forks.ts";
import { TALISMANS } from "../content/talismans.ts";
import type { WorkbenchItem } from "../content/workshop.ts";

/**
 * The places of the things on the workbench (`workbench-view.ts`). Each thing has its fixed place in the three zones: the
 * "Kernspucker" at the left, the special weapon and the talismans between the weapon and Seven. Three layouts use the bench:
 * - "shop": the workshop. The mechanic stands at the top right, Seven at the bottom right.
 * - "gear": the gear of Seven, from the map. Nobody sells there: Seven stands at the top right, and the talismans have
 *   two rows. The button "Gear" of a workshop opens it too.
 * - "fork": the choice at a fork, before the workshop sells anything (the user, 2026-12-13: it has to be clear that he
 *   chooses one of two things). Only the two ways lie on the bench, big, each on its own mat.
 */
export type BenchLayout = "shop" | "gear" | "fork";
/** The layouts with the three zones. */
export type ZoneLayout = Exclude<BenchLayout, "fork">;

/**
 * The places: the middle of each thing in field units, and how much it fills. The letter is the column, the number is
 * the row. The HTML puts the button of a thing there (`ui/offer-places.ts`).
 */
export const BENCH_PLACES = {
  a1: { x: -690, y: 150, fill: 92 },
  b1: { x: -500, y: 150, fill: 92 },
  a2: { x: -690, y: -65, fill: 92 },
  b2: { x: -500, y: -65, fill: 92 },
  a3: { x: -690, y: -282, fill: 92 },
  b3: { x: -500, y: -282, fill: 92 },
  c1: { x: 120, y: 150, fill: 92 },
  d1: { x: 310, y: 150, fill: 92 },
  c2: { x: 120, y: -65, fill: 92 },
  d2: { x: 310, y: -65, fill: 92 },
  e2: { x: 500, y: -65, fill: 92 },
  f2: { x: 690, y: -65, fill: 92 },
  c3: { x: 120, y: -282, fill: 92 },
  d3: { x: 310, y: -282, fill: 92 },
  e3: { x: 500, y: -282, fill: 92 },
  f3: { x: 690, y: -282, fill: 92 },
  spot: { x: 512, y: -300, fill: 92 },
  // The two ways of a fork.
  left: { x: -500, y: 110, fill: 190 },
  right: { x: 40, y: 110, fill: 190 },
} satisfies Record<string, { x: number; y: number; fill: number }>;
export type BenchPlace = keyof typeof BENCH_PLACES;

/** The zones of the bench: each one lies on its own mat. */
export type BenchZone = "weapon" | "special" | "talisman";

/** The zone of a thing, or null for a spot: the pot of paint stands near Seven. */
export function zoneOf(item: WorkbenchItem): BenchZone | null {
  if (item === "spot") return null;
  if (item === "strength" || item === "magazine" || isOneOf(FORK_WAYS, item)) return "weapon";
  return isOneOf(TALISMANS, item) ? "talisman" : "special";
}

/**
 * The places of the things of the special weapon and of the talismans in each layout: the things lie there in their
 * order, without a gap (a workshop of chapter 1 sells fewer of them than one of chapter 2).
 */
const ROWS: Record<ZoneLayout, Record<Exclude<BenchZone, "weapon">, readonly BenchPlace[]>> = {
  shop: { special: ["c1", "d1", "c2", "d2"], talisman: ["c3", "d3"] },
  gear: { special: ["c1", "d1"], talisman: ["c2", "d2", "e2", "f2", "c3", "d3", "e3", "f3"] },
};

/** The fixed place of each other thing in the workshop: a way always lies at the same place. */
const SHOP_PLACES: Partial<Record<WorkbenchItem, BenchPlace>> = {
  strength: "a1",
  magazine: "b1",
  pierce: "a2",
  split: "b2",
  double: "a3",
  long: "b3",
  spot: "spot",
};

/** The gear has no upgrades: the ways lie one row higher. */
const GEAR_PLACES: Partial<Record<WorkbenchItem, BenchPlace>> = {
  pierce: "a1",
  split: "b1",
  double: "a2",
  long: "b2",
};

/** A thing at its place. */
export type Placed<T extends WorkbenchItem = WorkbenchItem> = { item: T; place: BenchPlace };

/** The things with their places. A thing without a place in the layout is not on the bench. */
export function placed<T extends WorkbenchItem>(
  items: readonly T[],
  layout: BenchLayout,
): Placed<T>[] {
  if (layout === "fork") {
    const [left, right] = items;
    return [
      ...(left === undefined ? [] : [{ item: left, place: "left" as const }]),
      ...(right === undefined ? [] : [{ item: right, place: "right" as const }]),
    ];
  }
  const fixed = layout === "shop" ? SHOP_PLACES : GEAR_PLACES;
  const counts = { special: 0, talisman: 0 };
  return items.flatMap((item) => {
    const zone = zoneOf(item);
    let place: BenchPlace | undefined = fixed[item];
    if (zone === "special" || zone === "talisman") {
      place = ROWS[layout][zone][counts[zone]];
      counts[zone] += 1;
    }
    return place === undefined ? [] : [{ item, place }];
  });
}

/** A mat under the things: its box in field units, from its middle, and its color. */
export type BenchMat = {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
};

/** The mats of the two ways of a fork. The HTML puts a card with the name and the words over each one. */
export const FORK_MATS: Record<"left" | "right", BenchMat> = {
  left: { x: -500, y: -35, width: 440, height: 550, color: "#5a2430" },
  right: { x: 40, y: -35, width: 440, height: 550, color: "#2b3560" },
};

const MAT_COLORS: Record<BenchZone, string> = {
  weapon: "#2c4a3e",
  special: "#5a2430",
  talisman: "#2b3560",
};

/** The left and the right edge of the mat of each zone in each layout. */
const MAT_SIDES: Record<ZoneLayout, Record<BenchZone, [number, number]>> = {
  shop: { weapon: [-788, -402], special: [22, 408], talisman: [22, 408] },
  gear: { weapon: [-788, -402], special: [22, 408], talisman: [22, 788] },
};

/** A mat goes this far over the middle of its first row, and this far under the middle of its last row. */
const MAT_EDGE = { over: 95, under: 150 };

/** The mats of the zones that have things now: each one is as high as its rows. */
export function matsOf(
  items: readonly WorkbenchItem[],
  layout: ZoneLayout,
): (BenchMat & { zone: BenchZone })[] {
  const zones: BenchZone[] = ["weapon", "special", "talisman"];
  const things = placed(items, layout);
  return zones.flatMap((zone) => {
    const heights = things
      .filter(({ item }) => zoneOf(item) === zone)
      .map(({ place }) => BENCH_PLACES[place].y);
    if (heights.length === 0) return [];
    const [left, right] = MAT_SIDES[layout][zone];
    const top = Math.max(...heights) + MAT_EDGE.over;
    const bottom = Math.min(...heights) - MAT_EDGE.under;
    return [
      {
        zone,
        x: (left + right) / 2,
        y: (top + bottom) / 2,
        width: right - left,
        height: top - bottom,
        color: MAT_COLORS[zone],
      },
    ];
  });
}
