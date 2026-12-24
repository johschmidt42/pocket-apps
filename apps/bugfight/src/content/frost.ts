import type { AntGroup } from "./enemies.ts";
import { mostGuestGrains, type GuestWave } from "./guests.ts";
import { FIRST_ANTS } from "./waves.ts";

// The numbers of "The First Frost" ("Der erste Frost"): a hazard level of chapter 9, in the last hour of a cold night
// (2026-12-23). Ice grows from the edges into the field, plate by plate. A stone cracks a plate, and a cracked field breaks
// in one piece. A pest over the ice freezes to it: hit, it bursts into shards that hit the others. Lanterns and embers melt
// a large hole. At the end, the sun comes up. See `sim/frost.ts`. All lengths are in field units, all times in seconds.

export type FrostSide = "left" | "right" | "top";
/** A cold breath at the second `at`: a band of ice shoots into the field from this side. */
export type FrostBreath = { at: number; side: FrostSide };
/** A warm thing falls at the second `at` and the place `x`. */
export type FrostWarm = { at: number; kind: "lantern" | "ember"; x: number };

export type FrostGroup = {
  guests: readonly GuestWave[];
  waves: readonly FrostBreath[];
  warm: readonly FrostWarm[];
};

const block = (columns: number, rows: number, more: Partial<AntGroup>): AntGroup => ({
  ...FIRST_ANTS,
  ...{ columns, rows, top: 330, spacingX: 104, spacingY: 74 },
  ...more,
});

export const FROST_GUESTS: GuestWave[] = [
  { at: 1.5, wave: { ants: block(9, 3, { entry: "corners", motion: "sway" }) }, grains: 5 },
  { at: 10, wave: { hoverflies: block(9, 2, { entry: "sides", motion: "sweep" }) }, grains: 4 },
  { at: 17, wave: { fireants: block(9, 3, { entry: "swoop", motion: "sway" }) }, grains: 5 },
  { at: 25, wave: { ants: block(11, 4, { entry: "fountain", motion: "orbit" }) }, grains: 5 },
  { at: 27, wave: { mosquitoes: { squads: 2, top: 300 } }, grains: 4 },
  { at: 35, wave: { hoverflies: block(10, 3, { entry: "swoop", motion: "orbit" }) }, grains: 4 },
  { at: 42, wave: { fireants: block(11, 3, { entry: "whirlpool", motion: "sweep" }) }, grains: 5 },
  { at: 48, wave: { kamikazes: block(6, 2, { entry: "sides", motion: "sway" }) }, grains: 4 },
  { at: 53, wave: { ants: block(12, 4, { entry: "sides", motion: "sweep" }) }, grains: 5 },
];

export const FROST = {
  /** The field is a wall of crooked plates: so many side by side and one over the other. */
  plates: { columns: 14, rows: 8, crooked: 0.32 },

  /**
   * How the ice grows. A plate at the left, the right or the top edge starts by itself, all others start at a full neighbor.
   * It needs `first` seconds at the start of the level and `last` seconds at its end. It stops when this part of the field is
   * full (`most`). Deep in the field, near Seven, it is slower by `low`.
   */
  grow: { first: 2.5, last: 1.15, most: { first: 0.5, last: 0.93 }, low: 1.8, lowFrom: -190 },
  /** The ice is thick enough for a stone, for a pest and for the cold from this part on. */
  solid: 0.7,
  /** A plate breaks at 0. A plate that breaks cracks its neighbors by `runs`: then a cracked field breaks in one piece. */
  hitPoints: 47,
  runs: 18,
  /** After a plate broke, nothing grows there for this time. After a warm thing, it is this much longer. */
  bare: 2.2,
  warmBare: 5.5,

  /** A pest over the ice freezes in this time, and gets free after `frozen` seconds. Then it stays warm for a while. */
  freeze: { after: 0.6, frozen: 7.5, warm: 4.5 },
  /** A frozen pest bursts into shards. A shard bursts the next frozen one at once. */
  shards: { count: 9, speed: 690, seconds: 0.62, damage: 75, ice: 26, radius: 11 },

  /** Over the ice, Seven gets cold in this time and loses a spot. Beside it, he gets warm again two times as fast. */
  chill: { after: 1, again: 0.25, warms: 2 },

  /** The cold breath: its warning, and how deep and how fast its band of ice shoots into the field. */
  breath: { warn: 1.7, seconds: 1.3, deep: 0.62, half: 190 },
  waves: [
    { at: 14, side: "left" },
    { at: 23, side: "right" },
    { at: 32, side: "top" },
    { at: 40, side: "left" },
    { at: 46, side: "right" },
    { at: 52, side: "top" },
    { at: 56, side: "left" },
  ] satisfies FrostBreath[],

  /** The warm things sink through the field. Seven shoots them: they burst, and melt all ice around them. */
  warm: [
    { at: 7, kind: "lantern", x: -260 },
    { at: 18, kind: "ember", x: 330 },
    { at: 28, kind: "lantern", x: 120 },
    { at: 36, kind: "ember", x: -390 },
    { at: 44, kind: "lantern", x: 260 },
    { at: 50, kind: "ember", x: -80 },
    { at: 55, kind: "lantern", x: -330 },
  ] satisfies FrostWarm[],
  lantern: { radius: 40, hitPoints: 40, sinks: 78, melts: 285 },
  ember: { radius: 34, hitPoints: 27, sinks: 100, melts: 245 },
  /** A warm thing melts the ice under it too, in this circle. */
  trail: 62,

  /** The sun comes up at this second: its light grows for `rises`, then all ice breaks at once. */
  sun: { at: 60, rises: 2.6, damage: 260 },
  guests: FROST_GUESTS,
  pollen: { sun: 20 },
  emptyClock: 2,
  endSeconds: 3.2,
  hintSeconds: 8,
  noteSeconds: 3.4,
} as const;

/** All pollen of the level: two times the share of each guest (one that bursts in the ice), and the sun. */
export const FROST_POLLEN = mostGuestGrains(FROST_GUESTS) + FROST.pollen.sun;
