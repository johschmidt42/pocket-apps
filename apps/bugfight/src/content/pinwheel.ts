import type { AntGroup, EnemyKindName } from "./enemies.ts";
import { mostGuestGrains, type GuestWave } from "./guests.ts";
import { FIRST_ANTS } from "./waves.ts";

// The numbers of "The Pinwheel" ("Das Windrad"): a hazard level of chapter 7, among the wildflowers (2026-12-22). A child
// left a large toy pinwheel in the field. Its stick is in the ground, and seen from above, its four curved sails lie over
// the field. The player drives it: a stone on a sail pushes the wheel around. A sail that moves mows the enemies, and it
// hits Seven too. A very fast wheel throws a gust of air that blows the shots of the enemies away. Gusts of wind turn the
// wheel as well, with a warning. See `sim/pinwheel.ts`. All lengths are in field units, all times in seconds, all turns
// in radians. A turn to the left (counterclockwise) is positive.

/** A gust of wind at the second `at` that turns the wheel to the left (1) or to the right (-1). */
export type PinwheelWind = { at: number; side: -1 | 1 };

/** The level in a wave: its crowds, its gusts of wind, and the number of enemies that the wheel must mow. */
export type PinwheelGroup = {
  crowds: readonly GuestWave[];
  winds: readonly PinwheelWind[];
  goal: number;
};

/** A block of a crowd. Its members fly close together: a sail sweeps through many of them. */
const block = (columns: number, rows: number, more: Partial<AntGroup> = {}): AntGroup => ({
  ...FIRST_ANTS,
  columns,
  rows,
  spacingX: 108,
  spacingY: 80,
  swayDistance: 190,
  ...more,
});

/**
 * The crowds of the level: the ONE place to change its enemies. Each crowd comes from another side, and its places lie in
 * the reach of the sails. A crowd waits while an enemy of one of its kinds still lives. A new kind that comes in here also
 * goes into `PINWHEEL_KINDS`.
 */
export const PINWHEEL_CROWDS: GuestWave[] = [
  { at: 0.6, wave: { ants: block(8, 3, { entry: "corners" }) }, grains: 3 },
  {
    at: 9,
    wave: { hoverflies: block(8, 3, { entry: "sides", motion: "sweep", formation: "pillars" }) },
    grains: 4,
  },
  { at: 14, wave: { kamikazes: block(7, 2, { entry: "swoop" }) }, grains: 3 },
  {
    at: 20,
    wave: { ants: block(9, 3, { entry: "spiral", motion: "orbit", formation: "ring" }) },
    grains: 4,
  },
  { at: 26, wave: { mosquitoes: { squads: 3, top: 320 } }, grains: 3 },
  {
    at: 32,
    wave: { fireants: block(9, 3, { entry: "pincer", motion: "figure8", formation: "wedge" }) },
    grains: 5,
  },
  { at: 38, wave: { hoverflies: block(9, 3, { entry: "carousel" }) }, grains: 4 },
  { at: 43, wave: { kamikazes: block(8, 2, { entry: "helix" }) }, grains: 3 },
  // A river of locusts flows through the sails.
  { at: 48, wave: { locusts: { count: 34 } }, grains: 5 },
  { at: 54, wave: { fireants: block(9, 3, { entry: "whirlpool", motion: "orbit" }) }, grains: 4 },
  // The storm: the wind makes the wheel very fast, and the largest crowds come into it.
  { at: 64, wave: { ants: block(11, 4, { entry: "fountain", motion: "sweep" }) }, grains: 5 },
  { at: 66, wave: { hoverflies: block(9, 3, { entry: "sides", motion: "sweep" }) }, grains: 3 },
];

/** The kinds of the crowds. */
export const PINWHEEL_KINDS = [
  ...["ant", "hoverfly", "kamikaze", "mosquito", "fireant", "locust"],
] as const satisfies readonly EnemyKindName[];

export const PINWHEEL = {
  /** The hub is a little over the middle of the field: Seven has a free strip under the sails. */
  hub: { x: 0, y: 40 },
  sails: 4,
  /** A sail reaches from `inner` to `reach`. It bends: at its tip, its middle line is `bend` ahead of its root. */
  inner: 46,
  reach: 378,
  bend: 0.62,
  /** The half width of a sail at its root, at its widest place (this part of the reach), and at its tip. */
  half: { root: 17, wide: 74, tip: 24, wideAt: 0.62 },

  /**
   * The clock of the crowds and of the winds runs this many times faster while the field is empty: a player who drives
   * the wheel well does not wait for the next crowd.
   */
  emptyClock: 4,

  /** The turn of the wheel at the start, and its speed: a light air moves it, so that the player sees what it is. */
  start: { turn: 0.35, speed: 0.3 },
  /**
   * A stone that hits a sail at its tip changes the speed by this much, for a stone with the damage of the plain barrel at
   * the fire power 1. A stone nearer to the hub has less of a lever. A strong stone pushes a little more (its damage to the
   * power `pushPower`).
   */
  push: 0.15,
  pushPower: 0.3,
  /** The wheel loses this part of its speed in a second, and it never turns faster than `most`. */
  friction: 0.24,
  most: 4.8,

  /** A sail slower than this hurts nobody: Seven can fly over it. */
  harmless: 0.55,
  /** A sail hits an enemy with the first damage at `harmless` and with the second one at the most speed. */
  damage: { slow: 10, fast: 105 },
  /** The next sail can hit the same enemy after this time. */
  hitEach: 0.3,
  /** A guest that dies this soon after a sail hit it is a kill of the wheel: two times its pollen. */
  mowKill: 1.6,
  /** Seven must be this much deeper in a sail than its edge before it hits him. */
  mercy: 6,

  /** From this speed on, the wheel throws a ring of air each `each` seconds. It grows to `reach` in `seconds`. */
  gust: { from: 3.2, each: 2.4, seconds: 0.7, reach: 700 },

  /** The wind: its warning, then it blows for `seconds` and takes the speed of the wheel to `speed`. */
  wind: { warn: 1.4, seconds: 1.1, speed: 2.3 },
  winds: [
    { at: 12, side: -1 },
    { at: 29, side: 1 },
    { at: 46, side: -1 },
  ] satisfies PinwheelWind[],
  /** The storm at the end: its wind lasts, and it takes the wheel to this speed. */
  storm: { at: 62, warn: 2, seconds: 9, speed: 4.4 },

  crowds: PINWHEEL_CROWDS,
  /** The wheel must mow this many enemies: then it showers pollen. */
  goal: 180,
  pollen: { goal: 16, end: 6 },
  /** The last picture: the wheel gets very fast, comes off its stick, and flies away. */
  endSeconds: 3.4,
  hintSeconds: 7,
  noteSeconds: 3.5,
} as const;

/** All pollen of the level: two times the share of each guest (one that the wheel mows), the goal, and the end. */
export const PINWHEEL_POLLEN =
  mostGuestGrains(PINWHEEL.crowds) + PINWHEEL.pollen.goal + PINWHEEL.pollen.end;
