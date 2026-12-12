// The numbers of the flood ("Wassereinbruch"): the last hazard level of the ant nest (the user's wish, 2026-12-12: at
// least 3 levels before each boss). After the roof crumbles, water breaks into the nest. The fire ants do what real
// fire ants do in a flood: they hold on to each other and float as living rafts, with their brood in the middle. The
// rafts drift down through the field. Jets of water shoot out of the walls, one after the other: Seven flies out of their
// way. See `sim/flood.ts`. All lengths are in field units, all times in seconds.

/** A raft of fire ants: it comes at `at` seconds over the top edge, at `x`. */
export type FloodRaft = { at: number; x: number };

/** A jet of water: it warns from `at` on, then it shoots out of the left wall (`side` 1) or the right one (-1) at `y`. */
export type FloodJet = { at: number; side: 1 | -1; y: number };

/** The flood in a wave: its rafts and its jets, each in the order of their times. */
export type FloodGroup = { rafts: readonly FloodRaft[]; jets: readonly FloodJet[] };

/** A jet from the left wall, and one from the right wall. */
const left = (at: number, y: number): FloodJet => ({ at, side: 1, y });
const right = (at: number, y: number): FloodJet => ({ at, side: -1, y });

export const FLOOD = {
  /** 20 rafts: first one after the other, then two at a time. */
  rafts: [
    { at: 1.5, x: -260 },
    { at: 4.5, x: 300 },
    { at: 8, x: 0 },
    { at: 11, x: -440 },
    { at: 13.5, x: 420 },
    { at: 16.5, x: -120 },
    { at: 19, x: 220 },
    { at: 22, x: -480 },
    { at: 22.5, x: 480 },
    { at: 26, x: 60 },
    { at: 29, x: -300 },
    { at: 31, x: 340 },
    { at: 34, x: -80 },
    { at: 36.5, x: 500 },
    { at: 37, x: -500 },
    { at: 40.5, x: 160 },
    { at: 43, x: -220 },
    { at: 45.5, x: 400 },
    { at: 47, x: -420 },
    { at: 49, x: 0 },
  ] satisfies FloodRaft[],
  /**
   * The jets: first one after the other, from the one wall and the other. Then two at a time, then as stairs (three from
   * the same wall, each over or under the one before), and at the end from both walls. Their heights are the heights
   * at which Seven flies. Some go along the bottom edge: no corner is safe.
   */
  jets: [
    left(6, -120),
    right(9, -270),
    left(12, -390),
    right(14.5, -170),
    left(17.5, -330),
    right(18.1, -60),
    right(21, -390),
    left(21.6, -210),
    left(24.5, -100),
    right(25, -330),
    right(28, -390),
    left(28.4, -280),
    left(31.5, -390),
    left(32.1, -265),
    left(32.7, -140),
    right(36, -80),
    right(36.6, -205),
    right(37.2, -330),
    left(40.5, -290),
    right(40.5, -290),
    right(43.5, -390),
    left(44, -180),
    right(46.5, -120),
    left(47, -340),
    left(49.5, -240),
    right(50, -390),
    left(53, -390),
    right(53.4, -290),
    left(53.8, -190),
    right(57, -330),
    left(57, -130),
  ] satisfies FloodJet[],
  jet: {
    /** The wall cracks and water dribbles out for this time: the warning. */
    warnSeconds: 1,
    /** Then the jet shoots for this time. Its head flies at `speed` until it is `reach` long. */
    shootSeconds: 1.3,
    speed: 3600,
    /** The other side of the field stays dry: a way around the jet. */
    reach: 1180,
    /** Half of its thickness: there it hurts. */
    half: 34,
    /** At its end, it collapses in this time, and no longer hurts. */
    fadeSeconds: 0.3,
    /** It takes a raft along at this speed. */
    push: 260,
  },
  raft: {
    /** It drifts down at this speed, sways and turns. */
    drift: 80,
    sway: { width: 46, seconds: 5.2 },
    /** It keeps this far from the walls. */
    edge: 130,
    /**
     * The ants on a raft spit at Seven, one time each `everySeconds`, for the first time after `firstSeconds` in the field.
     * They rear up for `warnSeconds` first. Not when the raft is less than `above` over him.
     */
    spit: {
      firstSeconds: 1.2,
      everySeconds: 2,
      warnSeconds: 0.6,
      speed: 330,
      radius: 10,
      above: 190,
      /** From this time of the flood on, three drops fly as a fan, `spread` radians apart. */
      fanFrom: 10,
      spread: 0.24,
    },
    /** A dead raft falls apart and drops this many grains of pollen: 20 rafts, 60 grains. */
    pollen: 3,
  },
  /** The hint at the start shows for this time. */
  hintSeconds: 5,
};

/** A living raft of fire ants: large and slow. (The honeypot ant has 100 hit points and flies faster.) */
export const RAFT = { radius: 46, hitPoints: 150 };
