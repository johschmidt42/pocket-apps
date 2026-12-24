import type { MiniBossPhase } from "./enemies.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the Fog Crow ("Die Nebelkrähe", Corvus cornix), the second mini boss of chapter 9 (the autumn garden, in the
// morning fog). Real biology: the hooded crow has a gray body, and a black head, black wings and a black tail. It is one of
// the cleverest birds: it watches, it waits, it plays, and it looks at a thing with one eye. For a ladybug it is as large as
// a house. See `sim/fogcrow.ts`. All lengths are in field units, all times in seconds.

/** The boss fight with the Fog Crow: the height of her place at the top edge. */
export type FogCrowGroup = {
  /** The height of the middle of her body at the top edge, in field units from the middle of the field (y up). */
  top: number;
};

/** The shiny things on the ground at the start of the fight: the bottle cap of her entrance. */
export type CrowThingGroup = { count: number };

/** A shiny thing of her treasure. */
export type CrowThingName = "cap" | "coin" | "key" | "mirror";

/**
 * The attacks of the Fog Crow (`FOG_CROW`):
 * - "shade": she flies up, and her huge shade glides through the fog. It darkens over Seven, then she lands there and pecks.
 * - "peck": her beak hammers down at Seven, some times in a row.
 * - "throw": she picks up shiny things and throws them at Seven.
 * - "gale" (phase 2): she beats her wings. Rows of feathers sail down in curves, each with a gap.
 * - "flock" (phase 3): she calls. The shades of many crows race through clear lanes.
 * - "hunt" (phase 3): she hops after Seven in short, fast jumps, and pecks after each one.
 */
export type FogCrowAttack = "shade" | "peck" | "throw" | "gale" | "flock" | "hunt";

/** One phase of the Fog Crow. */
export type FogCrowPhase = {
  /** The phase starts when her hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Her attacks, in this order, again and again. No attack comes two times in a row. */
  attacks: readonly FogCrowAttack[];
  /** Between two attacks she sits and watches Seven for this time. */
  pauseSeconds: number;
  /** The blows of her beak in one chain, and the time in which the mark follows Seven before the first and each next one. */
  pecks: number;
  aimSeconds: number;
  nextAimSeconds: number;
  /** The shiny things that she throws one after the other. */
  throws: number;
  /** The shades of one glide: the second one is only a feint. */
  shades: 1 | 2;
  /** The rows of feathers of a gale. */
  rows: number;
  /** The crows of the flock. */
  birds: number;
  /** The jumps of a hunt. */
  jumps: number;
};

/** A place where she sits: the middle of her body, and the direction of her head. */
export type CrowStation = { x: number; y: number; aimX: number; aimY: number };

export const FOG_CROW = {
  /** The circle of her gray back. Her head, her beak and her wings are circles of their own. */
  radius: 135,
  hitPoints: 19000,
  /** The figure is this much larger than its parts (`models/fogcrow.ts`). */
  size: 4,
  /**
   * Her head in front of the middle of her body, her neck, the tip of her beak, and the two circles of each folded wing: how
   * far in front (less than 0: behind), how far to the side, and the radius.
   */
  body: {
    head: 235,
    headRadius: 78,
    neck: 148,
    neckRadius: 74,
    beak: 345,
    beakRadius: 34,
    tip: 423,
    wing: [
      { front: 50, side: 118, radius: 78 },
      { front: -80, side: 122, radius: 82 },
    ],
    /** The circles of a spread wing. */
    spread: [
      { front: 30, side: 230, radius: 120 },
      { front: 20, side: 440, radius: 110 },
      { front: -20, side: 630, radius: 80 },
    ],
  },
  /**
   * The part of the damage that she takes: her thick feathers take the most, her head the least. While she looks at a shiny
   * thing, her neck is bare: her head and her neck take much more.
   */
  damage: { head: 1, body: 0.62, wing: 0.5, bare: 1.8, bareBody: 0.9 },
  /**
   * Her entrance: a bottle cap comes with the ground. Her shade glides over it two times (`passes`: the start and the end of
   * each one). Silence. Then she lands with a thud, picks the cap up, and sees Seven. A new try is short.
   */
  entrance: {
    capY: 6,
    passes: [
      { from: 1.2, to: 2.7, y: 90 },
      { from: 3, to: 4.3, y: -120 },
    ],
    landSeconds: 5.1,
    noticeSeconds: 1.7,
    again: { landSeconds: 0.6, noticeSeconds: 0.7 },
  },
  entrySeconds: ARRIVAL.seconds,
  roarSeconds: 1.9,
  rageSeconds: 1.9,
  /** The place of her open beak, for the rings of her cry. */
  mouthY: -330,
  /**
   * Her places besides the middle of the top edge (its height comes from the wave): the first two are at the top, the others
   * at the sides (from phase 2). She hops to a place in `hopSeconds`.
   */
  stations: [
    { x: -430, y: 410, aimX: 0.34, aimY: -0.94 },
    { x: 430, y: 410, aimX: -0.34, aimY: -0.94 },
    { x: -760, y: 190, aimX: 0.9, aimY: -0.43 },
    { x: 760, y: 190, aimX: -0.9, aimY: -0.43 },
  ] satisfies CrowStation[],
  hopSeconds: 0.5,
  /** She turns to Seven at most this fast, in radians per second, and at most this far from the direction of her place. */
  turn: { speed: 1.5, most: 0.5, aiming: 4.5 },
  /**
   * The glide of her shade: she flies up in `upSeconds`. Her shade comes in from a side and glides to Seven in
   * `glideSeconds`. It stands still for the last `lockSeconds`, then she falls in `fallSeconds`. She lands in the circle
   * `thudRadius`, and two rings of `ring` small feathers fly off. She rests for `landedSeconds`.
   */
  shade: {
    upSeconds: 0.6,
    glideSeconds: 2.1,
    lockSeconds: 0.4,
    fallSeconds: 0.24,
    thudRadius: 165,
    ring: 20,
    ringSpeed: 320,
    secondRingSpeed: 200,
    landedSeconds: 0.55,
    lowest: -190,
    side: 560,
  },
  /**
   * Her beak: the mark is fixed for the last `lockSeconds`. The blow takes `strikeSeconds` and hits in the circle `radius`.
   * From the second blow of a chain on, the mark goes `lead`
   * seconds ahead of Seven on his way. `crumbs` small feathers fly off to the sides. Her beak stays down for `holdSeconds`, and she pulls it out in
   * `backSeconds`. `rear`: her head goes back this far first.
   */
  peck: {
    lockSeconds: 0.25,
    strikeSeconds: 0.12,
    holdSeconds: 0.18,
    backSeconds: 0.24,
    radius: 96,
    lead: 0.34,
    crumbs: 14,
    crumbSpeed: 380,
    rear: 46,
    stretch: 120,
  },
  /** She picks a thing up in `pickSeconds` and throws it in `tossSeconds` (it flies off after `releaseSeconds`). */
  toss: { pickSeconds: 0.52, tossSeconds: 0.42, releaseSeconds: 0.16 },
  /**
   * The gale: she opens her wings in `spreadSeconds`, then she beats them, one beat each `beatSeconds`. Each beat lets a row
   * of feathers go, `gap` wide open at one place. The gap goes at most `shift` to a side from one row to the next. The
   * feathers fall at `speed` and sway together, `sway` to each side in `swaySeconds`. She folds her wings in `foldSeconds`.
   */
  gale: {
    spreadSeconds: 0.95,
    beatSeconds: 0.62,
    foldSeconds: 0.5,
    apart: 96,
    gap: 205,
    shift: 360,
    speed: 330,
    sway: 72,
    swaySeconds: 1.9,
    radius: 17,
  },
  /**
   * The flock: she calls for `callSeconds`. The lanes show for `warnSeconds`, then a crow races through each lane at
   * `speed`, one each `everySeconds`. A crow hits in the circle `radius`.
   */
  flock: {
    callSeconds: 1,
    warnSeconds: 0.9,
    everySeconds: 0.3,
    speed: 1450,
    radius: 76,
    length: 2300,
  },
  /** The jumps of the hunt: each one takes `jumpSeconds`, and she lands `short` before Seven. Her mark aims this long. */
  hunt: { jumpSeconds: 0.42, short: 400, aimSeconds: 0.5, lowest: 90 },
  /**
   * The lure: when Seven shot a shiny thing hard enough, she must have it. She turns to it, bares her neck for
   * `bareSeconds`, then she takes it. She rests at least `restSeconds` before the next one. `reach`: she stands this far
   * from the thing.
   */
  lure: { turnSeconds: 0.45, bareSeconds: 2.5, restSeconds: 5, reach: 372 },
  phases: {
    1: {
      from: 1,
      attacks: ["throw", "peck", "shade", "throw", "peck"],
      pauseSeconds: 0.55,
      pecks: 3,
      aimSeconds: 0.95,
      nextAimSeconds: 0.62,
      throws: 2,
      shades: 1,
      rows: 0,
      birds: 0,
      jumps: 0,
    },
    2: {
      from: 2 / 3,
      attacks: ["gale", "throw", "shade", "peck", "gale", "shade", "throw"],
      pauseSeconds: 0.4,
      pecks: 5,
      aimSeconds: 0.85,
      nextAimSeconds: 0.5,
      throws: 3,
      shades: 2,
      rows: 7,
      birds: 0,
      jumps: 0,
    },
    3: {
      from: 1 / 3,
      attacks: ["flock", "hunt", "flock", "gale", "throw", "flock", "shade", "hunt"],
      pauseSeconds: 0.3,
      pecks: 6,
      aimSeconds: 0.7,
      nextAimSeconds: 0.44,
      throws: 3,
      shades: 2,
      rows: 8,
      birds: 12,
      jumps: 5,
    },
  } satisfies Record<MiniBossPhase, FogCrowPhase>,
  /** At her death, this many clumps of pollen. */
  lootClumps: 15,
};

/**
 * A shiny thing of her treasure. It hurts only while it is fast. Each stone shoves it along the way of the stone, by `shove`
 * for each point of damage, at most at `shoveMost`. After stones of `lureAt` damage, she cannot resist it. When Seven shoots it
 * against her head, it costs her `clonk` hit points, and she must have it too. It slows down by `drag` of its speed each
 * second. It lies on the ground for `liesSeconds`, then it fades in `fadeSeconds`. At most `mostThings` lie around.
 */
export const CROW_THING = {
  radius: 34,
  hitPoints: 100_000,
  size: 4,
  hurtsFrom: 170,
  shove: 2.4,
  shoveMost: 620,
  lureAt: 330,
  clonk: 900,
  liesSeconds: 10,
  fadeSeconds: 0.6,
  mostThings: 3,
  /**
   * How each thing flies: its speed, the part of its speed that it loses in a second, its turn on a curve (radians per
   * second), its spin (radians per second at full speed), and the times it bounces off the edge.
   */
  kinds: {
    cap: { speed: 960, drag: 0.32, curve: 0, spin: 9, bounces: 3 },
    coin: { speed: 740, drag: 0.22, curve: 1.15, spin: 13, bounces: 2 },
    key: { speed: 980, drag: 0.2, curve: 2.5, spin: 17, bounces: 1 },
    mirror: { speed: 1080, drag: 0.4, curve: 0, spin: 6, bounces: 2 },
  } satisfies Record<
    CrowThingName,
    { speed: number; drag: number; curve: number; spin: number; bounces: number }
  >,
  /** The shard of the mirror bursts at the edge into this many splinters. */
  splinters: 5,
  splinterSpeed: 330,
};

/** The things that she throws, in this order, again and again. The first one is the cap of her entrance. */
export const CROW_TREASURE: readonly CrowThingName[] = ["cap", "coin", "mirror", "key"];
