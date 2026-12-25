// The numbers of the mousetraps ("Die Mausefallen"): the first hazard level of chapter 5, in the pantry of the vaulted
// cellar (2026-12-14). Its first form was a puzzle: traps lay still on the floor, and the player looked for the right one.
// The user: "irgendwie langweilig". Now the floor runs under Seven, and each trap is a weapon. A trap that a stone hits snaps,
// flings its bait away in the direction of its board, and flies off itself: both bowl the crickets over and set off the next
// traps. All of it counts in one chain, as long as something snaps. The model is the old film with a hundred mousetraps and
// ping-pong balls, which shows a chain reaction. The crumb thieves are house crickets (Acheta domesticus, in German
// "Heimchen"): they live in warm cellars and bakeries, and they eat crumbs. The traps are for the mouse: its paw comes for the
// cheese. See `sim/mousetraps.ts`. All lengths are in field units, all times in seconds.

import type { LampPlan } from "./lamps.ts";

/** A direction, as on the number pad of a keyboard: 8 is up, 6 is to the right, 1 is down to the left. */
export type Toward = 1 | 2 | 3 | 4 | 6 | 7 | 8 | 9;

/**
 * The kinds of a trap:
 * - "single": a wedge of cheese. Its tip shows the way of the throw.
 * - "twin": two nuts, to both slants beside the direction of its board.
 * - "rat": a large trap with three nuts: to its left, straight on, and to its right. It is heavy.
 * - "lid": a trap on the lid of a jam jar. The lid spins and throws cheese all around, as a firework wheel.
 * - "giant": the trap of the finale with a whole cheese. Only the mouse is heavy enough for it.
 */
export const TRAP_KINDS = ["single", "twin", "rat", "lid", "giant"] as const;
export type TrapKind = (typeof TRAP_KINDS)[number];

/** A place in a table: the column from the left (0 to 8) and the row from the top. */
export type TrapCell = { column: number; row: number };
/** `awake`: it wakes up in the field and hops after Seven. */
export type TrapStart = TrapCell & { kind: TrapKind; toward: Toward; awake: boolean };
/** Two crickets that march in this direction. */
export type CricketStart = TrapCell & { toward: Toward };

/** The things of a table in text. */
export type TrapTable = {
  traps: readonly TrapStart[];
  jars: readonly TrapCell[];
  crickets: readonly CricketStart[];
  rows: number;
};

/**
 * Crickets that hop in after `at` seconds of their stretch, one behind the other: from a side at the height `place`, or from
 * the top at the x `place`. They march straight on for `march` seconds. Then they hop at Seven, or to the next cheese.
 */
export type CricketGroup = {
  at: number;
  from: "left" | "right" | "top";
  place: number;
  count: number;
  march: number;
};

/** The shadow of the paw comes after `at` seconds. It follows Seven, or it goes to the most traps. */
export type PawStart = {
  at: number;
  aim: "seven" | "traps";
  follow: number;
  lock: number;
  turn: number;
};

/** A part of the way: what falls on the floor at its start, and then the rows that come with the floor. */
export type TrapStretch = {
  /** The speed of the floor. */
  speed: number;
  falls: TrapTable;
  rows: TrapTable;
  crickets: readonly CricketGroup[];
  paws: readonly PawStart[];
};

/**
 * The finale: the floor stands still, and the paw comes `paws.length` times. Before each stroke, the next table of traps
 * falls. After some strokes, the giant trap falls into the middle (`MOUSETRAPS.giant.after`). The last time, the mouse wants
 * the cheese.
 */
export type TrapFinale = {
  falls: readonly TrapTable[];
  crickets: readonly CricketGroup[];
  paws: readonly Omit<PawStart, "at" | "aim">[];
};

export type MousetrapGroup = { stretches: readonly TrapStretch[]; finale: TrapFinale };

const KIND_OF: Record<string, TrapKind> = { s: "single", t: "twin", r: "rat", l: "lid" };
const TOWARDS: Record<string, Toward> = { 1: 1, 2: 2, 3: 3, 4: 4, 6: 6, 7: 7, 8: 8, 9: 9 };

/**
 * The things of a table in text, as the player sees them: the last line comes first. `s6` is a single trap to the right, `S6`
 * is one that wakes up, `jj` is a jam jar, `c4` are two crickets that march to the left, and `..` is a free place.
 */
export function tableOf(...lines: readonly string[]): TrapTable {
  const traps: TrapStart[] = [];
  const jars: TrapCell[] = [];
  const crickets: CricketStart[] = [];
  lines.forEach((line, row) => {
    line.split(" ").forEach((word, column) => {
      const letter = word.charAt(0);
      const kind = KIND_OF[letter.toLowerCase()];
      const toward = TOWARDS[word.charAt(1)];
      if (word === "jj") jars.push({ column, row });
      else if (toward === undefined) return;
      else if (letter === "c") crickets.push({ toward, column, row });
      else if (kind !== undefined)
        traps.push({ kind, toward, column, row, awake: letter !== letter.toLowerCase() });
    });
  });
  return { traps, jars, crickets, rows: lines.length };
}

const NOTHING = tableOf();

/** The arm comes from this side: 0 is from below, a quarter turn is from the right. */
const FROM_RIGHT = Math.PI / 2;
const FROM_TOP = Math.PI;
const FROM_LEFT = -Math.PI / 2;

/** Each 8 to 10 seconds, something new comes. */
const STRETCHES: TrapStretch[] = [
  // The lesson: a line of crickets comes down behind a trap. One stone, and the cheese bowls all of them over.
  {
    speed: 105,
    falls: tableOf(
      ".. .. .. .. .. .. .. .. ..",
      ".. .. s9 .. .. .. s7 .. ..",
      ".. .. .. .. .. .. .. .. ..",
    ),
    rows: tableOf(
      "s6 c4 c4 c4 .. .. .. t8 ..",
      ".. .. .. .. .. .. .. .. ..",
      ".. t8 .. .. .. c6 c6 c6 s4",
      ".. .. .. .. .. .. .. .. ..",
      "s6 c4 c4 c4 .. s8 .. .. ..",
      ".. .. .. .. .. .. .. .. ..",
    ),
    crickets: [
      { at: 0.1, from: "top", place: 0, count: 6, march: 2.2 },
      { at: 2.8, from: "left", place: 300, count: 4, march: 2.6 },
      { at: 5, from: "right", place: 120, count: 4, march: 2.6 },
    ],
    paws: [],
  },
  // The dominoes: rows with gaps go off one after the other. The twins and the rat traps spray nuts.
  {
    speed: 135,
    falls: NOTHING,
    rows: tableOf(
      "s8 c2 .. .. r8 .. .. c2 s8",
      ".. .. .. .. .. .. .. .. ..",
      ".. .. t8 .. c2 .. t8 .. ..",
      ".. c2 .. .. .. .. .. c2 ..",
      "s8 s4 .. s4 .. s4 .. s4 ..",
      ".. .. c2 .. .. .. c2 .. ..",
      ".. .. .. .. r8 .. .. .. ..",
      ".. t8 .. .. .. .. .. t8 ..",
      ".. .. c2 .. c2 .. c2 .. ..",
      ".. s6 .. s6 .. s6 .. s6 s8",
    ),
    crickets: [
      { at: 1.8, from: "right", place: 60, count: 5, march: 2.2 },
      { at: 5.2, from: "left", place: 40, count: 6, march: 2.2 },
    ],
    paws: [],
  },
  // The paw of the mouse. First it wants cheese, far from Seven. Then it follows him: he leads it to the traps.
  {
    speed: 110,
    falls: NOTHING,
    rows: tableOf(
      "s9 .. .. .. t8 .. .. .. s7",
      ".. .. s9 .. .. .. s7 .. ..",
      ".. .. .. .. r8 .. .. .. ..",
      ".. t8 .. .. .. .. .. t8 ..",
      ".. .. .. s9 .. s7 .. .. ..",
      "s8 .. .. .. .. .. .. .. s8",
      ".. .. s8 .. t8 .. s8 .. ..",
      ".. .. .. .. .. .. .. .. ..",
      ".. s9 .. r8 .. .. .. s7 ..",
    ),
    crickets: [
      { at: 1.2, from: "left", place: 300, count: 5, march: 1.2 },
      { at: 4.6, from: "top", place: 420, count: 5, march: 1.6 },
      { at: 7.4, from: "top", place: -420, count: 5, march: 1.6 },
    ],
    paws: [
      { at: 0.9, aim: "traps", follow: 1.3, lock: 0.9, turn: FROM_LEFT + 0.35 },
      { at: 4, aim: "seven", follow: 1.6, lock: 0.85, turn: FROM_RIGHT - 0.3 },
      { at: 7, aim: "seven", follow: 1.4, lock: 0.8, turn: FROM_TOP + 0.4 },
    ],
  },
  // The traps wake up and hunt Seven, and the lids of the jam jars spin as firework wheels. The jars throw the baits back.
  {
    speed: 130,
    falls: NOTHING,
    rows: tableOf(
      ".. .. .. S2 .. .. .. .. ..",
      ".. s8 c2 .. .. .. c2 s8 ..",
      ".. jj .. .. l8 .. .. jj ..",
      ".. .. .. c2 .. c2 .. .. ..",
      "S2 .. .. .. .. .. .. .. S2",
      ".. .. l8 .. .. .. t8 .. ..",
      ".. c2 .. .. jj .. .. c2 ..",
      ".. .. .. .. .. S2 .. .. ..",
      ".. s8 .. .. .. .. .. s8 ..",
      ".. .. .. s9 l8 s7 .. .. ..",
    ),
    crickets: [
      { at: 3, from: "right", place: 280, count: 5, march: 1.6 },
      { at: 6.4, from: "left", place: 280, count: 5, march: 1.6 },
    ],
    paws: [{ at: 6.6, aim: "seven", follow: 1.4, lock: 0.8, turn: FROM_LEFT - 0.25 }],
  },
  // The carpet: the floor runs twice as fast, with traps in loose groups. There is always a free way through them.
  {
    speed: 255,
    falls: NOTHING,
    rows: tableOf(
      ".. .. .. .. .. .. .. .. ..",
      ".. .. .. .. .. .. .. .. ..",
      ".. s9 .. .. r8 .. .. s7 ..",
      ".. .. .. s8 .. s8 .. .. ..",
      "s8 .. t8 .. c2 .. t8 .. s8",
      ".. .. .. .. .. .. .. .. ..",
      ".. s9 .. s8 .. s8 .. s7 ..",
      ".. .. .. .. c2 .. .. .. ..",
      "s8 .. s8 .. r8 .. s8 .. s8",
      ".. .. .. .. .. .. .. .. ..",
      ".. s8 c2 .. t8 .. c2 s8 ..",
      ".. .. .. s9 .. s7 .. .. ..",
      "s9 .. s8 .. .. .. s8 .. s7",
      ".. .. .. .. t8 .. .. .. ..",
      ".. s8 .. s9 .. s7 .. s8 ..",
      ".. .. .. .. .. .. .. .. ..",
      "s9 .. .. .. .. .. .. .. s7",
    ),
    crickets: [],
    paws: [],
  },
];

const FINALE: TrapFinale = {
  falls: [
    tableOf(
      "s9 .. .. .. t8 .. .. .. s7",
      ".. .. s9 .. .. .. s7 .. ..",
      "s8 .. .. .. .. .. .. .. s8",
    ),
    tableOf(
      ".. .. .. r8 .. r8 .. .. ..",
      "s9 .. .. .. .. .. .. .. s7",
      ".. .. s8 .. .. .. s8 .. ..",
    ),
    tableOf(
      ".. l8 .. .. t8 .. .. l8 ..",
      "s9 .. .. .. .. .. .. .. s7",
      ".. .. .. .. .. .. .. .. ..",
    ),
    tableOf(
      "s8 .. .. s9 .. s7 .. .. s8",
      ".. .. S2 .. .. .. S2 .. ..",
      ".. .. .. .. .. .. .. .. ..",
    ),
    tableOf(
      "s9 .. s8 .. .. .. s8 .. s7",
      ".. .. .. .. .. .. .. .. ..",
      ".. r8 .. .. .. .. .. r8 ..",
    ),
  ],
  crickets: [
    { at: 1.2, from: "left", place: 330, count: 5, march: 2 },
    { at: 1.8, from: "right", place: 330, count: 5, march: 2 },
    { at: 5.2, from: "top", place: 0, count: 5, march: 1.2 },
    { at: 8.4, from: "left", place: -40, count: 4, march: 1.3 },
    { at: 9, from: "right", place: -40, count: 4, march: 1.3 },
    { at: 12, from: "top", place: -380, count: 5, march: 1.4 },
    { at: 12, from: "top", place: 380, count: 5, march: 1.4 },
  ],
  paws: [
    { follow: 1.1, lock: 0.75, turn: FROM_LEFT + 0.3 },
    { follow: 1, lock: 0.7, turn: FROM_TOP - 0.35 },
    { follow: 1.8, lock: 0.9, turn: FROM_RIGHT - 0.3 },
    { follow: 1.6, lock: 0.85, turn: FROM_LEFT + 0.3 },
    { follow: 1.6, lock: 0.85, turn: FROM_TOP + 0.3 },
    { follow: 1.5, lock: 1, turn: FROM_RIGHT + 0.2 },
  ],
};

export const MOUSETRAPS = {
  stretches: STRETCHES,
  finale: FINALE,
  /** The bulbs go with the floor. They are few: between the traps, many of them looked like things to shoot. */
  lamps: { kind: "bulb", dark: 0.24, places: null, first: 1, gap: 620 } satisfies LampPlan,
  /** The distance of the columns and rows of a table, and the height of the first row of one that falls. */
  grid: { wide: 160, high: 130, top: 312, columns: 9 },
  /** The floor gets faster and slower by this in a second. */
  floorChange: 170,
  /** The traps fall on the floor one after the other, and each one clacks as it lands. */
  fall: { gap: 0.03, seconds: 0.42 },
  /** The size of a trap for a stone, for a bait and for another trap. */
  radius: { single: 42, twin: 42, lid: 50, rat: 52, giant: 84 } satisfies Record<TrapKind, number>,
  jarRadius: 44,
  /** The bar of a trap snaps, and after this time the bait and the trap fly. */
  snapSeconds: 0.06,
  /** Seven flies low over a trap: it clicks, and after this time it snaps. A fast Seven is gone then. */
  clickSeconds: 0.3,
  /** An open trap feels Seven at this distance from its middle, and it bites him at this distance. */
  bite: 42,
  /**
   * A trap that snapped flies: `shot` by a stone, `more` for each further stone in the air, `bait` and `trap` by another
   * thing, `buzz` after Seven flew over it, `caught` with a cricket in its bar, `paw` and `giant` by the mouse. `heavy`: a
   * rat trap and a lid fly slower.
   */
  push: {
    shot: 640,
    more: 170,
    bait: 250,
    trap: 340,
    buzz: 430,
    caught: 150,
    paw: 780,
    giant: 900,
  },
  heavy: 0.7,
  /** In the air, it gets slower by this part in a second. It lands under the speed `lands`. */
  flight: { most: 900, drag: 1.9, lands: 120, least: 0.34, sweeps: 130 },
  /** A trap that landed lies there with its bar shut. Then it is gone. */
  lieSeconds: 0.8,
  /** A bait that comes down is slower: the player can dodge it. `bounces`: so often a jar throws it back. */
  thing: { speed: 780, down: 470, radius: 15, bounces: 3 },
  /** The lid spins: a wedge of cheese each `gap` seconds, with this turn (in radians) from one to the next. */
  lid: { things: 14, gap: 0.085, turn: 0.82 },
  /** A trap that wakes up rattles under this height for a moment. Then it hops. */
  wake: { under: 330, rattle: 0.85 },
  hop: {
    rest: 0.26,
    seconds: 0.34,
    long: 132,
    /** It turns to Seven by at most this angle from straight down (in radians). */
    most: 0.85,
  },
  cricket: {
    hop: 0.27,
    rest: 0.14,
    long: 112,
    /** It nibbles at the cheese for this time, then it sets the trap off. */
    nibble: 0.85,
    gap: 66,
    /** The crickets of a table march on for this time. */
    march: 1.3,
    /** In one hop, it turns to Seven by at most this angle (in radians). */
    turn: 0.65,
  },
  /** The paw of the mouse, seen from above. */
  paw: {
    /** It hurts Seven and knocks the crickets out at this distance, and all traps at the distance `shock` fly up. */
    radius: 112,
    shock: 250,
    /**
     * Its shadow follows its aim: each second this many times its way, with at most this speed. From out of the field, it
     * comes faster: it is there `there` seconds before it stops.
     */
    chase: { rate: 3.2, speed: 820, there: 0.45 },
    fromOut: 1000,
    /** It hits at most this far from the middle of the field: the player always sees the whole mark. */
    most: { x: 670, y: 320 },
    hurtSeconds: 0.08,
    lieSeconds: 0.42,
    liftSeconds: 0.35,
  },
  giant: {
    x: 0,
    y: 130,
    /** It falls longer than the other traps. */
    fall: 0.75,
    /** The paw is in the giant trap at this distance. */
    reach: 165,
    /** The first stroke of the finale begins after this time, and a next one after this time. */
    first: 1,
    pause: 0.3,
    /** It falls after so many strokes, and the next stroke begins after this time. */
    after: 2,
    look: 1.1,
    /** The mouse shakes its paw, then it pulls the trap away. */
    shakeSeconds: 0.95,
    pullSpeed: 1500,
    /** The wave that sets off all that is left runs this fast. */
    waveSpeed: 1150,
  },
  /**
   * The chain: each snap and each cricket that a trap or a bait knocks out counts. It ends when nothing happens for
   * `seconds`. Each `great` links, words and a shower of crumbs come.
   */
  chain: { seconds: 1.5, great: 15 },
  /**
   * The grains: one for each `every`th link of the chain, and `great` for each great chain. `lured`: the paw in the giant
   * trap, if Seven led it there. `cheese`: if the mouse went there alone. No other thing takes the grains of `lured`. The others
   * come evenly: at each time, only the part of the level that is over is open, and `early` more.
   */
  pollen: { every: 2, great: 4, lured: 20, cheese: 8, early: 0.1 },
  /** The words of a great chain show for this time. */
  wordSeconds: 1.6,
  hintSeconds: 4.5,
  /** After the giant trap snapped, the crumbs fall, and the level ends. */
  endSeconds: 2.7,
};

/** A house cricket. */
export const CRICKET = { radius: 25, hitPoints: 76 };

/** All pollen of the level: the chain gives most of it, the giant trap a fifth. */
export const MOUSETRAPS_POLLEN = 100;
