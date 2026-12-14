import type { EnemyBody } from "./enemies.ts";

// The numbers of the water pearl ("Die Wasserperle"): the third hazard level of chapter 4, on the pond in the evening
// (2026-12-14, after the old games "Breakout" and "Arkanoid"). A fat drop of water bounces through the field. Seven is
// the paddle: the pearl bounces off his round back, and the place of the touch decides its way. At the top lie water
// plants that it breaks. The real thing: on a lotus leaf, water does not stick. The leaf has tiny bumps of wax, so a drop
// touches nearly nothing: it stays a round pearl and rolls off (the lotus effect). See `sim/pearl.ts`. All lengths are in
// field units, all times in seconds.

/**
 * The things in the water that the pearl hits:
 * - "duckweed": a small mat of duckweed. One hit breaks it.
 * - "bud": a lotus bud. The first hit opens it halfway, the second one lets it bloom.
 * - "jelly": the eggs of a snail in a clear jelly. It wobbles, and it takes two hits.
 * - "snail": a water snail. It crawls along its row and eats the duckweed in its way. Its shell takes three hits.
 * - "petal": a petal of the great water lily. The ring of petals turns.
 * - "heart": the closed heart of the lily. Nothing breaks it: it opens when the last petal is gone.
 * - "pad": a lily pad that swims to and fro. Nothing breaks it: it throws the pearl back, faster.
 */
export const PLANTS = ["duckweed", "bud", "jelly", "snail", "petal", "heart", "pad"] as const;
export type Plant = (typeof PLANTS)[number];

/**
 * What can float out of a broken plant, in a bubble: "split" makes three pearls of each one, "steel" makes the pearls so
 * heavy that they fly through all plants, "tray" gives Seven a wide lotus leaf, "net" is a net of spider silk at the
 * bottom that saves one pearl.
 */
export const PEARL_GIFTS = ["split", "steel", "tray", "net"] as const;
export type PearlGiftName = (typeof PEARL_GIFTS)[number];

/** The shape of a plant: a box with the half sides `halfX` and `halfY` and round corners of the radius `round`. */
export type PlantShape = {
  halfX: number;
  halfY: number;
  round: number;
  /** A weapon hits it in this radius. */
  target: number;
  /** The hits of the pearl that it takes. 0: nothing breaks it. */
  layers: number;
};

/** A ring of petals around the heart of the lily. `turn`: its turn in radians per second. */
export type PetalRing = { count: number; radius: number; layers: number; turn: number };

/** A lily pad that swims `reach` to each side of its middle, once to and fro in `seconds`. */
export type PadStart = { x: number; y: number; reach: number; seconds: number; phase: number };

/** A group of dancing midges that comes `at` seconds after the plants of the picture are at their places. */
export type MidgeStart = { at: number; x: number; y: number; count: number };

/**
 * One picture: what lies in the field, and the time until the current takes the rest away. `rows`: a map of the plants
 * in rows from the top, one sign for each cell of the grid (`PEARL.signs`).
 */
export type PearlPicture = {
  name: "carpet" | "lotus" | "snails" | "lily";
  seconds: number;
  rows: readonly string[];
  pads: readonly PadStart[];
  rings: readonly PetalRing[];
  midges: readonly MidgeStart[];
  gifts: readonly PearlGiftName[];
  /** The grains of pollen in its plants, and the grains for a field without a plant. */
  pollen: { plants: number; clear: number };
  /** The pearl gets faster and faster, up to this speed. */
  fastest: number;
};

export type PearlGroup = { pictures: readonly PearlPicture[] };

/**
 * The four pictures. Each one has one idea: the carpet is the lesson; in the second one, pads throw the pearl back, and
 * the buds need two hits; in the third one, snails eat the plants before the pearl gets them; the last one is the great
 * water lily.
 */
const PICTURES: readonly PearlPicture[] = [
  {
    name: "carpet",
    seconds: 25,
    rows: ["....ddddddd....", "...ddddddddd...", "...dd.ddd.dd...", "....d.....d...."],
    pads: [],
    rings: [],
    midges: [],
    gifts: ["tray", "split"],
    pollen: { plants: 17, clear: 5 },
    fastest: 560,
  },
  {
    name: "lotus",
    seconds: 27,
    rows: ["..d.b..b..b.d..", "...b..b.b..b...", "..d..b...b..d..", ".......d......."],
    pads: [
      { x: -330, y: 62, reach: 210, seconds: 6.4, phase: 0 },
      { x: 330, y: 62, reach: 210, seconds: 6.4, phase: 0.5 },
    ],
    rings: [],
    midges: [{ at: 9, x: 0, y: -40, count: 3 }],
    gifts: ["net", "steel", "split"],
    pollen: { plants: 18, clear: 7 },
    fastest: 610,
  },
  {
    name: "snails",
    seconds: 27,
    rows: [
      "s.dddd..j.ddd..",
      "...............",
      "..ddd.j..dddd.s",
      "...............",
      "s..ddd...jddd..",
    ],
    pads: [],
    rings: [],
    midges: [
      { at: 6, x: -420, y: -60, count: 3 },
      { at: 15, x: 420, y: -60, count: 3 },
    ],
    gifts: ["split", "tray", "net"],
    pollen: { plants: 20, clear: 7 },
    fastest: 650,
  },
  {
    name: "lily",
    seconds: 34,
    rows: [],
    pads: [],
    rings: [
      { count: 10, radius: 196, layers: 1, turn: 0.16 },
      { count: 6, radius: 112, layers: 2, turn: -0.24 },
    ],
    midges: [
      { at: 7, x: 480, y: 20, count: 3 },
      { at: 16, x: -480, y: 20, count: 4 },
    ],
    gifts: ["steel", "net", "split", "tray"],
    pollen: { plants: 12, clear: 24 },
    fastest: 690,
  },
];

export const PEARL = {
  pictures: PICTURES,
  /** The grid of the plants: the middle of its top row, and the distance of its cells. */
  grid: { top: 372, stepX: 96, stepY: 73 },
  signs: { d: "duckweed", b: "bud", j: "jelly", s: "snail" } satisfies Record<string, Plant>,
  shapes: {
    duckweed: { halfX: 26, halfY: 12, round: 20, target: 40, layers: 1 },
    bud: { halfX: 0, halfY: 0, round: 38, target: 40, layers: 2 },
    jelly: { halfX: 10, halfY: 0, round: 32, target: 38, layers: 2 },
    snail: { halfX: 0, halfY: 0, round: 44, target: 46, layers: 3 },
    petal: { halfX: 0, halfY: 0, round: 40, target: 40, layers: 1 },
    heart: { halfX: 0, halfY: 0, round: 60, target: 60, layers: 0 },
    pad: { halfX: 50, halfY: 0, round: 34, target: 56, layers: 0 },
  } satisfies Record<Plant, PlantShape>,
  /**
   * The hit points of one layer: the pearl takes a whole one, a stone only its damage. With the gun of the chapter, a
   * small mat of duckweed needs about two seconds of fire: the pearl is the strong tool.
   */
  layer: 320,
  /** The middle of the great water lily. */
  lily: { x: 0, y: 172 },
  ball: {
    radius: 26,
    /** Its speed at the start, and how much faster it gets: each second, and at each touch of Seven. */
    start: 430,
    perSecond: 7,
    perTouch: 9,
    /** With a new picture, it keeps this part of its speed, but not less than at the start. */
    calm: 0.82,
    /** So much of its speed always goes up or down: it never flies flat from side to side for long. */
    steep: 0.32,
    /** After so many bounces with no plant and no Seven, it turns by chance: no endless way. */
    endless: 9,
    /**
     * The last plants pull the pearl a little: with at most `few` plants left, a pearl that flies up turns to the
     * nearest one, so fast (radians per second). Nobody likes the hunt for the last one.
     */
    last: { few: 4, turn: 1.1 },
    /** A speed that is too high or too low goes back to its own one so fast. */
    relax: { down: 420, up: 260 },
  },
  /**
   * The back of Seven: a wide round shape. A touch at its middle sends the pearl straight up, at its edge it flies so
   * flat (radians from straight up). With the tray, the shape is wider.
   */
  back: { halfX: 20, round: 36, lift: 4 },
  tray: { halfX: 98, round: 28, lift: 16, seconds: 10 },
  flat: 1.08,
  /** A stone gives the pearl a push: this many units per second for each point of its damage, within these limits. */
  push: { perDamage: 8, least: 50, most: 150, seconds: 0.16 },
  /** A pad throws the pearl back so much faster for a moment. */
  padThrow: 1.3,
  steelSeconds: 6.5,
  /** At most so many pearls are in the field. */
  mostPearls: 6,
  /** A new pearl: a lotus leaf comes at a side, something tips it, and the pearl rolls off into the field. */
  roll: { seconds: 1.7, x: 610, y: -70, speed: { x: 250, y: 310 } },
  /** The net of silk over the bottom edge. */
  netY: -418,
  gift: { radius: 34, speed: 135, sway: 26, catch: 62 },
  snail: { speed: 46, chewSeconds: 0.7, hideSeconds: 1.1, grains: 2, eggsAfter: 2 },
  midge: { radius: 20, hitPoints: 22, comeSeconds: 1.1, danceSeconds: 4.5, gap: 50, sink: 150 },
  /** The plants come with the current and go with it. The pearl cannot burst in these times. */
  come: { seconds: 1.5, way: 1750 },
  leave: { seconds: 1.3, warnSeconds: 4 },
  /** A cleared picture: a moment of joy before the next one. After the last one: until the picture ends. */
  clearSeconds: 0.9,
  endSeconds: 3.4,
  /** From this many plants in a row on (without a touch of Seven), the number shows. */
  showRow: 3,
  hintSeconds: 5.5,
};

/** The body of the pearl, of a plant and of a midge. The plants have their own shapes (`PEARL.shapes`). */
export const PEARL_BODY: EnemyBody = { radius: PEARL.ball.radius, hitPoints: 1 };
export const POND_TILE: EnemyBody = { radius: PEARL.shapes.bud.round, hitPoints: PEARL.layer };
export const DANCE_MIDGE: EnemyBody = {
  radius: PEARL.midge.radius,
  hitPoints: PEARL.midge.hitPoints,
};

/** All pollen of the level: what is in the plants, and what a cleared picture gives. */
export const PEARL_POLLEN = PICTURES.reduce(
  (sum, { pollen }) => sum + pollen.plants + pollen.clear,
  0,
);
