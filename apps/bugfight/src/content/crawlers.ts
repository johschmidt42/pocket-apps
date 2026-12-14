/**
 * The two runners on the floor of the vaulted cellar (chapter 5): the woodlouse and the cockroach. They have no wings: they
 * run over the ground. All lengths are in field units, all times in seconds.
 */

/**
 * How the woodlice come in:
 * - "rack": they roll in as a triangle of balls, as at the start of a game of billiards. It stands, then they unroll.
 * - "break": the same triangle, and a pale ball (an albino) hits it: the balls roll through the whole field.
 * - "rows": rows of balls that touch, by turns from the left and from the right. A push on one end of a row goes
 *   through it to the other end.
 * - "caravans": they walk in from both sides, in long lines.
 * - "mixed": the triangle first, then the others walk in from both sides.
 */
export const WOODLOUSE_ENTRIES = ["rack", "break", "rows", "caravans", "mixed"] as const;
export type WoodlouseEntry = (typeof WOODLOUSE_ENTRIES)[number];

/** The woodlice of a wave. `top`: the highest lane in which they march. Without an `entry`, they come "mixed". */
export type WoodlouseGroup = { count: number; top: number; entry?: WoodlouseEntry };

/**
 * The woodlouse ("Assel", here the pill woodlouse "Rollassel"): gray blue and shiny, with 7 plates over its back and 14
 * legs. It is no insect but a crustacean that breathes with gills at its legs: that is why it loves a damp cellar, and why
 * it closes to a ball when it is in danger.
 *
 * Its idea is billiards: a hit rolls it up and pushes it off. The ball knocks other woodlice away: they roll up and roll
 * too, and each clash hurts both. It bounces off the sides and the top of the field.
 */
export const WOODLOUSE = {
  radius: 23,
  hitPoints: 78,
  /** The speed of its walk. One that lost its line hurries after it. */
  speed: 100,
  hurry: 1.9,
  /** The distance from one to the next in a line, and the number in one line. */
  gap: 54,
  inLine: 9,
  /** Its turns, in radians per second. */
  turn: 4.2,
  /** The lanes of the march: so far to the sides, and so far down from the top, one after the other. */
  lanes: { x: 600, down: [0, 120, 250, 120] },
  /** It walks back up when it is lower than this: Seven shoots only up, and he must be able to hit it. */
  lowest: 10,
  /** It walks around a lamp: at this distance from it. More around one that flares. */
  lightKeep: 135,
  flareKeep: 240,

  /** The ball. */
  ball: {
    radius: 21,
    /** It loses this much speed in a second, and stands still under `rest`. */
    friction: 185,
    rest: 16,
    /** The speed of a push for each point of the damage of a hit, not less than `least` and not more than `most`. */
    pushPerDamage: 15,
    least: 290,
    push: 560,
    /** No ball is faster. */
    fastest: 860,
    /** A stone beside its middle pushes it to the other side: this many times as much as a real ball. */
    side: 1.25,
    /** An edge of the field gives this part of the speed back, and a clash of two balls too. */
    edge: 0.88,
    bounce: 0.94,
    /** After this time at rest, it unrolls, in `openSeconds`. */
    restSeconds: 1.9,
    openSeconds: 0.4,
    /** A ball that rolled out at the bottom walks in at the top again after this time. */
    backSeconds: 1.1,
  },

  /** A clash of two balls that Seven set off. */
  clash: {
    /** The damage for both at `fullSpeed`. Slower, it is less; under `leastSpeed`, they only touch. */
    damage: 24,
    fullSpeed: 460,
    leastSpeed: 70,
    /** The damage for another enemy that a ball hits, and the time until the same ball can hit it again. */
    others: 46,
    againSeconds: 0.4,
    /** A burning ball gives this part of its fire on to the ball that it hits. */
    fire: 0.7,
  },
  /** The clashes one after the other are a chain, while the next one comes in this time. */
  chain: {
    seconds: 1.1,
    /** At each clash of these numbers, a clump of pollen jumps out: the number of its grains. */
    pollen: [
      { at: 6, grains: 2 },
      { at: 12, grains: 3 },
      { at: 20, grains: 4 },
      { at: 30, grains: 5 },
    ],
  },

  /** The attack: it stops, rolls up, shakes as a ball that winds up, and rolls at Seven. */
  attack: {
    firstSeconds: 2.4,
    everySeconds: 2,
    /** When only `few` enemies are left in the field, it rolls more often: the end of a wave does not drag on. */
    few: 5,
    fewSeconds: 1.2,
    /** One more rolls in the same attack for each so many woodlice in the field. */
    onePer: 13,
    warnSeconds: 0.75,
    /** In the last part of the warning, its line does not change. */
    lockSeconds: 0.14,
    speed: 430,
    /** Only one that is this much higher than Seven rolls at him. */
    above: 170,
  },

  /** The ways in. */
  entry: {
    /** The triangle: the most balls in it, and the distance between two middles. */
    rack: 15,
    apart: 44,
    /** The lowest ball of the triangle stops at this height. */
    tip: 95,
    /** The next triangle comes after this time. */
    rackEverySeconds: 5.5,
    /** It stands for this time, then the balls unroll, one after the other. */
    standSeconds: 1.5,
    openGapSeconds: 0.09,
    /** The pale ball comes when the triangle stands for this time, with this speed. */
    cueAfterSeconds: 0.35,
    cueSpeed: 960,
    /** The rows: the balls in one, and the distance from one row to the next. */
    row: 7,
    rowApart: 86,
    rowGapSeconds: 0.7,
    /** The time between two woodlice of a line that walks in, and the time until the lines come behind a triangle. */
    walkGapSeconds: 0.5,
    mixedAfterSeconds: 3.6,
  },
};

/** How the cockroaches come in: through the joints of the floor, out of the sides, or both. */
export const COCKROACH_ENTRIES = ["joints", "sides", "mixed"] as const;
export type CockroachEntry = (typeof COCKROACH_ENTRIES)[number];

/** The cockroaches of a wave. Without an `entry`, they come "mixed". */
export type CockroachGroup = { count: number; entry?: CockroachEntry };

/**
 * The cockroach ("Küchenschabe"): flat, brown and shiny, with very long antennas and legs full of spines. It is one of the
 * fastest runners of the insects, two bristles at its tail feel the wind of an enemy, it flees the light, and it lives on
 * for days without its head.
 *
 * Its idea is the light switch: in the dark it gathers near Seven and rushes at him. In the light it panics, runs out of it
 * the shortest way and is easier to hurt. And its end: the head pops off, and the body runs on without it for a moment.
 */
export const COCKROACH = {
  radius: 23,
  hitPoints: 96,
  /** The time between two that come in, and the time in which one squeezes out of its joint. */
  entryGapSeconds: 0.22,
  squeezeSeconds: 0.85,
  /** Its short runs: their speed, their length, and the stops between them. */
  dash: { speed: 600, shortest: 110, longest: 330, stop: [0.22, 0.62] },
  /** It turns on the spot this fast, in radians per second. */
  turn: 24,
  /** It lurks at this distance from Seven, over him, and never runs nearer to him than `keep`. */
  lurk: { far: 330, above: 150, keep: 165 },
  /** Brighter than `from`, it panics. It runs until the light is under `to`. */
  light: { from: 0.5, to: 0.16, speed: 690, damage: 1.6 },
  /** The rush: some of them shiver at the same time, then they run over the place of Seven. */
  attack: {
    firstSeconds: 2.6,
    everySeconds: 2.1,
    /** When only `few` enemies are left in the field, the rushes come faster. */
    few: 4,
    fewSeconds: 1.4,
    /** Not more than this rush together: one, and one more for each 3 that live. */
    together: 3,
    staggerSeconds: 0.14,
    /** One that is farther away than this does not rush. */
    reach: 620,
    warnSeconds: 0.62,
    lockSeconds: 0.12,
    speed: 800,
    /** One that ran out of the field comes in again through a joint after this time. */
    backSeconds: 0.7,
  },
  /** Without its head: it runs in wild curves for this time. One more hit ends it, and it gives `pollen` more. */
  headless: {
    seconds: [1.5, 2.5],
    speed: 470,
    /** Its curves, in radians per second. */
    turn: 5.5,
    hitPoints: 1,
    pollen: 1,
  },
};
