/**
 * Three hunters of the sunflower field (chapter 7): the crab spider, the robber fly and the cicada. All lengths are in field
 * units, all times in seconds, all speeds in field units per second. The hit points are for the gear of Seven at the start
 * of chapter 7 (the end gear of chapter 6): the chapter needs no more factor for them.
 */

/** The crab spiders of a wave: how many, and the height at which their petals begin to drift slowly. */
export type CrabSpiderGroup = { count: number; top: number };

/** The robber flies of a wave: how many, and the height of the highest place at an edge. */
export type RobberFlyGroup = { count: number; top: number };

/** The cicadas of a wave: how many, and the height of the highest stalk. */
export type CicadaGroup = { count: number; top: number };

/**
 * The crab spider ("Krabbenspinne", Misumena vatia): a broad, smooth spider that spins no web. It sits in a blossom, takes
 * the color of its petals in some days, and waits with its long front legs wide open, as a crab. In the game, large petals
 * drift down over the field. Some are empty, some carry a spider in their color. When Seven comes near its lane, it opens
 * its legs and leaps at him on a thread. Without its petal, it hangs in the open, gets white, and is weak.
 */
export const CRAB_SPIDER = {
  radius: 27,
  hitPoints: 460,
  entryGapSeconds: 0.5,
  /**
   * A petal: half its length and half its width. It drifts down with `fall`, over `top` faster (it comes in), and sways
   * `sway` to each side. It stops the stones until `hitPoints` of damage curl it: `curlSeconds` later it is gone.
   */
  petal: {
    long: 92,
    wide: 44,
    fall: 46,
    enter: 1.5,
    sway: 26,
    swaySeconds: 4.6,
    hitPoints: 78,
    curlSeconds: 0.75,
    /** Empty petals: this many for each spider, but at least `least` and at most `most`. A new one each `everySeconds`. */
    emptyShare: 0.6,
    least: 2,
    most: 6,
    everySeconds: 0.8,
  },
  /** Its petal must not carry it lower than this: it leaps to another petal, or climbs up to a new one. */
  lowest: 10,
  /**
   * The leap: Seven is in its lane when he is less than `lane` to the side of it. It opens its front legs for `warnSeconds`.
   * For the first part (`aimPart`) its aim follows him, then it is fixed. It leaps `past` farther than his place with
   * `speed`, snaps there for `snapSeconds`, and climbs back with `climbSpeed`. It rests for `restSeconds` between two leaps.
   */
  leap: {
    lane: 170,
    firstSeconds: 2.2,
    /** The time between the leaps of two spiders. */
    gapSeconds: 0.7,
    /** After this time with no leap, the nearest spider leaps, also with Seven far from its lane. */
    impatientSeconds: 2.1,
    warnSeconds: 0.62,
    aimPart: 0.6,
    speed: 1180,
    past: 45,
    snapSeconds: 0.42,
    climbSpeed: 640,
    restSeconds: 1.4,
    /** On its way back, it goes to another free petal with this chance. */
    moveChance: 0.5,
  },
  /** Without its petal, it hangs on its thread for `seconds` and takes `damage` times the damage. */
  exposed: { seconds: 2.4, damage: 2, swing: 46, sink: 26 },
  /** The time in which it takes the color of a new petal. */
  dyeSeconds: 1.1,
};

/**
 * The robber fly ("Raubfliege", Asilidae): the best hunter of all flies. It waits on a stem at the edge, sees an insect fly
 * by, works out where the insect WILL be, and shoots there in a straight line. A beard of stiff hairs keeps its face safe.
 * In the game, its thin aim line leads Seven: the line goes to the place where he will be if he flies straight on. It
 * freezes a moment before the strike. Who changes the direction wins. After a miss, it must turn: it is slow and open.
 */
export const ROBBER_FLY = {
  radius: 22,
  hitPoints: 520,
  entryGapSeconds: 0.4,
  /** The places at the edges: the middle of the field is free. */
  perch: { x: 690, topX: 430, topY: 398, down: 340, bob: 9, bobsPerSecond: 0.7 },
  /**
   * The aim: each `everySeconds`, the next fly aims for `aimSeconds`: its line follows the place where Seven will be. Then
   * the line is fixed for `lockSeconds`, and it strikes. `most` flies aim at the same time.
   */
  aim: { firstSeconds: 1.3, everySeconds: 0.5, aimSeconds: 0.85, lockSeconds: 0.3, most: 3 },
  /** The flight of Seven that it reads: smooth over `smoothSeconds`, at most `most` fast. */
  lead: { smoothSeconds: 0.11, most: 1100, far: 420 },
  /** The strike: as an arrow, to the other edge. It stops `margin` before the edge of the field. */
  strike: { speed: 1750, marginX: 90, marginY: 45 },
  /** After the strike it turns: `seconds` long it is slow (`speed`) and takes `damage` times the damage. */
  turn: { seconds: 1.25, speed: 120, damage: 1.8 },
  flySpeed: 470,
};

/**
 * The cicada ("Singzikade", Cicadidae): a broad bug with clear, veined wings. The males have two drums at the root of the
 * belly, and they are the loudest of all insects. Many of them sing in a rhythm, one after the other. In the game, each
 * sound is a ring that grows and hurts, with one gap, and the gap turns from ring to ring. Hits stop the song: its rings
 * break, and it is silent for some seconds.
 */
export const CICADA = {
  radius: 34,
  hitPoints: 760,
  /** It comes with its stalk out of the top edge, this far apart in time. */
  entryGapSeconds: 0.45,
  entrySeconds: 1.3,
  /** The places of the stalks: `width` of the field, and the second row `rowGap` lower. */
  width: 0.76,
  rowGap: 120,
  /** The rhythm: each `beatSeconds`, the next cicada begins to sing. With `fewFrom` or fewer, the beat is `fewSeconds`. */
  beat: { firstSeconds: 0.7, beatSeconds: 1.6, fewFrom: 2, fewSeconds: 2.9 },
  /**
   * The song: it swells for `swellSeconds` (the warning), then `rings` rings come, `gapSeconds` apart. The gap of the first
   * one is at most `aside` radians to the side of Seven, and it turns `turn` radians from ring to ring. It stays in the
   * lower part (`most` radians to each side of straight down). Seven never needs more than the speed `pace` from one gap to
   * the next one, also with two songs at the same time.
   */
  song: {
    swellSeconds: 0.8,
    rings: 3,
    gapSeconds: 0.55,
    aside: 0.3,
    turn: 0.34,
    most: 1.15,
    pace: 380,
  },
  /** A ring: it starts with the radius `from` and grows with `speed` to `reach`. `gap`: half its gap, in radians. */
  ring: { from: 46, speed: 265, reach: 880, gap: 0.32, half: 7 },
  /** This much damage in a song stops it: its rings break, and it is silent for `seconds`. */
  hush: { damage: 95, seconds: 3.4 },
  /**
   * At `at` of its hit points it takes off once: it squirts `drops` drops at Seven and flies to a new stalk in `seconds`.
   */
  flee: {
    at: 0.5,
    seconds: 1.5,
    drops: 3,
    spread: 0.24,
    dropSpeed: 330,
    dropRadius: 9,
    least: 260,
  },
  /** A stalk with no cicada goes back out of the field in this time. */
  stalkSeconds: 1.1,
};
