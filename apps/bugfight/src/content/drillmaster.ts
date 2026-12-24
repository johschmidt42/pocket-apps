import type { MiniBossPhase } from "./enemies.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the Drillmaster ("Der Bohrmeister"), the first mini boss of chapter 9 (the autumn garden): a giant wood
// wasp. Real biology: the giant wood wasp (Urocerus gigas) is a long tube in black and dull yellow. It does not sting. The
// long tool at its tail is a drill: with it, it goes centimeters deep into solid wood and lays its eggs there. Its larvae
// eat in the wood for years. He is the old, stubborn foreman of a building site: the deck of great logs (`deck`) is his
// place, and each hole stays in it. See `sim/drillmaster.ts`.
// All lengths are in field units, all times in seconds, all angles in radians.

/** The boss fight with the Drillmaster: the height at which he hangs between two attacks. */
export type DrillmasterGroup = { top: number };

/** The grubs in his holes, and the logs that roll. They come only in the fight: the number at the start is 0. */
export type DrillGrubGroup = { count: number };
export type DrillLogGroup = { count: number };

/**
 * The attacks of the Drillmaster (`DRILLMASTER`):
 * - "bore": he drills into a log and vanishes. The tip of his drill cuts through the bark and hunts Seven. He comes out of
 *   another place with a burst of splinters.
 * - "saw": he saws from one side to the other one. A curtain of splinters falls, with gaps.
 * - "cores": he pulls round cores out of the wood, and they roll at Seven (from phase 2).
 * - "seam": he cuts in a line across the field. The seam opens, and splinters fly to both sides (from phase 2).
 * - "wake": he knocks on the wood. Grubs look out of his holes and spit (from phase 2).
 * - "hops": he drills from hole to hole without a pause (phase 3).
 * - "trunks": he breaks the pile. Whole trunks roll through the field (phase 3).
 * - "dive": he dives at Seven with the drill in front (phase 3).
 */
export type DrillAttack = "bore" | "saw" | "cores" | "seam" | "wake" | "hops" | "trunks" | "dive";

/** One phase of the Drillmaster. */
export type DrillPhase = {
  /** The phase starts when his hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** His attacks, in this order, again and again. */
  attacks: readonly DrillAttack[];
  /** Between two attacks he hangs in the air for this time. */
  pauseSeconds: number;
  /** The tip of his drill hunts Seven for `huntSeconds` at `huntSpeed`, and turns at most `huntTurn` per second. */
  huntSeconds: number;
  huntSpeed: number;
  huntTurn: number;
  /** The splinters of the ring when he comes out. */
  burst: number;
  /** The passes of his saw. */
  passes: number;
  /** The cores that he throws. */
  cores: number;
  /** The seams that he cuts. */
  seams: number;
  /** The most open holes. The oldest one closes with resin. */
  holes: number;
};

export const DRILLMASTER = {
  /** The circle of his chest. His head and his long tail are circles of their own (`body`). */
  radius: 48,
  hitPoints: 6800,
  /** The figure is this much larger than its parts (`models/drillmaster.ts`). */
  size: 4,
  /** The circles of his body from the middle of his chest: `y` to his back. */
  body: [
    { y: -56, radius: 42 },
    { y: 62, radius: 42 },
    { y: 122, radius: 34 },
  ],
  /** The part of the damage that he takes: in flight, while he drills himself in, and in his weak moment. */
  damage: { body: 0.6, setting: 0.8, stuck: 1.6 },
  /** The deck of great logs: their rows (the middle of each one) and how thick a log is. They come with the ground. */
  deck: { rows: [375, 225, 75, -75, -225, -375], thick: 150 },
  /**
   * The places for his holes: all in the upper half, so that Seven can shoot into each one. `radius` is the hole that the
   * player sees, `catches` how near a stone must come.
   */
  holes: {
    places: [
      { x: -560, y: 215 },
      { x: -200, y: 235 },
      { x: 190, y: 225 },
      { x: 570, y: 220 },
      { x: -400, y: 78 },
      { x: 10, y: 88 },
      { x: 410, y: 72 },
    ],
    radius: 34,
    catches: 42,
    /** An old hole fills with resin in this time. */
    closeSeconds: 0.8,
  },
  /**
   * His entrance: he is in the wood when the ground arrives. The tip of his drill comes out and cuts a round lid. He climbs
   * out, shakes the dust off his shoulders and sees Seven. Then he cries. Short in a new try.
   */
  entrance: {
    x: 0,
    y: 88,
    cutSeconds: 1.7,
    shakeSeconds: 1.9,
    again: { cutSeconds: 0.5, shakeSeconds: 0.8 },
  },
  entrySeconds: ARRIVAL.seconds,
  roarSeconds: 1.9,
  rageSeconds: 1.9,
  mouthY: -78,
  keep: 190,
  /** He flies to the place of his next attack at this speed (at least `leastSeconds`). */
  fly: { speed: 780, leastSeconds: 0.35 },
  /** In the pause, he drifts over Seven at `speed`, at most `most` from the middle, and flicks a chip each `flickSeconds`. */
  hover: { speed: 170, most: 420, flickSeconds: 0.5, flickSpeed: 330 },
  /**
   * The bore: he drills himself in for `setSeconds`. Under the bark, he comes to his next hole at `backSpeed`. The bark
   * bulges for `bulgeSeconds`, then he bursts out (`outSeconds`). While he hunts, splinters fly to both sides each
   * `spurtSeconds`, and one of his old holes squirts resin each `sapSeconds`.
   */
  bore: {
    setSeconds: 0.85,
    backSpeed: 640,
    bulgeSeconds: 0.7,
    outSeconds: 0.55,
    tipRadius: 30,
    spurtSeconds: 0.4,
    spurtSpeed: 250,
    sapSeconds: 0.8,
    sapSpeed: 290,
    sapApart: 0.3,
    burstSpeed: 300,
    splinter: 10,
  },
  /**
   * The jam: this much damage of stones that fly into an open hole while he is in the wood stops his drill. He sticks in that
   * hole for `stuckSeconds` with whirring wings: his weak moment.
   */
  jam: { need: 580, shakeSeconds: 0.45, stuckSeconds: 2.9 },
  /** The saw: he flies from `side` to `side`. A splinter falls each `apart`, but not in the gaps (`gap` wide). */
  saw: { side: 640, y: 225, seconds: 2.1, apart: 46, gap: 185, speed: 330, turnSeconds: 0.35 },
  /** The cores: he drills for `loadSeconds`, then he throws one each `eachSeconds`. */
  cores: { loadSeconds: 0.75, eachSeconds: 0.6 },
  /**
   * The seam: its line shows for `warnSeconds`, then he races along it at `speed`. Each `apart` a splinter flies to each
   * side, `opensSeconds` after he passed. At each `burl` (each fifth one, and its two neighbors) the wood holds.
   */
  seam: {
    side: 790,
    warnSeconds: 0.95,
    speed: 1350,
    apart: 62,
    burl: 6,
    opensSeconds: 0.42,
    splinterSpeed: 340,
    lowest: -330,
    highest: -120,
    slope: 95,
  },
  /** He knocks for this time, and this many grubs wake at most. */
  wake: { seconds: 0.95, grubs: 4 },
  /** The hops from hole to hole: faster, without a hunt. At the end his drill is hot: he rests for `restSeconds`. */
  hops: { count: 5, setSeconds: 0.4, speed: 1050, bulgeSeconds: 0.42, outSeconds: 0.22, rest: 1.7 },
  /** He breaks the pile for `breakSeconds`. A row of trunks comes each `eachSeconds`. */
  trunks: { rows: 3, breakSeconds: 0.9, eachSeconds: 1.75 },
  /**
   * The dive: he rises in `riseSeconds`. The mark follows Seven for `aimSeconds` and is fixed for the last `lockSeconds`. He
   * falls in `fallSeconds` and hits `reach` around the mark. His drill sticks in the wood for `plantSeconds`, after the last
   * dive for `stuckSeconds`. On an open hole (`deep` around it), he falls in up to his chest.
   */
  dive: {
    count: 3,
    riseSeconds: 0.4,
    aimSeconds: 0.85,
    lockSeconds: 0.34,
    fallSeconds: 0.14,
    reach: 92,
    ring: 12,
    ringSpeed: 280,
    lowest: -215,
    follow: 900,
    plantSeconds: 0.5,
    stuckSeconds: 2.5,
    deep: 70,
    deepSeconds: 3.6,
  },
  phases: {
    1: {
      from: 1,
      attacks: ["bore", "saw"],
      pauseSeconds: 0.9,
      huntSeconds: 3.2,
      huntSpeed: 330,
      huntTurn: 1.9,
      burst: 14,
      passes: 1,
      cores: 0,
      seams: 0,
      holes: 4,
    },
    2: {
      from: 2 / 3,
      attacks: ["cores", "wake", "seam", "bore", "saw"],
      pauseSeconds: 0.7,
      huntSeconds: 3.4,
      huntSpeed: 370,
      huntTurn: 2.1,
      burst: 16,
      passes: 2,
      cores: 4,
      seams: 1,
      holes: 5,
    },
    3: {
      from: 1 / 3,
      attacks: ["trunks", "hops", "dive", "seam"],
      pauseSeconds: 0.5,
      huntSeconds: 3,
      huntSpeed: 400,
      huntTurn: 2.2,
      burst: 12,
      passes: 2,
      cores: 4,
      seams: 2,
      holes: 6,
    },
  } satisfies Record<MiniBossPhase, DrillPhase>,
  /** At his death, this many clumps of pollen. */
  lootClumps: 14,
};

/**
 * A grub in a hole: a fat, pale larva of a wood wasp with a dark spike at its tail. It looks out (`peekSeconds`), spits at
 * Seven each `spitSeconds` (after `chewSeconds` of a clear warning), and goes back after `staySeconds`.
 */
export const DRILL_GRUB = {
  radius: 30,
  hitPoints: 230,
  peekSeconds: 0.6,
  spitSeconds: 1.5,
  chewSeconds: 0.4,
  spitSpeed: 330,
  spitRadius: 10,
  staySeconds: 9,
  hideSeconds: 0.4,
};

/**
 * A log that rolls. A "core" is a short round piece of fresh wood: it lies for `core.warnSeconds`, its lane shows, then it
 * rolls at Seven. A stone breaks it. A row of trunks is as wide as the field, in pieces: one piece is missing, and one is
 * hollow (his old hole): some stones break it. The other pieces are solid.
 */
export const DRILL_LOG = {
  radius: 40,
  hitPoints: 260,
  /** The solid pieces hold nearly all. */
  solid: 5200,
  core: { half: 66, warnSeconds: 0.55, speed: 520 },
  trunk: { half: 100, radius: 52, warnSeconds: 1.05, speed: 340, pieces: 8 },
};
