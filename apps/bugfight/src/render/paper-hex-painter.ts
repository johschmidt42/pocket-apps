import { hexagon, paintPaperBands, traceHexagon } from "./comb-floor-painter.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { context2d, fill, FULL, glow, stroke, traceLine } from "./paint-canvas.ts";
import { between, hsl, type Point, type Tone } from "./paint-shapes.ts";

/**
 * The painted hexagon of a wall of the wasp queen (`models/paperwall.ts`): light, fresh paper in bands, with a thick
 * rim, so that it stands out from the dark floor. `wear` 0 is whole, 1 has a hole with cracks, 2 is in rags.
 */

type Context = CanvasRenderingContext2D;

const SIZE = 256;

/** Fresh paper: lighter than the old caps of the floor. */
const FRESH: readonly Tone[] = [
  { hue: 34, saturation: 22, lightness: 74 },
  { hue: 30, saturation: 20, lightness: 66 },
  { hue: 36, saturation: 12, lightness: 80 },
  { hue: 28, saturation: 22, lightness: 58 },
  { hue: 40, saturation: 8, lightness: 69 },
];
const INK = (alpha: number) => hsl(20, 40, 10, alpha);

/** A ragged hole around a place. */
function raggedHole(random: () => number, at: Point, radius: number): Point[] {
  const teeth = 15;
  return Array.from({ length: teeth }, (_, index) => {
    const angle = (index / teeth) * FULL;
    const far =
      radius * (index % 2 === 0 ? between(random, 0.95, 1.25) : between(random, 0.6, 0.85));
    return { x: at.x + Math.cos(angle) * far, y: at.y + Math.sin(angle) * far };
  });
}

/** Cuts a hole out of the paper: its torn edge is light and bent up. */
function cutHole(context: Context, random: () => number, at: Point, radius: number): void {
  const hole = raggedHole(random, at, radius);
  stroke(context, hsl(38, 24, 92), 11, () => {
    traceLine(context, hole, 0, true);
  });
  stroke(context, INK(0.8), 3, () => {
    traceLine(context, raggedHole(random, at, radius * 1.16), 0, true);
  });
  context.globalCompositeOperation = "destination-out";
  fill(context, "#000", () => {
    traceLine(context, hole, 0, true);
  });
  context.globalCompositeOperation = "source-over";
  stroke(context, INK(0.9), 5, () => {
    traceLine(context, hole, 0, true);
  });
}

/** Paints one hexagon of a wall. */
export function paintPaperHex(wear: 0 | 1 | 2): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = context2d(canvas);
  const random = cosmeticRandom(5107);
  const at = { x: SIZE / 2, y: SIZE / 2 };
  const radius = SIZE * 0.478;
  const outer = hexagon(at, radius);
  const inner = hexagon(at, radius * 0.82);
  fill(context, hsl(32, 20, 60), () => {
    traceHexagon(context, outer, 0.1);
  });
  // The rim: short bites of chewed wood side by side.
  outer.forEach((corner, index) => {
    const next = outer[(index + 1) % 6] ?? corner;
    for (let bite = 0; bite < 8; bite++) {
      const part = (bite + 0.5) / 8;
      const place = {
        x: corner.x + (next.x - corner.x) * part,
        y: corner.y + (next.y - corner.y) * part,
      };
      const to = { x: at.x + (place.x - at.x) * 0.84, y: at.y + (place.y - at.y) * 0.84 };
      stroke(context, hsl(32, 18, between(random, 56, 84)), 11, () => {
        traceLine(
          context,
          [{ x: at.x + (place.x - at.x) * 0.96, y: at.y + (place.y - at.y) * 0.96 }, to],
          0,
        );
      });
    }
  });
  context.save();
  context.beginPath();
  traceHexagon(context, inner, 0.14);
  context.clip();
  paintPaperBands(context, random, at, radius, FRESH);
  fill(
    context,
    glow(context, { x: at.x - radius * 0.3, y: at.y - radius * 0.35 }, 0, radius * 1.3, [
      hsl(40, 30, 96, 0.4),
      hsl(40, 20, 90, 0.05),
      INK(0.14),
      INK(0.4),
    ]),
    () => {
      traceHexagon(context, inner, 0.14);
    },
  );
  context.restore();
  stroke(context, INK(0.55), 4, () => {
    traceHexagon(context, inner, 0.14);
  });
  if (wear >= 1) {
    cutHole(context, random, { x: at.x + 18, y: at.y + 14 }, 26);
    for (const turn of [0.4, 2.1, 3.7, 5.2]) {
      const crack = [1, 1.5, 2.1].map((far, index) => ({
        x: at.x + 18 + Math.cos(turn + index * 0.12) * 30 * far,
        y: at.y + 14 + Math.sin(turn + index * 0.12) * 30 * far,
      }));
      stroke(context, INK(0.75), 3.5, () => {
        traceLine(context, crack, 0);
      });
    }
  }
  if (wear >= 2) {
    cutHole(context, random, { x: at.x - 44, y: at.y - 34 }, 30);
    cutHole(context, random, { x: at.x + 34, y: at.y + 56 }, 24);
    cutHole(context, random, { x: at.x + 62, y: at.y - 50 }, 20);
  }
  context.globalCompositeOperation = "source-atop";
  context.globalCompositeOperation = "source-over";
  stroke(context, INK(1), 7, () => {
    traceHexagon(context, outer, 0.1);
  });
  return canvas;
}
