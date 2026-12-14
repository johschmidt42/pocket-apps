/**
 * The three flies of the picnic (chapter 3): the house fly that jumps aside from a stone, the cloud of fruit flies that
 * makes shapes, and the greenbottle that flies bomb runs. All lengths are in field units, all times in seconds.
 */

/** The house flies of a wave. `top`: the height around which they dash. */
export type HouseflyGroup = { count: number; top: number };

/** The fruit flies of a wave: `count` flies in all. They share themselves into clouds (`FRUIT_FLY.mostInCloud`). */
export type FruitflyGroup = { count: number; top: number };

/** The greenbottles of a wave: one line of bombers. `top`: the height of their lowest run. */
export type GreenbottleGroup = { count: number; top: number };

/**
 * The house fly ("Stubenfliege"): it sees the world in slow motion and takes off from a swatter in a tenth of a second.
 * It dashes with sharp turns, then lands and rubs its front legs. A stone that comes near makes it jump aside. After a
 * jump it hangs in the air without breath: then the next stone hits.
 */
export const HOUSEFLY = {
  radius: 21,
  /** Two cherry stones at level 1. */
  hitPoints: 16,
  /** The flies come in from both sides by turns, with this time between two. */
  entryGapSeconds: 0.22,
  /** A dash: this fast, to a new place in this distance, at least this far from the places of the other flies. */
  dashSpeed: 720,
  dashLeast: 130,
  dashMost: 300,
  keepApart: 95,
  /** Between two dashes it hangs in the air for this time (from, to). */
  hangSeconds: [0.1, 0.28],
  /** After this many dashes (from, to), it lands. */
  dashes: [3, 5],
  /** The area of its places: this far from the middle to the sides, and this far down from the top of its group. */
  areaX: 660,
  areaDown: 330,
  landSeconds: 0.22,
  /** It rubs its front legs for this time (from, to): it does not see a stone then. */
  rubSeconds: [1.5, 2.4],
  /** The jump aside: from a stone that comes this near, in a lane this much wider than the fly, this far, this fast. */
  jump: { sight: 250, margin: 16, distance: 125, seconds: 0.11 },
  /** After a jump it hangs without breath for this time: it cannot jump and does not move. */
  windedSeconds: 1,
  /** Its attack: it turns to Seven and buzzes (the warning), then it dashes through his place. */
  firstAttackSeconds: 2.2,
  attackEverySeconds: 1.5,
  mostAttacking: 2,
  warnSeconds: 0.6,
  chargeSpeed: 900,
  /** The dash ends this far behind the place of Seven. */
  chargePast: 190,
};

/** The shapes of a cloud of fruit flies: two to rest, three to attack. */
export const SWARM_ATTACKS = ["arrow", "ring", "wave"] as const;
export type SwarmAttack = (typeof SWARM_ATTACKS)[number];
export type SwarmShape = SwarmAttack | "ribbon" | "whirl" | "ball";

/**
 * The fruit flies ("Fruchtfliegen"): they smell a ripe fruit from a kilometer away and come in a cloud. The cloud moves
 * as one living thing. Its shape tells its attack. The numbers of a shape are for the whole cloud.
 */
export const FRUIT_FLY = {
  /** The body that hurts Seven is tiny. A weapon hits a fly in a larger circle (`targetRadius`). */
  radius: 9,
  targetRadius: 14,
  hitPoints: 3,
  /** A stone goes on through a fly: it takes at most this many flies. */
  stoneFlies: 4,
  /** Each third fly carries pollen. */
  loadedEach: 3,
  /** A wave with more flies has two clouds (and so on). */
  mostInCloud: 75,
  /** They stream in one after the other: this time between two. */
  entryGapSeconds: 0.022,
  /** The most speed of a fly, and how fast it follows its place in the shape (per second). */
  speed: 1150,
  pull: 9,
  turn: 15,
  /** A fly jumps out of the way of a stone: in this distance, with this speed. The cloud opens and closes again. */
  shy: { ahead: 130, side: 44, speed: 210 },
  /** The cloud rests this long before its first attack, and between two attacks (from, to). */
  firstAttackSeconds: 2.6,
  restSeconds: [1.5, 2.3],
  /** The whirl: the radius for 55 flies, and the turns in a second. */
  whirl: { radius: 135, turns: 0.42 },
  /** The ribbon: each fly is at most this long behind the first one, on a winding way. */
  ribbon: { lagSeconds: 1.5 },
  /**
   * The arrow: the cloud gathers at the side that is farther from Seven and follows his height. Then it stands still,
   * blinks (`warnSeconds`) and shoots across the field.
   */
  arrow: {
    gatherSeconds: 1.1,
    warnSeconds: 0.6,
    startX: 610,
    length: 330,
    head: 120,
    halfHeight: 82,
    speed: 1050,
  },
  /**
   * The ring: two arms close around Seven from the top. One gap stays open, to the side with more room. It blinks, then
   * it gets tight.
   */
  ring: {
    gatherSeconds: 1.15,
    warnSeconds: 0.55,
    closeSeconds: 0.95,
    holdSeconds: 0.35,
    radius: 235,
    tight: 34,
    /** The gap: this wide (radians). */
    gap: 1.5,
  },
  /**
   * The wave: a wall across a part of the width, on the side of Seven, with a curl at its open end. It blinks, then it
   * sweeps down out of the field. The flies come back over the top edge.
   */
  wave: {
    gatherSeconds: 1.1,
    warnSeconds: 0.6,
    /** The room of one fly in the wall, and the most width of the wall. */
    flyWidth: 19,
    mostWidth: 1060,
    top: 330,
    speed: 470,
  },
  /** With this part of the cloud left (or this many flies), they are frightened: a tight whirl that does not attack. */
  fright: { part: 0.22, count: 9, radius: 46, speed: 150, height: 130 },
};

/**
 * The greenbottle ("Schmeißfliege", the gold fly of the meadows): it smells a picnic first and lays its eggs on the food
 * in clusters. It is a bomber: a line of them crosses the field high over Seven, the back part opens and blinks, and a
 * carpet of egg clusters falls. Between two columns of clusters there is a free lane.
 */
export const GREENBOTTLE = {
  radius: 36,
  hitPoints: 96,
  /** They come in from the top in a V: this far apart. */
  entryGapSeconds: 0.28,
  entrySpeed: 430,
  entryTurn: 2.6,
  /** A run: this fast, in a line with this gap, at these heights over the height of the group, one after the other. */
  runSpeed: 290,
  lineGap: 165,
  heights: [0, 110, 50],
  /** They leave the field this far over the edge, and they turn there for this time. */
  turnX: 75,
  turnSeconds: 0.55,
  /** The columns of the carpet: this far apart. One column is over the place of Seven at the start of the run. */
  columnGap: 215,
  /** They drop no cluster nearer to the edge than this. */
  edgeKeep: 70,
  /** The bomb bay opens this long before a drop: the warning. While it is open, a hit hurts this much more. */
  openSeconds: 0.5,
  openDamage: 2,
};

/**
 * An egg cluster of a greenbottle: it falls straight down. On the ground it bursts into pieces that fly up (they hurt).
 * Shot in the air, it bursts early: its burst hurts the enemies near it, not Seven.
 */
export const EGG_CLUSTER = {
  radius: 19,
  hitPoints: 8,
  /** It falls with this speed at the start, and faster and faster. */
  fallSpeed: 110,
  gravity: 170,
  /** The height of the ground, where it bursts. */
  ground: -372,
  /** The pieces: their directions (radians, from the right) go up, so that the lane beside stays free near the ground. */
  pieces: [0.95, Math.PI / 2, Math.PI - 0.95],
  pieceSpeed: 270,
  pieceRadius: 8,
  /** The burst in the air: its circle, its damage on an enemy, and the delay in which a chain runs on. */
  burstRadius: 115,
  burstDamage: 26,
  burstDelay: 0.05,
};
