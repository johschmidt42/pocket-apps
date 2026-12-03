/**
 * The pointed top of a drop of water: a cone on a ball, as a child draws a drop. The sides of the cone are tangents of
 * the ball: the cone touches the ball all around, and the drop has no edge. The big raindrop (`models/raindrop.ts`) and
 * the small raindrops (`render/drops-view.ts`) use it.
 */
export type TeardropTip = {
  /** The middle of the cone over the middle of the ball. */
  middle: number;
  /** The radius of the base of the cone. */
  radius: number;
  /** The length of the cone, from its base to its point. */
  length: number;
};

/** The tip of a drop whose ball has this radius, and whose point is `top` radii over the middle of the ball. */
export function teardropTip(ball: number, top: number): TeardropTip {
  const point = ball * top;
  // The cone touches the ball in a circle at this height.
  const base = (ball * ball) / point;
  return {
    middle: (base + point) / 2,
    radius: Math.sqrt(ball * ball - base * base),
    length: point - base,
  };
}
