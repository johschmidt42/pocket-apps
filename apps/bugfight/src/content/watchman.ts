import type { MiniBossPhase } from "./enemies.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the Blind Watchman ("Der blinde Wächter"), the first mini boss of chapter 8 (the cave, its hall of
// crystals). Real biology: the blind cave beetles Leptodirus hochenwartii and Anophthalmus live in the dark of deep caves.
// They have no eyes and no color: their swollen wing cases shine like amber glass, their head is slim, and their legs and
// feelers are extremely long. They find their way with them. Here he is the watchman of the cave: he hears.
// See `sim/watchman.ts` (his moves), `sim/watchman-ears.ts` (what he hears), `sim/watchman-attacks.ts` (his attacks) and
// `sim/watch-crystals.ts` (the crystals). All lengths are in field units, all times in seconds, all angles in radians.

/** The boss fight with the Watchman: the height of his post, on which he stands between two attacks. */
export type WatchmanGroup = {
  /** The height of his post, in field units from the middle of the field (y up). */
  top: number;
};

/** The large crystals of his hall: they come with the ground. */
export type WatchCrystalGroup = { count: number };

/**
 * The attacks of the Watchman (`WATCHMAN`). All of them, but the echo, go at the thing that he hears:
 * - "charge": his feelers point at the noise. He runs at it. A crystal stops him.
 * - "stomp": he stomps, and stones fly in a fan at the noise.
 * - "grope": he walks through the field and searches with wide sweeps of his feelers. It also comes when he hears nothing.
 * - "echo": he stomps, and rings of sound run over the floor. Where a ring meets Seven, crystals burst out of the floor.
 * - "rampage": he screams until all crystals ring. Then he runs from one to the next, and their splinters fly in patterns.
 */
export type WatchmanAttack = "charge" | "stomp" | "grope" | "echo" | "rampage";

/** The patterns of the splinters of a crystal: a ring with gaps, two rings one after the other, or fans with lanes. */
export type SplinterPattern = "ring" | "double" | "fans";

/** One phase of the Watchman. */
export type WatchmanPhase = {
  /** The phase starts when his hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** His attacks, in this order, again and again. */
  attacks: readonly WatchmanAttack[];
  /** Between two attacks he stands on his post for this time. */
  pauseSeconds: number;
  /** Before a charge and a stomp, he listens for this time. Then the aim is fixed. */
  listenSeconds: number;
  /** His speed in a charge. */
  speed: number;
  /** The charges in one attack: one after the other. */
  charges: number;
  /** The stomps in one attack, and the stones of each one. */
  stomps: number;
  stones: number;
  /** The rings of an echo, and the time between two of them. */
  rings: number;
  ringEverySeconds: number;
  /** The splinters of a crystal that he breaks. */
  splinters: number;
  /** The sweeps of his feelers in one search. */
  sweeps: number;
  /** The small stones that his feet throw up when he brakes, and when he gets up after his weak moment. */
  gravel: number;
  /** The small stones of the slow ring around each stomp. They fly between the fans. */
  stompRing: number;
  /** The small stones of each kick of his legs, while he lies on his back. */
  kicks: number;
  /** The rings of splinters that the stump of a broken crystal still throws, and the splinters of each one. */
  pulses: number;
  pulse: number;
  /** The splinters that a crystal answers with when a ring of his echo hits it. */
  answer: number;
  /** The crystals that burst out of the floor where a ring finds Seven: a row across the way of the ring. */
  row: number;
  /** True: before his first run at Seven, he feints: he starts, stops after a few steps, and aims again. */
  feints: boolean;
  /** True: in his search, his two feelers close from both sides like scissors. Else they sweep side by side. */
  scissors: boolean;
};

export const WATCHMAN = {
  /** The circle of his swollen back body. His neck and his head are circles of their own (`body`). */
  radius: 66,
  hitPoints: 17500,
  /** The figure is this much larger than its parts (`models/watchman.ts`). */
  size: 4,
  /** His neck and his head: their middles from the middle of his back body along his aim, and their radii. */
  body: { neck: 92, neckRadius: 32, head: 146, headRadius: 42 },
  /**
   * The part of the damage that he takes: at most times, in a charge (his hard head first), and in his weak moment on his
   * back. In his entrance and his cries, nothing hurts him.
   */
  damage: { body: 1, charge: 0.45, open: 1.9 },
  entrySeconds: ARRIVAL.seconds,
  /**
   * His entrance: he comes with the ground. He sits on his post as a boulder of amber, and his feelers rest. Then he hears
   * the wings of Seven: his feelers shoot out, and he taps on a crystal: it rings, and his head follows it (`noticeSeconds`).
   * `again`: the short entrance of a new try.
   */
  entrance: {
    unawareSeconds: 0.6,
    noticeSeconds: 2.1,
    tapAt: 0.45,
    again: { unawareSeconds: 0.2, noticeSeconds: 1 },
  },
  roarSeconds: 1.8,
  rageSeconds: 1.9,
  mouthY: -150,
  /** On his post he walks slowly to the side of the noise: at most `speed`, at most `side` from the middle. */
  post: { speed: 120, side: 300, follow: 0.6, keep: 205 },
  /**
   * His ears. Each shot of Seven adds `shot` to his noise, from 0 to 1. The noise goes down by `quiet` in a second. He
   * hears Seven from `hears` on. A crystal that rings is always louder than Seven.
   */
  ears: { shot: 0.22, special: 0.8, quiet: 0.55, hears: 0.3 },
  /**
   * The charge: the aim is fixed for the last `lockSeconds`. He runs `past` further than the noise, at most to `edge` from
   * the edge of the field, and brakes for `brakeSeconds`. A second charge listens only for `nextSeconds`.
   * A crystal stops him: a crystal that rings breaks, and he lies on his back for `openSeconds`. A silent one holds: he is
   * dizzy for `bumpSeconds`, and it rings.
   */
  charge: {
    lockSeconds: 0.4,
    nextSeconds: 0.75,
    past: 170,
    edge: 120,
    gain: 4200,
    brakeSeconds: 0.45,
    gravelSpeed: 215,
    openSeconds: 3,
    bumpSeconds: 1.2,
    /** He walks back to his post in this time. */
    backSeconds: 0.95,
  },
  /** The feint: it comes with this `chance`. He runs only this far, then he listens again for this time. */
  feint: { chance: 0.6, far: 85, listenSeconds: 0.7 },
  /** On his back: his legs kick each `everySeconds` from `fromSeconds` on. The kicks turn by `turn`: a slow spiral. */
  kick: { fromSeconds: 0.7, everySeconds: 0.5, speed: 195, turn: 0.42 },
  /** The scissors of his feelers: how far they open, and how near they come to each other. */
  scissors: { open: 1.3, close: 0.1 },
  /** The stomp: his front feet rise for `upSeconds` before each stomp. The fan of stones: `apart` from each other. */
  stomp: {
    ringSpeed: 205,
    upSeconds: 0.5,
    apart: 0.2,
    stoneSpeed: 350,
    stoneRadius: 12,
    restSeconds: 0.3,
  },
  /**
   * The search: he walks from place to place, one for each sweep (`sweepSeconds`), and his feelers turn from one side to
   * the other one (`wide` from the middle). Noise of Seven for longer than `calmSeconds`: he turns and runs at it.
   */
  grope: {
    readySeconds: 0.6,
    sweepSeconds: 1.45,
    wide: 1.02,
    calmSeconds: 0.7,
    lungeSeconds: 0.6,
    places: [
      { x: -230, y: 150 },
      { x: 250, y: 110 },
      { x: -120, y: 60 },
      { x: 140, y: 130 },
    ],
  },
  /**
   * The echo: he rears up for `upSeconds` and stomps. A ring runs over the floor at `speed`. It does no harm. Where it
   * meets Seven, he knows the place: after `burstSeconds`, crystals burst out of the floor there (`burstRadius`), for
   * `standSeconds`, and `shards` splinters fly. They stand in a row across the way of the ring, `rowApart` from each other. Behind a crystal, a ring does not find him (`shade` to its sides).
   */
  echo: {
    upSeconds: 0.7,
    speed: 640,
    reach: 1250,
    burstSeconds: 0.72,
    burstRadius: 66,
    standSeconds: 0.3,
    rowApart: 118,
    shards: 5,
    shardSpeed: 220,
    shade: 62,
    restSeconds: 0.7,
  },
  /**
   * The rampage: he screams for `screamSeconds`, and all crystals ring for `ringSeconds`. It needs at least `least` crystals
   * that stand; else he charges. Before each run he listens for `listenSeconds`. The
   * last crystal throws him on his back for `openSeconds`.
   */
  rampage: { screamSeconds: 1.1, ringSeconds: 10, listenSeconds: 0.45, openSeconds: 3.6, least: 2 },
  /** The splinters of a crystal: their speeds and their size. */
  splinter: { speed: 280, second: 195, radius: 12, fan: 5, apart: 0.12 },
  /**
   * His feelers: `parts` pieces, each `long`. They start `rootX` to the side and `rootY` before the middle of his body. The
   * pieces from `hurtsFrom` on hurt in the search, with this `radius`. `follow`: how fast they turn (a part of the rest of
   * the turn in each second).
   */
  feelers: { parts: 11, long: 29, rootX: 20, rootY: 118, hurtsFrom: 2, radius: 21, follow: 9 },
  /** The way of one full step of his long legs, in field units. */
  stride: 250,
  phases: {
    1: {
      from: 1,
      attacks: ["charge", "stomp", "charge", "grope"],
      pauseSeconds: 0.7,
      listenSeconds: 1.35,
      speed: 1150,
      charges: 1,
      stomps: 3,
      stones: 7,
      rings: 0,
      ringEverySeconds: 1,
      splinters: 10,
      sweeps: 3,
      gravel: 0,
      stompRing: 8,
      kicks: 5,
      pulses: 1,
      pulse: 10,
      answer: 0,
      row: 1,
      feints: false,
      scissors: false,
    },
    2: {
      from: 2 / 3,
      attacks: ["echo", "charge", "stomp", "echo", "charge", "grope"],
      pauseSeconds: 0.55,
      listenSeconds: 1,
      speed: 1300,
      charges: 2,
      stomps: 3,
      stones: 7,
      rings: 3,
      ringEverySeconds: 0.85,
      splinters: 14,
      sweeps: 3,
      gravel: 8,
      stompRing: 10,
      kicks: 7,
      pulses: 2,
      pulse: 12,
      answer: 6,
      row: 3,
      feints: true,
      scissors: true,
    },
    3: {
      from: 1 / 3,
      attacks: ["echo", "rampage", "stomp", "charge", "echo", "grope"],
      pauseSeconds: 0.45,
      listenSeconds: 0.85,
      speed: 1600,
      charges: 3,
      stomps: 4,
      stones: 7,
      rings: 4,
      ringEverySeconds: 0.7,
      splinters: 18,
      sweeps: 4,
      gravel: 10,
      stompRing: 12,
      kicks: 9,
      pulses: 2,
      pulse: 14,
      answer: 7,
      row: 3,
      feints: true,
      scissors: true,
    },
  } satisfies Record<MiniBossPhase, WatchmanPhase>,
  /** At his death, this many clumps of pollen. */
  lootClumps: 14,
};

/**
 * A large crystal of his hall: it stands on the floor and stops each stone. Some stones in a short time make it ring:
 * each one adds `load`, and the load goes down by `calm` in a second. At 1 it rings for `ringSeconds`: he hears only the
 * crystal then. A broken crystal lies there for `goneSeconds`, then a new one grows for `growSeconds`.
 */
export const WATCH_CRYSTAL = {
  radius: 54,
  hitPoints: 1000,
  places: [
    { x: -505, y: 45 },
    { x: 520, y: -25 },
    { x: -150, y: -95 },
  ],
  load: 0.2,
  calm: 0.3,
  ringSeconds: 3.6,
  /** The stump of a broken crystal hums on: it throws its next rings of splinters at these times after the break. */
  pulseSeconds: [0.95, 1.8],
  pulseSpeed: 235,
  /** The speed of the splinters that answer his echo. */
  answerSpeed: 210,
  goneSeconds: 4.5,
  growSeconds: 3,
};

/** How one of his feelers stands: the turn of its root, and the bend of each piece (more than 0: counter-clockwise). */
export type WatchmanFeeler = { root: number; bend: number };

/** What his figure needs of the fight: his feelers, and how high his front feet are before a stomp (0 to 1). */
export type WatchmanLook = { right: WatchmanFeeler; left: WatchmanFeeler; rise: number };
