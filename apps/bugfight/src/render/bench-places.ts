import { isOneOf } from "@pocket-apps/core/one-of";
import { COATING_FORK, DRUM_FORK, FORK_WAYS, TOP_FORK } from "../content/forks.ts";
import { TALISMANS } from "../content/talismans.ts";
import type { WorkbenchItem } from "../content/workshop.ts";

/**
 * The places of the things on the workbench (`workbench-view.ts`). Each thing has its fixed place in the three zones: the
 * "Kernspucker" at the left, the special weapon and the talismans between the weapon and Seven. Six layouts use the bench:
 * - "shop": the workshop. The mechanic stands at the top right, Seven at the bottom right.
 * - "full": the workshop of chapter 3, with the ways of three forks. The three pairs of ways fill the left mat. The
 *   strength and the magazine lie on their own mat under the weapon. The things at the right have three columns.
 * - "coated": the workshop from chapter 4 on, with the coating of the stones. The two layers of the stones lie side by side
 *   in the top row, the barrel and the drum under them, the strength and the magazine in the last row. The weapon is small
 *   and stands at the top.
 * - "topped": the workshop from chapter 5 on, with the attachment on the barrel. The three rows lie nearer to each other and
 *   have smaller tags: the stones and their coating, the barrel and the drum, the attachment and the strength with the
 *   magazine. Under them is room for the label of the weapon and the button "Continue".
 * - "gear": the gear of Seven, from the map. Nobody sells there: Seven stands at the top right. It has room for all that he
 *   can own: the two layers of the stones in one row, the pairs of the barrel and the drum under them, the pair of the
 *   attachment, five special weapons, and the talismans in three rows. The button "Gear" of a workshop opens it too.
 * - "fork": the choice at a fork, before the workshop sells anything (the user, 2026-12-13: it has to be clear that he
 *   chooses one of two things). Only the two ways lie on the bench, big, each on its own mat.
 *
 * The two ways of a fork lie on one tray, with "or" between them. The strength and the magazine are no such choice: Seven can buy
 * both. Each one lies on its own small plate in another color, with a "+" between them (the user, 2026-12-14: under the trays,
 * they looked like one more choice).
 */
export type BenchLayout = "shop" | "full" | "coated" | "topped" | "gear" | "fork";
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
  // The workshop with the attachment: three nearer rows (k, l, n), with two pairs at the left and three things at the right.
  k1: { x: -700, y: 163, fill: 84 },
  k2: { x: -535, y: 163, fill: 84 },
  k3: { x: -345, y: 163, fill: 84 },
  k4: { x: -180, y: 163, fill: 84 },
  k5: { x: 115, y: 163, fill: 84 },
  k6: { x: 285, y: 163, fill: 84 },
  k7: { x: 455, y: 163, fill: 84 },
  l1: { x: -700, y: -22, fill: 84 },
  l2: { x: -535, y: -22, fill: 84 },
  l3: { x: -345, y: -22, fill: 84 },
  l4: { x: -180, y: -22, fill: 84 },
  l5: { x: 115, y: -22, fill: 84 },
  l6: { x: 285, y: -22, fill: 84 },
  l7: { x: 455, y: -22, fill: 84 },
  n1: { x: -700, y: -207, fill: 84 },
  n2: { x: -535, y: -207, fill: 84 },
  n3: { x: -345, y: -207, fill: 84 },
  n4: { x: -180, y: -207, fill: 84 },
  n5: { x: 115, y: -207, fill: 84 },
  n6: { x: 285, y: -207, fill: 84 },
  n7: { x: 455, y: -207, fill: 84 },
  // The gear: the ways of the stones in one row (g), the pairs of the barrel and the drum under them (h), the pair of the
  // attachment (i), the special weapons (s), and the talismans in three rows with five places (t, u, o).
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
  t2: { x: 82, y: 4, fill: 84 },
  t3: { x: 228, y: 4, fill: 84 },
  t4: { x: 374, y: 4, fill: 84 },
  t5: { x: 520, y: 4, fill: 84 },
  u1: { x: -64, y: -153, fill: 84 },
  u2: { x: 82, y: -153, fill: 84 },
  u3: { x: 228, y: -153, fill: 84 },
  u4: { x: 374, y: -153, fill: 84 },
  u5: { x: 520, y: -153, fill: 84 },
  o1: { x: -64, y: -310, fill: 84 },
  o2: { x: 82, y: -310, fill: 84 },
  o3: { x: 228, y: -310, fill: 84 },
  o4: { x: 374, y: -310, fill: 84 },
  o5: { x: 520, y: -310, fill: 84 },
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

/** The layout of a workshop with these things: it grows with the ways of the drum, the coating and the attachment. */
export function shopLayoutOf(items: readonly WorkbenchItem[]): ShopLayout {
  if (items.some((item) => isOneOf(TOP_FORK.ways, item))) return "topped";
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
  topped: { special: ["k5", "k6", "k7", "l5", "l6", "l7"], talisman: ["n5", "n6", "n7"] },
  gear: {
    special: ["s1", "s2", "s3", "s4", "s5"],
    // prettier-ignore
    talisman: ["t1", "t2", "t3", "t4", "t5", "u1", "u2", "u3", "u4", "u5", "o1", "o2", "o3", "o4", "o5"],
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
  topped: {
    pierce: "k1",
    split: "k2",
    chili: "k3",
    resin: "k4",
    double: "l1",
    long: "l2",
    refill: "l3",
    finale: "l4",
    fan: "n1",
    crank: "n2",
    strength: "n3",
    magazine: "n4",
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
  topped: { weapon: [-788, -92], special: [22, 548], talisman: [22, 548] },
  gear: { weapon: [-788, -186], special: [-140, 600], talisman: [-140, 600] },
};
/** The last row of the weapon is only a pair at the left in these layouts: its mat ends there. */
const HALF_ROWS: Partial<Record<ZoneLayout, { place: BenchPlace; right: number }>> = {
  topped: { place: "n1", right: -440 },
  gear: { place: "i1", right: -487 },
};

/** The plates of the strength and the magazine: each thing has its own one, with a small gap between them. */
const PLATE = { color: "#86661a", gap: 8 };

/** A mat goes this far over the middle of its first row, and this far under the middle of its last row. */
const MAT_EDGES: Record<ZoneLayout, { over: number; under: number }> = {
  shop: { over: 95, under: 150 },
  full: { over: 95, under: 150 },
  coated: { over: 95, under: 150 },
  // The rows with the attachment and the rows of the gear are nearer to each other.
  topped: { over: 90, under: 122 },
  gear: { over: 76, under: 114 },
};

/** The plates of the strength and the magazine: they share the room from the middle between them to each side. */
function platesOf(things: readonly Placed[], layout: ZoneLayout): BenchMat[] {
  const xs = things.flatMap(({ item, place }) =>
    item === "strength" || item === "magazine" ? [BENCH_PLACES[place]] : [],
  );
  const [first, second] = xs;
  // All workshops that sell one of them sell the other one too.
  if (first === undefined || second === undefined) return [];
  const { over, under } = MAT_EDGES[layout];
  const width = second.x - first.x - PLATE.gap;
  return xs.map(({ x, y }) => ({
    x,
    y: y + (over - under) / 2,
    width,
    height: over + under,
    color: PLATE.color,
  }));
}

/**
 * The mats under the things: one for each zone that has things now, as high as its rows, and one small plate each for the
 * strength and the magazine (they have no zone: they belong to the weapon).
 */
export function matsOf(
  items: readonly WorkbenchItem[],
  layout: ZoneLayout,
): (BenchMat & { zone: BenchZone | null })[] {
  const zones: BenchZone[] = ["weapon", "special", "talisman"];
  const things = placed(items, layout);
  const { over, under } = MAT_EDGES[layout];
  const half = HALF_ROWS[layout];
  const halfRow = half === undefined ? null : BENCH_PLACES[half.place].y;
  const ofZones = zones.flatMap((zone) => {
    const rows = things
      .filter(({ item }) => zoneOf(item) === zone && item !== "strength" && item !== "magazine")
      .map(({ place }) => BENCH_PLACES[place].y);
    const [left, right] = MAT_SIDES[layout][zone];
    const mat = (first: number, last: number, end: number) => ({
      zone,
      x: (left + end) / 2,
      y: (first + over + last - under) / 2,
      width: end - left,
      height: first + over - last + under,
      color: MAT_COLORS[zone],
    });
    const whole = zone === "weapon" ? rows.filter((y) => y !== halfRow) : rows;
    return [
      ...(whole.length === 0 ? [] : [mat(Math.max(...whole), Math.min(...whole), right)]),
      ...(half === undefined || halfRow === null || whole.length === rows.length
        ? []
        : [mat(halfRow, halfRow, half.right)]),
    ];
  });
  return [...ofZones, ...platesOf(things, layout).map((plate) => ({ ...plate, zone: null }))];
}

/** The place between the strength and the magazine, or null: the "+" lies there. */
export function plusAt(items: readonly WorkbenchItem[], layout: ZoneLayout): BenchPlace | null {
  return placed(items, layout).find(({ item }) => item === "strength")?.place ?? null;
}
