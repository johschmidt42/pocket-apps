import { isOneOf } from "@pocket-apps/core/one-of";
import { FORK_WAYS, FORKS } from "../content/forks.ts";
import { TALISMANS } from "../content/talismans.ts";
import { UPGRADE_NAMES } from "../content/upgrades.ts";
import { GIFTS } from "../content/gifts.ts";
import type { Offer, WorkbenchItem } from "../content/workshop.ts";

/** The pages of a large workshop, in the order of their tabs. */
export const SHOP_PAGES = ["basics", "spitter", "specials", "talismans", "colors"] as const;
export type ShopPage = (typeof SHOP_PAGES)[number];
/** The layouts of a workshop. */
export type ShopLayout = "shop" | ShopPage;
/** The layouts with the zones. */
export type ZoneLayout = ShopLayout | "gear";

/**
 * The places of the things on the workbench (`workbench-view.ts`). The bench has four zones, each on its own mat (the ways: each fork on its own one):
 * - "weapon": the two ways of each fork that Seven passed, in pairs. The weapon itself is not on the bench.
 * - "basics": the general upgrades, beside the board with the values of Seven (the user, 2026-12-14: they have to lie apart
 *   from the ways. Between the trays, they looked like one more choice, and they covered other things).
 * - "special" and "talisman": the special weapons and the talismans, at the right, between the weapon and Seven.
 *
 * These layouts use the bench:
 * - "shop": one bench without pages. Only the workshop of the tutorial uses it, with just a spot. The mechanic stands at the top
 *   right, Seven at the bottom right.
 * - The pages of the workshop from chapter 1 on (`SHOP_PAGES`). All things on one bench were too close to each other
 *   (the user, 2026-12-22). Tabs over the bench change the page, and only the things of the open page lie there:
 *   - "spitter": three pairs in the first row: the stones, the barrel and the drum. Under the stones lies what comes on top of
 *     them, the coating, and under the barrel its attachment. Under the drum lies the trigger (chapter 8).
 *   - "basics": the general upgrades in one row, over the board with the values of Seven.
 *   - "specials": the special weapons, in two rows of three, and from the seventh one on in two rows of four.
 *   - "talismans": the talismans and the next place for one, in one row.
 *   - "colors": the paint for Seven. The colors are no things of the bench: the HTML draws them on its mat
 *     (`ui/paint-pots.tsx`).
 * - "gear": the gear of Seven, from the map. Nobody sells there: Seven stands in the top right corner. It has room for all that he
 *   can own: the two layers of the stones in one row, the pairs of the barrel and the drum under them, the pair of the
 *   attachment with the pair of the trigger beside it, eight special weapons, and the talismans in three rows. The button "Gear" of a workshop opens it too.
 * - "choice": two things to choose from, before the workshop sells anything (the user, 2026-12-13: it has to be clear that he chooses one of two
 *   things). Only the two things lie on the bench, big, each on its own mat.
 * - "gift": the gift of the mentor (`ui/gift-screen.tsx`). It lies alone on the bench, very big.
 *
 * The two ways of a fork lie on one tray on their own mat, with "or" between them (`ui/way-pairs.tsx`).
 */
export type BenchLayout = ZoneLayout | "choice" | "gift";

/**
 * The places: the middle of each thing in field units, and how much it fills. The letter is the row, the number is the
 * column. The HTML puts the button of a thing there (`ui/offer-places.ts`).
 */
export const BENCH_PLACES = {
  // The bench without pages: two pairs (a), and two columns at the right (c, d).
  a1: { x: -686, y: 160, fill: 92 },
  a2: { x: -504, y: 160, fill: 92 },
  a3: { x: -286, y: 160, fill: 92 },
  a4: { x: -104, y: 160, fill: 92 },
  c1: { x: 120, y: 160, fill: 92 },
  c2: { x: 310, y: 160, fill: 92 },
  d1: { x: 120, y: -118, fill: 92 },
  d2: { x: 310, y: -118, fill: 92 },
  spot: { x: 512, y: -300, fill: 92 },
  // The basics, beside the board.
  m1: { x: -450, y: -118, fill: 92 },
  m2: { x: -285, y: -118, fill: 92 },
  m3: { x: -120, y: -118, fill: 92 },
  // The page of the "Kernspucker": three pairs (p), and three pairs under them (q).
  p1: { x: -645, y: 110, fill: 100 },
  p2: { x: -453, y: 110, fill: 100 },
  p3: { x: -216, y: 110, fill: 100 },
  p4: { x: -24, y: 110, fill: 100 },
  p5: { x: 213, y: 110, fill: 100 },
  p6: { x: 405, y: 110, fill: 100 },
  q1: { x: -645, y: -146, fill: 100 },
  q2: { x: -453, y: -146, fill: 100 },
  q3: { x: -216, y: -146, fill: 100 },
  q4: { x: -24, y: -146, fill: 100 },
  q5: { x: 213, y: -146, fill: 100 },
  q6: { x: 405, y: -146, fill: 100 },
  // The page of the special weapons.
  k1: { x: -565, y: 96, fill: 115 },
  k2: { x: -120, y: 96, fill: 115 },
  k3: { x: 325, y: 96, fill: 115 },
  k4: { x: -565, y: -144, fill: 115 },
  k5: { x: -120, y: -144, fill: 115 },
  k6: { x: 325, y: -144, fill: 115 },
  // The same page with more than six of them.
  j1: { x: -621, y: 96, fill: 115 },
  j2: { x: -287, y: 96, fill: 115 },
  j3: { x: 47, y: 96, fill: 115 },
  j4: { x: 381, y: 96, fill: 115 },
  j5: { x: -621, y: -144, fill: 115 },
  j6: { x: -287, y: -144, fill: 115 },
  j7: { x: 47, y: -144, fill: 115 },
  j8: { x: 381, y: -144, fill: 115 },
  // The pages of the basics and of the talismans.
  l1: { x: -565, y: 40, fill: 150 },
  l2: { x: -120, y: 40, fill: 150 },
  l3: { x: 325, y: 40, fill: 150 },
  // The pot of paint is next to Seven on each page.
  pot: { x: 628, y: -112, fill: 88 },
  // The gear: the ways of the stones in one row (g), the pairs of the barrel and the drum under them (h), the pair of the
  // attachment and of the trigger (i), the special weapons (s; more than six get a second row over it, r), and the talismans in three rows with
  // six places (t, u, o).
  g1: { x: -706, y: 89, fill: 84 },
  g2: { x: -570, y: 89, fill: 84 },
  g3: { x: -396, y: 89, fill: 84 },
  g4: { x: -260, y: 89, fill: 84 },
  h1: { x: -706, y: -105, fill: 84 },
  h2: { x: -570, y: -105, fill: 84 },
  h3: { x: -396, y: -105, fill: 84 },
  h4: { x: -260, y: -105, fill: 84 },
  i1: { x: -706, y: -299, fill: 84 },
  i2: { x: -570, y: -299, fill: 84 },
  i3: { x: -396, y: -299, fill: 84 },
  i4: { x: -260, y: -299, fill: 84 },
  r1: { x: -64, y: 361, fill: 84 },
  r2: { x: 78, y: 361, fill: 84 },
  r3: { x: 220, y: 361, fill: 84 },
  r4: { x: 362, y: 361, fill: 84 },
  s1: { x: -64, y: 204, fill: 84 },
  s2: { x: 78, y: 204, fill: 84 },
  s3: { x: 220, y: 204, fill: 84 },
  s4: { x: 362, y: 204, fill: 84 },
  s5: { x: 504, y: 204, fill: 84 },
  s6: { x: 646, y: 204, fill: 84 },
  t1: { x: -64, y: 14, fill: 84 },
  t2: { x: 78, y: 14, fill: 84 },
  t3: { x: 220, y: 14, fill: 84 },
  t4: { x: 362, y: 14, fill: 84 },
  t5: { x: 504, y: 14, fill: 84 },
  t6: { x: 646, y: 14, fill: 84 },
  u1: { x: -64, y: -143, fill: 84 },
  u2: { x: 78, y: -143, fill: 84 },
  u3: { x: 220, y: -143, fill: 84 },
  u4: { x: 362, y: -143, fill: 84 },
  u5: { x: 504, y: -143, fill: 84 },
  u6: { x: 646, y: -143, fill: 84 },
  o1: { x: -64, y: -300, fill: 84 },
  o2: { x: 78, y: -300, fill: 84 },
  o3: { x: 220, y: -300, fill: 84 },
  o4: { x: 362, y: -300, fill: 84 },
  o5: { x: 504, y: -300, fill: 84 },
  o6: { x: 646, y: -300, fill: 84 },
  // The two things of a choice.
  left: { x: -500, y: 110, fill: 190 },
  right: { x: 40, y: 110, fill: 190 },
  // A gift.
  gift: { x: -230, y: 100, fill: 300 },
} satisfies Record<string, { x: number; y: number; fill: number }>;
export type BenchPlace = keyof typeof BENCH_PLACES;

/** The zones of the bench: each one lies on its own mat. */
export const BENCH_ZONES = ["weapon", "basics", "special", "talisman"] as const;
export type BenchZone = (typeof BENCH_ZONES)[number];

/** The zone of a thing, or null: the pot of paint for a spot stands near Seven, and a gift has its own bench. */
export function zoneOf(item: WorkbenchItem): BenchZone | null {
  if (item === "spot" || isOneOf(GIFTS, item)) return null;
  if (isOneOf(FORK_WAYS, item)) return "weapon";
  if (isOneOf(UPGRADE_NAMES, item)) return "basics";
  return item === "talisman-place" || isOneOf(TALISMANS, item) ? "talisman" : "special";
}

/** The page of the workshop with this thing, or null: the pot of paint for a spot stands on each page. */
export function pageOf(item: WorkbenchItem): ShopPage | null {
  const zone = zoneOf(item);
  if (zone === null) return null;
  if (zone === "special") return "specials";
  if (zone === "talisman") return "talismans";
  return zone === "basics" ? "basics" : "spitter";
}

/**
 * What a page of a workshop has for the player now (the user, 2026-12-22: a page with nothing to buy is closed):
 * - "open": something is for sale, also a thing that is too dear for him now. The colors are always for sale.
 * - "later": he has all that this workshop sells there. A later one sells more steps.
 * - "done": he has all of it.
 */
export type PageSale = "open" | "later" | "done";

/** What this page has for the player now. */
export function saleOn(offers: readonly Offer[], page: ShopPage): PageSale {
  const kinds = offers.filter(({ item }) => pageOf(item) === page).map(({ state }) => state.kind);
  if (page === "colors" || kinds.includes("price")) return "open";
  return kinds.includes("most") ? "later" : "done";
}

/** The page that a workshop shows first: the first one with something to buy. With nothing left, the colors. */
export function firstPageOf(offers: readonly Offer[]): ShopPage {
  return SHOP_PAGES.find((page) => saleOn(offers, page) === "open") ?? "colors";
}

/**
 * The layout of a workshop with these things: it shows one page at a time, from chapter 1 on (the user, 2026-12-23). The workshop
 * of the tutorial sells only a spot, which has no page: it is one bench without tabs.
 */
export function shopLayoutOf(items: readonly WorkbenchItem[], page: ShopPage): ShopLayout {
  return items.some((item) => pageOf(item) !== null) ? page : "shop";
}

/**
 * The places of the basics, the special weapons and the talismans in each layout: the things lie there in their order, without
 * a gap (a workshop of chapter 1 sells fewer of them than one of chapter 2). The gear has no upgrades.
 */
const ROWS: Record<ZoneLayout, Partial<Record<BenchZone, readonly BenchPlace[]>>> = {
  shop: { basics: ["m1", "m2", "m3"], special: ["c1", "c2"], talisman: ["d1", "d2"] },
  spitter: {},
  basics: { basics: ["l1", "l2", "l3"] },
  specials: { special: ["k1", "k2", "k3", "k4", "k5", "k6"] },
  talismans: { talisman: ["l1", "l2", "l3"] },
  colors: {},
  gear: {
    special: ["s1", "s2", "s3", "s4", "s5", "s6"],
    // prettier-ignore
    talisman: ["t1", "t2", "t3", "t4", "t5", "t6", "u1", "u2", "u3", "u4", "u5", "u6", "o1", "o2", "o3", "o4", "o5", "o6"],
  },
};
/** With more special weapons than one of these rows has places, they lie in two rows of four. */
const FOUR_IN_A_ROW: Partial<Record<ZoneLayout, readonly BenchPlace[]>> = {
  specials: ["j1", "j2", "j3", "j4", "j5", "j6", "j7", "j8"],
  gear: ["r1", "r2", "r3", "r4", "s1", "s2", "s3", "s4"],
};
/** The places of a zone for its `count` things. */
function rowsFor(layout: ZoneLayout, zone: BenchZone, count: number): readonly BenchPlace[] {
  const places = ROWS[layout][zone] ?? [];
  const more = zone === "special" ? FOUR_IN_A_ROW[layout] : undefined;
  return more !== undefined && count > places.length ? more : places;
}

/** The fixed places of the two ways of each fork, and of the pot of paint: a way always lies at the same place. */
const FIXED_PLACES: Record<ZoneLayout, Partial<Record<WorkbenchItem, BenchPlace>>> = {
  shop: { pierce: "a1", split: "a2", double: "a3", long: "a4", spot: "spot" },
  spitter: {
    pierce: "p1",
    split: "p2",
    double: "p3",
    long: "p4",
    refill: "p5",
    finale: "p6",
    chili: "q1",
    resin: "q2",
    fan: "q3",
    sight: "q4",
    rapid: "q5",
    drawn: "q6",
    spot: "pot",
  },
  basics: { spot: "pot" },
  specials: { spot: "pot" },
  talismans: { spot: "pot" },
  colors: { spot: "pot" },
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
    sight: "i2",
    rapid: "i3",
    drawn: "i4",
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
  if (layout === "gift") {
    return items.filter((item) => isOneOf(GIFTS, item)).map((item) => ({ item, place: "gift" }));
  }
  const fixed = FIXED_PLACES[layout];
  const special = items.filter((item) => zoneOf(item) === "special").length;
  const counts = { weapon: 0, basics: 0, special: 0, talisman: 0 };
  return items.flatMap((item) => {
    const zone = zoneOf(item);
    let place: BenchPlace | undefined = fixed[item];
    if (zone !== null && place === undefined) {
      place = rowsFor(layout, zone, special)[counts[zone]];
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

/** The mat of a gift. The HTML puts the card with its name and its words over it. */
export const GIFT_MAT: BenchMat = { x: -230, y: -35, width: 640, height: 550, color: "#6b4d1c" };

const MAT_COLORS: Record<BenchZone, string> = {
  weapon: "#2c4a3e",
  basics: "#6b4d1c",
  special: "#5a2430",
  talisman: "#2b3560",
};

/**
 * The mat of each fork: every decision has its own one (the user, 2026-12-22). It is as wide as both ways, also with only one of
 * them on it. It goes this far over and under the middle of the ways. Its seam is the frame of the pair: the HTML puts the halves
 * of the two ways inside it, with the same gap on all sides (`ui/way-pairs.tsx`; a test checks it).
 */
const FORK_MATS: Record<
  "shop" | "spitter" | "gear",
  { width: number; over: number; under: number }
> = {
  shop: { width: 392, over: 80, under: 168 },
  spitter: { width: 412, over: 80, under: 168 },
  gear: { width: 298, over: 66, under: 122 },
};
/**
 * On the page of the ways, the mats of the first row go this far over the middle of the ways: the tabs stand on them, and the
 * things need room under the tabs (the user, 2026-12-23).
 */
const UNDER_TABS = 104;
/** The seam of a mat goes round this far inside its edge. */
export const MAT_SEAM = 10;

/** The layouts with a mat for each zone. A page of a large workshop has only one mat, but the page of the ways has one for each fork. */
type MixedLayout = "shop" | "gear";
/** The left edge of the mat of the basics and of a page, and how far the mat of the basics goes over the middle of its last thing. */
const LEFT_EDGE = -788;
const PAST_BASICS = 86;
/** The left and the right edge of the mats of the special weapons and of the talismans: as wide as their full rows. */
const RIGHT_SIDES: Record<MixedLayout, readonly [number, number]> = {
  shop: [22, 408],
  gear: [-140, 722],
};
/** The right edge of the mat of the special weapons in the gear when they lie in two rows: Seven stands beside it. */
const FOUR_RIGHT_EDGE = 440;
/** The right edge of the mat of a page. All pages have the same width, also with a free place in a row. */
const PAGE_RIGHT_EDGE = 548;

/**
 * A mat goes this far over the middle of its first row, and this far under the middle of its last row. The mats of all pages
 * start at the same height: the tabs stand on their top edge (`ui/bench-pages.tsx`).
 */
const MAT_EDGES: Record<Exclude<ZoneLayout, "spitter">, { over: number; under: number }> = {
  // A tag with a price ends about 150 under the middle, and 158 on the page of the special weapons: it stays inside the seam.
  shop: { over: 85, under: 170 },
  // The board with the values of Seven lies under the things.
  basics: { over: 174, under: 275 },
  specials: { over: 118, under: 176 },
  talismans: { over: 174, under: 212 },
  colors: { over: 174, under: 200 },
  // The rows of the gear are nearer to each other. A tag with a button ends 105 under the middle: it stays inside the seam.
  gear: { over: 66, under: 124 },
};

/** The color of the mat of each page. The tab has the same color (`ui/bench-pages.tsx`). */
const PAGE_COLORS: Record<Exclude<ShopPage, "spitter">, string> = {
  basics: MAT_COLORS.basics,
  specials: MAT_COLORS.special,
  talismans: MAT_COLORS.talisman,
  colors: "#4a2c5e",
};
/** The middle of the row on the page of the colors: they are no things of the bench. */
const COLOR_ROW = 40;

/** The mats of the forks that have a way on the bench. */
function forkMats(things: readonly Placed[], layout: keyof typeof FORK_MATS): BenchMat[] {
  const { width, over: least, under } = FORK_MATS[layout];
  return FORKS.flatMap((fork) => {
    const lying: readonly WorkbenchItem[] = fork.ways;
    if (!things.some(({ item }) => lying.includes(item))) return [];
    const places = fork.ways.flatMap((way) => {
      const place = FIXED_PLACES[layout][way];
      return place === undefined ? [] : [BENCH_PLACES[place]];
    });
    const x = places.reduce((sum, place) => sum + place.x, 0) / places.length;
    const y = Math.max(...places.map((place) => place.y));
    const over = layout === "spitter" && y === BENCH_PLACES.p1.y ? UNDER_TABS : least;
    return [
      { x, y: y + (over - under) / 2, width, height: over + under, color: MAT_COLORS.weapon },
    ];
  });
}

/** A part of a zone: its first and its last row, and its right edge. */
type Block = { first: number; last: number; right: number };

/** A mat from its left edge, with its rows. */
function matOf(
  left: number,
  { first, last, right }: Block,
  layout: keyof typeof MAT_EDGES,
  color: string,
) {
  const { over, under } = MAT_EDGES[layout];
  return {
    x: (left + right) / 2,
    y: (first + over + last - under) / 2,
    width: right - left,
    height: first + over - last + under,
    color,
  };
}

/** The mats under the things: the mat of the page, or one for each fork and for each other zone that has things now. */
export function matsOf(items: readonly WorkbenchItem[], layout: ZoneLayout): BenchMat[] {
  const things = placed(items, layout).filter(({ item }) => zoneOf(item) !== null);
  const rowsOf = (own: readonly Placed[]) => {
    const ys = own.map(({ place }) => BENCH_PLACES[place].y);
    return { first: Math.max(...ys), last: Math.min(...ys) };
  };
  if (layout === "spitter") return forkMats(things, layout);
  if (layout !== "shop" && layout !== "gear") {
    const rows = layout === "colors" ? { first: COLOR_ROW, last: COLOR_ROW } : rowsOf(things);
    return [matOf(LEFT_EDGE, { ...rows, right: PAGE_RIGHT_EDGE }, layout, PAGE_COLORS[layout])];
  }
  return BENCH_ZONES.flatMap((zone) => {
    const own = things.filter(({ item }) => zoneOf(item) === zone);
    if (own.length === 0) return [];
    if (zone === "weapon") return forkMats(own, layout);
    const color = MAT_COLORS[zone];
    if (zone === "basics") {
      const right = Math.max(...own.map(({ place }) => BENCH_PLACES[place].x)) + PAST_BASICS;
      return [matOf(LEFT_EDGE, { ...rowsOf(own), right }, layout, color)];
    }
    const [left, full] = RIGHT_SIDES[layout];
    const right = own.some(({ place }) => place === "r1") ? FOUR_RIGHT_EDGE : full;
    return [matOf(left, { ...rowsOf(own), right }, layout, color)];
  });
}
