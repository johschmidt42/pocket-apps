/**
 * The two dancers of the pond (chapter 4). They fly over the water: the damselflies with their two breaths and their wheel,
 * and the mayflies with their skins and their columns. All lengths are in field units, all times in seconds.
 */

/** The damselflies of a wave. `top`: the height of the highest place where they hang. */
export type DamselflyGroup = { count: number; top: number };

/** The mayflies of a wave. They share themselves into columns (`MAYFLY.inColumn`). `top`: the top of their dance. */
export type MayflyGroup = { count: number; top: number };

/**
 * The damselfly ("Kleinlibelle", a banded demoiselle): slim, metallic blue-green, with dark broad wings. It opens them in a
 * flash as a signal. It flies in jerks, also to the sides and backward. Two males fight in circling dances.
 * The idea: it steps aside from a stone in a flash, but each stone costs it one of its two breaths (two shines on its body).
 * Then it hangs without breath and takes double damage. Two stones side by side cost both breaths at once, and no breath
 * helps against a blast, the gas or a beam.
 */
export const DAMSELFLY = {
  radius: 24,
  /** About 10 shots of the fire power 5, and half of them while it is out of breath. */
  hitPoints: 250,
  entryGapSeconds: 0.4,
  entrySeconds: 1.1,
  /** It comes in this many jerks. */
  entryJerks: 3,
  /** The places where they hang: this far to the sides, and from `top` this far down. They keep this distance. */
  area: { x: 620, down: 290, apart: 150 },
  /** It hangs for this time (from, to), then it jerks to a place in this distance (from, to). */
  hangSeconds: [0.55, 1.25],
  jerk: { least: 110, most: 260, seconds: 0.2 },
  /** Its breaths: the shines on its body. */
  breaths: 2,
  /**
   * The step aside: a stone in this distance ahead (`sight`) that would pass nearer than its body and `margin`. The step
   * goes this far in this time. Then it must rest for `restSeconds` before it sees the next stone: a fast second shot
   * hits it where it lands.
   */
  dodge: { sight: 250, margin: 16, distance: 108, seconds: 0.09, restSeconds: 0.2 },
  /** Without breath, it hangs for this time and takes this many times the damage. */
  winded: { seconds: 1.25, damage: 2 },
  /**
   * The wheel: two of them fly to a point over Seven and circle each other, faster and faster (`turns` in `seconds`). They see
   * only each other: in the wheel, they do not step aside. Its middle follows Seven with this speed until `lockSeconds`
   * before the end. Then the two lines of their dart show (the warning).
   */
  firstAttackSeconds: 2.4,
  attackEverySeconds: 2.5,
  /** At most so many of them attack at a time. */
  mostAttacking: 4,
  wheel: {
    joinSeconds: 0.4,
    seconds: 1.5,
    turns: 2.25,
    radius: [92, 60],
    height: 190,
    follow: 300,
    lockSeconds: 0.7,
  },
  /**
   * The dart: in mirror pictures down through the field, then along the bottom edge to both sides. The place between the
   * two lines is safe: they are `half` from the middle of the wheel. One of them goes through the place of Seven.
   */
  dart: { half: 165, speed: 1050, returnSeconds: 0.75 },
};

/**
 * The mayfly ("Eintagsfliege"): pale and fine, with large wings that stand up and three long threads at its tail. It is the
 * only insect that moults one more time with finished wings. It lives for one evening, to dance: the swarm rises steeply and
 * sinks slowly, again and again.
 * The idea: the first hit takes only its skin. The empty skin sinks slowly and catches stones, one hit breaks it. The mayfly
 * dances on, brighter and faster. So the player shoots past the skins, or clears them.
 */
export const MAYFLY = {
  radius: 17,
  /** After its moult: one stone of the fire power 5 from a long barrel, or two from a double one. */
  hitPoints: 20,
  /** One column for about this many mayflies. */
  inColumn: 6,
  /** The columns stand over this width, and sway by `sway` in `swaySeconds`. */
  width: 1130,
  sway: 46,
  swaySeconds: 7,
  /** They come up out of the water column by column, this far apart in time, and in a column one after the other. */
  columnGapSeconds: 0.34,
  entryGapSeconds: 0.11,
  /** The rings show the place for this time before it comes up. It comes up in `riseSeconds`. */
  ringSeconds: 0.75,
  riseSeconds: 0.35,
  /**
   * The dance of a column: it rises for `up` (a part of the time of one dance, `seconds`) and sinks for the rest, over this
   * height. Each member is `lag` of a dance behind the one before it. Each column is `shift` of a dance behind its
   * neighbor: the swarm dances as a wave of music. The members wind around the middle of the column.
   */
  dance: { seconds: 3.1, up: 0.27, high: 330, lag: 0.07, shift: 0.17, wide: 30, winds: 1.5 },
  /** How fast a mayfly follows its place in the dance (per second), and its most speed. */
  pull: 8,
  speed: 900,
  /** After its moult, it leaps up for `seconds` (nothing hits it), and then dances `faster` and `wider`. */
  moult: { seconds: 0.22, leap: 60, faster: 1.35, wider: 1.5 },
  /** Its empty skin: it sinks and swings, breaks at one hit, and melts on the water after `seconds`. */
  skin: { radius: 20, sink: 62, sway: 26, swaySeconds: 2.3, seconds: 5.5 },
  /**
   * The fall: some mayflies at the top of their dance raise their wings and hang (the warning: a mark lies under them, at the
   * place of Seven), then they fall straight down. On the water, they lie with open wings for a moment.
   */
  firstAttackSeconds: 3,
  attackEverySeconds: 1.35,
  /** So many fall at a time: one for each `perFaller` mayflies that live, at least one. */
  perFaller: 9,
  fall: {
    warnSeconds: 0.75,
    speed: 980,
    apart: 150,
    over: 330,
    restSeconds: 0.6,
    backSeconds: 0.9,
  },
  /**
   * The last ones (`from` or fewer) give up their dance: they drop their skins and wind together into one ball of light. It
   * follows Seven, and each `everySeconds` it sends a ring of `drops` sparks with a gap.
   */
  ball: {
    from: 7,
    radius: 46,
    turns: 1.1,
    height: 175,
    follow: 170,
    firstSeconds: 1.4,
    everySeconds: 1.5,
    drops: 11,
    gap: 3,
    dropSpeed: 250,
    dropRadius: 8,
  },
};
