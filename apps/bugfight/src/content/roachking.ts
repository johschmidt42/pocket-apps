import type { LampPlan } from "./lamps.ts";
import type { MiniBossPhase } from "./enemies.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the Cockroach King ("Der Schabenkönig"), the second mini boss of chapter 5 (the cellar, its boiler room): a
// fat, vain cockroach with a crown cork on his head and a bag of chips as his cloak. Real cockroaches flee the light, feel
// their way with antennas that are longer than they are, eat all leftovers, and live on for days without their head: the
// body breathes through holes in its sides, and the head moves its antennas for some hours. All parts of the fight come from
// this. See `sim/roachking.ts` (his moves), `sim/roachking-ways.ts` (his antennas and his ways), `sim/roachking-things.ts`
// (bones, potatoes, steam), `sim/roachking-court.ts` (his court and the servant) and `sim/roachkinghead.ts`. All lengths are
// in field units, all times in seconds.

/** The boss fight with the Cockroach King: the height of the line on which he struts. */
export type RoachKingGroup = { top: number };

/** His head. It is a target of its own only while it is off (phase 2). */
export type RoachKingHeadGroup = { count: number };

/**
 * The attacks of the Cockroach King. With his head on (phase 1), and with his head on the wrong way round (phase 3):
 * - "whip": he sweeps one of his long antennas over one half of the field, some times in a row. Then they are in a knot:
 *   his weak moment.
 * - "bone": he throws fish bones that fly in a loop and come back.
 * - "potato": he throws a moldy potato that hops after Seven and bursts.
 * - "parade": files of small cockroaches come out of the pipe and march down the field.
 * - "steam": he stamps on the hot pipes, and steam blows out of their valves.
 * - "flutter": he flies in staggering curves and crashes on his back: his weak moment.
 * - "stampede": his court runs through the field in panic, from both sides.
 *
 * Without his head (phase 2):
 * - "charge": the head shows the body where to run. The body runs and bounces off the edges.
 * - "curse": the head curses: drops fly at Seven.
 */
export type RoachKingAttack =
  "whip" | "bone" | "potato" | "parade" | "steam" | "flutter" | "stampede" | "charge" | "curse";

/** One phase of the Cockroach King. */
export type RoachKingPhase = {
  /** The phase starts when his hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** His attacks, in this order, again and again. No attack comes two times in a row. */
  attacks: readonly RoachKingAttack[];
  /** Between two attacks, he struts (or the body stands) for this time. */
  pauseSeconds: number;
  /** His sweeps in a row, his bones, his potatoes, the valves that blow, and the files of a parade. */
  sweeps: number;
  bones: number;
  potatoes: number;
  jets: number;
  files: number;
  /** The boiler is too hot: a valve blows by itself after each of these times. Null: only when he stamps. */
  hotSeconds: number | null;
};

/** A valve of the hot pipes: its place, and the direction in which it blows (radians). */
export type Valve = { x: number; y: number; angle: number };

const RIGHT = 0;
const DOWN = -Math.PI / 2;
const LEFT = Math.PI;

export const ROACH_KING = {
  radius: 66,
  /** His head and his back part reach out of the circle of his body: this far from his middle. */
  ends: { reach: 62, radius: 40 },
  hitPoints: 8650,
  entrySeconds: ARRIVAL.seconds,
  /**
   * He sleeps on the warm floor before his boiler, under his cloak, and the light is on. A servant comes and switches it off
   * (`servantSeconds` before the end of his sleep). Then he wakes up, gets up and cries out. In a new try, the light is off
   * and he wakes up at once.
   */
  entrance: {
    floorY: 205,
    unawareSeconds: 2.4,
    servantSeconds: 1.75,
    noticeSeconds: 1.3,
    riseSeconds: 0.7,
    sitting: 0.1,
    again: { unawareSeconds: 0.3, noticeSeconds: 0.5, riseSeconds: 0.4 },
  },
  roarSeconds: 1.8,
  rageSeconds: 2.6,
  /** In his cry of rage, his head comes off (or comes back) after this part of it. */
  plopPart: 0.42,
  mouthY: -62,
  /** The part of the damage that he takes: at other times, in his weak moments, and while he covers his eyes in the light. */
  damage: { calm: 0.8, open: 1.5, cowering: 1.35, head: 0.8, blinded: 1.3 },
  /** He struts to the left and to the right of the middle. The bot keeps `keep` from his middle. */
  strut: { wide: 130, speed: 105, keep: 165 },
  phases: {
    1: {
      from: 1,
      attacks: ["whip", "bone", "parade", "potato", "whip", "steam"],
      pauseSeconds: 0.55,
      ...{ sweeps: 3, bones: 3, potatoes: 3, jets: 4, files: 4 },
      hotSeconds: null,
    },
    2: {
      from: 0.66,
      attacks: ["charge", "curse", "charge", "parade", "charge", "steam"],
      pauseSeconds: 0.45,
      ...{ sweeps: 0, bones: 0, potatoes: 0, jets: 4, files: 2 },
      hotSeconds: null,
    },
    3: {
      from: 0.33,
      attacks: ["flutter", "whip", "stampede", "flutter", "bone", "whip", "stampede"],
      pauseSeconds: 0.5,
      ...{ sweeps: 3, bones: 3, potatoes: 2, jets: 3, files: 3 },
      hotSeconds: 2.3,
    },
  } satisfies Record<MiniBossPhase, RoachKingPhase>,
  /**
   * The sweep of an antenna: he lifts it for `windSeconds` (`nextWindSeconds` for the next sweeps), at the side where Seven is.
   * Then it sweeps in `sweepSeconds` over this half of the field: in phase 1 from the side to the middle, in phase 3 (his head
   * is the wrong way round) from the middle to the side. It is `length` long and hurts up to `radius` beside it. It goes
   * `over` radians over the middle. After the last one, his antennas are in a knot for `tangleSeconds`.
   */
  whip: {
    windSeconds: 0.82,
    nextWindSeconds: 0.52,
    /** In phase 3 the sweep starts at the middle: Seven must cross it, so he gets this much more time. */
    twisted: 1.25,
    sweepSeconds: 0.45,
    length: 990,
    radius: 11,
    over: 0.06,
    tangleSeconds: 1.9,
  },
  /** He looks for something under his cloak, then he throws, one thing each `everySeconds`. */
  rummage: { seconds: 0.75, everySeconds: 0.42, afterSeconds: 0.35 },
  /** He points and his court comes; he stamps and the valves blow. */
  command: { seconds: 1.1, callAt: 0.45 },
  stamp: { seconds: 1.2, callAt: 0.4 },
  /**
   * The order of his head: it shows the place of Seven for `seconds`. The mark is fixed for the last `lockSeconds`, and the body
   * turns to it in the last `turnSeconds`. `confuseSeconds` of fire on the head (each hit counts for `fireSeconds`) confuse
   * it: its order is wrong, and the body runs against the boiler. After that, its next order is right in any case.
   */
  order: {
    seconds: 1.15,
    lockSeconds: 0.35,
    turnSeconds: 0.45,
    confuseSeconds: 1.05,
    fireSeconds: 0.2,
    /** The fire counts for less and less when it stops: this part of it goes each second. */
    calmPerSecond: 0.35,
  },
  /** The run of the body: its speed, its runs from edge to edge, and how near it comes to the edges. */
  charge: { speed: 960, ways: 5, edge: 78, backY: 130, wildSpeed: 1020 },
  /** The boiler: its middle, and how far the body stands from it when it hit it. */
  boiler: { x: 0, y: 452, radius: 178, bonkY: 222 },
  dizzySeconds: 2.5,
  /** The curses of his head: volleys of drops. */
  curse: {
    warnSeconds: 0.55,
    everySeconds: 0.42,
    volleys: 4,
    drops: 5,
    apart: 0.26,
    speed: 360,
    radius: 12,
  },
  /**
   * His flight: he spreads his wings for `spreadSeconds`. Then he flies from corner to corner of a curve, one corner each
   * `cornerSeconds`. Each second corner is at the place of Seven. His shadow flies `ahead` seconds before him: it is the
   * warning. At the end he crashes and lies on his back for `upendedSeconds`.
   */
  flutter: {
    spreadSeconds: 0.95,
    cornerSeconds: 0.57,
    corners: 6,
    ahead: 0.6,
    upendedSeconds: 2.3,
  },
  /** At his death, this many clumps of pollen. */
  lootClumps: 14,
};

/** His head off his body (phase 2): it stands on its long antennas, hops and gives orders. */
export const ROACH_KING_HEAD = {
  radius: 40,
  /** Its hits go to the life of the king (`hurtRoachHead`): its own hit points never end. */
  hitPoints: 1_000_000,
  /** Its flight off the body, and one hop. */
  popSeconds: 0.75,
  hopSeconds: 0.5,
  /** The rest between two hops, and the length of a hop. */
  restSeconds: 0.28,
  hop: 150,
  /** It keeps between these heights, and at least this far from Seven. */
  lowest: 10,
  highest: 170,
  keep: 300,
  edge: 170,
};

/** A fish bone: it flies in a loop through the place of Seven and comes back to him. */
export const ROACH_BONE = {
  seconds: 2.15,
  radius: 27,
  /** The loop is this wide, and goes this far behind Seven. */
  wide: 175,
  behind: 90,
  /** A bone that comes back while he covers his eyes hits him: it costs him this part of his hit points. */
  bonk: 0.012,
};

/** A moldy potato: it hops to Seven, and bursts after its last hop. */
export const ROACH_POTATO = {
  hops: 3,
  hopSeconds: 0.58,
  /** The longest hop, the height of it (a factor for its size), and the circle that hurts where it lands. */
  far: 270,
  high: 0.75,
  radius: 30,
  reach: 62,
  drops: 11,
  dropSpeed: 260,
  dropRadius: 12,
};

/**
 * The steam of the hot pipes. A valve hisses for `warnSeconds`: drops and wisps show where it will blow. Then it blows for
 * `blowSeconds`. The steam is `length` long, `near` wide at the valve and `far` at its end (to each side).
 */
export const ROACH_STEAM = {
  warnSeconds: 1.15,
  blowSeconds: 0.95,
  growSeconds: 0.16,
  length: 960,
  /** The thin wisps at its end do not hurt: it hurts up to here. */
  hurts: 850,
  near: 22,
  far: 50,
  /** The valves at the pipes of the two sides, and at the pipe over the field. */
  valves: [
    { x: -712, y: 10, angle: RIGHT },
    { x: -712, y: -150, angle: RIGHT },
    { x: -712, y: -310, angle: RIGHT },
    { x: 712, y: -70, angle: LEFT },
    { x: 712, y: -230, angle: LEFT },
    { x: 712, y: -370, angle: LEFT },
    { x: -560, y: 392, angle: DOWN },
    { x: -300, y: 392, angle: DOWN },
    { x: 300, y: 392, angle: DOWN },
    { x: 560, y: 392, angle: DOWN },
  ] satisfies Valve[],
};

/**
 * His court: small cockroaches (`COCKROACH`). They have less life here. A file comes out of the pipe over the field, or out of a
 * side in the stampede. First the antennas of its first one show (`peekSeconds`).
 */
export const ROACH_COURT = {
  hitPoints: 26,
  peekSeconds: 0.95,
  speed: 335,
  inFile: 5,
  apartSeconds: 0.27,
  /** The flanges of the pipe out of which they come: their places, and the height of the pipe. */
  lanes: [-640, -430, -220, 220, 430, 640],
  pipeY: 392,
  /** The stampede: rows from the left and from the right, this many in each, and faster. */
  rows: [-60, -165, -270, -375],
  inRow: 4,
  wildSpeed: 440,
  /** In the light they run away this fast. */
  fleeSpeed: 640,
};

/**
 * The servant of the light (with sun glasses): some time after the light goes on, he looks around the corner, runs to the ball of
 * the cord and pulls it. Who shoots him has more light, until the next one comes.
 */
export const ROACH_SERVANT = {
  hitPoints: 40,
  comesSeconds: 1.9,
  nextSeconds: 1.2,
  peekSeconds: 0.45,
  speed: 560,
  pullSeconds: 0.4,
};

/** The light of his hall: one big old lamp at the side, and the ball at its cord: a stone on it switches it on. */
export const ROACH_LIGHT = {
  kind: "hall",
  dark: 0.64,
  places: [{ x: -420, y: 322 }],
  ball: { x: -560, y: 40 },
} satisfies LampPlan;
