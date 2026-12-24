import type { MiniBossPhase } from "./enemies.ts";
import type { FloorEntrance } from "./minibosses.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the Count ("Der Graf", Rhinolophus hipposideros), the second mini boss of chapter 8 (the cave, its
// roost). Real biology: the lesser horseshoe bat is the smallest horseshoe bat, but next to a ladybug it is a giant. It cries
// through its nose: the horseshoe on it sends the sound as a beam. It turns its ears to the echo. When it hangs, it wraps
// itself completely in its wings, as in a cape. It hunts moths. The fur and the scales of a moth swallow the sound: that
// hides it. The herald moth really spends the winter in caves. See `sim/count.ts`. All lengths are in field units, all
// times in seconds.

/** The boss fight with the Count: the height of the line on which he flies. */
export type CountGroup = {
  /** The height of his line, in field units from the middle of the field (y up). */
  top: number;
};

/** The herald moths and the small bats: they come only in the fight, their groups have none at the start. */
export type CountGuestGroup = { count: number };

/**
 * The attacks of the Count (`THE_COUNT`):
 * - "echo": he cries, and a ring of sound runs through the field. Where it meets Seven, an echo comes back, and the Count
 *   strikes there. From phase 2 on, he cries again at the end of the strike.
 * - "cape": he wraps himself in his cape: nothing hurts him. Then he throws it open, and drops fly out of the sweep.
 * - "swoop": he leaves the field. His shadow glides over the floor in a curve, then he comes along the same curve.
 * - "hunt" (phase 2): a zigzag of fast lunges, each one at the place of Seven.
 * - "colony" (phase 2): he calls his family: a cloud of small bats streams through a lane.
 * - "roof" (phase 3): he hangs himself from the roof near the camera, listens with a cry, and lets himself fall there.
 */
export type CountAttack = "echo" | "cape" | "swoop" | "hunt" | "colony" | "roof";

/** One phase of the Count. */
export type CountPhase = {
  /** The phase starts when his hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** His attacks, in this order, again and again. No attack comes two times in a row. */
  attacks: readonly CountAttack[];
  /** Between two attacks he flies on his line for this time. */
  pauseSeconds: number;
  /** The cries of one "echo", each one with its strike. */
  cries: number;
  /** From the echo to the strike: the time in which Seven must leave the place. */
  strikeSeconds: number;
  /** The sweeps of his cape, one after the other, and the drops of each one. */
  sweeps: number;
  drops: number;
  /** The swoops, each one from the other side. */
  swoops: number;
  /** The lunges of a hunt, and the time of the aim before each one. */
  lunges: number;
  aimSeconds: number;
  /** The lanes of the colony: the first across the field, the second one down. */
  lanes: number;
  /** In each pause on his line, he throws a fan of this many drops. */
  fan: number;
  /** At the end of a strike, this many drops fly off around him. */
  splash: number;
};

export const THE_COUNT = {
  /** The circle of his body. His head is a circle of its own (`body`). */
  radius: 60,
  hitPoints: 6300,
  /** The figure is this much larger than its parts (`models/count.ts`). */
  size: 4,
  /** His head: its middle from the middle of his body (the head is at -y), and its radius. */
  body: { headY: -84, headRadius: 50 },
  /**
   * The circles on each wing where a stone hits it, from the middle of his body, for his right side with open wings. While
   * his wings are folded, nothing is there.
   */
  wings: [
    { x: 130, y: 34, radius: 84 },
    { x: 262, y: 40, radius: 88 },
    { x: 384, y: 52, radius: 66 },
  ],
  /**
   * The part of the damage that he takes: on his body, on his wings, while his cape is open after a sweep, and in a weak
   * moment. In his closed cape, in his entrance and in his cries, nothing hurts him.
   */
  damage: { body: 1, wing: 0.35, bared: 1.35, weak: 2, weakWing: 0.6 },
  /**
   * His entrance: he hangs from the bridge of stone, wrapped in his cape, and comes with the ground. An ear turns, an eye
   * opens. Then he throws his cape open and takes his place in the air.
   */
  entrance: {
    floorY: 205,
    unawareSeconds: 1.2,
    noticeSeconds: 1.7,
    riseSeconds: 1,
    sitting: 0.12,
    again: { unawareSeconds: 0.2, noticeSeconds: 0.7, riseSeconds: 0.6 },
  } satisfies FloorEntrance,
  entrySeconds: ARRIVAL.seconds,
  roarSeconds: 1.9,
  rageSeconds: 1.9,
  mouthY: -112,
  /** His flight on his line. He keeps the bot `keep` from his middle. */
  hover: { speed: 210, follow: 0.55, side: 330, bob: 14, beatsPerSecond: 1.5, keep: 185 },
  /** The fan of drops in each pause: `apart` radians from each other, at the half of the pause. */
  spit: { apart: 0.2, speed: 370, radius: 13 },
  /**
   * The sound. He breathes in for `inhaleSeconds` (`nextSeconds` before each next cry), and turns to Seven. A ring grows at
   * `speed` to `reach`. A living moth swallows its part of the ring: behind it is a gap, `shade` to each side. Where the ring
   * meets Seven, an echo comes back. The dust of a moth echoes louder: until `lockSeconds` before the strike, it draws the
   * strike away from Seven. With no echo, he looks puzzled for `puzzledSeconds`: a weak moment.
   */
  sound: {
    inhaleSeconds: 0.62,
    nextSeconds: 0.36,
    speed: 720,
    reach: 1250,
    shade: 62,
    lockSeconds: 0.14,
    puzzledSeconds: 1.3,
  },
  /** In a weak moment, he drags himself up to at least this height, and at most `side` from the middle, at `speed`. */
  weakPlace: { y: 20, side: 520, speed: 520 },
  /** The strike: he dives at the mark at `speed`, `beyond` past it. His wide wings hit in the circle `radius`. */
  strike: { speed: 1500, beyond: 110, radius: 96, restSeconds: 0.3, returnSeconds: 0.8 },
  /**
   * The cape: he wraps himself in `wrapSeconds`, and glides over Seven for `closedSeconds`. A sweep throws its drops one
   * after the other in `sweepSeconds`, over an arc of `arc` radians. After the last sweep, his chest is bare for
   * `baredSeconds`.
   */
  cape: {
    wrapSeconds: 0.3,
    closedSeconds: 0.95,
    sweepSeconds: 0.42,
    betweenSeconds: 0.3,
    baredSeconds: 1,
    arc: 2.5,
    speed: 330,
    slow: 235,
    radius: 13,
    glide: 340,
    from: 120,
  },
  /**
   * The swoop: he leaves over the top edge in `leaveSeconds`. His shadow needs `shadowSeconds` for the curve, which goes
   * through the place of Seven. Then he comes along it in `swoopSeconds`. His spread wings hit in the circle `radius`. From
   * phase 2 on, drops fall from his wings, one pair each `shedSeconds`.
   */
  swoop: {
    leaveSeconds: 0.6,
    shadowSeconds: 1.05,
    swoopSeconds: 0.95,
    radius: 108,
    shedSeconds: 0.11,
    shedSpeed: 175,
    startX: 960,
    startY: 330,
    backSeconds: 0.8,
  },
  /**
   * The hunt: he aims (fixed for the last `lockSeconds`) and lunges at `speed`, `beyond` past Seven, at least `least` far. The
   * first aim takes `firstSeconds` longer. At the end he is out of breath for `pantSeconds`: a weak moment.
   */
  hunt: {
    lockSeconds: 0.2,
    firstSeconds: 0.35,
    speed: 1650,
    beyond: 190,
    least: 380,
    radius: 88,
    pantSeconds: 1.5,
  },
  /**
   * The colony: he calls for `callSeconds`. The lane is marked for `warnSeconds`, `nextSeconds` later the next one. It is
   * `half` wide to each side.
   */
  colony: { callSeconds: 0.9, warnSeconds: 0.95, nextSeconds: 0.9, half: 105 },
  /**
   * The roof: he climbs in `climbSeconds` (nothing reaches him there), and cries. The mark stays for `strikeSeconds` of his
   * phase. He falls in `fallSeconds`, hits in the circle `slamRadius`, and `ring` drops fly off in two rings. Then he
   * kneels for `kneelSeconds`: a weak moment.
   */
  roof: {
    climbSeconds: 0.75,
    y: 265,
    up: 1.75,
    fallSeconds: 0.32,
    slamRadius: 138,
    ring: 14,
    ringSpeed: 290,
    ringSlow: 205,
    kneelSeconds: 1.8,
    lowest: -300,
  },
  /**
   * The dust of a moth in his nose: he loses his way and reels to the nearest pillar in `reelSeconds`. He crashes and is
   * stunned for `stunnedSeconds`: his great weak moment. The dust of a dead moth hangs for `dustSeconds` in a cloud of
   * `dustRadius`. It ends when he flew into it.
   */
  dust: { dustSeconds: 7, dustRadius: 74, reelSeconds: 0.62, stunnedSeconds: 3 },
  /** The pillars of dripstone at the sides: they come with the ground. He falls down before them. */
  pillars: [
    { x: -655, y: 95 },
    { x: 655, y: 60 },
    { x: -625, y: -130 },
    { x: 630, y: -165 },
  ],
  /** He lies this far from the middle of a pillar after his crash. */
  crashFar: 150,
  phases: {
    1: {
      from: 1,
      attacks: ["echo", "cape", "echo", "swoop"],
      pauseSeconds: 0.9,
      cries: 1,
      strikeSeconds: 0.62,
      sweeps: 1,
      drops: 15,
      swoops: 1,
      lunges: 0,
      aimSeconds: 0.5,
      lanes: 0,
      fan: 3,
      splash: 0,
    },
    2: {
      from: 2 / 3,
      attacks: ["colony", "hunt", "echo", "cape", "swoop", "colony", "echo", "hunt", "cape"],
      pauseSeconds: 0.7,
      cries: 2,
      strikeSeconds: 0.54,
      sweeps: 2,
      drops: 15,
      swoops: 1,
      lunges: 4,
      aimSeconds: 0.4,
      lanes: 1,
      fan: 5,
      splash: 8,
    },
    3: {
      from: 1 / 3,
      attacks: ["roof", "colony", "echo", "cape", "hunt", "roof", "swoop", "colony", "cape"],
      pauseSeconds: 0.5,
      cries: 3,
      strikeSeconds: 0.48,
      sweeps: 3,
      drops: 16,
      swoops: 2,
      lunges: 5,
      aimSeconds: 0.34,
      lanes: 2,
      fan: 7,
      splash: 10,
    },
  } satisfies Record<MiniBossPhase, CountPhase>,
  /** At his death, this many clumps of pollen. */
  lootClumps: 15,
};

/**
 * A herald moth ("Zackeneule"): it sleeps in the cave in winter, and the cries of the Count wake it. It does no harm. It
 * flutters across the field between `lowest` and `highest`. A new one comes `everySeconds` after the last one, at most
 * `most` at a time. Its fur swallows the sound, and its dust is loud (`THE_COUNT.sound`). A Count who flies into a living
 * moth eats it: then its dust is lost for the player.
 */
export const COUNT_MOTH = {
  radius: 30,
  hitPoints: 260,
  speed: 105,
  sway: 46,
  swaySeconds: 2.6,
  lowest: -90,
  highest: 90,
  firstSeconds: 1.2,
  everySeconds: 6.5,
  most: 2,
};

/**
 * A small bat of the colony: `count` of them stream through the lane at `speed` in `rows` rows, `apart` behind each other.
 * The stream waves `wave` to the side.
 */
export const COUNT_BAT = {
  radius: 22,
  hitPoints: 150,
  count: 21,
  rows: 3,
  apart: 88,
  speed: 520,
  wave: 34,
  waveLength: 520,
};
