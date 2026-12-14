/**
 * The two swimmers of the pond (chapter 4). They live ON the water: the whirligig beetles in their whirls, and the water
 * striders with their rings. All lengths are in field units, all times in seconds.
 */

/** The whirligig beetles of a wave: `count` beetles in all. They share themselves into whirls (`WHIRLIGIG.inWhirl`). */
export type WhirligigGroup = { count: number; top: number };

/** The water striders of a wave. `top`: the height of the highest place where they stand. */
export type StriderGroup = { count: number; top: number };

/**
 * The whirligig beetle ("Taumelkäfer"): small, black and shiny as a drop of lacquer. A group of them whirls in wild circles
 * on the water. Its eyes are split: one half looks over the water, one half under it. When it gets a fright, it dives with a
 * silver bubble of air at its tail. The base enemy of the chapter: a shot makes the neighbors dive.
 */
export const WHIRLIGIG = {
  radius: 15,
  /** One stone of the fire power 5 from a long barrel, or two from a double one. */
  hitPoints: 24,
  /** One whirl for about this many beetles. */
  inWhirl: 9.5,
  /** They come as two curling lines, from both sides: this time between two beetles of a line. */
  entryGapSeconds: 0.085,
  /** The line curls for this time, then its beetles wind up into the whirl. */
  entrySeconds: 1.9,
  /** A whirl: its radius for `inWhirl` beetles, the part of it for the inner ring, and the turns in a second. */
  radiusOfWhirl: 92,
  innerRing: 0.5,
  turns: 0.42,
  /** The whirls wander on one wide figure of eight: half its width and its height, and its turns in a second. */
  way: { x: 520, y: 92, turn: 0.085 },
  /** Two whirls this near to each other exchange members, then not again for a time. */
  meet: { distance: 170, waitSeconds: 5 },
  /** A whirl with this many beetles or fewer joins the next whirl that it meets. One with `split` or more splits again. */
  join: 3,
  split: 15,
  /** How fast a beetle follows its place (per second), how fast it turns to a new speed, and its most speed. */
  pull: 7,
  turn: 11,
  speed: 780,
  /**
   * The fright: a hit makes each beetle in this circle around it dive. The hit beetle itself stays up. Deep in the water,
   * nothing reaches them. The whole whirl flees on its way (`flee` times as fast), and they come up there.
   */
  fright: { radius: 100, seconds: [0.75, 1.05], flee: 3.2, fleeSeconds: 0.8 },
  downSeconds: 0.13,
  upSeconds: 0.17,
  /** After a dive, a beetle must breathe for this time: it cannot dive again. This is the moment for the next shot. */
  breathSeconds: 1.5,
  /** The last beetles are out of breath: they do not dive any more, and they stay together in one whirl. */
  last: 6,
  /**
   * The sling: a whirl turns faster and faster and gets tight (the warning). Then it throws, by turns, a beetle that skips
   * over the water as a flat stone (`skip`), or a fan of drops (`spray`).
   */
  firstAttackSeconds: 2.6,
  attackEverySeconds: 1.7,
  spinSeconds: 1.05,
  spinTurns: 2.3,
  spinTight: 0.72,
  /** A whirl with fewer beetles on the water cannot throw. */
  leastToThrow: 3,
  /** The line of the skip is fixed for this time, with marks on the water where the beetle will touch it. */
  skip: { lockSeconds: 0.45, speed: 820, hops: 3, hopLength: 190, high: 0.5 },
  spray: { drops: 5, everySeconds: 0.07, spread: 0.85, speed: 285, radius: 8 },
};

/**
 * The water strider ("Wasserläufer"): it stands on the water with four long legs, a dimple under each foot. It knocks on the
 * water: its rings are a signal to the others, and it feels the waves of its prey. Two or three striders knock together. The
 * rings do no harm. Where two rings cross, the water shoots up: the crossings go along a curve through the place of Seven.
 */
export const STRIDER = {
  radius: 26,
  /** 12 to 17 shots of the fire power 5. */
  hitPoints: 270,
  entryGapSeconds: 0.35,
  /** It comes over the edge in this many jerks. */
  entryJerks: 3,
  entrySeconds: 1.5,
  /** The places where they stand: this far to the sides, and from `top` this far down. They keep this distance. */
  area: { x: 640, down: 250, apart: 210 },
  /** It stands for this time (from, to), then it jerks to a place in this distance (from, to). */
  standSeconds: [1.3, 2.4],
  jerk: { least: 120, most: 270, seconds: 0.34 },
  /** With Seven under it for this time (this near to its line), it jerks aside. Then it does not for a while. */
  shy: { near: 70, seconds: 1.1, waitSeconds: 3.4, distance: 170 },
  /** The concert: the striders raise their front legs (the warning), then each one knocks at its own time. */
  firstConcertSeconds: 2.2,
  concertEverySeconds: 0.4,
  raiseSeconds: 0.75,
  /** The one that is nearer to Seven knocks later, at most this much: thus the rings meet at him. */
  mostLagSeconds: 1.15,
  /** Each second concert meets ahead of Seven, where he is after this time: flying on in one direction is no way out. */
  leadSeconds: 1,
  /** From this many striders on, three of them knock together, else two. */
  trioFrom: 4,
  /**
   * A ring goes this fast and this far. The next concert can start when the rings before are `free` large: they are
   * faint then. Thus the player never sees more than one concert near him.
   */
  ring: { speed: 275, reach: 900, free: 300 },
  /**
   * The spouts where two rings cross: one each `everySeconds`. The foam at its place grows for `markSeconds` (the warning),
   * then the water is up for `seconds`: two or three spouts of a crossing are up at a time, a short wall that runs along
   * its curve. The one where the rings of a concert meet at Seven is `large`, and then the lowest one each `largeEvery`
   * moments, two times. A large one throws `drops` drops to all sides.
   */
  spout: {
    everySeconds: 0.24,
    markSeconds: 0.8,
    seconds: 0.45,
    radius: 48,
    large: 1.5,
    largeEvery: 2,
    drops: 9,
    dropSpeed: 240,
    dropRadius: 8,
  },
  /** The last strider alone knocks harder: its ring hurts. It has one gap (radians), this far beside Seven. */
  wave: { speed: 250, half: 15, gap: 0.62, aside: [0.5, 0.8] },
  /** Or it leaps at Seven: it crouches while the mark lies under him, then it jumps and stays there for a moment. */
  leap: { crouchSeconds: 0.75, flightSeconds: 0.42, restSeconds: 1.1, reach: 74, high: 0.7 },
  aloneEverySeconds: 1.1,
};
