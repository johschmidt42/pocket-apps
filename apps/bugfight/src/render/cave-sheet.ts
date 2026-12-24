import { canvasOf } from "./canvas-of.ts";
import { fill, FULL, glow } from "./paint-canvas.ts";
import { hsl, type Point } from "./paint-shapes.ts";

/** Half the side of one picture on a sheet of small things of the cave, in units of the painter. */
export const CAVE_HALF = 100;

type Context = CanvasRenderingContext2D;

/** Paints small things side by side on one sheet. Each one has (0, 0) in its middle and reaches to `CAVE_HALF`. */
export function paintCaveSheet(
  scale: number,
  pictures: readonly ((context: Context) => void)[],
): HTMLCanvasElement {
  const side = CAVE_HALF * 2;
  return canvasOf(side * pictures.length, side, scale, (context) => {
    pictures.forEach((paint, index) => {
      context.save();
      context.translate((index + 0.5 - pictures.length / 2) * side, 0);
      context.beginPath();
      context.rect(-CAVE_HALF, -CAVE_HALF, side, side);
      context.clip();
      paint(context);
      context.restore();
    });
  });
}

/** A round soft spot that is clear at its edge. `colors` go from its middle to its edge. */
export function paintSpot(
  context: Context,
  radius: number,
  colors: string[],
  middle: Point = { x: 0, y: 0 },
): void {
  fill(context, glow(context, middle, 0, radius, colors), () => {
    context.arc(middle.x, middle.y, radius, 0, FULL);
  });
}

/** The cold light of the cave: a pale green. `clear`: from 0 to 1. */
export function coldLight(clear: number, lightness = 78): string {
  return hsl(118, 34, lightness, clear);
}

/** A thin soft ring at 90 % of the picture. */
export function paintSoftRing(context: Context): void {
  const parts = [0, 0, 0, 0, 0, 0, 0, 0, 0.02, 0.08, 0.3, 0.8, 0.25, 0];
  paintSpot(
    context,
    98,
    parts.map((part) => coldLight(part, 84)),
  );
}
