/**
 * Two kinds of the cellar (chapter 5): the meal moths love the light, the silverfish hate it. Both read the lamps of the
 * place (`sim/lamps.ts`). All lengths are in field units, all times in seconds.
 */

/** The meal moths of a wave: `count` moths in all. They share themselves into small flocks (`MEAL_MOTH.inFlock`). */
export type MealmothGroup = { count: number; top: number };

/** The silverfish of a wave: `count` in all. They share themselves into shoals (`SILVERFISH.inShoal`). */
export type SilverfishGroup = { count: number };

/**
 * The meal moth ("Dörrobstmotte"): small, plump and furry, wings in silver gray and copper. A moth keeps a lamp at a fixed
 * angle to fly straight, as it does with the moon: thus it spirals into the lamp. The one idea: the lamp is bait. A flare
 * draws all moths around it into its light, close together and dazzled.
 */
export const MEAL_MOTH = {
  radius: 16,
  /** A weapon finds it a little farther out: its wings are wide. */
  targetRadius: 21,
  /** One shot of the fire power 6 from a double or a long barrel. */
  hitPoints: 42,
  /** One flock for about this many moths. At most `atLamp` flocks circle one calm lamp, if there are enough lamps. */
  inFlock: 5,
  atLamp: 2,
  entryGapSeconds: 0.16,
  /** The flocks come one after the other. */
  flockGapSeconds: 0.35,
  /** Its speed around a calm lamp, on its way to a far one, and in the light of a flare. */
  speed: 190,
  farSpeed: 400,
  luredSpeed: 520,
  /** A moth steers to its ring: at this distance from it, it flies as straight at the light as it can (`steepest`). */
  steer: 90,
  steepest: 0.88,
  /** The rings around a calm lamp: each moth has its own one, and it breathes. */
  ring: { least: 72, most: 165, breath: 34 },
  /** The zigzag of its flutter: how far, to both sides. */
  flutter: 15,
  /** Moths circle a lamp only over this height: lower, they choose the next one. */
  lowestLamp: 10,
  /**
   * A flare: each moth in `reach` turns to it and spirals into a tight ball (`ball`: the radius of its core and of its
   * rim). When the light is over, a moth is dizzy for a moment, and no flare draws it for `fullSeconds`.
   */
  flare: { reach: 440, ball: { least: 18, most: 66 }, dizzySeconds: 0.9, fullSeconds: 4 },
  /**
   * The attack: a flock winds up tight around its calm lamp and gathers dust (the warning). Then its moths fly one after
   * the other on a winding line through the place of Seven.
   */
  firstAttackSeconds: 2.6,
  attackEverySeconds: 2.1,
  /** With few moths left, the attacks come faster, and the moths stay in one flock. */
  last: 6,
  gather: { seconds: 0.95, lockSeconds: 0.2, radius: 48, speed: 420 },
  line: { gapSeconds: 0.13, speed: 470, wave: 46, waveLength: 330, joinSeconds: 0.25 },
  /**
   * The dust behind a line: a puff each `every` units. It hurts between `harmFrom` and `harmTo`, and shows it with a pink
   * rim. Then it fades and does no harm.
   */
  dust: { every: 25, radius: 27, harmFrom: 0.16, harmTo: 1.35, seconds: 2.1 },
  /**
   * A place without lamps: the first moth of a flock has the moon in its eyes, and the others circle it. A hit on it makes
   * its light flare up. It is tougher: it takes only this part of the damage. It wanders on a wide figure of eight.
   */
  moon: {
    seconds: 2.6,
    restSeconds: 4,
    reach: 330,
    damage: 0.45,
    way: { x: 430, y: 60, turn: 0.5 },
  },
};

/**
 * The silverfish ("Silberfischchen"): a flat drop of liquid silver, older than the dinosaurs. It flees from the light into
 * the next crack. The one idea: it swims in the joints of the floor. A shoal runs along the lines of a net, one fish behind
 * the other, and turns only at the crossings. Seven stands between two lines, and shoots along a line.
 */
export const SILVERFISH = {
  radius: 17,
  hitPoints: 280,
  /** One shoal for about this many silverfish. */
  inShoal: 3.4,
  /** The net of the joints: the distance of its columns and of its rows. The outer columns are at `columns` times it. */
  cell: { x: 160, y: 150 },
  columns: 4,
  /** A shoal turns at a crossing on a round corner with this radius. */
  corner: 36,
  /** The distance between two fish of a shoal, on their way. */
  gap: 82,
  /** Its speed on its way, on the run from a light, and in its rush. A shoal of dull fish is slower by `dull`. */
  speed: 300,
  fleeSpeed: 620,
  rushSpeed: 860,
  dull: 0.3,
  /** Below this part of its life, a fish has lost its silver scales. */
  dullFrom: 0.62,
  /**
   * The hunt: a shoal runs through the upper rows to a column near Seven. There, it stops, and its lane glitters (the
   * warning). Then it rushes down the lane. Or it comes back through the row of Seven, from the farther side.
   */
  firstRushSeconds: 1.9,
  rushEverySeconds: 0.95,
  /** A shoal roams for at least this time before its rush. */
  roamSeconds: [0.9, 2],
  columnWarnSeconds: 0.62,
  rowWarnSeconds: 0.85,
  /** It roams at least this far over Seven, so that his stones reach it. */
  over: 130,
  /** It stays out of the field for this time (from, to). */
  hiddenSeconds: [0.35, 0.9],
  /** In more light than this, it flees. At a crossing, a light place costs it as much as this way. */
  fear: 0.42,
  lightWay: 900,
};
