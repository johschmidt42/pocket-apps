import { fill, glow, stroke, traceOval } from "./paint-canvas.ts";
import { hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";

/** The colors of the small wasps on their nest: dull and dark, so that nobody takes them for the wasps of the enemy. */
export const WASP_WALKER_TONE: Tone = { hue: 24, saturation: 20, lightness: 13 };
export const WASP_WALKER_BAND: Tone = { hue: 32, saturation: 30, lightness: 44 };
const WING: Tone = { hue: 208, saturation: 14, lightness: 62 };

/** The legs of one side, from the thorax through the knee to the foot, in pixels of a picture (see `workers-view.ts`). */
function legs(side: number, step: number): [Point, Point, Point][] {
  const swing = (leg: number) =>
    ((leg % 2 === 0) === side < 0 ? -2.6 : 2.6) * (step === 0 ? 1 : -1);
  const reach = [
    { knee: { x: 9, y: 17 }, foot: { x: 13, y: 8 } },
    { knee: { x: 12, y: 25 }, foot: { x: 18, y: 29 } },
    { knee: { x: 11, y: 33 }, foot: { x: 17, y: 47 } },
  ];
  return reach.map(({ knee, foot }, leg) => [
    { x: 32 + side * 2, y: 23 + leg * 2 },
    { x: 32 + side * knee.x, y: knee.y + swing(leg) * 0.5 },
    { x: 32 + side * foot.x, y: foot.y + swing(leg) },
  ]);
}

/**
 * Paints one small wasp that walks on its nest into its picture of 64 pixels, seen from above with its head up: a wide
 * head, a thorax, a thin waist, a pointed gaster with pale bands, and the two wings folded along the back.
 */
export function paintWaspWalker(
  context: CanvasRenderingContext2D,
  left: number,
  step: number,
): void {
  context.save();
  context.translate(left, 0);
  for (const [grow, alpha] of [
    [1.25, 0.16],
    [1, 0.24],
  ] as const) {
    fill(context, hsl(230, 30, 3, alpha), () => {
      traceOval(context, { x: 35, y: 36 }, 8 * grow, 17 * grow, 0, 0);
    });
  }
  const body = toneColor(WASP_WALKER_TONE, 0);
  stroke(context, body, 2, () => {
    for (const side of [1, -1]) {
      for (const [root, knee, foot] of legs(side, step)) {
        context.moveTo(root.x, root.y);
        context.lineTo(knee.x, knee.y);
        context.lineTo(foot.x, foot.y);
      }
      context.moveTo(32 + side * 2, 14);
      context.lineTo(32 + side * 5, 8);
      context.lineTo(32 + side * 9, 5);
    }
  });
  const lit = (center: Point, size: number) =>
    glow(context, { x: center.x - size * 0.4, y: center.y - size * 0.45 }, 0, size * 1.8, [
      toneColor(WASP_WALKER_TONE, 20),
      toneColor(WASP_WALKER_TONE, 4),
      toneColor(WASP_WALKER_TONE, -6),
    ]);
  const head = { x: 32, y: 16 };
  const thorax = { x: 32, y: 25 };
  fill(context, lit(head, 5.5), () => {
    traceOval(context, head, 5.5, 4, 0, 0);
  });
  fill(context, lit(thorax, 6), () => {
    traceOval(context, thorax, 4.6, 6, 0, 0);
  });
  const gaster = () => {
    context.moveTo(32, 32);
    context.bezierCurveTo(40, 35, 40, 46, 32, 57);
    context.bezierCurveTo(24, 46, 24, 35, 32, 32);
    context.closePath();
  };
  fill(context, body, gaster);
  stroke(context, toneColor(WASP_WALKER_BAND, 0), 2.2, () => {
    for (const [y, half] of [
      [37.5, 4],
      [42.5, 4.2],
      [47.5, 2.8],
    ] as const) {
      context.moveTo(32 - half, y);
      context.quadraticCurveTo(32, y + 2, 32 + half, y);
    }
  });
  fill(context, toneColor(WING, 0, 0.3), () => {
    traceOval(context, { x: 27, y: 37 }, 3.2, 13, 0.2, 0);
    traceOval(context, { x: 37, y: 37 }, 3.2, 13, -0.2, 0);
  });
  context.restore();
}
