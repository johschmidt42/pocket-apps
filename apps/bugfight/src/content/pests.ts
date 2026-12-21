/**
 * Three pests of the greenhouse (chapter 6): the fungus gnat, the whitefly and the froghopper. All lengths are in field
 * units, all times in seconds, all speeds in field units per second. The hit points are for the gear of Seven at the start
 * of chapter 6 (the end gear of chapter 5): the chapter needs no more factor for them.
 */

/** The fungus gnats of a wave: how many, and the height of the highest row of their places at the top of the field. */
export type FungusGnatGroup = { count: number; top: number };

/** The whiteflies of a wave: how many (in clouds of `WHITEFLY.cloud.most`), and the highest place of a cloud. */
export type WhiteflyGroup = { count: number; top: number };

/** The froghoppers of a wave: how many, and the highest place where they sit. */
export type FroghopperGroup = { count: number; top: number };

/**
 * The fungus gnat ("Trauermücke", Bradysia): a small, dark, thin gnat with long legs and smoky wings. Its larvae live in
 * the wet soil of the pots, and the adults dance in columns over the soil. In the game, it is the only enemy that comes
 * from below: a column rises out of the soil at the bottom edge, past Seven, and turns at the top. From there, the gnats
 * dive at Seven and go back into the soil. Each one that dives comes up again in a later column.
 */
export const FUNGUS_GNAT = {
  radius: 15,
  /** Two stones of one shot at the fire power 6 kill it. */
  hitPoints: 46,
  /**
   * The columns: the first one comes after `firstSeconds`, then the next one after `everySeconds`, with up to `size`
   * gnats out of the soil. Crumbs of soil jump at the bottom edge for `warnSeconds` (the warning), then the gnats rise one
   * after the other, `gapSeconds` apart. A column comes out at most `aside` to the side of Seven, and never nearer than
   * `edge` to the side of the field.
   */
  column: {
    firstSeconds: 0.5,
    everySeconds: 1.7,
    size: 5,
    warnSeconds: 0.95,
    gapSeconds: 0.15,
    aside: 170,
    edge: 120,
    /** The gnats come out of the soil this far under the bottom edge. */
    under: 40,
    /** A new crumb of soil jumps this often in the warning. */
    crumbSeconds: 0.12,
  },
  /** The rise: its speed, and the dance of the column from side to side (`sway` to each side, `swaysPerSecond`). */
  rise: { speed: 380, sway: 36, swaysPerSecond: 2.4 },
  /** At the top, it flies in a curve to its place in this time. The places are `spacing` apart, in rows `rowGap` apart. */
  turnSeconds: 0.7,
  spacing: 92,
  rowGap: 58,
  rows: 3,
  /** At its place, it dances: this far to each side and up and down. */
  dance: { x: 22, y: 14, perSecond: 1.3 },
  /**
   * The dive: each `everySeconds`, one gnat at its place quivers for `warnSeconds`, then it dives at Seven with `speed` in a
   * straight line and goes on into the soil. With `fewFrom` or fewer gnats, the dives come each `fewSeconds`.
   */
  dive: {
    firstSeconds: 2.2,
    everySeconds: 1.25,
    warnSeconds: 0.45,
    speed: 640,
    fewFrom: 4,
    fewSeconds: 0.8,
  },
  /** Its weak spit: each `everySeconds`, one gnat at its place spits a small, slow drop at Seven. */
  spit: { firstSeconds: 1.6, everySeconds: 1.9, speed: 250, radius: 7 },
};

/**
 * The whitefly ("Weiße Fliege", Trialeurodes vaporariorum): a tiny moth-like bug, 1.5 mm long, with four white wings that are
 * covered with a powder of wax. It sucks the sap of the leaves and drops sticky honeydew. When something touches the plant, the
 * whole cloud flies up at once and settles again. In the game, a stone that goes into the cloud kills one, and the cloud breaks
 * into two smaller clouds that flee to the sides. Later they join again. Each cloud drops honeydew: more clouds, more drops.
 */
export const WHITEFLY = {
  radius: 12,
  /** A stone kills it always (`kills` of the damage). A burst and a fire hurt it with these hit points. */
  hitPoints: 24,
  /**
   * A cloud: at most `most` flies. The flies sit in a disc of `spread` units times the root of their number around its
   * middle, and they turn slowly around it. A fly follows its place with `follow` (part of the way in a second).
   */
  cloud: { most: 12, spread: 21, turnsPerSecond: 0.07, follow: 5, flutter: 9 },
  /** The way in: the clouds drift down from the top edge, this far apart in time. */
  entryGapSeconds: 1.1,
  /** It drifts to a new goal each `goalSeconds` with this speed. The goals are `area.x` to the sides and `area.down` under the top. */
  drift: { speed: 120, goalSeconds: 2.6, area: { x: 620, down: 240 } },
  /**
   * The split: a cloud with at least `least` flies after a hit breaks into two clouds. They flee to the sides with
   * `speed` for `seconds`. After `rejoinSeconds`, two clouds with at most `most` flies together fly to each other and
   * join (with `joinSpeed`).
   */
  split: { least: 3, speed: 520, seconds: 0.85, rejoinSeconds: 4.2, joinSpeed: 240 },
  /** The honeydew: each cloud drops one drop each `everySeconds`, straight down with `speed`. Pink: it is an enemy shot. */
  honeydew: { firstSeconds: 1.5, everySeconds: 1.45, speed: 175, radius: 9 },
  /**
   * The sink: each `everySeconds`, the largest cloud over Seven gathers tight for `gatherSeconds` (the warning), then it sinks
   * onto his place in `sinkSeconds`, stays there for `holdSeconds`, and rises back in `riseSeconds`. Its flies hurt.
   */
  sink: {
    firstSeconds: 4.5,
    everySeconds: 5.5,
    gatherSeconds: 0.6,
    sinkSeconds: 1.1,
    holdSeconds: 0.45,
    riseSeconds: 1.1,
    tight: 0.55,
    lowest: -360,
  },
};

/**
 * The froghopper ("Schaumzikade", Philaenus spumarius): a stout bug with a wide head, brown and cream. For its size, it is
 * the best jumper of all insects: it leaps 70 cm high, with a force of 400 times its weight. Its nymphs live in a ball of
 * foam ("cuckoo spit") that they blow from their sap. In the game, it sits still, crouches and leaps in a fast, flat arc to a
 * new place. At its old place, it leaves a ball of foam that stops the stones for some seconds.
 */
export const FROGHOPPER = {
  radius: 25,
  hitPoints: 380,
  entryGapSeconds: 0.55,
  /** It sits for this time (from, to), then it crouches for `crouchSeconds` (the warning) and leaps. */
  sitSeconds: [1.5, 2.5],
  crouchSeconds: 0.5,
  /**
   * The leap: a fast, flat arc with `speed`, at least `leastSeconds` and at most `mostSeconds` long. At the top of the arc, it
   * is `high` larger: it is near the camera. High in the arc (over `over` of its height), it is over Seven: its body does not
   * hurt. The landing takes `landSeconds`. A new place is at least `least` and at most `most` away, inside the area of the
   * kind: `area.x` to the sides and `area.down` under `top` (but not under `area.lowest`: only a pounce comes down to Seven),
   * and at least `apart` from the others.
   */
  leap: {
    speed: 1150,
    leastSeconds: 0.36,
    mostSeconds: 0.68,
    high: 0.55,
    over: 0.45,
    landSeconds: 0.22,
    least: 260,
    most: 620,
    area: { x: 660, down: 330, lowest: -20 },
    apart: 170,
  },
  /**
   * The pounce: each `everySeconds`, the next froghopper that crouches leaps at the place of Seven (but not lower than
   * `lowest`). The mark of its landing shows while it crouches.
   */
  pounce: { firstSeconds: 3.4, everySeconds: 3.2, lowest: -330 },
  /**
   * The spit: with this chance, it spits one blob of foam at Seven while it sits. Pink: it is an enemy shot. With more than
   * `shareFrom` froghoppers, they share the chance: a large group does not spit more often than `shareFrom` of them.
   */
  spit: { chance: 0.45, shareFrom: 6, at: 0.45, speed: 330, radius: 10 },
  /** The ball of foam at its old place: it stops each stone in `radius` for `seconds`, then it bursts. */
  foam: { radius: 42, seconds: 4, growSeconds: 0.25 },
};
