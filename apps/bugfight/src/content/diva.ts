import type { MiniBossPhase } from "./enemies.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the Diva ("Die Diva"), the first mini boss of chapter 7 (the sunflowers): a giant cicada. Real biology:
// a periodical cicada lives under the earth for seventeen years, then it climbs up, leaves its shell and sings. It sings
// with two ribbed drums at the sides of its belly (the tymbals), and it drinks so much that a fine rain falls from it. The
// freshly hatched insect is pale green and soft. Her stage are the three large blossoms (`blossoms`). See `sim/diva.ts`.
// All lengths are in field units, all times in seconds, all angles in radians.

/** The boss fight with the Diva: the number of the blossom that is still a bud, with her in it. */
export type DivaGroup = {
  bud: number;
};

/** The old shells of the chorus: the Diva calls them. The number at the start of the fight. */
export type DivaChoirGroup = { count: number };

/**
 * The attacks of the Diva (`DIVA`):
 * - "aria": she sings in a steady beat. Each beat, a ring of sound goes out of her drums. A petal of her blossom lights
 *   up: the gap of the next ring is there.
 * - "note": she breathes in long, then she holds a high note over the whole field. A petal that hangs in the air is the
 *   only shelter.
 * - "fly": her loud and heavy flight to another blossom.
 * - "chorus": she calls the old shells of her sisters on their stalks (from phase 2).
 * - "tour": dives through the field from blossom to blossom (phase 3).
 */
export type DivaAttack = "aria" | "note" | "fly" | "chorus" | "tour";

/** The way of the gap of her song: as the rule goes that the player learns. See `gapPetals()` in `sim/diva-song.ts`. */
export type DivaTune = "scale" | "canon" | "run";

/** One phase of the Diva. */
export type DivaPhase = {
  /** The phase starts when her hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Her attacks, in this order, again and again. No attack comes two times in a row. */
  attacks: readonly DivaAttack[];
  /** Between two attacks she sits on her blossom for this time. */
  pauseSeconds: number;
  tune: DivaTune;
  /** The time from one beat to the next one, and the beats of one aria. */
  beatSeconds: number;
  beats: number;
  /** The speed of her rings, in field units per second. */
  ringSpeed: number;
  /** Each ring with this number comes back as an echo from the edge. 0: no echo. */
  echoEach: number;
  /** She breathes in for this time, and she holds the note for this time. */
  breathSeconds: number;
  holdSeconds: number;
  /** The petal with the shelter drifts this far to a side while she holds the note, and it turns back this often. */
  drift: number;
  driftTurns: number;
  /** The drops of the splash when she lands. */
  splash: number;
};

export const DIVA = {
  /** The circle of her thorax. Her head, her belly and her drums are circles of their own (`body`, `drum`). */
  radius: 58,
  hitPoints: 16000,
  /** The figure is this much larger than its parts (`models/diva.ts`). */
  size: 4,
  /** The middles of her head and of her belly, from the middle of her thorax to her back, and their radii. */
  body: { headY: -66, headRadius: 50, tailY: 84, tailRadius: 56 },
  /** Her drums at both sides of her belly: `x` to the side and `y` to the back, and their radius. */
  drum: { x: 88, y: 34, radius: 36, hitPoints: 1900 },
  /**
   * The part of the damage that she takes: on her body, on a drum at rest and on a drum that glows, in flight, and in a
   * weak moment. While she breathes in, her swollen belly is open. Pale and soft (phase 3), she takes more of each hit.
   */
  damage: { body: 0.42, drum: 0.42, glow: 1.25, breath: 0.7, flight: 0.45, open: 1.3, pale: 1.15 },
  /** The three blossoms: her stage. They come with the ground. */
  blossoms: [
    { x: -480, y: 135 },
    { x: 0, y: 190 },
    { x: 480, y: 135 },
  ],
  /** The petals of each blossom, and the radius to their tips. */
  petals: 18,
  blossomRadius: 205,
  /**
   * The gaps can come at these petals of each blossom, counted from the petal that points straight down (more: to the
   * right): there, Seven can always reach them.
   */
  gapPetals: [
    { first: -1, last: 3 },
    { first: -2, last: 2 },
    { first: -3, last: 1 },
  ],
  /**
   * Her entrance: she sleeps in the closed bud, which comes with the ground and trembles. The bud opens, she climbs out,
   * unfolds her wings, sees Seven and bows. Then she cries. Short in a new try.
   */
  entrance: {
    sleepSeconds: 1.3,
    openSeconds: 2.7,
    again: { sleepSeconds: 0.25, openSeconds: 1 },
  },
  entrySeconds: ARRIVAL.seconds,
  roarSeconds: 2,
  rageSeconds: 2.2,
  /** In her last cry of rage, she rips off her shell after this time. */
  moultSeconds: 1.05,
  mouthY: -96,
  keep: 200,
  /**
   * Her song. The rings start at the radius `from`, and a line hits `half` to each side. The gap is `gap` to each side of
   * its petal. After the start of an aria, the first beat comes in `leadSeconds`. A drum glows for `glowBefore` before
   * each beat and for `glowAfter` after it. This much damage on glowing drums (`poise`) spoils the song: a false note, and
   * she coughs for `coughSeconds`. A broken drum leaves a hole in each ring at `hole.at` from straight down on its side.
   */
  song: {
    from: 70,
    half: 11,
    gap: 0.21,
    reach: 1500,
    leadSeconds: 0.9,
    glowBefore: 0.2,
    glowAfter: 0.26,
    poise: 680,
    coughSeconds: 2,
    hole: { at: 0.62, half: 0.27 },
  },
  /** The echo of a ring: it comes back from the radius `from` at `speed`, with a wide gap, and it is gone at `to`. */
  echo: { from: 780, to: 150, speed: 250, gap: 0.33 },
  /**
   * The high note: a petal of the blossom comes off and hangs `shieldFar` from her. Behind it, `shieldHalf` to each side,
   * nothing hits Seven. The wall of sound goes out at `speed`. This much damage while she breathes in breaks the note:
   * she chokes for `chokeSeconds`.
   */
  note: {
    shieldFar: 235,
    shieldHalf: 78,
    speed: 1500,
    breaks: 600,
    chokeSeconds: 2.3,
  },
  /**
   * Her flight: she lifts off in `liftSeconds`, flies for `flySeconds` in an arc that sinks by `dip`, and lands in
   * `landSeconds`. A drop falls each `rainSeconds`.
   */
  flight: {
    liftSeconds: 0.5,
    flySeconds: 1,
    landSeconds: 0.45,
    dip: 150,
    rainSeconds: 0.13,
    rainSpeed: 190,
    rainRadius: 9,
    splashSpeed: 240,
    splashApart: 0.3,
  },
  /** She calls the chorus for `callSeconds`. */
  chorus: { callSeconds: 1.1 },
  /**
   * The dive tour: `dives` dives through the place of Seven to the next blossom. She aims for `aimSeconds`, fixed for the
   * last `lockSeconds`. Then she is dizzy for `dizzySeconds`. `most` is the lowest place of a dive.
   */
  tour: {
    dives: 3,
    aimSeconds: 0.75,
    lockSeconds: 0.32,
    speed: 1150,
    dizzySeconds: 2.2,
    lowest: -340,
    half: 70,
  },
  phases: {
    1: {
      from: 1,
      attacks: ["aria", "fly", "note", "fly"],
      pauseSeconds: 0.8,
      tune: "scale",
      beatSeconds: 0.85,
      beats: 9,
      ringSpeed: 330,
      echoEach: 0,
      breathSeconds: 1.9,
      holdSeconds: 0.45,
      drift: 0,
      driftTurns: 0,
      splash: 0,
    },
    2: {
      from: 2 / 3,
      attacks: ["chorus", "aria", "fly", "note", "aria", "fly"],
      pauseSeconds: 0.65,
      tune: "canon",
      beatSeconds: 0.8,
      beats: 10,
      ringSpeed: 340,
      echoEach: 3,
      breathSeconds: 1.75,
      holdSeconds: 1.5,
      drift: 0.42,
      driftTurns: 0,
      splash: 7,
    },
    3: {
      from: 1 / 3,
      attacks: ["tour", "aria", "fly", "note"],
      pauseSeconds: 0.5,
      tune: "run",
      beatSeconds: 0.62,
      beats: 14,
      ringSpeed: 370,
      echoEach: 0,
      breathSeconds: 1.5,
      holdSeconds: 1.9,
      drift: 0.42,
      driftTurns: 1,
      splash: 9,
    },
  } satisfies Record<MiniBossPhase, DivaPhase>,
  /** At her death, this many clumps of pollen. */
  lootClumps: 14,
};

/**
 * An old shell of the chorus: the empty skin of a nymph that still holds its stalk. It comes in from the side with the
 * stalk (`swaySeconds`) and sings a small ring each second beat of the Diva. The ring grows to `reach` at `speed`.
 */
export const DIVA_CHOIR = {
  radius: 34,
  hitPoints: 170,
  swaySeconds: 0.9,
  reach: 175,
  speed: 230,
  half: 9,
  /** Each second beat of the Diva, a shell sings. */
  eachBeat: 2,
  /** The places on the stalks. The stalks come out of the left and the right edge. */
  places: [
    { x: -650, y: -130 },
    { x: 650, y: -130 },
    { x: -690, y: 60 },
    { x: 690, y: 60 },
  ],
};

/** What the figure must know of her. */
export type DivaLook = {
  /** How far each drum bulges and glows, from 0 to 1. */
  right: number;
  left: number;
  /** True for a drum that is broken. */
  rightBroken: boolean;
  leftBroken: boolean;
  /** True for the pale green body after her last moult. */
  pale: boolean;
  /** How far her belly is swollen, from 0 to 1. */
  swell: number;
};
