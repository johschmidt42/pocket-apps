import type { MiniBossPhase } from "./enemies.ts";
import type { FloorEntrance } from "./minibosses.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the Lord of the Flies ("Der Herr der Fliegen"), the first mini boss of chapter 3 (the picnic): a giant
// blow fly, the king on a cream cake. Real flies taste with their feet, spit on the food to make it soft, and suck it up
// with a mouth like a sponge. See `sim/flylord.ts` (his moves), `sim/flylord-ways.ts` (his rolls and his dashes),
// `sim/cream-globs.ts`, `sim/courtiers.ts` and `sim/pupae.ts`. All lengths are in field units, all times in seconds.

/** The boss fight with the Lord of the Flies: the height of the line on which he hovers. */
export type FlylordGroup = {
  /** The height of his line, in field units from the middle of the field (y up). */
  top: number;
};

/** His courtiers and his pupae. They come only when he calls them: their groups have none at the start. */
export type CourtierGroup = { count: number };
export type PupaGroup = { count: number };

/**
 * The attacks of the Lord of the Flies (`FLYLORD`). Fat, he is slow and heavy:
 * - "flop": his belly flop: he jumps on the place of Seven, and cream splashes around him. Then he lies flat: his weak
 *   moment.
 * - "roll": he rolls along a marked way from wall to wall. Then he is dizzy: his weak moment.
 * - "lob": he spits heavy blobs of cream in high arcs. A mark shows where each one bursts.
 *
 * Thin, he is fast and nervous:
 * - "dash": he darts along a dotted zigzag through the field, with sharp turns, as a fly flies.
 * - "spit": he jumps from place to place and spits a quick, aimed drop from each.
 * - "pupae": he knocks on the cake, and brown pupae roll out of it and over the field. They hatch if nobody breaks them.
 */
export type FlylordAttack = "flop" | "roll" | "lob" | "dash" | "spit" | "pupae";

/** One phase of the Lord of the Flies. */
export type FlylordPhase = {
  /** The phase starts when his hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** His attacks while he is fat and while he is thin, each in this order. No attack comes two times in a row. */
  fat: readonly FlylordAttack[];
  thin: readonly FlylordAttack[];
  /** After this many attacks he is hungry: he flies back to his cake and eats. */
  courses: number;
  /** Between two attacks he hovers over Seven for this time. */
  hoverSeconds: number;
  /** His meal takes this long. At its end he is fat. */
  eatSeconds: number;
  /** This many courtiers fly around him while he eats. They catch shots. */
  courtiers: number;
  /** His belly flop: this many jumps in a row. Only after the last one he lies flat for long. */
  flops: number;
  /** His roll: this many walls. */
  walls: number;
  /** His blobs of cream, one after the other. */
  globs: number;
  /** His dash: this many corners. */
  corners: number;
  /** His aimed spits, one after the other. */
  shots: number;
  /** This many pupae. */
  pupae: number;
};

export const FLYLORD = {
  /**
   * The circle of his body: his radius while he is thin, and while he is fat (`fatRadius`). Between the two it grows
   * with his fat.
   */
  radius: 62,
  fatRadius: 106,
  /** His head reaches out of the circle: its middle is this far in front of him. */
  head: { reach: 62, perFat: 18, radius: 40 },
  hitPoints: 2800,
  entrySeconds: ARRIVAL.seconds,
  /**
   * He sits on his cake, his back to Seven, and eats. He rubs his front legs. Then he sees Seven, turns round, takes off
   * and cries out.
   */
  entrance: {
    floorY: 235,
    unawareSeconds: 2.1,
    noticeSeconds: 1.1,
    riseSeconds: 0.8,
    sitting: 0.12,
    again: { unawareSeconds: 0.3, noticeSeconds: 0.5, riseSeconds: 0.5 },
  } satisfies FloorEntrance,
  roarSeconds: 1.8,
  /** In his cry of rage, he trumpets, then he sucks in a big piece of the cake: at its end he is fat again. */
  rageSeconds: 2.3,
  /** The part of his cry of rage after which he sucks in the cake. */
  gorgeFrom: 0.5,
  mouthY: -62,
  /**
   * The part of the damage that he takes: thin, while he is full of fat (the fat is a cushion), and in his weak moments
   * (he lies flat, he is dizzy, or he is sick after he choked).
   */
  thinDamage: 0.95,
  fatDamage: 0.62,
  openDamage: 1.5,
  /** His fat: 0 is thin, 1 is fat. This many hit points shoot it all off him. More than `heavyFrom`: the heavy attacks. */
  fat: { hitPoints: 760, heavyFrom: 0.4 },
  /** The middle of his cake, and the place on it where he eats. */
  cake: { x: 0, y: 340, radius: 275, eatY: 232 },
  /**
   * His hover over Seven: fat, he swings slowly after him; thin, he jerks from place to place, a new place each
   * `jerkSeconds`, up to `jerk` beside Seven. He stays `edge` away from the sides and turns at most `turn` to him.
   * The bot keeps `keep` more than his radius from him.
   */
  hover: {
    fatSpeed: 150,
    thinSpeed: 640,
    jerk: 190,
    jerkSeconds: 0.5,
    edge: 190,
    turn: 0.5,
    keep: 95,
  },
  phases: {
    1: {
      from: 1,
      fat: ["flop", "lob"],
      thin: ["spit", "dash"],
      courses: 3,
      hoverSeconds: 1,
      eatSeconds: 3.6,
      courtiers: 2,
      flops: 1,
      walls: 2,
      globs: 3,
      corners: 3,
      shots: 4,
      pupae: 0,
    },
    2: {
      from: 2 / 3,
      fat: ["roll", "lob", "flop"],
      thin: ["pupae", "spit", "dash"],
      courses: 3,
      hoverSeconds: 0.8,
      eatSeconds: 3.4,
      courtiers: 3,
      flops: 1,
      walls: 2,
      globs: 4,
      corners: 4,
      shots: 5,
      pupae: 2,
    },
    3: {
      from: 1 / 3,
      fat: ["flop", "roll", "lob"],
      thin: ["dash", "spit", "pupae"],
      courses: 3,
      hoverSeconds: 0.55,
      eatSeconds: 3.1,
      courtiers: 4,
      flops: 3,
      walls: 3,
      globs: 5,
      corners: 6,
      shots: 6,
      pupae: 3,
    },
  } satisfies Record<MiniBossPhase, FlylordPhase>,
  /**
   * His meal: he turns over in the flight and lands on the cake in `landSeconds`, as real flies land on a ceiling. Then
   * he sucks up cream for `eatSeconds` and gets fatter. While he smacks, drops of cream fall off his mouth, one each
   * `crumbSeconds`. The player can spoil his meal: if shots hit him for `chokeSeconds` of it, he chokes
   * (`chokingSeconds`), throws up all the cream, and is sick for `sickSeconds`: thin, and in his weak moment. Each hit
   * counts for `fireSeconds`: thus the weapon does not matter, only that the fire goes on. If nobody spoils it, he burps.
   */
  meal: {
    landSeconds: 0.85,
    crumbSeconds: 0.62,
    crumbSpeed: 215,
    crumbRadius: 13,
    crumbSpread: 0.75,
    chokeSeconds: 1.9,
    fireSeconds: 0.22,
    chokingSeconds: 0.75,
    sickSeconds: 2.5,
    burpSeconds: 0.75,
  },
  /**
   * His belly flop: he crouches for `squatSeconds` (`nextSquatSeconds` for the next jump in a row), and the mark shows.
   * He jumps for `flightSeconds`. The mark follows Seven until the part `lockPart` of the flight. At the top of the
   * jump he looks `high` larger. He lands no lower than `lowest` and no higher than `highest`. His landing hurts in the
   * circle `reach`, for `hitSeconds`, and `splash` drops of cream fly off to all sides. He lies flat for `flatSeconds`
   * (`nextFlatSeconds` before the next jump), then he flies back in `backSeconds`. Each flop costs him the part `loses`
   * of his fat.
   */
  flop: {
    squatSeconds: 0.6,
    nextSquatSeconds: 0.2,
    flightSeconds: 1,
    lockPart: 0.6,
    high: 0.6,
    lowest: -300,
    highest: 60,
    reach: 158,
    hitSeconds: 0.1,
    splash: 14,
    splashSpeed: 245,
    splashRadius: 15,
    flatSeconds: 1.7,
    nextFlatSeconds: 0.45,
    backSeconds: 0.9,
    loses: 0.08,
  },
  /**
   * His roll: he tucks in his legs for `tuckSeconds`, and the whole way shows. Then he rolls along it at `speed`, from
   * wall to wall, and back up to his line. Each way between two walls goes past the height of Seven, at most `spread`
   * beside it, and between `lowest` and `highest`. At each wall, `splash` drops of cream fly off into the field. At the
   * end he is dizzy for `dizzySeconds`.
   */
  roll: {
    tuckSeconds: 1.15,
    speed: 720,
    spread: 60,
    steep: 130,
    lowest: -330,
    highest: 40,
    splash: 5,
    splashArc: 1.9,
    splashSpeed: 230,
    dizzySeconds: 1.9,
  },
  /**
   * His blobs of cream: he pumps himself up for `gulpSeconds`, then he spits one each `everySeconds`. The first one
   * flies to Seven, the others land `least` to `most` beside him.
   */
  lob: { gulpSeconds: 0.7, everySeconds: 0.26, least: 130, most: 330, afterSeconds: 0.5 },
  /**
   * His dash: he trembles for `twitchSeconds`, and a dotted zigzag shows his way. One of its ways goes through the place
   * of Seven. Then he darts along it at `speed` and stops at each corner for `cornerSeconds`. The corners are between
   * `lowest` and `highest`, and at least `across` apart to the side.
   */
  dash: {
    twitchSeconds: 0.95,
    speed: 1500,
    cornerSeconds: 0.16,
    across: 380,
    lowest: -330,
    highest: 130,
    beyond: 190,
  },
  /**
   * His aimed spits: he jerks to a new place, blinks for `aimSeconds` and spits a drop at Seven. In phase 3, each spit
   * has `fan` drops, `apart` radians from each other.
   */
  spit: {
    aimSeconds: 0.42,
    speed: 440,
    radius: 13,
    fan: { 1: 1, 2: 1, 3: 2 } satisfies Record<MiniBossPhase, number>,
    apart: 0.3,
    afterSeconds: 0.35,
  },
  /** He knocks on the cake for `knockSeconds`, and the pupae roll out of it. */
  knock: { knockSeconds: 0.8, afterSeconds: 0.3 },
  /** At his death, this many clumps of pollen. */
  lootClumps: 14,
};

/**
 * A blob of cream of the Lord of the Flies: it flies high for `flightSeconds` and hurts nobody on its way. A mark shows
 * where it bursts. The burst hurts in the circle `reach`, and `drops` drops fly off at `dropSpeed`.
 */
export const CREAM_GLOB = {
  flightSeconds: 1.45,
  radius: 24,
  reach: 72,
  drops: 6,
  dropSpeed: 215,
  dropRadius: 11,
};

/**
 * A courtier of the Lord of the Flies: a small fly in a collar of cake paper. The courtiers come out of the cake in
 * `outSeconds` and fly around him while he eats (a ring of the radius `ring`, `turnsPerSecond`): they catch shots. Then
 * one after the other blinks (`blinkSeconds`) and darts at Seven in a straight line, and leaves the field. The first one
 * darts `firstSeconds` after the start of the meal, the next one `everySeconds` later.
 */
export const COURTIER = {
  radius: 19,
  /** One or two stones. */
  hitPoints: 14,
  outSeconds: 0.7,
  ring: 168,
  turnsPerSecond: 0.36,
  firstSeconds: 2.4,
  everySeconds: 0.55,
  blinkSeconds: 0.6,
  speed: 600,
  /** Out of a pupa, it stretches its wings for this time before it blinks. */
  hatchSeconds: 0.45,
};

/**
 * A pupa: a brown barrel, the skin of a maggot that turns into a fly. It rolls out of the cake and down over the field at
 * `speed`, and swings `swing` to the sides. It trembles for `warnSeconds`. Then it hatches, `hatchSeconds` after its
 * start: `flies` courtiers fly out of it. Some stones break it before that.
 */
export const PUPA = {
  radius: 33,
  hitPoints: 74,
  speed: 128,
  swing: 70,
  swingsPerSecond: 0.3,
  warnSeconds: 1,
  hatchSeconds: 4.2,
  flies: 2,
  /**
   * They roll out of the cake at this height, `outOfCake` from each other. In `spreadSeconds`, each one comes to its own
   * column: the columns are `apart` from each other.
   */
  startY: 110,
  outOfCake: 110,
  apart: 330,
  spreadSeconds: 1.6,
};
