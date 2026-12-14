// The numbers of the candlelight ("Kerzenlicht"): the second hazard level of chapter 5, in the old vault (2026-12-14). A
// large iron wheel with six candles hangs in the dark vault and turns slowly. Moths, drafts and drops of water put the
// candles out, and Seven keeps the light alive: a stone that flies through a flame takes fire and lights the next wick
// behind it. The wheel turns, so that each burning candle comes by under each other one. The moths are death's-head
// hawkmoths (Acherontia atropos, in German "Totenkopfschwärmer"): real moths with the picture of a skull on their back, which
// fly to light and squeak when something disturbs them. See `sim/candles.ts`. All lengths are in field units, all times in
// seconds.

import type { LampPlan } from "./lamps.ts";

/** Some moths fly in: from the left (-1), from the right (1) or from the top (0). */
export type MothGroup = { at: number; from: -1 | 0 | 1; count: number };

/** A draft out of a crack in the left (-1) or the right (1) wall, at the height `y`. */
export type DraftStart = { at: number; side: -1 | 1; y: number };

/** A drop of water falls from the vault: on a burning candle, or on the place of Seven. */
export type VaultDropStart = { at: number; to: "candle" | "seven" };

export type CandleGroup = {
  moths: readonly MothGroup[];
  drafts: readonly DraftStart[];
  drops: readonly VaultDropStart[];
  /** At these times, a wave is over: each burning candle gives a grain. */
  chimes: readonly number[];
  /** The great gust. */
  gust: number;
};

/** Drops one after the other, each `gap` later. */
const rain = (at: number, gap: number, to: readonly VaultDropStart["to"][]): VaultDropStart[] =>
  to.map((one, index) => ({ at: at + index * gap, to: one }));

export const CANDLES = {
  /**
   * Four waves with an idea each: only moths; the drafts; the drops; all of them. Then the great gust puts out nearly all
   * candles, and the player lights them again for the end.
   */
  moths: [
    { at: 3.4, from: 0, count: 1 },
    { at: 6.4, from: -1, count: 2 },
    { at: 9.6, from: 1, count: 3 },
    { at: 13, from: 0, count: 3 },
    { at: 26.4, from: 0, count: 2 },
    { at: 31, from: -1, count: 2 },
    { at: 41.6, from: 1, count: 2 },
    { at: 50.4, from: 0, count: 3 },
    { at: 54.4, from: -1, count: 3 },
    { at: 58, from: 1, count: 3 },
    { at: 68.2, from: 0, count: 2 },
    { at: 72, from: 1, count: 2 },
  ] satisfies MothGroup[],
  drafts: [
    { at: 18.6, side: -1, y: 90 },
    { at: 23.4, side: 1, y: 215 },
    { at: 28.4, side: -1, y: -55 },
    { at: 30.6, side: 1, y: 250 },
    { at: 51.6, side: 1, y: 40 },
    { at: 56.6, side: -1, y: 190 },
    { at: 59.4, side: 1, y: -60 },
  ] satisfies DraftStart[],
  drops: [
    ...rain(35.6, 1.3, ["candle", "seven", "candle"]),
    ...rain(39.6, 0.8, ["candle", "candle", "seven", "candle", "seven"]),
    ...rain(44, 0.55, ["candle", "seven", "candle", "candle", "seven", "candle"]),
    ...rain(53.4, 1.1, ["candle", "seven", "candle"]),
    ...rain(58.4, 0.7, ["seven", "candle", "candle", "seven"]),
    ...rain(69.4, 1.6, ["seven", "seven", "seven"]),
  ] satisfies VaultDropStart[],
  chimes: [17.6, 34.6, 48.8, 62.6],
  gust: 63.4,

  /** The candles on the wheel are the lamps: `moveLamps()` in `sim/lamps.ts` takes their places and their flames. */
  lamps: { kind: "candle", dark: 0.5, places: [] } satisfies LampPlan,
  /** The wheel: its middle, the circle of its candles, and how fast it turns to the right (in radians per second). */
  wheel: { x: 0, y: 95, radius: 245, count: 6, turn: 0.31 },
  /** At the start, one candle after the other begins to burn. */
  start: { at: 0.8, gap: 0.3 },
  flame: {
    /** A moth needs this time to fan a flame out, and a draft this time. A flame that nothing disturbs grows again. */
    fanSeconds: 1.9,
    draftSeconds: 1.1,
    growSeconds: 2,
    /** A new flame is so large at its start, and nothing puts it out for this time. */
    fresh: 0.45,
    safeSeconds: 0.9,
  },
  /** A stone that flies this near to a flame takes fire. A burning stone lights a wick at this distance. */
  takeRadius: 32,
  lightRadius: 42,
  draft: {
    /** Dust and leaves show its way for this time, then it blows. */
    warn: 1.3,
    blow: 3.3,
    /** It is so wide at the crack (to each side), and it gets wider with each unit of its way. */
    half: 34,
    wider: 0.11,
    /** The body of Seven with open wings keeps the air off what is behind it. */
    shield: 60,
  },
  drop: {
    /** It falls for this time. A ring on the floor shows its place. */
    fall: 2.3,
    /** It splashes this far: it puts out a candle there, and it hurts Seven. */
    splash: 48,
    radius: 34,
    hitPoints: 70,
  },
  moth: {
    speed: 150,
    weave: 34,
    gap: 78,
    /** It hangs so near over the flame while it beats its wings. */
    near: 14,
  },
  /** The great gust: the warning, then it blows. Candles that are this near to Seven keep their flame. */
  great: { warn: 1.5, blow: 1.1, shield: 120 },
  /** After the great gust, the wheel turns so much faster. The player has this time to light the candles again. */
  again: { turn: 1.85, seconds: 12 },
  /** The last picture: all flames stand high. */
  endSeconds: 3.4,
  /** With no flame, the dark comes in this time and bites. Then one candle burns again. */
  dark: { seconds: 1.5 },
  /** How dark the floor is outside the light: with all candles, and with none. */
  night: { least: 0.5, most: 0.8 },
  /** The grains: for a moth, for each burning candle at the end of a wave and at the end, and for all six at the end. */
  pollen: { moth: 2, chime: 1, end: 2, all: 8 },
  /** The hints: at the start, at the first draft, and after the great gust. */
  hintSeconds: 6,
};

/** A death's-head hawkmoth. */
export const HAWKMOTH = { radius: 36, hitPoints: 165 };

/** All pollen of the level: the moths give a half of it, the burning candles the rest. */
export const CANDLES_POLLEN = 95;
