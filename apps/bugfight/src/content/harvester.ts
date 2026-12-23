import type { AntGroup } from "./enemies.ts";
import { mostGuestGrains, type GuestWave } from "./guests.ts";
import { FIRST_ANTS } from "./waves.ts";

// The numbers of "The Harvester" ("Der Mähdrescher"): the first hazard level of chapter 7, in the long rows of the
// sunflower field (form `rows`; Claude's idea, 2026-12-22). For a ladybug, a combine harvester is as large as a house. It
// is no boss: it wants nothing from Seven. The level has two acts and an end:
//
// - The flight: the machine comes from below, with its wide reel in front, and it is faster than Seven. All insects flee
//   from it. Field stones sit in clods of earth. A stone that Seven shoots loose rolls down into a gear of the reel and
//   jams it: the machine stands for a moment. Three gears turn the reel. After the third one, the reel breaks.
// - Over the machine: the driver steps on the gas, and the machine passes under Seven. Four parts fight for it: the wiper
//   of the cab, the pipe of the grain tank, the row of exhaust pipes and the two straw spreaders. Each one guards its fuses.
// - The end: after the fifth fuse, the machine stands still, and a fountain of seeds comes out of its tank.
//
// See `sim/harvester.ts`. All lengths are in field units, all times in seconds. A place on the machine is `x` from its
// middle and `back`: how far behind the axis of its reel.

/** A block with `columns` and `rows`, as the first block of ants of the game. */
const block = (columns: number, rows: number, top: number): AntGroup => ({
  ...FIRST_ANTS,
  columns,
  rows,
  top,
  spacingX: 130,
  swayDistance: 150,
});

/**
 * All enemies of the level. **Change only this record to give the level other kinds.** Each kind of a block and each
 * other kind works: the level itself moves a guest while it flees out of the reel, then the guest does what its kind does.
 * `flight`: they flee from the reel, `at` seconds after the start. `aboard`: they come out of the grain tank, `at` seconds
 * after Seven came over it.
 */
export const HARVESTER_GUESTS = {
  flight: [
    { at: 1.2, wave: { ants: block(9, 3, 350) }, grains: 5 },
    { at: 9, wave: { fireants: block(9, 3, 340) }, grains: 5 },
    { at: 15, wave: { kamikazes: block(6, 2, 330) }, grains: 5 },
    { at: 22, wave: { carpenters: block(8, 2, 350) }, grains: 5 },
    { at: 31, wave: { hoverflies: block(7, 2, 370) }, grains: 5 },
  ],
  // The locusts sat in the grain tank. Their river needs room: over the reel, there is not enough of it.
  aboard: [{ at: 0.5, wave: { locusts: { count: 14 } }, grains: 4 }],
} as const satisfies Record<string, readonly GuestWave[]>;

/** The level in a wave. */
export type HarvesterGroup = {
  flight: readonly GuestWave[];
  aboard: readonly GuestWave[];
};

/** A round of the flight. The last one lasts until the third gear is jammed. */
export type HarvesterRound = {
  /** The reel comes up at this speed, at most to this height. */
  creep: number;
  most: number;
  /** A clod with a stone comes so often. */
  clodEach: number;
  /** The reel throws heads of sunflowers so often, and so many at a time. Null: it throws none. */
  heads: { each: number; count: number } | null;
};

const ROUNDS: readonly [HarvesterRound, HarvesterRound, HarvesterRound] = [
  { creep: 34, most: -170, clodEach: 5, heads: null },
  { creep: 46, most: -90, clodEach: 4.2, heads: { each: 2.6, count: 2 } },
  { creep: 60, most: -20, clodEach: 3.8, heads: { each: 2.1, count: 2 } },
];

/** A part of the machine that fights while the machine stays under Seven at `hold`: the height of its reel axis then. */
export type HarvesterPart = "wiper" | "pipe" | "exhaust" | "spreaders";
/** A fuse at its place on the machine. `life`: how much it takes, in parts of the life of a plain fuse. */
export type HarvesterFuse = { x: number; back: number; station: number; life: number };

export const HARVESTER = {
  /** Seven flies on over the ground at this speed. When the machine stands, it falls behind at this speed. */
  flight: 150,
  /** The end: Seven flies back over the machine to its tank at this speed. */
  lastFlight: 760,

  // The flight.
  /** The reel is out of the field at the start. It comes in fast to `near`, then it creeps. */
  start: { front: -640, seconds: 3.2, speed: 170, near: -420 },
  rounds: ROUNDS,
  reel: {
    /** Its bars reach this far over its axis: there it hurts. */
    reach: 82,
    /** Its turns in a second. */
    turns: 0.55,
    /** An enemy that was this far over the reel can come into it. */
    ahead: 70,
  },
  /** The three gears that turn the reel, and how near a stone must come to a gear. */
  gears: [-470, 0, 470],
  gearReach: 90,
  clod: { first: 1.6, radius: 50, hitPoints: 420, top: 520 },
  /** A stone out of its clod rolls down: its first speed, how fast it gets faster, and what it does to an enemy. */
  stone: { radius: 34, speed: 120, more: 1500, damage: 260 },
  /** The machine stands with a jammed gear for this time. */
  jamSeconds: 2.7,
  /** After the third gear, the reel breaks, and the machine shakes for this time before it comes. */
  breakSeconds: 2.3,
  /**
   * A head of a sunflower: it shakes in the reel (the warning), then it flies up in a curve over `high` units and falls
   * back into the reel. It breaks at a hit. Its seeds hurt the enemies near it. The insects near its way (`grab`) cling to
   * it, at most `most` of them, and it takes them down into the reel.
   */
  head: {
    ...{ warn: 0.85, seconds: 3, high: 640, radius: 40, hitPoints: 130 },
    ...{ splash: 150, damage: 90, grab: 115, most: 4 },
  },

  /** A guest flees: so long after the one before it, for so long, up to this height. Then it goes to its place. */
  flee: { gap: 0.09, seconds: 1.7, high: 250, wobble: 60, join: 0.9 },

  // Over the machine.
  /** The driver steps on the gas: a pass from one part to the next takes this time. */
  passSeconds: 1.7,
  stations: [
    { part: "wiper", hold: 790 },
    { part: "pipe", hold: 1360 },
    { part: "exhaust", hold: 1840 },
    { part: "spreaders", hold: 2650 },
  ] as const satisfies readonly { part: HarvesterPart; hold: number }[],
  fuses: [
    { x: 150, back: 745, station: 0, life: 1 },
    { x: 290, back: 1235, station: 1, life: 1.1 },
    { x: -240, back: 1770, station: 2, life: 0.8 },
    { x: 240, back: 1770, station: 2, life: 0.8 },
    { x: 0, back: 2345, station: 3, life: 1.9 },
  ] as const satisfies readonly HarvesterFuse[],
  fuse: { hitPoints: 1100, radius: 34 },
  /** The loose bolts: a stone knocks one off, and it gives a grain. */
  bolts: [
    { x: -205, back: 480 },
    { x: 205, back: 480 },
    { x: -330, back: 940 },
    { x: 345, back: 1390 },
    { x: -400, back: 1480 },
    { x: 120, back: 1900 },
    { x: -330, back: 2060 },
    { x: 330, back: 2060 },
  ],
  bolt: { radius: 20, hitPoints: 60 },
  /** From this time on at a part, the part attacks faster and faster: at the end, its pauses are `least` as long. */
  haste: { from: 6, seconds: 14, least: 0.55 },

  /** The wiper sweeps over the glass, from one side to the other. The jets of the washer spray in its pauses. */
  wiper: {
    back: 440,
    reach: 655,
    half: 30,
    /** How far to a side it rests, in radians from straight down. */
    side: 1.2,
    rest: 1.15,
    warn: 0.85,
    sweep: 0.62,
    jets: { x: 120, each: 0.95, speed: 340, angles: [-0.62, -0.31, 0, 0.31, 0.62], radius: 9 },
  },
  /** The pipe of the tank swings to and fro and pours a stream of seeds. The stream follows Seven slowly. */
  pipe: {
    x: -345,
    back: 1015,
    long: 400,
    swing: { from: -0.35, to: -1.25, seconds: 3.6 },
    warn: 0.9,
    pour: 2.4,
    rest: 1.1,
    each: 0.068,
    speed: 470,
    turn: 0.5,
    spread: 0.07,
    radius: 9,
  },
  /** The exhaust pipes: each blow comes out of some of them, down to the bottom of the field. One lane is always free. */
  exhaust: {
    pipes: [-480, -240, 0, 240, 480],
    back: 1590,
    half: 88,
    warn: 0.95,
    blow: 0.85,
    rest: 0.5,
    patterns: [
      [1, 3],
      [0, 2, 4],
      [1, 2, 3],
      [0, 1, 4],
      [0, 3, 4],
      [0, 1, 2, 3],
      [1, 2, 3, 4],
    ],
  },
  /** Two discs at the rear throw straw in turning arms. */
  spreaders: {
    x: [-255, 255],
    back: 2440,
    warn: 0.9,
    spin: 4.2,
    rest: 1.2,
    each: 0.2,
    arms: 3,
    /** The arms turn at this speed (radians in a second). Straw flies only this far to a side from straight down. */
    turn: 1.5,
    wide: 1.35,
    speed: 320,
    radius: 10,
  },

  // The end.
  /** The machine coughs for this time, then Seven flies back to its tank, and the seeds fly for this time. */
  end: { cough: 2.1, back: 1160, fountain: 2.6, showers: 10 },

  hintSeconds: 7,
  /** The grains: for a jammed gear, a head of a sunflower (at most `mostHeads` of them pay), a bolt, a fuse and the end. */
  pollen: { gear: 4, head: 1, mostHeads: 8, bolt: 1, fuse: 3, end: 22 },
} as const;

/** All pollen of the level: with two times the share of each guest (one that the reel takes). */
export const HARVESTER_POLLEN =
  HARVESTER.gears.length * HARVESTER.pollen.gear +
  HARVESTER.pollen.mostHeads * HARVESTER.pollen.head +
  HARVESTER.bolts.length * HARVESTER.pollen.bolt +
  HARVESTER.fuses.length * HARVESTER.pollen.fuse +
  mostGuestGrains(HARVESTER_GUESTS.flight) +
  mostGuestGrains(HARVESTER_GUESTS.aboard) +
  HARVESTER.pollen.end;
