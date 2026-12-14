import type { MiniBossPhase } from "./enemies.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the harvestman ("Der Weberknecht", as a Leiobunum), the second mini boss of chapter 3 (the picnic): a
// giant on stilts. Its small round body hangs high over the field, its eight feet stand in the field, and Seven flies
// between its legs. See `sim/harvestman.ts` (its moves), `sim/harvestman-legs.ts` (its steps, and its lost legs),
// `sim/harvestman-feet.ts` (the feet as targets). All lengths are in field units, all times in seconds, all angles in
// radians.

/** The boss fight with the harvestman: the height of the place where its body hangs over Seven. */
export type HarvestmanGroup = {
  /** The height of its place, in field units from the middle of the field (y up). */
  top: number;
};

/** The feet of the harvestman. */
export type HarvestmanFootGroup = {
  count: number;
};

/**
 * The attacks of the harvestman (`HARVESTMAN`):
 * - "stamp": one foot after the other lifts, a mark follows Seven, and the foot stamps down there. It stays standing there.
 * - "sweep": a long leg stretches out, lies low, and swings across the field as the hand of a clock. A band shows its way.
 * - "plunge": its body hunts Seven, high over him, and drops on him. Then it sits low: its weak moment.
 * - "walk": the whole animal walks over the field, and its feet come down in a rhythm.
 * - "stink": drops fly from the two stink glands at its sides, in two waves that cross.
 */
export type HarvestmanAttack = "stamp" | "sweep" | "plunge" | "walk" | "stink";

/** One phase of the harvestman. */
export type HarvestmanPhase = {
  /** The phase starts when its hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Its attacks, in this order, again and again. An attack never comes two times in a row. */
  attacks: readonly HarvestmanAttack[];
  /** The height of its body over the ground: with fewer legs it stands lower. */
  height: number;
  /** The time of its way to its next place between two attacks. */
  strollSeconds: number;
  /** Its stamps: this many, one each `gapSeconds`. With `twins`, a second foot comes down beside each one. */
  stamps: number;
  gapSeconds: number;
  twins: boolean;
  /** Its sweeps: this many, by turns from the right and from the left. */
  sweeps: number;
  /** Its body drops this many times. Around each drop, this many drops of stink fly off. */
  plunges: number;
  splash: number;
  /** Its walk: the speed of its body, the time of each beat (they take turns), and the lowest place of its body. */
  walkSpeed: number;
  beats: readonly number[];
  dip: number;
  /** Its stink: the time of the two waves, and an aimed drop each `aimedSeconds` (null: none). */
  stinkSeconds: number;
  aimedSeconds: number | null;
};

export const HARVESTMAN = {
  /** The circle covers its round body. */
  radius: 60,
  hitPoints: 3800,
  entrySeconds: ARRIVAL.seconds,
  /**
   * Eight thin grass stems stand at the sides of the field. They come with the ground. Then they tremble and get brown:
   * they are its legs. Its body sinks down into the picture from over the camera, its feet step to their places, its
   * eyes look at Seven, and it cries out. In a new try after a death, the entrance is short (`again`).
   */
  entrance: {
    unawareSeconds: 1.1,
    noticeSeconds: 1.2,
    descendSeconds: 2.3,
    /** The height of its body over the ground at the start: over the camera. */
    height: 1500,
    /** It comes down into the picture from this far over its place: from over the top edge. */
    above: 620,
    /** The places of the stems, from the front pair to the back pair: the right ones, then the left ones. */
    stems: {
      right: [
        { x: 520, y: -275 },
        { x: 655, y: -120 },
        { x: 715, y: 75 },
        { x: 575, y: 235 },
      ],
      left: [
        { x: -600, y: -305 },
        { x: -700, y: -40 },
        { x: -560, y: 60 },
        { x: -650, y: 265 },
      ],
    },
    again: { unawareSeconds: 0.1, noticeSeconds: 0.5, descendSeconds: 1.1 },
  },
  roarSeconds: 1.7,
  rageSeconds: 1.6,
  /** The rings of its cry come out of its mouth, this far under its middle. */
  mouthY: -46,
  /** The part of the damage that its body takes while it sits low, and else. Its feet take `footDamage`. */
  openDamage: 1.35,
  closedDamage: 0.75,
  footDamage: 0.6,
  /**
   * Its legs, from the front pair to the back pair: the place of the right foot at rest, from the middle of its body. The
   * second pair are its longest legs: its feelers.
   */
  legs: {
    rest: [
      { x: 185, y: -345 },
      { x: 455, y: -290 },
      { x: 620, y: -45 },
      { x: 400, y: 205 },
    ],
    /** At these parts of its life, a leg breaks off: from eight legs down to four. On each side, two legs stay. */
    breaksAt: [5 / 6, 2 / 3, 1 / 2, 1 / 3],
    leastPerSide: 2,
  },
  /** Its place over Seven before an attack: at most this far from the middle. */
  stage: { edge: 270, beside: 90, speed: 520 },
  /**
   * A step: its foot lifts, hangs in the air, and drops for `dropSeconds`. It hurts within `reach` for `hurtSeconds`. A
   * step of its walk shows its mark for a beat, a step back to its place for `warnSeconds`. A foot steps back if it is
   * more than `slack` away from its place.
   */
  step: {
    warnSeconds: 0.6,
    dropSeconds: 0.1,
    hurtSeconds: 0.1,
    reach: 46,
    slack: 50,
    apartSeconds: 0.09,
  },
  /** Its stamps: the mark follows Seven and is fixed for the last `lockSeconds`. The second foot comes `aside` of Seven. */
  stamp: { warnSeconds: 1, lockSeconds: 0.36, reach: 78, aside: 175, restSeconds: 0.45 },
  /**
   * Its sweep: the band shows for `warnSeconds`, then the low end of its leg runs along it in `seconds`. The band is
   * 2 * `half` wide. Its middle is the distance of Seven from its body, from `nearest` to `farthest`. The next sweep
   * shows `againSeconds` after the one before.
   */
  sweep: {
    warnSeconds: 1.05,
    seconds: 0.85,
    half: 64,
    thick: 20,
    nearest: 275,
    farthest: 500,
    againSeconds: 1.15,
    restSeconds: 0.3,
  },
  /**
   * Its plunge: its shadow follows Seven for `huntSeconds` and stands still for `lockSeconds`. It hurts within `reach`
   * when it lands. Then it sits low for `sitSeconds` and gets up in `riseSeconds`. It never drops lower than `lowest`:
   * Seven always has room under it.
   */
  plunge: {
    huntSeconds: 1.05,
    lockSeconds: 0.4,
    speed: 560,
    dropSeconds: 0.15,
    hurtSeconds: 0.1,
    reach: 138,
    lowest: -165,
    highest: 150,
    /** The height of its body while it sits. */
    height: 26,
    springSeconds: 0.35,
    sitSeconds: 2.3,
    riseSeconds: 0.7,
    splashSpeed: 235,
  },
  /** Its walk: it goes to one side, then to the other one, then back. Its feet come down as far as `spread` of their rest. */
  walk: { side: 400, spread: 0.92, jitter: 40, warnSeconds: 0.35 },
  /**
   * Its stink: its glands swell for `warnSeconds`. Then each gland sends a drop each `everySeconds`. The two jets swing
   * from side to side in `swingSeconds`.
   */
  stink: {
    warnSeconds: 0.85,
    everySeconds: 0.1,
    swingSeconds: 1.7,
    middle: 0.32,
    swing: 0.95,
    speed: 235,
    radius: 10,
    gland: { x: 62, y: 4 },
    restSeconds: 0.5,
  },
  /**
   * A lost leg lies on the ground. After `fallSeconds`, it twitches for `twitchSeconds`: it trembles for `tellSeconds`,
   * then it jerks to a new place in `jerkSeconds`, again and again. Then it lies still and fades in `stillSeconds`.
   */
  lost: {
    length: 230,
    thick: 15,
    fallSeconds: 0.9,
    twitchSeconds: 7,
    everySeconds: 1.05,
    tellSeconds: 0.5,
    jerkSeconds: 0.2,
    jump: 95,
    turn: 1.1,
    stillSeconds: 2.4,
  },
  phases: {
    1: {
      from: 1,
      attacks: ["stamp", "sweep", "plunge"],
      height: 340,
      strollSeconds: 1.15,
      stamps: 3,
      gapSeconds: 0.8,
      twins: false,
      sweeps: 1,
      plunges: 1,
      splash: 0,
      walkSpeed: 0,
      beats: [],
      dip: 0,
      stinkSeconds: 0,
      aimedSeconds: null,
    },
    2: {
      from: 2 / 3,
      attacks: ["walk", "stink", "sweep", "plunge", "stamp"],
      height: 290,
      strollSeconds: 0.95,
      stamps: 5,
      gapSeconds: 0.55,
      twins: false,
      sweeps: 2,
      plunges: 1,
      splash: 10,
      walkSpeed: 300,
      beats: [0.6],
      dip: 70,
      stinkSeconds: 2.6,
      aimedSeconds: null,
    },
    3: {
      from: 1 / 3,
      attacks: ["stamp", "walk", "plunge", "stink", "sweep"],
      height: 235,
      strollSeconds: 0.75,
      stamps: 5,
      gapSeconds: 0.6,
      twins: true,
      sweeps: 2,
      plunges: 2,
      splash: 10,
      walkSpeed: 370,
      // It limps: a long step, then a short one.
      beats: [0.58, 0.36],
      dip: 20,
      stinkSeconds: 3.4,
      aimedSeconds: 0.7,
    },
  } satisfies Record<MiniBossPhase, HarvestmanPhase>,
  /** At its death, this many clumps of pollen. */
  lootClumps: 16,
};

/**
 * A foot of the harvestman, on the ground. A shot at it counts for the life of the harvestman: the foot has no hit points
 * of its own, it gets them back after each hit. It hurts Seven. High in the air, nothing touches it.
 */
export const HARVESTMAN_FOOT = {
  radius: 30,
  hitPoints: 1000,
};
