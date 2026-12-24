/**
 * Two guests of the autumn garden (chapter 9): the ivy bee and the crane fly. All lengths are in field units, all times in
 * seconds, all speeds in field units per second. The hit points are for the gear of Seven at the end of chapter 7.
 */

/** The ivy bees of a wave: how many. They hang in balls of at most `IVY_BEE.ball.most`, each ball around one female. */
export type IvyBeeGroup = { count: number };

/** The crane flies of a wave: how many, and the height of the middle of their highest dance. */
export type CraneFlyGroup = { count: number; top: number };

/**
 * The ivy bee ("Efeubiene", Colletes hederae): a furry bee of autumn, with ochre and dark bands. It flies only while the ivy
 * is in flower. Many males hang on to one female: a mating ball that rolls over the ground. In the game, the ball crosses the
 * field and bounces off its edges. Hits peel bees off it. They turn, shoot and come back: the ball grows again. The coat of
 * bees protects the female in the middle. When she is dead, the ball bursts.
 */
export const IVY_BEE = {
  radius: 17,
  hitPoints: 62,
  /** The female in the middle. */
  core: { hitPoints: 620 },
  /**
   * The ball: its radius is `least` and `perRoot` times the root of the number of its bees. It rolls at `speed`, and faster
   * with fewer bees (`lightSpeed`). It bounces off the edges of the field, this far from them (`edge`).
   */
  ball: {
    most: 24,
    least: 27,
    perRoot: 10.6,
    speed: 290,
    lightSpeed: 440,
    edge: 12,
    entrySpeed: 400,
    entryGapSeconds: 1.1,
    /** The angle of its first way: this far from straight down (radians). */
    slant: 0.72,
  },
  /**
   * The coat: with all its bees, a hit does only `thick` of its damage to the female, without bees all of it. Each
   * `peelDamage` of damage peels `peel` bees off. A stone pushes the ball up a little.
   */
  coat: { thick: 0.3, peelDamage: 85, peel: 2, push: 5, most: 420 },
  /** Each hit of an edge shakes `drops` pink drops off the ball, in a fan of `spread` radians into the field. */
  shake: { drops: 11, spread: 2.7, speed: 300, radius: 10 },
  /** Without a hit, bees also leave by themselves: `bees` at a time, each `everySeconds`. */
  sortie: { firstSeconds: 1.8, everySeconds: 1.9, bees: 5 },
  /**
   * The way of a bee that left: it is thrown out for `outSeconds`, it turns to Seven and hovers (the warning), it shoots two times
   * (the second one after `secondSeconds`), and it flies back to its ball after `staySeconds`.
   */
  bee: {
    outSpeed: [430, 620],
    outSeconds: 0.55,
    turnSeconds: 0.45,
    secondSeconds: 0.24,
    staySeconds: 1.1,
    backSpeed: 280,
    shotSpeed: 470,
    shotRadius: 10,
  },
  /**
   * The burst: all bees fly out in a ring at `speed`, and every second one leaves a drop. A bee without a ball hunts: it circles
   * at `circle` around its own place, and shoots each `shootSeconds`. When another ball is there, it joins that one.
   */
  burst: { speed: 540, dropSpeed: 260 },
  loose: { speed: 210, circle: 62, perSecond: 0.42, shootSeconds: [0.8, 1.9] },
};

/** The number of the legs of a crane fly. */
export const CRANE_FLY_LEGS = 6;

/**
 * The crane fly ("Schnake", Tipulidae): a thin body with six very long legs. It cannot bite or sting. When something holds it
 * by a leg, it throws the leg off and flies on: the leg twitches for a while. In the game, a hit first takes a leg. The leg
 * falls to the floor, twitches, kicks out drops and hurts at a touch. Without its legs, the fly is light and fast. A stone
 * that finds the way to its body kills it at once.
 */
export const CRANE_FLY = {
  radius: 17,
  hitPoints: 215,
  entryGapSeconds: 0.55,
  entrySeconds: 1.3,
  /** A leg reaches this far from the body, in the direction of `angles` (radians, 0 is its head, to the right side). */
  leg: { reach: 88, angles: [0.62, 1.5, 2.42], hitRadius: 17, grace: 0.36 },
  /**
   * The dance: up and down around its place (`rise`), to the side (`sway`), with a tumble on top. The whole dance sinks
   * through the field (`sink`) and comes in from the top again. Each lost leg makes it `faster`. The dance
   * glides over Seven at the speed `drawn`: no fly dances alone in a corner.
   */
  dance: { rise: 105, sway: 150, perSecond: 0.36, sink: 46, faster: 0.17, bottom: -190, drawn: 34 },
  /** A lost leg throws the fly this far away from the hit. It takes the time `leg.grace`: then no stone finds a leg. */
  hop: 92,
  /** In turns, a fly spreads its legs (the warning), then each foot throws a drop: fewer legs, fewer drops. */
  shake: {
    firstSeconds: 1.8,
    everySeconds: 0.5,
    warnSeconds: 0.5,
    speed: 265,
    radius: 9,
  },
  /** Without a leg, it darts at Seven: `speed`, with a turn of at most `turn` radians in a second. */
  bare: { speed: 540, turn: 3, seconds: 3.4 },
  /**
   * A leg that fell: it turns while it falls for `fallSeconds`, then it lies on the floor and drifts down with it. It kicks each
   * `kickSeconds`: `drops` drops from its foot. `half`: half its length.
   */
  shed: {
    fallSeconds: 0.7,
    fall: 230,
    drift: 92,
    lifeSeconds: 7,
    fadeSeconds: 0.7,
    kickSeconds: 1.05,
    warnSeconds: 0.4,
    drops: 4,
    dropSpeed: 235,
    dropRadius: 7,
    half: 46,
    width: 9,
    most: 26,
  },
};
