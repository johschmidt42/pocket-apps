// The numbers of the egg thieves ("Die Eierdiebe"): the second hazard level of chapter 2 (Claude's idea, 2026-12-13,
// after the old game "Defender"). Three clutches of golden ladybug eggs lie on leaves at the bottom of the field. Golden
// ground beetles run over the ground to them: real ones are fast hunters of the forest floor. Each thief takes one egg
// in its jaws and runs back up. Seven shoots it: the egg falls, he picks it up and brings it back. At the end, each saved
// egg gives pollen. See `sim/egg-thieves.ts`. All lengths are in field units, all times in seconds.

/** A thief comes at `at` seconds over the top edge, at `x`. */
export type ThiefStart = { at: number; x: number };

/** The thieves in a wave, in the order of their times. */
export type EggThiefGroup = { thieves: readonly ThiefStart[] };

/** The middle of each leaf with a clutch. */
const LEAVES = [
  { x: -430, y: -372 },
  { x: 0, y: -380 },
  { x: 430, y: -372 },
];

/** The places of the eggs of a clutch, from the middle of its leaf. */
const CLUTCH = [
  { x: -46, y: 4 },
  { x: -16, y: -9 },
  { x: 16, y: 9 },
  { x: 46, y: -5 },
];

export const EGG_THIEVES = {
  leaves: LEAVES,
  /** The home of each egg: 12 eggs. */
  homes: LEAVES.flatMap((leaf) => CLUTCH.map((egg) => ({ x: leaf.x + egg.x, y: leaf.y + egg.y }))),
  /** 32 thieves: first one, then pairs, at the end four at a time from all sides. */
  thieves: [
    { at: 1.5, x: -200 },
    { at: 4.5, x: 350 },
    { at: 7, x: -420 },
    { at: 7.3, x: 400 },
    { at: 10.5, x: 60 },
    { at: 10.8, x: -520 },
    { at: 14, x: -300 },
    { at: 14.3, x: 300 },
    { at: 14.6, x: 0 },
    { at: 18, x: 520 },
    { at: 18.3, x: -80 },
    { at: 21, x: -480 },
    { at: 21.3, x: 180 },
    { at: 21.6, x: -160 },
    { at: 25, x: -540 },
    { at: 25.3, x: -180 },
    { at: 25.6, x: 180 },
    { at: 25.9, x: 540 },
    { at: 30, x: 300 },
    { at: 30.3, x: -380 },
    { at: 30.6, x: 40 },
    { at: 33.5, x: -560 },
    { at: 33.8, x: 460 },
    { at: 34.1, x: -60 },
    { at: 37, x: -250 },
    { at: 37.3, x: 250 },
    { at: 37.6, x: -500 },
    { at: 37.9, x: 500 },
    { at: 42, x: 0 },
    { at: 42.3, x: -340 },
    { at: 42.6, x: 340 },
    { at: 42.9, x: -620 },
  ] satisfies ThiefStart[],
  thief: {
    /** It runs down with this speed, in short rushes: between them it is slower. */
    speed: 300,
    rush: { seconds: 1.1, slow: 0.5 },
    /** It darts from side to side on its way down: this wide, one time in this many seconds. Near the egg, it does not. */
    dart: { width: 230, seconds: 1.7, from: 420 },
    /** It takes an egg in this time. */
    grabSeconds: 0.7,
    /** With an egg in its jaws, it is slow. */
    carrySpeed: 140,
    /** Without any egg to take, it hunts Seven for this time, then it runs away. */
    huntSpeed: 250,
    huntSeconds: 7,
    /** It turns with at most this speed, in radians per second. */
    turnSpeed: 6,
    /** The egg hangs in its jaws, this far in front of its middle. */
    jaws: 40,
    /** On its way down, it squirts a drop of acid at Seven when he is in front of it, as real ground beetles do. */
    spit: {
      firstSeconds: 1.6,
      everySeconds: 2.4,
      warnSeconds: 0.5,
      speed: 360,
      radius: 10,
      from: 170,
      to: 640,
      /** Seven is in front of it when he is at most this far from its line, in radians. */
      angle: 0.7,
    },
    /** The grains of a dead thief. */
    pollen: 1,
  },
  egg: {
    /** Seven picks up an egg that lies on the ground when he is this near to it. */
    catchRadius: 62,
    /** He brings his eggs back when he is this near to the middle of a leaf. */
    homeRadius: 130,
    /** An egg on its way back home flies with this speed. */
    homeSpeed: 900,
    /** His eggs hang behind him, one after the other, with this distance. */
    trail: 34,
    /** The grains of each saved egg at the end. */
    pollen: 4,
    /** At the end, the saved eggs open one after the other, with this pause. */
    openSeconds: 0.14,
  },
  /** After the last thief came, the level lasts about this long. */
  lastSeconds: 12,
  /** The hint at the start shows for this time. */
  hintSeconds: 5.5,
};

/** A golden ground beetle: an egg thief. */
export const THIEF = { radius: 32, hitPoints: 75 };
