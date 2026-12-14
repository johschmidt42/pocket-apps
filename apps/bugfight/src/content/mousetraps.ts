// The numbers of the mousetraps ("Die Mausefallen"): the first hazard level of chapter 5, in the pantry of the vaulted
// cellar (2026-12-14). Mousetraps lie on the floor. A trap that something touches snaps, jumps, and flings its bait away in
// the direction of its board. The bait can set off the next trap: one shot at the right trap, from a safe place, clears the
// whole floor. The model is the old film with a hundred mousetraps and ping-pong balls, which shows a chain reaction. The
// crumb thieves are house crickets (Acheta domesticus, in German "Heimchen"): they live in warm cellars and bakeries, and
// they eat crumbs. See `sim/mousetraps.ts`. All lengths are in field units, all times in seconds.

import type { LampPlan } from "./lamps.ts";

/** A direction, as on the number pad of a keyboard: 8 is up, 6 is to the right, 1 is down to the left. */
export type Toward = 1 | 2 | 3 | 4 | 6 | 7 | 8 | 9;

/**
 * The kinds of a trap:
 * - "single": a wedge of cheese. Its tip shows the way of the throw.
 * - "twin": two nuts, to both slants beside the direction of its board.
 * - "rat": a large trap with three nuts: to its left, straight on, and to its right.
 * - "lid": a single trap on the lid of a jam jar. The lid turns, a quarter after each `lidSeconds`.
 * - "giant": the trap of the finale with a whole cheese. It throws in all eight directions.
 */
export const TRAP_KINDS = ["single", "twin", "rat", "lid", "giant"] as const;
export type TrapKind = (typeof TRAP_KINDS)[number];

/** A place in the table of a picture: the column from the left (0 to 8) and the row from the top (0 to 3). */
export type TrapCell = { column: number; row: number };
export type TrapStart = TrapCell & { kind: TrapKind; toward: Toward };

/** Crickets that run in after `at` seconds of their picture (`during`), or when the floor is clear (`after`). */
export type CricketGroup = { at: number; side: 1 | -1; y: number; count: number };

/** One picture: the traps and the jam jars on the floor, and the crickets. */
export type TrapPicture = {
  traps: readonly TrapStart[];
  jars: readonly TrapCell[];
  /** The player has this time to find the right trap. Then the traps that are left wake up. */
  hold: number;
  /** The crickets that come while the traps lie there: they set them off. */
  during: readonly CricketGroup[];
  /** The crickets that come for the crumbs when the floor is clear. They hop at Seven, and they leave the traps alone. */
  after: readonly CricketGroup[];
  /** The next picture comes so long after the floor is clear. */
  rest: number;
};

export type MousetrapGroup = { pictures: readonly TrapPicture[] };

const KIND_OF: Record<string, TrapKind> = {
  s: "single",
  t: "twin",
  r: "rat",
  l: "lid",
  g: "giant",
};
const TOWARDS: Record<string, Toward> = { 1: 1, 2: 2, 3: 3, 4: 4, 6: 6, 7: 7, 8: 8, 9: 9 };

/**
 * The traps and the jars of a small table in text: one line for each row. `s6` is a single trap to the right, `jj` is a
 * jar, and `..` is a free place.
 */
export function floorOf(...rows: readonly string[]): Pick<TrapPicture, "traps" | "jars"> {
  const traps: TrapStart[] = [];
  const jars: TrapCell[] = [];
  rows.forEach((line, row) => {
    line.split(" ").forEach((word, column) => {
      const kind = KIND_OF[word.charAt(0)];
      const toward = TOWARDS[word.charAt(1)];
      if (word === "jj") jars.push({ column, row });
      else if (kind !== undefined && toward !== undefined)
        traps.push({ kind, toward, column, row });
    });
  });
  return { traps, jars };
}

/** The crickets of one side. */
const thieves = (at: number, side: 1 | -1, y: number, count: number): CricketGroup => ({
  ...{ at, side, y, count },
});

export const MOUSETRAPS = {
  pictures: [
    // The lesson: a row as of dominoes. Shoot the first one.
    {
      ...floorOf(
        ".. .. .. .. .. .. .. .. ..", //
        ".. s6 s6 s6 s6 s6 s6 s6 ..",
      ),
      hold: 8.5,
      during: [],
      after: [thieves(0.2, 1, 60, 3), thieves(1.8, -1, -190, 2)],
      rest: 3.4,
    },
    // A snake: its head is at the top left.
    {
      ...floorOf(
        ".. s6 s6 s6 s6 s2 .. .. ..",
        ".. .. s2 s4 s4 s4 .. .. ..",
        ".. .. s6 s6 s6 s6 s9 .. ..",
      ),
      hold: 7,
      during: [],
      after: [thieves(0.2, -1, -230, 3), thieves(0.9, 1, 170, 3)],
      rest: 3.4,
    },
    // The avalanche: the lonely trap at the side sets off the twins at the top, and the nuts rain down on the field.
    {
      ...floorOf(
        "s6 .. .. .. t2 .. .. .. ..",
        ".. .. .. t2 .. t2 .. .. ..",
        ".. .. t2 .. t2 .. t2 .. ..",
        ".. s2 .. s2 .. s2 .. s2 ..",
      ),
      hold: 7,
      during: [],
      after: [thieves(0.2, 1, 250, 3), thieves(0.8, -1, -190, 3), thieves(2.3, 1, -230, 2)],
      rest: 3.5,
    },
    // The lid turns: only one of its four directions sets off all the others.
    {
      ...floorOf(
        "s6 .. s6 .. s6 .. s8 .. s2", //
        ".. .. .. .. .. .. .. .. ..",
        ".. .. s7 .. l8 .. s9 .. s4",
      ),
      hold: 8.5,
      during: [],
      after: [thieves(0.2, 1, -230, 3), thieves(0.8, -1, 240, 4), thieves(1.6, -1, -180, 3)],
      rest: 3.6,
    },
    // The jars are walls: the nuts need a way around them.
    {
      ...floorOf(
        ".. s6 .. s2 jj .. s6 .. s2",
        "s9 .. .. .. jj .. s8 .. ..",
        ".. jj .. s6 .. s9 .. s1 s4",
        "s8 .. .. .. .. jj s4 .. ..",
      ),
      hold: 8,
      during: [thieves(5, 1, 280, 2)],
      after: [thieves(0.2, 1, -200, 3), thieves(1.4, -1, 180, 4), thieves(2.6, -1, -230, 3)],
      rest: 3.6,
    },
    // The thieves are there from the start: be faster, or shoot them first.
    {
      ...floorOf(
        "s6 .. s2 .. t2 .. s2 .. s4",
        ".. .. .. s1 .. s3 .. .. ..",
        "s8 .. r8 .. .. .. r8 .. s8",
        ".. .. .. .. s8 .. .. .. ..",
      ),
      hold: 7.5,
      during: [thieves(2.2, -1, 330, 2), thieves(2.8, 1, 330, 2), thieves(4.8, -1, 200, 3)],
      after: [thieves(0.2, -1, -180, 3), thieves(0.7, 1, 140, 4), thieves(2.2, 1, -240, 3)],
      rest: 3.8,
    },
    // The finale: the floor is full.
    {
      ...floorOf(
        "s8 t2 s4 s1 s3 s3 s4 t2 s9",
        "s2 s3 s4 s4 .. s3 s6 s4 s1",
        "r8 s8 s8 .. g8 .. s4 s8 r2",
        "s6 s6 t6 s7 .. s4 t8 s9 s8",
      ),
      hold: 9,
      during: [thieves(6, 1, 345, 2)],
      after: [],
      rest: 3.6,
    },
  ] satisfies TrapPicture[],
  /** Two bulbs beside the traps: they hang still. */
  lamps: {
    kind: "bulb",
    dark: 0.26,
    places: [
      { x: -742, y: 120 },
      { x: 742, y: 120 },
    ],
  } satisfies LampPlan,
  /**
   * The table of a picture: the distance of its columns and rows, and the height of its first row. The score board at the
   * top left must not cover a trap.
   */
  grid: { wide: 160, high: 130, top: 312, columns: 9 },
  /** The traps fall on the floor one after the other, and each one clacks as it lands. */
  fall: { gap: 0.035, seconds: 0.42 },
  /** The size of a trap for a stone and for a thrown thing. */
  radius: { single: 42, twin: 42, lid: 46, rat: 52, giant: 74 } satisfies Record<TrapKind, number>,
  jarRadius: 44,
  /** The bar of a trap snaps, and after this time the bait flies. */
  snapSeconds: 0.09,
  /** A trap that snapped jumps, turns in the air and lies there with its bar shut. Then it is gone. */
  spent: { jumpSeconds: 0.5, lieSeconds: 0.9 },
  /** A trap that jumps still stops the stones for this time: a short burst does not set off the next one behind it. */
  coverSeconds: 0.36,
  /** What the stones of Seven set off in this time after the first trap of a chain belongs to the same chain. */
  joinSeconds: 0.6,
  thing: { speed: 760, radius: 15 },
  lidSeconds: 1.05,
  /** Before the traps wake up, they rattle for this time. Then one after the other begins to hop, each `gap` later. */
  wake: { rattle: 1.3, gap: 0.3 },
  hop: {
    rest: 0.3,
    seconds: 0.34,
    long: 118,
    /** It turns to Seven by at most this angle from straight down (in radians). */
    most: 0.72,
  },
  /** An open trap catches Seven at this distance from its middle. */
  bite: 40,
  /** The next picture comes at the latest so long after the traps woke up. */
  latest: 5.5,
  cricket: {
    hop: 0.27,
    rest: 0.14,
    long: 112,
    /** A hop of a cricket that the falling traps frighten. */
    flee: 190,
    /** It nibbles at the cheese for this time, then it sets the trap off. */
    nibble: 0.85,
    gap: 66,
  },
  /**
   * The grains: one for each third trap of a chain, `full` for a full chain, and `finale` for the last one (no other
   * thing takes these). Each second shot cricket gives one, and each cricket that a thrown bait knocks out `caught`.
   */
  pollen: { every: 3, full: 5, finale: 14, shot: 1, caught: 2 },
  /** A full chain: its words show for this time. */
  wordSeconds: 1.9,
  hintSeconds: 6,
  /** After the last picture, the crumbs fall, and the level ends. */
  endSeconds: 3.2,
};

/** A house cricket. */
export const CRICKET = { radius: 25, hitPoints: 76 };

/** All pollen of the level: the traps give about a third of it, the full chains a half, the crickets the rest. */
export const MOUSETRAPS_POLLEN = 100;
