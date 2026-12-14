import { isOneOf } from "@pocket-apps/core/one-of";
import { COATING_FORK, DRUM_FORK, FORK_WAYS } from "../content/forks.ts";
import { TALISMANS } from "../content/talismans.ts";
import type { WorkbenchItem } from "../content/workshop.ts";

/**
 * The places of the things on the workbench (`workbench-view.ts`). Each thing has its fixed place in the three zones: the
 * "Kernspucker" at the left, the special weapon and the talismans between the weapon and Seven. Five layouts use the bench:
 * - "shop": the workshop. The mechanic stands at the top right, Seven at the bottom right.
 * - "full": the workshop of chapter 3, with the ways of three forks. The three pairs of ways fill the left mat. The
 *   strength and the magazine lie on their own mat under the weapon. The things at the right have three columns.
 * - "coated": the workshop from chapter 4 on, with the coating of the stones. The two layers of the stones lie side by side
 *   in the top row, the barrel and the drum under them, the strength and the magazine in the last row. The weapon is small
 *   and stands at the top.
 * - "gear": the gear of Seven, from the map. Nobody sells there: Seven stands at the top right. It has room for all that he
 *   can own: the two layers of the stones in one row, the pairs of the barrel and the drum under them, four special weapons,
 *   and the talismans in two rows. The button "Gear" of a workshop opens it too.
 * - "fork": the choice at a fork, before the workshop sells anything (the user, 2026-12-13: it has to be clear that he
 *   chooses one of two things). Only the two ways lie on the bench, big, each on its own mat.
 */
export type BenchLayout = "shop" | "full" | "coated" | "gear" | "fork";
/** The layouts with the three zones. */
export type ZoneLayout = Exclude<BenchLayout, "fork">;
/** The layouts of a workshop. */
export type ShopLayout = Exclude<ZoneLayout, "gear">;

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
  c3: { x: 120, y: -282, fill: 92 },
  d3: { x: 310, y: -282, fill: 92 },
  spot: { x: 512, y: -300, fill: 92 },
  // The full workshop: under the weapon (m), three columns at the right (p, q, r), and the pot of paint next to Seven.
  m1: { x: -290, y: -110, fill: 92 },
  m2: { x: -95, y: -110, fill: 92 },
  p1: { x: 115, y: 150, fill: 92 },
  q1: { x: 285, y: 150, fill: 92 },
  r1: { x: 455, y: 150, fill: 92 },
  p2: { x: 115, y: -65, fill: 92 },
  q2: { x: 285, y: -65, fill: 92 },
  r2: { x: 455, y: -65, fill: 92 },
  p3: { x: 115, y: -282, fill: 92 },
  q3: { x: 285, y: -282, fill: 92 },
  r3: { x: 455, y: -282, fill: 92 },
  pot: { x: 628, y: -112, fill: 88 },
  // The workshop with the coating: the stones and their coating (v1 to v4), the barrel and the drum (w1 to w4), and the
  // strength and the magazine (x).
  v1: { x: -700, y: 150, fill: 92 },
  v2: { x: -535, y: 150, fill: 92 },
  v3: { x: -345, y: 150, fill: 92 },
  v4: { x: -180, y: 150, fill: 92 },
  w1: { x: -700, y: -65, fill: 92 },
  w2: { x: -535, y: -65, fill: 92 },
  w3: { x: -345, y: -65, fill: 92 },
  w4: { x: -180, y: -65, fill: 92 },
  x1: { x: -700, y: -282, fill: 92 },
  x2: { x: -530, y: -282, fill: 92 },
  // The gear: the ways of the stones in one row (g), the pairs of the barrel and the drum under them (h), the special
  // weapons (s), and the talismans in two rows with six places (t, u).
  g1: { x: -706, y: -17, fill: 88 },
  g2: { x: -560, y: -17, fill: 88 },
  g3: { x: -414, y: -17, fill: 88 },
  g4: { x: -268, y: -17, fill: 88 },
  h1: { x: -706, y: -204, fill: 88 },
  h2: { x: -560, y: -204, fill: 88 },
  h3: { x: -414, y: -204, fill: 88 },
  h4: { x: -268, y: -204, fill: 88 },
  s1: { x: -48, y: 176, fill: 88 },
  s2: { x: 106, y: 176, fill: 88 },
  s3: { x: 252, y: 176, fill: 88 },
  s4: { x: 400, y: 176, fill: 88 },
  t1: { x: -58, y: -17, fill: 88 },
  t2: { x: 95, y: -17, fill: 88 },
  t3: { x: 248, y: -17, fill: 88 },
  t4: { x: 401, y: -17, fill: 88 },
  t5: { x: 554, y: -17, fill: 88 },
  t6: { x: 707, y: -17, fill: 88 },
  u1: { x: -58, y: -204, fill: 88 },
  u2: { x: 95, y: -204, fill: 88 },
  u3: { x: 248, y: -204, fill: 88 },
  u4: { x: 401, y: -204, fill: 88 },
  u5: { x: 554, y: -204, fill: 88 },
  u6: { x: 707, y: -204, fill: 88 },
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
  return item === "talisman-place" || isOneOf(TALISMANS, item) ? "talisman" : "special";
}

/** The layout of a workshop with these things: it grows with the ways of the drum, and again with the coating. */
export function shopLayoutOf(items: readonly WorkbenchItem[]): ShopLayout {
  if (items.some((item) => isOneOf(COATING_FORK.ways, item))) return "coated";
  return items.some((item) => isOneOf(DRUM_FORK.ways, item)) ? "full" : "shop";
}

/**
 * The places of the things of the special weapon and of the talismans in each layout: the things lie there in their
 * order, without a gap (a workshop of chapter 1 sells fewer of them than one of chapter 2).
 */
const ROWS: Record<ZoneLayout, Record<Exclude<BenchZone, "weapon">, readonly BenchPlace[]>> = {
  shop: { special: ["c1", "d1", "c2", "d2"], talisman: ["c3", "d3"] },
  full: { special: ["p1", "q1", "r1", "p2", "q2", "r2"], talisman: ["p3", "q3", "r3"] },
  coated: { special: ["p1", "q1", "r1", "p2", "q2", "r2"], talisman: ["p3", "q3", "r3"] },
  gear: {
    special: ["s1", "s2", "s3", "s4"],
    talisman: ["t1", "t2", "t3", "t4", "t5", "t6", "u1", "u2", "u3", "u4", "u5", "u6"],
  },
};
/** The fixed place of each other thing in each layout: a way always lies at the same place. The gear has no upgrades. */
const FIXED_PLACES: Record<ZoneLayout, Partial<Record<WorkbenchItem, BenchPlace>>> = {
  shop: {
    strength: "a1",
    magazine: "b1",
    pierce: "a2",
    split: "b2",
    double: "a3",
    long: "b3",
    spot: "spot",
  },
  full: {
    pierce: "a1",
    split: "b1",
    double: "a2",
    long: "b2",
    refill: "a3",
    finale: "b3",
    strength: "m1",
    magazine: "m2",
    spot: "pot",
  },
  coated: {
    pierce: "v1",
    split: "v2",
    chili: "v3",
    resin: "v4",
    double: "w1",
    long: "w2",
    refill: "w3",
    finale: "w4",
    strength: "x1",
    magazine: "x2",
    spot: "pot",
  },
  gear: {
    pierce: "g1",
    split: "g2",
    chili: "g3",
    resin: "g4",
    double: "h1",
    long: "h2",
    refill: "h3",
    finale: "h4",
  },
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
  const fixed = FIXED_PLACES[layout];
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
  full: { weapon: [-788, -402], special: [22, 548], talisman: [22, 548] },
  coated: { weapon: [-788, -92], special: [22, 548], talisman: [22, 548] },
  gear: { weapon: [-788, -186], special: [-140, 480], talisman: [-140, 788] },
};

/** The own mat of the strength and the magazine in the workshops from chapter 3 on. */
const UPGRADE_MATS: Partial<Record<ZoneLayout, BenchMat>> = {
  full: { x: -192, y: -155, width: 376, height: 224, color: "#2c4a3e" },
  coated: { x: -612, y: -310, width: 352, height: 244, color: "#2c4a3e" },
};
/** The places on it. */
const UPGRADE_PLACES: readonly BenchPlace[] = ["m1", "m2", "x1", "x2"];

/** A mat goes this far over the middle of its first row, and this far under the middle of its last row. */
const MAT_EDGES: Record<ZoneLayout, { over: number; under: number }> = {
  shop: { over: 95, under: 150 },
  full: { over: 95, under: 150 },
  coated: { over: 95, under: 150 },
  // The rows of the gear are nearer to each other.
  gear: { over: 76, under: 116 },
};

/**
 * The mats of the zones that have things now: each one is as high as its rows. The second mat of the weapon in the full
 * workshop has no zone: the label of the weapon stands at its first mat.
 */
export function matsOf(
  items: readonly WorkbenchItem[],
  layout: ZoneLayout,
): (BenchMat & { zone: BenchZone | null })[] {
  const zones: BenchZone[] = ["weapon", "special", "talisman"];
  const things = placed(items, layout);
  const own = things.some(({ place }) => UPGRADE_PLACES.includes(place))
    ? UPGRADE_MATS[layout]
    : undefined;
  const ofZones = zones.flatMap((zone) => {
    const heights = things
      .filter(({ item, place }) => zoneOf(item) === zone && !UPGRADE_PLACES.includes(place))
      .map(({ place }) => BENCH_PLACES[place].y);
    if (heights.length === 0) return [];
    const [left, right] = MAT_SIDES[layout][zone];
    const top = Math.max(...heights) + MAT_EDGES[layout].over;
    const bottom = Math.min(...heights) - MAT_EDGES[layout].under;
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
  return own === undefined ? ofZones : [...ofZones, { ...own, zone: null }];
}
