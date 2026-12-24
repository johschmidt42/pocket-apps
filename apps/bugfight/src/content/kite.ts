import type { AntGroup } from "./enemies.ts";
import { mostGuestGrains, type GuestWave } from "./guests.ts";
import { FIRST_ANTS } from "./waves.ts";

// The numbers of "The Kite" ("Der Drachen"): a hazard level of chapter 9, over the meadow (2026-12-23). A paper kite with a
// cheeky face dances in the storm. A stone on its left half sends it to the right, and the other way round. Its long tail
// swings after it as a whip and sweeps the pests out of the field. Moths sit down on the bows of the tail and eat them: then
// the tail gets shorter. See `sim/kite.ts`. All lengths are in field units, all times in seconds.

/** A gust at the second `at`: it pulls the kite to the right (1) or to the left (-1). */
export type KiteGust = { at: number; side: -1 | 1 };
/** So many moths come at the second `at`. */
export type KiteMoths = { at: number; count: number };

export type KiteGroup = {
  crowds: readonly GuestWave[];
  gusts: readonly KiteGust[];
  moths: readonly KiteMoths[];
};

/** A block over the middle of the field: the whip reaches it best there. */
const block = (columns: number, rows: number, more: Partial<AntGroup>): AntGroup => ({
  ...FIRST_ANTS,
  ...{ columns, rows, top: 228, spacingX: 100, spacingY: 74 },
  ...more,
});

export const KITE_CROWDS: GuestWave[] = [
  { at: 3, wave: { ants: block(10, 3, { entry: "corners", motion: "sway" }) }, grains: 4 },
  { at: 11, wave: { hoverflies: block(9, 3, { entry: "sides", motion: "sweep" }) }, grains: 4 },
  { at: 14, wave: { ants: block(12, 3, { entry: "whirlpool", motion: "orbit" }) }, grains: 3 },
  { at: 18, wave: { fireants: block(10, 3, { entry: "swoop", motion: "sway" }) }, grains: 5 },
  { at: 25, wave: { ants: block(12, 4, { entry: "fountain", motion: "orbit" }) }, grains: 5 },
  { at: 32, wave: { kamikazes: block(7, 2, { entry: "sides", motion: "sway" }) }, grains: 4 },
  { at: 34, wave: { hoverflies: block(11, 3, { entry: "swoop", motion: "orbit" }) }, grains: 4 },
  { at: 38, wave: { ants: block(12, 3, { entry: "fountain", motion: "sweep" }) }, grains: 4 },
  { at: 42, wave: { fireants: block(12, 3, { entry: "corners", motion: "sweep" }) }, grains: 5 },
  { at: 50, wave: { ants: block(12, 4, { entry: "whirlpool", motion: "sway" }) }, grains: 5 },
  // The storm: the largest crowds come into the whip.
  { at: 58, wave: { hoverflies: block(12, 4, { entry: "sides", motion: "sweep" }) }, grains: 4 },
  { at: 59, wave: { fireants: block(12, 3, { entry: "fountain", motion: "sway" }) }, grains: 5 },
];

export const KITE = {
  /** It hangs on its string from the top edge: `x`, `y` is its place at rest, and it is higher at the sides by `arc`. */
  home: { x: 0, y: 285, arc: 85 },
  /** Half the width and half the height of the paper. */
  half: { wide: 82, high: 108 },
  /** The kite stays this far from the middle. */
  across: 640,

  /**
   * A stone gives the kite this speed to the other side, for a stone with the damage of the plain barrel at the fire power 1
   * that hits it at its corner. A strong stone pushes a little more (its damage to the power `pushPower`).
   */
  push: 128,
  pushPower: 0.3,
  fastest: 1180,
  /** The string pulls it home, and the air makes it slower: parts of its way and of its speed in a second. */
  pull: 2.1,
  friction: 0.55,
  /** How far it leans at its fastest, in radians, and how soon it follows. */
  lean: 0.95,
  leans: 7,

  /**
   * A looping: when the stones charged it (one for each stone, less by `calms` each second) and it is this fast, it flies a
   * circle, and its tail whirls around it.
   */
  loop: { charge: 13, calms: 3.2, from: 620, seconds: 1.05, radius: 128, pause: 5 },

  /** The tail: `perBow` pieces of `piece` units between two bows. The wind streams down and pulls it with `wind`. */
  tail: { bows: 8, perBow: 3, piece: 21, wind: 1500, drag: 1.15, tip: 2 },
  /** Slower than `from`, the tail hurts nobody. At `to`, it has its full force. */
  whip: {
    from: 270,
    to: 1000,
    damage: { slow: 26, fast: 170 },
    radius: 25,
    /** It can hit the same enemy again after this time. */
    hitEach: 0.28,
    /** A guest that dies this soon after a hit of the tail was swept out: two times its pollen. */
    sweepKill: 1.4,
    /** From this speed on, it hurts Seven too: its rim glows then. */
    hurts: 520,
  },

  /**
   * A moth flies to the last free bow and eats it. Then the tail ends there. With no bow left, the moths fly at Seven, and
   * two more come each `hungry` seconds.
   */
  moth: { radius: 21, hitPoints: 15, speed: 250, eats: 5.5, most: 4, hungry: 4 },
  /** The whip sews one bow on again after so many swept pests. */
  sews: 32,

  /** The gusts: the warning, then the wind pulls the kite for `seconds` with this acceleration. */
  gust: { warn: 1.4, seconds: 0.95, pulls: 1500 },
  gusts: [
    { at: 15, side: 1 },
    { at: 29, side: -1 },
    { at: 39, side: 1 },
    { at: 47, side: -1 },
    // The storm throws it from side to side.
    ...[58, 60.4, 62.8, 65.2, 67.6].map((at, index) => ({
      at,
      side: index % 2 === 0 ? (1 as const) : (-1 as const),
    })),
  ] satisfies KiteGust[],
  moths: [
    { at: 8, count: 1 },
    { at: 17, count: 2 },
    { at: 27, count: 2 },
    { at: 36, count: 3 },
    { at: 45, count: 3 },
    { at: 54, count: 3 },
    { at: 63, count: 3 },
  ] satisfies KiteMoths[],
  crowds: KITE_CROWDS,

  /** At the end, each bow that is left gives this much pollen, one after the other. */
  pollen: { bow: 3 },
  bowEach: 0.16,
  /** The clock of the level runs this many times faster while the field is empty. */
  emptyClock: 3.5,
  /** The bows pay, the string breaks after `breaks`, and the kite flies away. */
  breaks: 1.6,
  endSeconds: 4.6,
  hintSeconds: 8,
  noteSeconds: 3.2,
} as const;

/** All pollen of the level: two times the share of each guest (one that the whip sweeps), and all bows. */
export const KITE_POLLEN = mostGuestGrains(KITE_CROWDS) + KITE.tail.bows * KITE.pollen.bow;
