/**
 * Three guests of the autumn garden (chapter 9): the red admiral, the acorn weevil and the winter moth. All lengths are in
 * field units, all times in seconds, all speeds in field units per second, all angles in radians. The hit points are for the
 * gear of Seven at the start of chapter 9: the chapter needs no more factor for them.
 */

/** The red admirals of a wave: how many. */
export type AdmiralGroup = { count: number };

/** The acorn weevils of a wave: how many. Each `ACORN_WEEVIL.acorn.each`th one comes on an acorn. */
export type AcornWeevilGroup = { count: number };

/** The winter moths of a wave: how many males with wings, and how many females without wings. */
export type WinterMothGroup = { count: number; females: number };

/**
 * The red admiral ("Admiral", Vanessa atalanta): in October, it sits on the fallen plums and drinks their juice. The juice
 * ferments: the butterfly gets drunk and reels. In the game, it reels in loops, and a hiccup throws it out of its loop. With
 * the hiccup, it burps drops that reel too.
 */
export const ADMIRAL = {
  radius: 27,
  hitPoints: 270,
  entryGapSeconds: 0.22,
  /** The middle of its loops wanders through this area, from goal to goal. */
  area: { x: 600, top: 330, bottom: -75 },
  goalSeconds: [2.2, 4],
  drift: 105,
  enterSpeed: 330,
  /** Its loop: the radius swells and shrinks by `sway`, and it is by turns fast and slow (`stumble`). */
  loop: { radius: 60, sway: 0.42, turn: 3.7, stumble: 0.62 },
  /**
   * The hiccup: each `everySeconds`, one blows itself up for `puffSeconds` (the warning). Then the hiccup throws it `far`
   * away in `throwSeconds`. With at most `fewFrom` left, one hiccups each `fewSeconds`.
   */
  hiccup: {
    firstSeconds: 1.6,
    everySeconds: 0.25,
    puffSeconds: 0.6,
    throwSeconds: 0.3,
    far: [150, 270],
    fewFrom: 3,
    fewSeconds: 0.42,
    lowest: -190,
  },
  /**
   * The burps, by turns: a braid at Seven, or a ring. A braid is two snakes of `row` drops, one drop each `gapSeconds`. They
   * swing against each other: they cross, and they open again.
   */
  burp: { row: 9, gapSeconds: 0.075, ring: 14, speed: 290, ringSpeed: 240, radius: 8, most: 150 },
  /** The drops reel: their way swings by `wide` to each side, `perSecond` times in a second. */
  reel: { wide: 1.05, perSecond: 0.72 },
  /**
   * A stone on a blown up admiral lets the air out: it whizzes away from the stone as a balloon. It burps no more, and it
   * bounces off the edges.
   */
  whizz: { seconds: 0.95, speed: 820, curl: 4.6, damage: 1.5 },
  /**
   * Two that bump into each other spin for `seconds` and scatter `drops` each. While it spins, each hit does `weak` times its
   * damage. A bump of one that whizzes costs both the hit points of `damage`, and only `fewDrops` fly.
   */
  bump: {
    reach: 46,
    seconds: 1.15,
    push: 150,
    drops: 5,
    fewDrops: 1,
    damage: 95,
    weak: 1.6,
    restSeconds: 2.6,
  },
};

/**
 * The acorn weevil ("Eichelbohrer", Curculio glandium): a small round beetle with a snout as long as its body. It sticks the
 * snout into an acorn and turns around it until the hole is deep. In the game, it does this in the ground, as a top.
 */
export const ACORN_WEEVIL = {
  radius: 29,
  hitPoints: 240,
  entryGapSeconds: 0.35,
  /** Its places: `apart` from the others. */
  area: { x: 590, top: 300, bottom: -90 },
  apart: 150,
  /** A part of its new places (`share`) is near Seven: at most `aside` beside him and at least `over` over him. */
  near: { share: 0.9, aside: 180, over: 150, deep: 110 },
  /** It flies in, and to each new place, in a low bow. */
  flight: { speed: 620, least: 0.55 },
  /** It sits and looks for a place for its snout. Each `everySeconds`, the next one bores, at most `most` at the same time. */
  sit: { firstSeconds: 0.5, everySeconds: 0.35, most: 5, fewFrom: 2, fewSeconds: 0.3 },
  /** The snout goes into the ground (the warning): its tip is `snout` in front of the middle of its body. */
  bore: { seconds: 0.65, snout: 58 },
  /**
   * The top: it runs around the tip of its snout, first with `slow`, at the end with `fast` radians in a second. It throws a
   * drop each `step` radians: a spiral. No drop flies into the gap: `gap` to each side of its middle. The gap starts `aside`
   * of Seven and turns with `drift`.
   */
  spin: {
    seconds: 3.1,
    slow: 3,
    fast: 15,
    step: 0.31,
    gap: 0.42,
    aside: 0.42,
    drift: 0.42,
    speed: 330,
    radius: 8,
    most: 170,
    /** The stones glance off the fast top: each hit does this much of its damage. */
    damage: 0.75,
  },
  /**
   * Its snout is stuck: it pulls and struggles. Each hit does `damage` times its damage. Then the snout comes out with a plop,
   * and earth flies at Seven: a fan of `shots`, `spread` between two of them.
   */
  stuck: { seconds: 1.3, damage: 2.4 },
  plop: { shots: 9, spread: 0.13, speed: 440, radius: 8 },
  /**
   * The acorn: each `each`th weevil comes on one. The acorn takes the hits: `hitPoints`. Each hit pushes it: `push` units in a
   * second for a point of damage, at most to `fastest`. It rolls and gets slower by `drag` in a second.
   */
  acorn: {
    each: 3,
    radius: 36,
    hitPoints: 520,
    push: 6,
    aside: 1.7,
    fastest: 840,
    drag: 0.5,
    bounce: 0.86,
    /** Slower than this, it stands again, and the weevil walks it back to its place. */
    standing: 95,
    walk: 105,
    /** It rolls at Seven: the first time after `firstSeconds`, then each `everySeconds`. It trembles first (the warning). */
    charge: { firstSeconds: 1.5, everySeconds: [0.8, 1.5], warnSeconds: 0.6, speed: 820 },
    /** An enemy that a fast acorn hits loses the hit points of `bowl`. */
    bowl: 170,
    /** It must roll at least this fast to bowl over an enemy. */
    bowlSpeed: 170,
  },
  /** Off its acorn, or bowled over: it lies on its back. */
  fallen: { seconds: 1.5, damage: 1.8 },
};

/**
 * The winter moth ("Frostspanner", Operophtera brumata): it flies in November and December, when all other moths sleep. The
 * female has only stubs of wings: she walks. In the game, frost falls off the wings of the males and freezes to stars.
 */
export const WINTER_MOTH = {
  radius: 25,
  hitPoints: 330,
  entryGapSeconds: 0.28,
  /** A male flutters from goal to goal in this area. A part of its goals (`low`) is near the height of Seven. */
  area: { x: 660, top: 350, bottom: 30, low: 0.7, lowTop: -90, lowBottom: -250 },
  flight: { speed: 205, turn: 2.6, wobble: 1.5, near: 70 },
  /** It drops a star each `everySeconds`. With `most` stars in the field, it waits. */
  star: {
    firstSeconds: [0.5, 1.7],
    everySeconds: [0.9, 1.5],
    most: 34,
    /** It grows for `growSeconds`, from `small` to `large`. In the last `warnSeconds`, it glows pink. Then it bursts. */
    growSeconds: 2.05,
    warnSeconds: 0.65,
    small: 13,
    large: 31,
    sink: 13,
    /** Its six arms: a drop with each of these speeds in each arm. A large star has `bigSpeeds`, and `side` between the arms. */
    speeds: [170, 285],
    bigSpeeds: [150, 230, 320],
    side: 105,
    dropRadius: 7,
    mostDrops: 260,
    /**
     * The fastest drop of each arm grows two side branches after `seconds`, `angle` to each side, as the arm of a real snow
     * crystal does.
     */
    branch: { seconds: 0.62, angle: 1.05, speed: 215 },
    /** A pair makes stars that are so many times as large. */
    pairSize: 1.5,
  },
  /**
   * A stone breaks a star: its splinters fly `reach` far and cost each enemy there the hit points of `damage`, first for a
   * new star, then for a full one. They also break the other stars there, `fuseSeconds` later.
   */
  splinters: { reach: [80, 175], damage: [35, 135], big: 1.35, fuseSeconds: 0.11 },
  /** The female walks. Each `everySeconds`, one calls: the nearest free male comes and carries her. */
  female: {
    radius: 20,
    hitPoints: 280,
    speed: 46,
    area: { x: 560, top: 290, bottom: 60 },
    call: { firstSeconds: 2.6, everySeconds: 1.9, showSeconds: 0.9 },
    courtSpeed: 330,
    /** She hangs behind the male. */
    hang: 13,
    pairSpeed: 150,
    fallSeconds: 0.8,
  },
};
