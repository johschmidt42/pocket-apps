/**
 * The two kinds of the cellar with many or very long legs (chapter 5). All lengths are in field units, all times in seconds,
 * all speeds in field units per second.
 */

/** The cellar spiders of a wave: how many, and the highest place where they hang. */
export type CellarSpiderGroup = { count: number; top: number };

/** The millipedes of a wave: how many, the segments of each one (with the head), and the height of the highest row. */
export type MillipedeGroup = { count: number; length: number; top: number };

/**
 * The cellar spider ("Zitterspinne", Pholcus phalangioides): a tiny body on eight very long legs. When something disturbs
 * it, it whirls its body around so fast that nobody can see or grab it. It kills much larger spiders: it throws silk over
 * them from far. The stone that hits it makes it whirl: the next stones fly off to the sides. Then it is dizzy, and each
 * hit counts more. So the player hits one, goes to the next one, and comes back at the right moment, as a juggler with
 * spinning plates.
 */
export const CELLAR_SPIDER = {
  radius: 24,
  hitPoints: 560,
  entryGapSeconds: 0.35,
  /** It comes down from the vault on its thread in this time. High up it looks this much larger: it is near the camera. */
  lowerSeconds: 1.15,
  high: 1.5,
  /** The places where they hang: this far to the sides, and from `top` this far down. They keep this distance. */
  area: { x: 600, down: 290, apart: 250 },
  /** It hangs for this time (from, to). Then it strides to a place in this distance (from, to). */
  hangSeconds: [2.4, 4.2],
  stride: { least: 150, most: 330, seconds: 0.95 },
  /** A place in the light of a lamp is worse by this many units of distance: it likes the dark. */
  shyOfLight: 130,
  /**
   * A stone makes it whirl for `seconds`, but at most `most` of them at the same time: the other ones take all hits. In the
   * whirl, a stone in `reach` flies off to the side with `keeps` of its speed. A burst and a fire hurt it as usual. With
   * resin on it, its whirl lasts only half as long. Then it is dizzy for `dizzySeconds`, and a hit counts `dizzyDamage`
   * times.
   */
  whirl: {
    seconds: 1.2,
    most: 2,
    reach: 46,
    keeps: 0.85,
    turnsPerSecond: 5.5,
    dizzySeconds: 2,
    dizzyDamage: 1.5,
  },
  /**
   * The lasso: it whirls a loop of silk over its head for `windSeconds`, then the loop flies to its place on a curve in
   * `flightSeconds` and lies there, open, for `openSeconds`. Then it closes in `closeSeconds` from `radius` to `tight`: it
   * hurts all that is in it. It never holds Seven. The first loop of a throw goes to Seven, the second one lies
   * `beside` him, on the side to which he flies. With fewer than `pairFrom` spiders, only one throws.
   */
  lasso: {
    firstSeconds: 2.1,
    everySeconds: 1.15,
    windSeconds: 0.7,
    flightSeconds: 0.6,
    openSeconds: 0.45,
    closeSeconds: 0.3,
    backSeconds: 0.3,
    radius: 118,
    tight: 12,
    half: 11,
    beside: 175,
    pairFrom: 3,
    bend: 130,
  },
  /**
   * The skipping rope: two spiders go to the sides of the field (`post`), stretch a thread between them and swing it. While
   * it turns, they walk down the field with it. The rope hurts only near the floor (lower than `harms`). High up, it passes
   * over Seven: then he slips through. When a stone makes one of the two whirl, the rope tears.
   */
  rope: {
    firstSeconds: 8.5,
    everySeconds: 14,
    leastSpiders: 3,
    post: { x: 655, y: 130 },
    walkSeconds: 0.95,
    stretchSeconds: 0.85,
    turnSeconds: 1.65,
    /** How far it swings to each side in the middle, how high it goes, and how near to the floor it hurts. */
    swing: 135,
    high: 270,
    harms: 34,
    half: 12,
    speed: 92,
    lowest: -400,
    fallSeconds: 0.45,
  },
};

/**
 * The millipede ("Schnurfüßer", Tachypodoiulus niger): a long string of round, black, shiny beads on white legs, two pairs on
 * each segment. It cannot bite, and it is slow. In danger it rolls up into a flat spiral and lets a stinking juice out of the
 * pores at its sides. It is a living wall: it catches the stones for all that is behind it. Each segment has its own life. A
 * broken one leaves a gap, and the body behind it closes up slowly: the player must use the moment.
 */
export const MILLIPEDE = {
  /** The body of a segment, and the distance from one to the next. */
  radius: 24,
  spacing: 31,
  hitPoints: 150,
  /** Its head. When the head dies, the whole animal falls apart, from the front to the back. */
  headHitPoints: 1500,
  /** It comes over the edge fast, then it crawls slowly. A new one comes after this time. */
  entrySpeed: 330,
  speed: 92,
  entryGapSeconds: 1.1,
  /** The head turns at most this fast (radians per second). */
  turnSpeed: 2,
  /** The rows of its way: each one this far under the one before it, down to `lowest`. Then it goes up again. */
  rowGap: 118,
  lowest: -150,
  /** It turns around this far before the edge of the field. Its way swings by `sway`, once in `swayLength`. */
  edge: 125,
  sway: 34,
  swayLength: 420,
  /** The body behind a gap closes up with this speed, on top of its crawl. */
  closeSpeed: 30,
  /** The segments of a dead one break one after the other, this much later each. */
  burstGapSeconds: 0.05,
  /**
   * The spiral. It rolls up when it lost `lost` segments or `headLost` of the life of its head, when Seven is nearer to its head
   * than `near`, and without all that after `calmSeconds`. Only one at a time rolls up, and each one rests for `restSeconds`
   * after it. `pitch` is the distance from one turn of the spiral to the next one. Rolled up, it swells for `swellSeconds`
   * (its pores glow), then it sprays drops in `arms` arms that turn with it. The stones that fly at its middle pass over the
   * outer turns and hit its head: there, a hit counts `headDamage` times.
   */
  spiral: {
    lost: 4,
    headLost: 0.25,
    near: 215,
    firstSeconds: 2.5,
    calmSeconds: 5,
    restSeconds: 8,
    rollSeconds: 1.25,
    unrollSeconds: 1,
    pitch: 46,
    inner: 10,
    swellSeconds: 0.6,
    spraySeconds: 4.2,
    turns: 1,
    arms: 3,
    everySeconds: 0.12,
    dropSpeed: 205,
    dropRadius: 9,
    middle: 27,
    headDamage: 2,
  },
};
