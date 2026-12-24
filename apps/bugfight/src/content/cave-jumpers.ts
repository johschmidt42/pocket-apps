/**
 * Three guests of the cave (chapter 8): the springtail, the cave cricket and the trapdoor spider. All lengths are in field
 * units, all times in seconds, all speeds in field units per second. The hit points are for the gear of Seven at the start
 * of chapter 8 (the end gear of chapter 7): the chapter needs no more factor for them.
 */

/** The springtails of a wave: how many. They walk in crowds of at most `SPRINGTAIL.crowd.most`. */
export type SpringtailGroup = { count: number };

/** The cave crickets of a wave: how many, and the height of the highest place on a wall. */
export type CaveCricketGroup = { count: number; top: number };

/** The trapdoor spiders of a wave: how many, and the height of the highest lid. */
export type TrapdoorGroup = { count: number; top: number };

/**
 * The springtail ("Springschwanz", Collembola): a tiny, round, colorful animal with a fork under its tail. The fork is
 * under tension: when something scares it, the fork snaps down and throws it through the air, over and over. In the game, a
 * crowd is a bowl of popcorn: one flip scares the next ones. The player can start the chain with a hit: then the springtails
 * hurt each other and all other enemies that they bump into.
 */
export const SPRINGTAIL = {
  radius: 15,
  hitPoints: 30,
  entryGapSeconds: 0.05,
  /** A crowd: at most `most` springtails, `spread` around its middle. It strolls through this area, from goal to goal. */
  crowd: {
    most: 26,
    spread: 205,
    speed: 62,
    area: { x: 520, top: 285, bottom: 70 },
    goalSeconds: 4.2,
    enterSpeed: 330,
  },
  /** On its feet: it walks after its place in the crowd, and runs back to it after a flip. */
  walk: { speed: 230, dance: 13, perSecond: 0.5 },
  /**
   * The flip: it crouches (the warning), then it flies in a straight line with a spin. A hop goes over the floor for
   * `hopSeconds`, each next one `shorter`. Over `over` of its height, it is over Seven: its body does not hurt.
   */
  flip: {
    crouchSeconds: 0.42,
    hopSeconds: 0.66,
    shorter: 0.8,
    hops: 2,
    speed: [430, 720],
    aside: 0.95,
    over: 0.6,
  },
  /**
   * The chain: a flip scares the ones that are less than `radius` away. Each one follows after a time between `fuse` from
   * and to. A chain of their own goes `own` steps far, a chain that a hit started goes `wild` steps.
   */
  chain: { radius: 92, fuse: [0.09, 0.24], own: 2, wild: 5 },
  /** Two in the air that touch bounce off each other. In a chain of the player, each bump costs the hit points of `damage`. */
  bump: { reach: 34, damage: 16, others: 60 },
  /** A landing: `drops` pink drops all around. With more than `most` shots in the field, it throws none. */
  scatter: { drops: 2, wildDrops: 1, speed: [165, 250], radius: 7, most: 84 },
  /** After its last hop, it lies on its back and kicks. Then nothing scares it for `restSeconds`. */
  dizzySeconds: 0.9,
  restSeconds: 1.3,
  /**
   * The attack: each `everySeconds`, the one nearest to Seven flips at him and starts a chain. With at most `fewFrom` left,
   * they flip each `fewSeconds`.
   */
  attack: { firstSeconds: 2.4, everySeconds: 1.7, fewFrom: 8, fewSeconds: 0.8, fastest: 860 },
};

/**
 * The cave cricket ("Höhlenschrecke", Rhaphidophoridae): a pale, humpbacked grasshopper without wings. It cannot sing and
 * sees nearly nothing. It lives on the walls of dark caves and feels its way with feelers that are many times as long as its
 * body. In the game, its feelers sweep the field: where a tip finds Seven, it leaps next, in a long arc from wall to wall.
 */
export const CAVE_CRICKET = {
  radius: 31,
  hitPoints: 640,
  entryGapSeconds: 0.45,
  entrySeconds: 0.8,
  /** Its places: this far from the middle of the field, from the top of the group `down` lower, `apart` from each other. */
  wall: { x: 706, down: 310, apart: 105 },
  /**
   * The feelers: `length` long, `apart` radians between the two. They point `down` radians under the middle, and sweep
   * `sweep` radians to each side. They grow out of its head in `growSeconds`. The outer part from `tip` on finds
   * Seven when he is less than `reach` away from it.
   */
  feelers: {
    length: 790,
    apart: 0.3,
    down: 0.36,
    sweep: 0.42,
    perSecond: 0.27,
    bend: 0.2,
    growSeconds: 0.55,
    tip: 0.5,
    reach: 30,
  },
  /**
   * The leap: it found Seven, or it found nobody for `patienceSeconds`. It crouches for `crouchSeconds` (the warning): its arc
   * goes through the place of Seven to the other wall. For the first part (`aimPart`), the arc still follows him. At most
   * `most` crouch and leap at the same time, `gapSeconds` apart.
   */
  leap: {
    firstSeconds: 1.6,
    patienceSeconds: [2.4, 3.8],
    crouchSeconds: 0.62,
    aimPart: 0.35,
    speed: 1330,
    most: 2,
    gapSeconds: 0.55,
    fewFrom: 2,
    viaX: 520,
    lowest: -395,
  },
  /** In its leap, its spiny legs shake a drop off each `everySeconds`: a curtain in the form of the arc falls down. */
  curtain: { everySeconds: 0.085, speed: 205, radius: 8 },
  /** It hits the wall hard and only clings to it: `seconds` long, each hit does `damage` times its damage. */
  cling: { seconds: 1.15, damage: 1.8 },
};

/**
 * The trapdoor spider ("Falltürspinne", Ctenizidae): a stout, shining spider that lives in a hole with a lid of silk and
 * earth. From the lid, it lays trip threads over the ground. It waits behind the lid with its legs on the threads. In the
 * game, the lid lies on the floor and goes with it. Who touches a thread lures the spider out: it leaps far, misses, and is
 * weak in the open. Who waits gets a burst of shots.
 */
export const TRAPDOOR = {
  radius: 36,
  hitPoints: 480,
  entryGapSeconds: 0.35,
  /** The lids go with the floor of the cave. This is the speed of the floor in all forms of the cave. */
  groundSpeed: 27.3,
  /**
   * The burrow: the radius of its lid. The spider digs it in `digSeconds`, `apart` from the others, `x` to each side at most
   * and at least at the height `bottom`. Under `lowest`, it sinks in `sinkSeconds`, and the spider digs a new one.
   */
  burrow: {
    lid: 54,
    digSeconds: 0.95,
    sinkSeconds: 0.55,
    apart: 230,
    x: 610,
    bottom: 40,
    lowest: -45,
  },
  /** The trip threads: this many rays, from `shortest` to `longest` from the middle of the lid. A touch counts `reach` away. */
  threads: { count: 7, shortest: 150, longest: 225, reach: 20 },
  /** It rests in its burrow for this long before a thread or its own time brings it out again. */
  restSeconds: 0.8,
  /** The warning: the lid trembles. For the first part (`aimPart`), its aim follows Seven. */
  tremble: { seconds: 0.62, aimPart: 0.6 },
  /**
   * Its own time: after `firstSeconds`, then each `everySeconds`, the one that waits longest comes out, at most `most` at the
   * same time. With at most `fewFrom` left, they come each `fewSeconds`.
   */
  own: { firstSeconds: 1.5, everySeconds: 0.95, most: 3, fewFrom: 2, fewSeconds: 0.45 },
  /**
   * By its own time, it lunges `reach` far and shoots: `volleys` fans of `shots`, `gapSeconds` apart, `spread` radians
   * between two shots. Then it waits for `staySeconds`.
   */
  burst: {
    reach: 74,
    speed: 900,
    volleys: 3,
    shots: 3,
    gapSeconds: 0.17,
    spread: 0.23,
    shotSpeed: 345,
    radius: 8,
    staySeconds: 0.75,
  },
  /**
   * On a touch of its threads, it leaps at Seven, up to `reach` far with `speed`. It snaps there, and it is dazed for
   * `dazedSeconds`: it does not hurt, and it is weak.
   */
  lure: { reach: 290, past: 20, speed: 1250, dazedSeconds: 1.5 },
  backSpeed: 430,
  closeSeconds: 0.3,
  /** Each hit does this much more damage: out of its burrow, and dazed. */
  weak: { open: 1.5, dazed: 2.4 },
};
