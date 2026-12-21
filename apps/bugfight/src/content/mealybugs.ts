/**
 * The mealybug of the cactus house (chapter 6) and the ant that carries it. A mealybug cannot fly: by the rule "who does
 * not fly needs a carrier", a black garden ant carries it, as real ants tend mealybugs for their honeydew. The pairs fly
 * in a block, as the flying ants do: their group in a wave is an `AntGroup` (`mealybugs` in `content/waves.ts`). All
 * lengths are in field units, all times in seconds.
 */

/**
 * The mealybug ("Wolllaus"): a soft, oval, pink gray bug under a coat of white wax wool, with wax threads at its rim. It
 * hangs under its ant, its head up.
 *
 * Its idea is the coat: the wax takes the first hits, and flakes fly off with each one. Until the wax is gone, a hit
 * hurts the bug only a little. A stone with chili burns the wax off at once. Without its ant, it falls slowly to the
 * floor and is out of the fight: it gives its pollen there. Now and then, it flicks a sticky drop of honeydew at Seven
 * on a curve.
 */
export const MEALYBUG = {
  /** The radius of its body. Its block keeps room for the bug and its ant together: see `roomOf()`. */
  radius: 28,
  /** The hit points of its body under the wax: for chapter 6, with the end gear of chapter 5. */
  hitPoints: 380,
  /**
   * The wax coat: it takes this much damage before it is gone. Until then, a hit takes this damage from the wax, and
   * `through` of it from the body.
   */
  wax: 300,
  through: 0.2,
  /**
   * The honeydew: in each `everySeconds`, one bug in its place flicks a drop (the first after `firstSeconds`). It warns
   * for `warnSeconds`: it lifts its back end, and a pink drop swells there. The drop flies at `speed` on a curve to the
   * place of Seven: it leaves `bend` radians to one side of the straight line and comes back to it there.
   */
  honeydew: {
    firstSeconds: 1.6,
    everySeconds: 0.95,
    /** With few bugs left, the drops come this many times as often. */
    fewFaster: 1.6,
    fewBugs: 3,
    warnSeconds: 0.6,
    speed: 360,
    radius: 10,
    bend: 0.7,
    /** Only a bug this far over Seven flicks: a drop from beside him gives him no time. */
    over: 220,
  },
  /** Without its ant, it falls for this time. It gets smaller and paler, and sinks this far. */
  fall: { seconds: 1.5, sink: 70 },
};

/**
 * The black garden ant ("Schwarze Wegameise", Lasius niger): small, dark brown and black, with gray legs. It carries a
 * mealybug in its legs, its body over the head of the bug. The bug is in front of it: from below, the stones hit the
 * wool first. A piercing stone or a splinter flies on to the ant, and so does a stone past the edge of the wool, where
 * the wings of the ant are. Without its bug, it is angry: it dives at Seven, comes back from the top edge, and then spits
 * as a flying ant.
 */
export const HERDER = {
  radius: 15,
  /** For chapter 6, with the end gear of chapter 5. */
  hitPoints: 420,
  /** Its middle is this far over the middle of its bug. */
  above: 26,
  /** Its wings stick out at both sides, over the wool: a weapon finds them there. */
  wings: { x: 32, y: 6, radius: 10 },
  /** Its rage when it loses its bug, and its dive at Seven. */
  rageSeconds: 0.5,
  diveSpeed: 640,
  /** The way from the top edge back to its place. */
  returnSeconds: 1.5,
  /** Without its bug, it spits one time in this time on average, and dives one time in `diveEverySeconds`. */
  spitEverySeconds: 7,
  diveEverySeconds: 14,
};
