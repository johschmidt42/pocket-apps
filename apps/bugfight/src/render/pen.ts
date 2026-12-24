import type { Point } from "../sim/enemy-helpers.ts";

/** The small steps with a pen that the painters share. */
type Context = CanvasRenderingContext2D;

const FULL = 2 * Math.PI;

/** The path of an ellipse around (x, y), or of a circle with only `wide`. */
export function oval(
  context: Context,
  x: number,
  y: number,
  wide: number,
  high = wide,
  turn = 0,
): void {
  context.beginPath();
  context.ellipse(x, y, wide, high, turn, 0, FULL);
}

/** Draws the path as a line. */
export function stroke(context: Context, color: string, width: number): void {
  context.strokeStyle = color;
  context.lineWidth = width;
  context.stroke();
}

/** Draws only inside of the path of `trace`. */
export function within(context: Context, trace: () => void, draw: () => void): void {
  context.save();
  context.beginPath();
  trace();
  context.clip();
  draw();
  context.restore();
}

/** Draws around `center`, turned by `angle`. */
export function at(context: Context, center: Point, angle: number, draw: () => void): void {
  context.save();
  context.translate(center.x, center.y);
  context.rotate(angle);
  draw();
  context.restore();
}

/** The path of a smooth curve along the points. */
export function traceSmooth(context: CanvasRenderingContext2D, points: Point[]): void {
  points.forEach((point, index) => {
    const next = points[index + 1];
    if (index === 0) context.moveTo(point.x, point.y);
    else if (next === undefined) context.lineTo(point.x, point.y);
    else context.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
  });
}
