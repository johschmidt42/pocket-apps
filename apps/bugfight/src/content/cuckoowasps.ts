/** The cuckoo wasps of a wave. */
export type CuckooWaspGroup = {
  count: number;
  /** The middle of the height in which they fly their curves. */
  top: number;
};

/**
 * The cuckoo wasp ("Goldwespe"), a jewel wasp: a blue green front and a ruby red back part, all of shining metal. A real
 * one lays its eggs into the nests of other wasps and bees. When they attack it, it rolls itself into a ball, and no
 * sting gets through its armor.
 *
 * Its idea: a hit rolls it up into a ball of armor. Each stone pushes the ball, and the ball bounces off the edges of
 * the field and off the other enemies, as on a billiard table: it hurts them, and it knocks a flying cuckoo wasp dizzy
 * at once. Then the ball opens: the wasp lies on its back, dizzy, and a hit on its soft belly counts double. All lengths
 * are in field units, all times in seconds.
 */
export const CUCKOO_WASP = {
  radius: 25,
  hitPoints: 64,
  /** They come in one after the other, in a spiral from the top. */
  entryGapSeconds: 0.45,
  entrySeconds: 1.3,
  /**
   * The flight: each one follows a point that runs on its own long curve, this far to the sides and up and down, in
   * this time.
   */
  curveX: 560,
  curveY: 110,
  curveSeconds: 7,
  flySpeed: 400,
  turnSpeed: 5,
  /** The first fan comes after this time. Then one of them aims in each `attackEverySeconds`. */
  firstAttackSeconds: 2.6,
  attackEverySeconds: 1.5,
  restSeconds: 1,
  /** The warning: it brakes, turns to Seven and shines. In the last `lockSeconds`, its direction stays. */
  aimSeconds: 0.6,
  lockSeconds: 0.15,
  /** The fan of shining splinters: this many, this far apart (radians). */
  shards: 3,
  shardAngle: 0.26,
  shardSpeed: 340,
  shardRadius: 9,
  /** The ball. It opens after this time. Each bump (an edge, another enemy) makes the time shorter. */
  ballRadius: 23,
  ballSeconds: 1.5,
  bumpSeconds: 0.25,
  /** The ball rolls off with this speed from the hit that made it. Each hit adds speed for each point of its damage. */
  startSpeed: 430,
  pushPerDamage: 32,
  mostPush: 320,
  mostSpeed: 680,
  leastSpeed: 260,
  /** An edge of the field gives this part of the speed back. */
  bounce: 0.92,
  /** The damage of a ball to another enemy, and to a flying cuckoo wasp (it also gets dizzy at once). */
  ballDamage: 45,
  cousinDamage: 24,
  /** The same ball hits the same enemy again only after this time. */
  againSeconds: 0.4,
  /**
   * Dizzy: it floats on its back and shows its soft belly. Each hit counts this many times. It floats up with `riseSpeed`
   * until it is over the height `riseTo`: Seven shoots up, so it must not stay under him.
   */
  dizzySeconds: 2.1,
  soft: 2,
  riseSpeed: 150,
  riseTo: 40,
  /** In the last part of the time, it shakes itself: soon it flies again. */
  shakeSeconds: 0.4,
  /** It flies up to its curve again. At the start, its body does not hurt Seven. */
  harmlessSeconds: 0.5,
};
