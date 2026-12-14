// The numbers of the fly swatter ("Die Fliegenklatsche"): the first hazard level of chapter 3, on the blanket of the
// picnic (2026-12-13). A person hits at the flies, and Seven is in the middle of them. The shadow of the swatter follows
// Seven over the cloth, stops, gets sharp and dark, and then the swatter slams down. Seven gets out of the shadow, or he
// stays in the round hole of the swatter. It squashes everything else under it: a player who leads the shadow over the
// flies gets more pollen. Real flies feel the wind of a flat hand. A swatter has holes, so that the air goes through it.
// These flies ate too much cake: they are too slow for it. See `sim/swatter.ts`. All lengths are in field units, all
// times in seconds, all angles in radians.

/** The things that the person hits with: two swatters and a rolled-up newspaper. */
export const SWAT_TOOLS = ["red", "green", "paper"] as const;
export type SwatTool = (typeof SWAT_TOOLS)[number];

/**
 * One stroke. From `at` on, its shadow follows its aim for `follow` seconds. Then it stops for `lock` seconds: the mark.
 * Then it hits.
 * - "slam": it slams down flat. - "sweep": it comes in from the side of its handle and goes through the whole field.
 * - "last": a slam that breaks the swatter. The level ends with it.
 *
 * `turn`: the direction from the head to the hand: 0 is down, a quarter turn is to the right.
 */
export type Swat = {
  at: number;
  tool: SwatTool;
  move: "slam" | "sweep" | "last";
  /** It follows Seven, or it goes to the food with the most flies. */
  aim: "seven" | "flies";
  follow: number;
  lock: number;
  turn: number;
};

/** Some flies that come at `at` seconds to the food with this number, over the nearer side of the field. */
export type FlyGroup = { at: number; food: number; count: number };

/** The strokes and the flies in a wave, each in the order of their times. */
export type SwatterGroup = { swats: readonly Swat[]; flies: readonly FlyGroup[] };

/** The hand is at the right, at the top, at the left of the swatter. */
const RIGHT = Math.PI / 2;
const UP = Math.PI;
const LEFT = -Math.PI / 2;

export const SWATTER = {
  /**
   * The order: the first stroke goes to the flies, far from Seven: it tells the rule without words. Then it is his turn.
   * The strokes get faster. New moves: a double slam (18 s), a sweep (22 s), the newspaper with three strokes in a row
   * (36 s), two swatters in turn (44 s), and one last stroke with a long swing that breaks the swatter (54 s).
   */
  swats: [
    { at: 2.6, tool: "red", move: "slam", aim: "flies", follow: 1.7, lock: 1, turn: LEFT + 0.35 },
    { at: 6.8, tool: "red", move: "slam", aim: "seven", follow: 2.3, lock: 1, turn: RIGHT - 0.3 },
    { at: 11.2, tool: "red", move: "slam", aim: "seven", follow: 2, lock: 0.9, turn: LEFT - 0.4 },
    { at: 15.2, tool: "red", move: "slam", aim: "flies", follow: 1.8, lock: 0.85, turn: UP + 0.3 },
    { at: 18.4, tool: "red", move: "slam", aim: "seven", follow: 0.9, lock: 0.75, turn: UP - 0.35 },
    { at: 21.6, tool: "red", move: "sweep", aim: "seven", follow: 1.3, lock: 0.8, turn: LEFT },
    { at: 25.6, tool: "red", move: "slam", aim: "flies", follow: 1.3, lock: 0.75, turn: RIGHT },
    { at: 28, tool: "red", move: "slam", aim: "seven", follow: 1.1, lock: 0.7, turn: RIGHT + 0.5 },
    { at: 30.4, tool: "red", move: "sweep", aim: "seven", follow: 1.1, lock: 0.75, turn: RIGHT },
    { at: 32.9, tool: "red", move: "slam", aim: "seven", follow: 1.3, lock: 0.7, turn: UP },
    { at: 36.2, tool: "paper", move: "slam", aim: "seven", follow: 1.5, lock: 0.8, turn: UP + 0.5 },
    {
      at: 38.8,
      tool: "paper",
      move: "slam",
      aim: "seven",
      follow: 0.7,
      lock: 0.65,
      turn: UP - 0.45,
    },
    { at: 40.5, tool: "paper", move: "slam", aim: "seven", follow: 0.7, lock: 0.6, turn: UP },
    { at: 43.6, tool: "red", move: "slam", aim: "flies", follow: 1.2, lock: 0.65, turn: LEFT },
    { at: 44.9, tool: "green", move: "slam", aim: "seven", follow: 1.2, lock: 0.65, turn: RIGHT },
    { at: 46.2, tool: "red", move: "slam", aim: "seven", follow: 1.1, lock: 0.6, turn: LEFT - 0.3 },
    {
      at: 47.4,
      tool: "green",
      move: "slam",
      aim: "seven",
      follow: 1.1,
      lock: 0.6,
      turn: RIGHT + 0.3,
    },
    { at: 48.6, tool: "red", move: "slam", aim: "flies", follow: 1, lock: 0.55, turn: LEFT + 0.3 },
    { at: 49.7, tool: "green", move: "sweep", aim: "seven", follow: 1, lock: 0.7, turn: RIGHT },
    { at: 53.6, tool: "red", move: "last", aim: "seven", follow: 2.3, lock: 1.15, turn: UP + 0.25 },
  ] satisfies Swat[],
  /** 50 flies: they come in groups of four to six, so that there are always some on the food. */
  flies: [
    { at: 0.2, food: 0, count: 5 },
    { at: 4.4, food: 3, count: 4 },
    { at: 9.2, food: 1, count: 4 },
    { at: 13.4, food: 4, count: 5 },
    { at: 19, food: 2, count: 4 },
    { at: 24, food: 3, count: 5 },
    { at: 30, food: 0, count: 4 },
    { at: 35.5, food: 4, count: 4 },
    { at: 41.5, food: 1, count: 5 },
    { at: 46.5, food: 2, count: 4 },
    { at: 50.5, food: 3, count: 6 },
  ] satisfies FlyGroup[],
  /** The food that fell on the blanket: there the flies sit. */
  food: [
    { x: -470, y: 190 },
    { x: 440, y: 230 },
    { x: 20, y: 40 },
    { x: 470, y: -190 },
    { x: -440, y: -200 },
  ],
  /** The head of a swatter: its sides, and its round hole with its place from the middle of the head. */
  head: { width: 350, height: 390, hole: { x: 78, y: 70, radius: 74 } },
  /** The newspaper: half its width, and how far it reaches over the place of its aim. Its other end is out of the field. */
  paper: { half: 66, beyond: 250, length: 2200 },
  /** The last swatter swings wide: its head is larger by this factor. */
  lastSize: 1.3,
  /** The shadow follows its aim: each second this many times its way, with at most this speed. */
  chase: { rate: 3.4, speed: 900 },
  /** The hand of the person is not steady: the shadow sways this much. */
  sway: { x: 100, y: 84, perSecond: 0.33 },
  /** The place from which a shadow comes is this far out. */
  fromOut: 1000,
  slam: {
    /** It falls from the hand to the cloth in this last part of the lock: the picture shows it. */
    fallSeconds: 0.11,
    /** It hurts for this time. Then it lies, and then it goes up again. */
    hurtSeconds: 0.08,
    lieSeconds: 0.34,
    liftSeconds: 0.3,
  },
  sweep: { speed: 1450, most: 235 },
  /** Seven is safe in the hole when he is this far inside of its edge. */
  holeEdge: 10,
  fly: {
    speed: 250,
    /** The flies sit this far around the middle of their food. */
    seats: 118,
    /** A fly sits between these times, then it flies to another food. */
    sitSeconds: { least: 6, most: 11 },
    /** It flies in soft curves. */
    weave: { width: 90, perSecond: 0.9 },
    /** The stroke scares the flies that are nearer to its edge than this. */
    scare: 150,
    /** After the last stroke, all that live fly away with this speed. */
    fleeSpeed: 620,
  },
  /**
   * The grains of a fly: a shot one has `shot`. A squashed one has `squashed`, and each further one of the same stroke 1
   * more, up to `most`. Each fly that lives or still comes keeps the grain of a shot one.
   */
  pollen: { shot: 1, squashed: 2, most: 4 },
  /** After the last stroke, the broken swatter lies there for this time before the level ends. */
  endSeconds: 3.4,
  /** The hint at the start shows for this time. */
  hintSeconds: 5.5,
};

/** A lazy fly: a slow, fat target. It does Seven no harm. */
export const LAZY_FLY = { radius: 27, hitPoints: 26 };

/** The number of all flies in a group. */
export function flyCount({ flies }: SwatterGroup): number {
  return flies.reduce((sum, { count }) => sum + count, 0);
}

/** All pollen of the level: a player who lets the swatter squash about half of the flies gets all of it. */
export const SWATTER_POLLEN = 90;
