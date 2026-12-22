import { isOneOf } from "@pocket-apps/core/one-of";
import { COATING_FORK, DRUM_FORK, FORK_WAYS, forkOf } from "../content/forks.ts";
import { TALISMANS } from "../content/talismans.ts";
import { UPGRADE_NAMES } from "../content/upgrades.ts";
import type { WorkbenchItem } from "../content/workshop.ts";

/**
 * The places of the things on the workbench (`workbench-view.ts`). The bench has four zones, each on its own mat:
 * - "weapon": the two ways of each fork that Seven passed, in pairs. The weapon itself is not on the bench.
 * - "basics": the general upgrades, beside the board with the values of Seven (the user, 2026-12-14: they have to lie apart
 *   from the ways. Between the trays, they looked like one more choice, and they covered other things).
 * - "special" and "talisman": the special weapons and the talismans, at the right, between the weapon and Seven.
 *
 * Five layouts use the bench:
 * - "shop": the workshop of chapter 1 and 2, with up to two big pairs of ways in one row, and the basics under them. The
 *   mechanic stands at the top right, Seven at the bottom right.
 * - "full": the workshop of chapter 3, with three pairs in one row. The things at the right have three columns.
 * - "layered": the workshop from chapter 4 on. Three pairs in the first row: the stones, the barrel and the drum. Under the
 *   stones lies what comes on top of them, the coating, and under the barrel its attachment. The three rows lie near to each
 *   other and have small tags.
 * - "gear": the gear of Seven, from the map. Nobody sells there: Seven stands at the top right. It has room for all that he
 *   can own: the two layers of the stones in one row, the pairs of the barrel and the drum under them, the pair of the
 *   attachment, five special weapons (Seven stands beside them), and the talismans in three rows. The button "Gear" of a workshop opens it too.
 * - "choice": two things to choose from, before the workshop sells anything (the user, 2026-12-13: it has to be clear that he chooses one of two
 *   things). Only the two things lie on the bench, big, each on its own mat.
 *
 * The two ways of a fork lie on one tray, with "or" between them (`ui/way-pairs.tsx`).
 */
export type BenchLayout = "shop" | "full" | "layered" | "gear" | "choice";
/** The layouts with the zones. */
export type ZoneLayout = Exclude<BenchLayout, "choice">;
/** The layouts of a workshop. */
export type ShopLayout = Exclude<ZoneLayout, "gear">;

/**
 * The places: the middle of each thing in field units, and how much it fills. The letter is the row, the number is the
 * column. The HTML puts the button of a thing there (`ui/offer-places.ts`).
 */
export const BENCH_PLACES = {
  // The workshop of chapter 1 and 2: two pairs (a), and two columns at the right (c, d).
  a1: { x: -690, y: 150, fill: 92 },
  a2: { x: -500, y: 150, fill: 92 },
  a3: { x: -290, y: 150, fill: 92 },
  a4: { x: -100, y: 150, fill: 92 },
  c1: { x: 120, y: 150, fill: 92 },
  c2: { x: 310, y: 150, fill: 92 },
  d1: { x: 120, y: -128, fill: 92 },
  d2: { x: 310, y: -128, fill: 92 },
  spot: { x: 512, y: -300, fill: 92 },
  // The basics, beside the board.
  m1: { x: -450, y: -128, fill: 92 },
  m2: { x: -285, y: -128, fill: 92 },
  m3: { x: -120, y: -128, fill: 92 },
  // The workshop of chapter 3: three pairs (p), and three columns at the right (q, r). The pot of paint is next to Seven.
  p1: { x: -721, y: 150, fill: 84 },
  p2: { x: -583, y: 150, fill: 84 },
  p3: { x: -435, y: 150, fill: 84 },
  p4: { x: -297, y: 150, fill: 84 },
  p5: { x: -149, y: 150, fill: 84 },
  p6: { x: -11, y: 150, fill: 84 },
  q1: { x: 155, y: 150, fill: 84 },
  q2: { x: 310, y: 150, fill: 84 },
  q3: { x: 465, y: 150, fill: 84 },
  r1: { x: 155, y: -128, fill: 84 },
  r2: { x: 310, y: -128, fill: 84 },
  r3: { x: 465, y: -128, fill: 84 },
  pot: { x: 628, y: -112, fill: 88 },
  // The workshop from chapter 4 on: three near rows (k, l, n).
  k1: { x: -721, y: 163, fill: 84 },
  k2: { x: -583, y: 163, fill: 84 },
  k3: { x: -435, y: 163, fill: 84 },
  k4: { x: -297, y: 163, fill: 84 },
  k5: { x: -149, y: 163, fill: 84 },
  k6: { x: -11, y: 163, fill: 84 },
  k7: { x: 155, y: 163, fill: 84 },
  k8: { x: 310, y: 163, fill: 84 },
  k9: { x: 465, y: 163, fill: 84 },
  l1: { x: -721, y: -22, fill: 84 },
  l2: { x: -583, y: -22, fill: 84 },
  l3: { x: -435, y: -22, fill: 84 },
  l4: { x: -297, y: -22, fill: 84 },
  l7: { x: 155, y: -22, fill: 84 },
  l8: { x: 310, y: -22, fill: 84 },
  l9: { x: 465, y: -22, fill: 84 },
  n1: { x: -450, y: -207, fill: 84 },
  n2: { x: -285, y: -207, fill: 84 },
  n3: { x: -120, y: -207, fill: 84 },
  n7: { x: 155, y: -207, fill: 84 },
  n8: { x: 310, y: -207, fill: 84 },
  n9: { x: 465, y: -207, fill: 84 },
  // The gear: the ways of the stones in one row (g), the pairs of the barrel and the drum under them (h), the pair of the
  // attachment (i), the special weapons (s), and the talismans in three rows with five or six places (t, u, o).
  g1: { x: -706, y: 82, fill: 84 },
  g2: { x: -560, y: 82, fill: 84 },
  g3: { x: -414, y: 82, fill: 84 },
  g4: { x: -268, y: 82, fill: 84 },
  h1: { x: -706, y: -100, fill: 84 },
  h2: { x: -560, y: -100, fill: 84 },
  h3: { x: -414, y: -100, fill: 84 },
  h4: { x: -268, y: -100, fill: 84 },
  i1: { x: -706, y: -282, fill: 84 },
  i2: { x: -560, y: -282, fill: 84 },
  s1: { x: -60, y: 194, fill: 84 },
  s2: { x: 86, y: 194, fill: 84 },
  s3: { x: 232, y: 194, fill: 84 },
  s4: { x: 378, y: 194, fill: 84 },
  s5: { x: 524, y: 194, fill: 84 },
  t1: { x: -64, y: 4, fill: 84 },
  t2: { x: 78, y: 4, fill: 84 },
  t3: { x: 220, y: 4, fill: 84 },
  t4: { x: 362, y: 4, fill: 84 },
  t5: { x: 504, y: 4, fill: 84 },
  u1: { x: -64, y: -153, fill: 84 },
  u2: { x: 78, y: -153, fill: 84 },
  u3: { x: 220, y: -153, fill: 84 },
  u4: { x: 362, y: -153, fill: 84 },
  u5: { x: 504, y: -153, fill: 84 },
  u6: { x: 646, y: -153, fill: 84 },
  o1: { x: -64, y: -310, fill: 84 },
  o2: { x: 78, y: -310, fill: 84 },
  o3: { x: 220, y: -310, fill: 84 },
  o4: { x: 362, y: -310, fill: 84 },
  o5: { x: 504, y: -310, fill: 84 },
  o6: { x: 646, y: -310, fill: 84 },
  // The two things of a choice.
  left: { x: -500, y: 110, fill: 190 },
  right: { x: 40, y: 110, fill: 190 },
} satisfies Record<string, { x: number; y: number; fill: number }>;
export type BenchPlace = keyof typeof BENCH_PLACES;

/** The zones of the bench: each one lies on its own mat. */
export const BENCH_ZONES = ["weapon", "basics", "special", "talisman"] as const;
export type BenchZone = (typeof BENCH_ZONES)[number];

/** The zone of a thing, or null for a spot: the pot of paint stands near Seven. */
export function zoneOf(item: WorkbenchItem): BenchZone | null {
  if (item === "spot") return null;
  if (isOneOf(FORK_WAYS, item)) return "weapon";
  if (isOneOf(UPGRADE_NAMES, item)) return "basics";
  return item === "talisman-place" || isOneOf(TALISMANS, item) ? "talisman" : "special";
}

/** The layout of a workshop with these things: it grows with the ways of the drum and of the coating. */
export function shopLayoutOf(items: readonly WorkbenchItem[]): ShopLayout {
  if (items.some((item) => isOneOf(COATING_FORK.ways, item))) return "layered";
  return items.some((item) => isOneOf(DRUM_FORK.ways, item)) ? "full" : "shop";
}

/**
 * The places of the basics, the special weapons and the talismans in each layout: the things lie there in their order, without
 * a gap (a workshop of chapter 1 sells fewer of them than one of chapter 2). The gear has no upgrades.
 */
const ROWS: Record<ZoneLayout, Record<Exclude<BenchZone, "weapon">, readonly BenchPlace[]>> = {
  shop: { basics: ["m1", "m2", "m3"], special: ["c1", "c2"], talisman: ["d1", "d2"] },
  full: { basics: ["m1", "m2", "m3"], special: ["q1", "q2", "q3"], talisman: ["r1", "r2", "r3"] },
  layered: {
    basics: ["n1", "n2", "n3"],
    special: ["k7", "k8", "k9", "l7", "l8", "l9"],
    talisman: ["n7", "n8", "n9"],
  },
  gear: {
    basics: [],
    special: ["s1", "s2", "s3", "s4", "s5"],
    // prettier-ignore
    talisman: ["t1", "t2", "t3", "t4", "t5", "u1", "u2", "u3", "u4", "u5", "u6", "o1", "o2", "o3", "o4", "o5", "o6"],
  },
};
/** The fixed places of the two ways of each fork, and of the pot of paint: a way always lies at the same place. */
const FIXED_PLACES: Record<ZoneLayout, Partial<Record<WorkbenchItem, BenchPlace>>> = {
  shop: { pierce: "a1", split: "a2", double: "a3", long: "a4", spot: "spot" },
  full: {
    pierce: "p1",
    split: "p2",
    double: "p3",
    long: "p4",
    refill: "p5",
    finale: "p6",
    spot: "pot",
  },
  layered: {
    pierce: "k1",
    split: "k2",
    double: "k3",
    long: "k4",
    refill: "k5",
    finale: "k6",
    chili: "l1",
    resin: "l2",
    fan: "l3",
    crank: "l4",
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
    fan: "i1",
    crank: "i2",
  },
};

/** A thing at its place. */
export type Placed<T extends WorkbenchItem = WorkbenchItem> = { item: T; place: BenchPlace };

/** The things with their places. A thing without a place in the layout is not on the bench. */
export function placed<T extends WorkbenchItem>(
  items: readonly T[],
  layout: BenchLayout,
): Placed<T>[] {
  if (layout === "choice") {
    const [left, right] = items;
    return [
      ...(left === undefined ? [] : [{ item: left, place: "left" as const }]),
      ...(right === undefined ? [] : [{ item: right, place: "right" as const }]),
    ];
  }
  const fixed = FIXED_PLACES[layout];
  const counts = { basics: 0, special: 0, talisman: 0 };
  return items.flatMap((item) => {
    const zone = zoneOf(item);
    let place: BenchPlace | undefined = fixed[item];
    if (zone !== null && zone !== "weapon") {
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

/** The mats of the two things of a choice. The HTML puts a card with the name and the words over each one. */
export const CHOICE_MATS: Record<"left" | "right", BenchMat> = {
  left: { x: -500, y: -35, width: 440, height: 550, color: "#5a2430" },
  right: { x: 40, y: -35, width: 440, height: 550, color: "#2b3560" },
};

const MAT_COLORS: Record<BenchZone, string> = {
  weapon: "#2c4a3e",
  basics: "#6b4d1c",
  special: "#5a2430",
  talisman: "#2b3560",
};

/** The left edge of the mats of the weapon and of the basics, and how far a mat goes over the middle of its last thing. */
const LEFT_EDGE = -788;
const PAST: Record<ZoneLayout, number> = { shop: 98, full: 70, layered: 70, gear: 82 };
const PAST_BASICS = 86;
/** The left and the right edge of the mats of the special weapons and of the talismans: as wide as their full rows. */
const RIGHT_SIDES: Record<ZoneLayout, readonly [number, number]> = {
  shop: [22, 408],
  full: [74, 548],
  layered: [74, 548],
  gear: [-140, 600],
};
/** The row of the talismans in the gear is longer than the row of the special weapons: Seven stands beside that one. */
const GEAR_TALISMANS = [-140, 722] as const;

/** A mat goes this far over the middle of its first row, and this far under the middle of its last row. */
const MAT_EDGES: Record<ZoneLayout, { over: number; under: number }> = {
  shop: { over: 95, under: 150 },
  full: { over: 95, under: 150 },
  // The rows of the workshop with the layers and the rows of the gear are nearer to each other.
  layered: { over: 84, under: 122 },
  gear: { over: 76, under: 114 },
};

/** The right edge of the mat under a thing. A tray is as wide as both ways of its fork, also with only one of them on it. */
function rightEdge({ item, place }: Placed, layout: ZoneLayout): number {
  const ways: readonly WorkbenchItem[] = isOneOf(FORK_WAYS, item) ? forkOf(item).ways : [];
  const xs = ways.map((way) => BENCH_PLACES[FIXED_PLACES[layout][way] ?? place].x);
  return Math.max(BENCH_PLACES[place].x, ...xs);
}

/** A part of a zone with rows of the same width: from its first to its last row, and its right edge. */
type Block = { first: number; last: number; right: number };

/** The blocks of the mat of the weapon: the rows have different widths, thus the mat has steps. */
function weaponBlocks(things: readonly Placed[], layout: ZoneLayout): Block[] {
  const rows = new Map<number, number>();
  for (const thing of things) {
    const { y } = BENCH_PLACES[thing.place];
    rows.set(y, Math.max(rows.get(y) ?? -Infinity, rightEdge(thing, layout) + PAST[layout]));
  }
  const blocks: Block[] = [];
  for (const [y, right] of [...rows].sort(([one], [other]) => other - one)) {
    const block = blocks.at(-1);
    if (block?.right === right) block.last = y;
    else blocks.push({ first: y, last: y, right });
  }
  return blocks;
}

/** The mats under the things: one for each zone that has things now, as high as its rows. */
export function matsOf(
  items: readonly WorkbenchItem[],
  layout: ZoneLayout,
): (BenchMat & { zone: BenchZone })[] {
  const things = placed(items, layout);
  const { over, under } = MAT_EDGES[layout];
  return BENCH_ZONES.flatMap((zone) => {
    const own = things.filter(({ item }) => zoneOf(item) === zone);
    if (own.length === 0) return [];
    const mat = (left: number, { first, last, right }: Block) => ({
      zone,
      x: (left + right) / 2,
      y: (first + over + last - under) / 2,
      width: right - left,
      height: first + over - last + under,
      color: MAT_COLORS[zone],
    });
    if (zone === "weapon") return weaponBlocks(own, layout).map((block) => mat(LEFT_EDGE, block));
    const ys = own.map(({ place }) => BENCH_PLACES[place].y);
    const rows = { first: Math.max(...ys), last: Math.min(...ys) };
    if (zone === "basics") {
      const right = Math.max(...own.map(({ place }) => BENCH_PLACES[place].x)) + PAST_BASICS;
      return [mat(LEFT_EDGE, { ...rows, right })];
    }
    const [left, right] =
      layout === "gear" && zone === "talisman" ? GEAR_TALISMANS : RIGHT_SIDES[layout];
    return [mat(left, { ...rows, right })];
  });
}
