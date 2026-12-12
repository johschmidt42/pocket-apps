// The numbers of the puffballs ("Die Boviste"): the first hazard level of chapter 2, on the glade of the forest floor
// (Claude's idea, 2026-12-13, after the old game "Asteroids"). Ripe puffballs come loose from the ground, and the wind
// blows them away: real ones do this too, to spread their spores. Seven shoots a big one: it bursts into two smaller
// ones, and these into two small ones. Only the small ones are gone for good. Gusts of wind blow all of them to the
// side. See `sim/puffballs.ts`. All lengths are in field units, all times in seconds.

/** The sizes of a puffball, from the largest. */
export const PUFF_SIZES = ["big", "middle", "small"] as const;
export type PuffSize = (typeof PUFF_SIZES)[number];

/**
 * A big puffball: it comes at `at` seconds over the top edge, at `x`, and flies `speedX` to the side. With `aim`, it
 * comes right over Seven: a player who stays in one place gets hit.
 */
export type PuffStart = { at: number; x: number; speedX: number } | { at: number; aim: true };

/** A gust of wind: from `at` on, it blows to the right (`side` 1) or to the left (-1). */
export type Gust = { at: number; side: 1 | -1 };

/** The puffballs in a wave, and the gusts, each in the order of their times. */
export type PuffballGroup = { balls: readonly PuffStart[]; gusts: readonly Gust[] };

/** What a puffball of one size is like. */
export type PuffBody = {
  radius: number;
  hitPoints: number;
  /** In calm air, it sinks with this speed. */
  fall: number;
  /** Its two pieces fly apart with this speed. */
  burst: number;
  /** The grains of pollen that it drops when it bursts. */
  pollen: number;
};

export const PUFFBALLS = {
  /** 18 big ones: first one after the other, then some in pairs. */
  balls: [
    { at: 1.2, x: -280, speedX: 70 },
    { at: 3, aim: true },
    { at: 7, x: 330, speedX: -70 },
    { at: 9.5, aim: true },
    { at: 12.5, aim: true },
    { at: 15, x: -520, speedX: 130 },
    { at: 18, x: 500, speedX: -120 },
    { at: 21, aim: true },
    { at: 23.5, x: 260, speedX: 90 },
    { at: 26, aim: true },
    { at: 28.5, x: -430, speedX: 90 },
    { at: 29.1, x: 430, speedX: -90 },
    { at: 31.5, aim: true },
    { at: 35, x: -320, speedX: 140 },
    { at: 38, x: 400, speedX: -60 },
    { at: 40, aim: true },
    { at: 43.5, x: -540, speedX: 150 },
    { at: 44.1, x: 540, speedX: -150 },
  ] satisfies PuffStart[],
  gusts: [
    { at: 10.5, side: 1 },
    { at: 19.5, side: -1 },
    { at: 28.8, side: 1 },
    { at: 33.5, side: -1 },
    { at: 38.8, side: 1 },
    { at: 47.5, side: -1 },
    { at: 50.5, side: 1 },
  ] satisfies Gust[],
  sizes: {
    big: { radius: 68, hitPoints: 100, fall: 115, burst: 170, pollen: 0 },
    middle: { radius: 43, hitPoints: 40, fall: 140, burst: 210, pollen: 0 },
    small: { radius: 26, hitPoints: 12, fall: 165, burst: 0, pollen: 1 },
  } satisfies Record<PuffSize, PuffBody>,
  /** A piece first jumps up with this speed, then it sinks again. */
  hop: 90,
  /** The part of its way to its calm fall that a puffball makes in one second. */
  calm: 0.9,
  /** The part of its speed to the side that the air takes in one second. */
  drag: 0.18,
  /** The gusts: */
  gust: {
    /** Leaves and streaks of wind show this long before the gust pushes. */
    warnSeconds: 0.7,
    /** Then it blows for this time, with a soft start and a soft end. */
    blowSeconds: 2.2,
    softSeconds: 0.5,
    /** It makes the puffballs faster by this much in each second. A small one is lighter: it flies faster. */
    push: { big: 130, middle: 190, small: 250 } satisfies Record<PuffSize, number>,
  },
  /** No puffball flies faster to the side. */
  fastest: 330,
  /** A puffball bounces off the side of the field, with this part of its speed. */
  bounce: 0.85,
  /** After the last big one, the level lasts about this long. */
  lastSeconds: 10,
  /** The hint at the start shows for this time. */
  hintSeconds: 5,
};

/** The body of a big puffball. The smaller ones have their own (`PUFFBALLS.sizes`). */
export const PUFFBALL = {
  radius: PUFFBALLS.sizes.big.radius,
  hitPoints: PUFFBALLS.sizes.big.hitPoints,
};

/** The grains of pollen in a big puffball with all its pieces: four small ones with 1 grain each. */
export const PUFFBALL_POLLEN =
  PUFFBALLS.sizes.big.pollen + 2 * PUFFBALLS.sizes.middle.pollen + 4 * PUFFBALLS.sizes.small.pollen;
