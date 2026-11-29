/** The kinds of enemies. */
export type EnemyKindName = "ant" | "mosquito" | "caterpillar";

/** What all kinds of enemies have. All lengths are in field units. */
export type EnemyBody = {
  /** The radius of its hit area. */
  radius: number;
  hitPoints: number;
};

/** The flying ant. It spits drops of formic acid. All times are in seconds. */
export const ANT = {
  radius: 20,
  hitPoints: 8,
  spit: {
    /** One enemy in the formation spits one time in this time, on average. */
    everySeconds: 30,
    /** The length of the spit, and the moment in it at which the drop leaves. They must fit the motion "spit" of the figure. */
    seconds: 0.6,
    leaveSeconds: 0.4,
    /** The speed and the radius of the drop. The drop falls straight down. */
    speed: 300,
    radius: 8,
  },
};

/**
 * The mosquito. It attacks with its sting: a squad of mosquitoes aims at Seven, blinks, and then
 * flies straight at the place where Seven was. All lengths are in field units, all times in seconds.
 */
export const MOSQUITO = {
  radius: 16,
  /** Two cherry stones kill it (one from level 3). In the gas, it lives about 1.8 seconds. */
  hitPoints: 12,
  /**
   * The places of the mosquitoes in a squad, relative to the top center of the squad, in units of
   * `spacingX` and `spacingY`: two rows of two. A squad has one mosquito for each place. They attack together.
   */
  slots: [
    { x: -0.5, y: 0 },
    { x: 0.5, y: 0 },
    { x: -0.5, y: -1 },
    { x: 0.5, y: -1 },
  ],
  /** The distance between two mosquitoes of a squad, to the side and up. */
  spacingX: 80,
  spacingY: 55,
  /** The first attack comes after this time. Then one squad attacks in each `attackEverySeconds`. */
  firstAttackSeconds: 2.5,
  attackEverySeconds: 2.5,
  /** The mosquito turns to Seven and follows him with its sting. */
  aimSeconds: 0.9,
  /** The mosquito blinks. Its direction does not change any more: the player can get out of the way. */
  warnSeconds: 0.5,
  /** The speed of the attack. */
  diveSpeed: 1150,
  /** The way from the top edge to its place, at the start and after an attack. */
  entrySeconds: 1.4,
  /** The squads come in one after the other, with this time between two squads. */
  entryGapSeconds: 0.5,
  /** Each mosquito floats a little around its place. */
  floatX: 40,
  floatY: 12,
  /** While it floats, its sting points down and swings this far to each side (radians). */
  swayAngle: 0.3,
};

/**
 * The caterpillar on a silk thread: a young caterpillar that the wind carries ("ballooning", as the young
 * caterpillars of the gypsy moth do). It is a living bomb. It drifts down, and near Seven or low in the field
 * it swells, blinks and bursts. A hit makes it burst at once. Its burst hurts Seven and the other enemies
 * near it. All lengths are in field units, all times in seconds.
 */
export const CATERPILLAR = {
  radius: 18,
  /** Each hit makes it burst. */
  hitPoints: 1,
  /** The first caterpillar comes after this time, then one in each `everySeconds`. */
  firstSeconds: 2,
  everySeconds: 1.6,
  /** It drifts down at this speed and swings on its thread to the sides. */
  fallSpeed: 75,
  swayDistance: 70,
  swaySeconds: 3.2,
  /** It starts to swell when Seven is this near, or when it is this far over the bottom edge. */
  triggerDistance: 230,
  triggerHeight: 260,
  /** It swells and blinks for this time, then it bursts. */
  fuseSeconds: 1,
  /** A caterpillar in a burst bursts too, after this short time: a chain. */
  chainSeconds: 0.15,
  /** The burst hurts all in this radius. Each enemy in it takes this damage: enough for an ant and a mosquito. */
  blastRadius: 130,
  blastDamage: 12,
  /** The burst costs Seven this number of spots: twice a normal hit. */
  blastSpots: 2,
};

const BODIES: Record<EnemyKindName, EnemyBody> = {
  ant: ANT,
  mosquito: MOSQUITO,
  caterpillar: CATERPILLAR,
};

/** The size and the hit points of a kind of enemy. */
export function bodyOf(kind: EnemyKindName): EnemyBody {
  return BODIES[kind];
}
