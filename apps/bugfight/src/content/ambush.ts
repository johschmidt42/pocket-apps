/**
 * The two hunters of chapter 4 that come from under the water: the diving beetle, a shade that must breathe, and the water
 * scorpion, a dead leaf that is alive. All lengths are in field units, all times in seconds. See `sim/divingbeetles.ts`,
 * `sim/waterscorpions.ts` and `sim/drift-leaves.ts`.
 */

/** The diving beetles of a wave. */
export type DivingbeetleGroup = { count: number };

/**
 * The water scorpions of a wave, and the dead leaves around them. `flow`: the speed of the water down the field (a pond
 * about 80, a fast brook up to 150). `leaves`: a new leaf comes in each this many seconds.
 */
export type WaterscorpionGroup = { count: number; flow: number; leafEvery: number };

/**
 * The diving beetle ("Gelbrandkäfer", Dytiscus marginalis): it carries its air under its wing covers, as a diver carries
 * his bottle, and must come up with its tail first to fill it again.
 *
 * Its idea: it hunts as a shade under Seven, and it must breathe. Under the water, no shot reaches it. Bubbles and a ring
 * show the place where it shoots up. After some attacks, it hangs at the surface and breathes: then each hit counts double.
 */
export const DIVING_BEETLE = {
  radius: 35,
  hitPoints: 340,
  /** They fly in one after the other from over the top edge and drop into the water with a splash. */
  entryGapSeconds: 0.75,
  entrySeconds: 1,
  /** The size of its figure at the start of its way in: it is near to the camera. */
  entrySize: 1.75,
  /** From the surface into the depth, and back. */
  diveSeconds: 0.3,
  /**
   * The hunt: the shade swims around the place of Seven in this distance, with this speed at most. It turns `turnSpeed`
   * radians in a second. It rows with its hind legs: one stroke in each `strokeSeconds`.
   */
  circle: 150,
  circleSeconds: 5.5,
  huntSpeed: 380,
  turnSpeed: 4.6,
  strokeSeconds: 0.62,
  /** The first attack comes after this time, then one each `attackEverySeconds`, with at most `mostAttacking` at a time. */
  firstAttackSeconds: 1.1,
  attackEverySeconds: 1.5,
  mostAttacking: 2,
  /** When no beetle was in reach for this time, the next one comes up at once. */
  mostHiddenSeconds: 1.3,
  /** The warning: bubbles rise for this time. In the last `lockSeconds`, the place stays: Seven can get out of it. */
  bubbleSeconds: 1,
  lockSeconds: 0.5,
  bubbleSpeed: 520,
  /**
   * The leap out of the water: this long, this far up the field and to the side, but not over the height `highest`. At its
   * top, the figure is this much larger. Its ring of drops starts at the place of the bubbles.
   */
  leapSeconds: 0.85,
  leapWay: 235,
  leapAside: 130,
  highest: 330,
  leapSize: 0.4,
  ring: { drops: 8, speed: 235, radius: 8 },
  /** After the leap, it swims on the surface for this time, with its hard back up: the cover lets only this part through. */
  swimSeconds: 1,
  swimSpeed: 95,
  cover: 0.35,
  /** After this many leaps, it has no air left. */
  leaps: 2,
  /** It sinks for this time, comes up tail first, and hangs at the surface with its silver bubble. */
  sinkSeconds: 0.45,
  riseSeconds: 0.55,
  breathSeconds: 2.5,
  /** A hit shows on its figure for this time. */
  hurtSeconds: 0.2,
  /** Each hit counts this many times while it breathes. */
  soft: 2,
  /** It breathes over Seven in this distance, in this band of the field. */
  breathOver: 250,
  breathLowest: 40,
  breathHighest: 300,
};

/**
 * The water scorpion ("Wasserskorpion", Nepa cinerea): no scorpion but a bug. It lies in wait as a dead leaf and breathes
 * through a tube at its tail, as a diver through a snorkel. Its front legs shut as pocket knives.
 *
 * Its idea: which of the leaves is alive? A hit on a sleeping one hurts it much more. One that sleeps strikes when Seven
 * comes near. An awake one swims in jerks and strikes again and again.
 */
export const WATER_SCORPION = {
  radius: 29,
  hitPoints: 290,
  /** The first hit on a sleeping one takes this much more. */
  surprise: 130,
  /** They drift in one after the other, in lanes over this part of the width of the field. */
  entryGapSeconds: 1.15,
  width: 0.8,
  /** A stone that passes in this distance makes a sleeping one twitch for this time. */
  twitch: { distance: 85, seconds: 0.35 },
  /** A sleeping one strikes when Seven is this near. */
  senseDistance: 165,
  /**
   * The strike: it lifts its front legs and its eyes light up (`raiseSeconds`, the warning). In the last `lockSeconds`, its
   * direction stays. Then its legs shoot out in a cone, `reach` long and `halfAngle` to each side (radians), and it folds
   * them again.
   */
  raiseSeconds: 0.55,
  lockSeconds: 0.14,
  strikeSeconds: 0.2,
  foldSeconds: 0.6,
  reach: 160,
  halfAngle: 0.42,
  /** Awake, it swims in jerks to a place beside and over Seven, and strikes when it can reach him. */
  jerkSeconds: 0.5,
  jerkSpeed: 560,
  drag: 3.4,
  beside: 85,
  over: 105,
  strikeFrom: 150,
  restSeconds: 0.85,
  /** Two of them never strike within this time. */
  strikeGapSeconds: 0.45,
};

/** The kinds of the dead leaves on the water, in the order of their pictures (`render/drift-leaf-painter.ts`). */
export const DRIFT_LEAVES = ["alder", "willow", "oak", "rotten-alder", "rotten-oak"] as const;

/** The dead leaves that drift over the field with the water scorpions. They harm nobody and hold no wave. */
export const DRIFT_LEAF = {
  radius: 34,
  /** A shot leaf takes one stone, turns and goes down in this time. */
  sinkSeconds: 0.75,
  /** Each leaf with this number hides a grain of pollen. */
  pollenEach: 6,
  /** The leaves sway to the sides this far, in this time. */
  sway: 34,
  swaySeconds: 6.5,
  /** At the end, all leaves go down, one after the other, in about this time. */
  clearSeconds: 0.9,
  most: 26,
};
