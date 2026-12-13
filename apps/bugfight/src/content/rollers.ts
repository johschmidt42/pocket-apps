// The numbers of the ball rollers ("Die Pillenwälzer"): a hazard level of chapter 2, in the deep litter of leaves of the
// forest (2026-12-13, after the old game "Donkey Kong", bowling and billiards). The real beetle Sisyphus schaefferi lives
// in Central Europe: small and black, with very long bent hind legs. It rolls a ball backwards, often two beetles
// together. Here, the beetles roll balls of earth and old leaves from the top down to Seven. No weapon breaks a ball, but
// each stone pushes it away from the point of the hit. A ball that rolls back runs over the beetles behind it. See
// `sim/rollers.ts`. All lengths are in field units, all times in seconds.

/** The sizes of a ball. Two beetles roll a big one together. */
export const ROLL_SIZES = ["small", "middle", "big"] as const;
export type RollSize = (typeof ROLL_SIZES)[number];

/**
 * A ball with its beetles comes at `at` seconds: over the top edge at `x`, or out of the left (`side` -1) or the right (1)
 * side at the height `y`, in a curve. `lift` puts it higher over the top edge: the rows of a group. The beetles roll it to
 * the place `to` at the bottom, or to Seven.
 */
export type RollStart = { at: number; size: RollSize; to: number | "seven" } & (
  { x: number; lift?: number } | { side: 1 | -1; y: number }
);

/**
 * The finale: ten balls in four rows, as the pins of a bowling alley, with the tip to Seven. They come at `at` seconds,
 * right over him.
 */
export type RollPins = { at: number; size: RollSize; rows: number };

/** The balls in a wave, in the order of their times, and the finale. */
export type RollerGroup = { balls: readonly RollStart[]; pins: RollPins | null };

/** What a ball of one size is like. */
export type RollBody = {
  radius: number;
  /** A heavy ball takes more stones. */
  mass: number;
  /** The beetles roll it with this speed. */
  speed: number;
  beetles: 1 | 2;
};

export const ROLLERS = {
  balls: [
    // One after the other: the player learns that stones push a ball.
    { at: 1, size: "middle", x: -120, to: "seven" },
    { at: 4.2, size: "middle", x: 330, to: 180 },
    { at: 6.4, size: "middle", x: -420, to: -300 },
    { at: 7.6, size: "middle", x: 120, to: "seven" },
    // Small, fast ones.
    { at: 11, size: "small", x: -300, to: "seven" },
    { at: 12.6, size: "small", x: 380, to: "seven" },
    // The first big one, with a pair.
    { at: 14.6, size: "big", x: 60, to: "seven" },
    // Out of the sides, in a curve.
    { at: 19.2, size: "middle", side: -1, y: 60, to: "seven" },
    { at: 21.3, size: "small", side: 1, y: -160, to: "seven" },
    // Two lanes at once, and a small one between them.
    { at: 24.5, size: "middle", x: -330, to: -240 },
    { at: 24.8, size: "middle", x: 330, to: 240 },
    { at: 26.6, size: "small", x: 0, to: "seven" },
    { at: 28.9, size: "big", x: -380, to: "seven" },
    { at: 31.2, size: "small", side: 1, y: -190, to: "seven" },
    // A row of three: one ball knocks into the next.
    { at: 34.1, size: "middle", x: -190, to: "seven" },
    { at: 34.4, size: "middle", x: 0, to: 0 },
    { at: 34.6, size: "middle", x: 190, to: "seven" },
    { at: 38.5, size: "big", x: 340, to: "seven" },
    { at: 40.8, size: "small", side: -1, y: -180, to: "seven" },
    { at: 43.3, size: "middle", side: -1, y: 0, to: "seven" },
    { at: 43.8, size: "middle", side: 1, y: 220, to: "seven" },
    { at: 46.1, size: "small", x: -60, to: "seven" },
  ] satisfies RollStart[],
  pins: { at: 51.3, size: "small", rows: 4 } satisfies RollPins,
  sizes: {
    small: { radius: 33, mass: 0.55, speed: 270, beetles: 1 },
    middle: { radius: 48, mass: 1, speed: 135, beetles: 1 },
    big: { radius: 78, mass: 2.5, speed: 100, beetles: 2 },
  } satisfies Record<RollSize, RollBody>,
  /** How a hit moves a ball. */
  push: {
    /** The speed that one point of damage gives a ball of the mass 1. */
    speed: 5.2,
    /** One hit changes the speed by at most this much (the chestnut rocket). */
    most: 420,
    /** After a hit, the beetles lose their grip for this time: they push with `shaken` of their force. */
    shakenSeconds: 0.3,
    shaken: 0.35,
  },
  /** The beetles push a ball of the mass 1 with this much more speed in each second. */
  force: 190,
  /** While they hold it, a ball loses this part of its speed to the side in a second. */
  hold: 1.7,
  /** They turn the ball to its aim with this speed, in radians per second. */
  turn: 0.55,
  /** A ball without beetles: the ground falls a little to the bottom. It rolls down with at most `fastest`. */
  slope: { fall: 110, fastest: 200, drag: 0.22 },
  /** No ball rolls faster. */
  fastest: 950,
  /** The balls knock into each other as the balls of a billiard table, and bounce off the sides of the field. */
  bounce: 0.94,
  sideBounce: 0.7,
  /** The balls come over the top edge faster by this much. It is gone after about `seconds`. */
  entry: { speed: 360, seconds: 1.3 },
  /**
   * In its run from the top edge, a ball is hard to push (`share` of a push), until it is under the height `line`. The
   * last row of the finale: `pinLine`. Else a player with a strong weapon pushes the balls back before they are really in
   * the field, and nobody sees what they run over.
   */
  rush: { share: 0.12, line: 330, pinLine: 400 },
  beetle: {
    /** The middle of the beetle is this far behind the ball: its long hind legs reach that far. */
    reach: 21,
    /** Two beetles at one ball stand this far apart, as an angle (radians) to each side. */
    apart: 0.5,
    /** It walks and runs with this speed. */
    speed: 330,
    /** It keeps up with its own ball, also as they come into the field with a run. */
    runUp: 640,
    /** But a ball that Seven pushed it follows only this fast: a good push to the side takes the ball away from it. */
    follow: 110,
    /** It can push only this near to its place. */
    grip: 18,
    /** Farther away from its place, it lost its ball. */
    lost: 50,
    /** A ball that rolls at it faster than this runs over it. */
    runOver: 95,
    /** Without its ball, it is startled for this time. Then it runs. */
    startledSeconds: 0.45,
    /** It weaves to the sides when it runs to Seven: so far, so often in a second. */
    weave: 190,
    weavePerSecond: 1.1,
    /** It runs to a free ball that is this near, one time. */
    sees: 520,
  },
  /** The pins of the finale: the gap between two in a row, and between two rows. They roll slower. */
  pinGap: 96,
  rowGap: 112,
  pinSpeed: 100,
  /** They come in with a longer run than the others: all rows are in the field before the first stone can break them up. */
  pinRun: 480,
  /**
   * The pollen of a beetle: a shot one has `shot` grains. One that a ball runs over has `rolled`, and each further one in a
   * chain 1 more, up to `most`. The next one of a chain must come in `chainSeconds`.
   */
  pollen: { shot: 1, rolled: 2, most: 4, chainSeconds: 1.6 },
  /** So many beetles in one chain are a strike. The words show for `strikeSeconds`. */
  strike: 5,
  strikeSeconds: 2.2,
  /** A ball that touched Seven rolls off to the side, and does no harm for this time. */
  touchSeconds: 2.5,
  /** After the finale comes, the level lasts about this long. */
  lastSeconds: 12,
  /** The hint at the start shows for this time. */
  hintSeconds: 5,
};

/** The beetle alone is a small target: two plain stones. */
export const ROLLER = { radius: 25, hitPoints: 12 };

/** The body of a ball of the middle size. The others have their own (`ROLLERS.sizes`). No weapon breaks a ball. */
export const ROLL_BALL = { radius: ROLLERS.sizes.middle.radius, hitPoints: 1 };

/** The number of balls in the finale: 1 in the first row, 1 more in each next row. */
export function pinCount({ rows }: RollPins): number {
  return (rows * (rows + 1)) / 2;
}

/** The number of all beetles in a group. */
export function beetleCount({ balls, pins }: RollerGroup): number {
  const beetles = (size: RollSize) => ROLLERS.sizes[size].beetles;
  const alone = balls.reduce((sum, { size }) => sum + beetles(size), 0);
  return alone + (pins === null ? 0 : pinCount(pins) * beetles(pins.size));
}
