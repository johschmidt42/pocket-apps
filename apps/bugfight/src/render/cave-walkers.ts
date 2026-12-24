import { fill, glow, stroke, traceOval } from "./paint-canvas.ts";
import { hsl, toneColor, type Tone } from "./paint-shapes.ts";

/**
 * The two small walkers of the forms of the cave (`workers.ts`): the beetle that lives in the guano of the bats, and the
 * blind shrimp of the black lake. Each paints one picture of 64 pixels for the sheet of the walkers (`workers-view.ts`),
 * with its head up. `step` (0 or 1) is the step of its legs.
 */

/** The beetle: a dull red brown that is lighter than the guano. */
export const BEETLE_TONE: Tone = { hue: 18, saturation: 30, lightness: 22 };
/** The shrimp: clear and pale, as all that lives without light. */
export const SHRIMP_TONE: Tone = { hue: 60, saturation: 10, lightness: 66 };

/** Paints one beetle: six short legs, a broad shield, and two domed wing cases with a dull light. */
export function paintBeetleWalker(
  context: CanvasRenderingContext2D,
  left: number,
  step: number,
): void {
  context.save();
  context.translate(left, 0);
  context.filter = "blur(2px)";
  fill(context, hsl(260, 30, 3, 0.55), () => {
    traceOval(context, { x: 35, y: 37 }, 14, 20, 0, 0);
  });
  context.filter = "none";
  stroke(context, toneColor(BEETLE_TONE, -12), 2.6, () => {
    for (const side of [-1, 1]) {
      [16, 30, 44].forEach((y, leg) => {
        const swing = ((leg + (side > 0 ? 1 : 0) + step) % 2 === 0 ? -3 : 3) * 0.9;
        context.moveTo(32 + side * 9, y + 4);
        context.lineTo(32 + side * 17, y + (leg - 1) * 4 + swing);
        context.lineTo(32 + side * 21, y + (leg - 1) * 9 + swing);
      });
      context.moveTo(32 + side * 3, 11);
      context.quadraticCurveTo(32 + side * 8, 6, 32 + side * 12, 4);
    }
  });
  const dome = (x: number, y: number, wide: number, high: number) =>
    glow(context, { x: x - wide * 0.4, y: y - high * 0.45 }, 0, high * 1.9, [
      toneColor(BEETLE_TONE, 22),
      toneColor(BEETLE_TONE, 3),
      toneColor(BEETLE_TONE, -12),
    ]);
  for (const [y, wide, high] of [
    [12, 6, 5],
    [38, 12.5, 17],
    [20, 11, 7],
  ] as const) {
    fill(context, dome(32, y, wide, high), () => {
      traceOval(context, { x: 32, y }, wide, high, 0, 0);
    });
  }
  stroke(context, toneColor(BEETLE_TONE, -14, 0.8), 1.2, () => {
    context.moveTo(32, 27);
    context.lineTo(32, 54);
  });
  stroke(context, toneColor(BEETLE_TONE, -10, 0.45), 0.8, () => {
    for (const x of [-7, -3.5, 3.5, 7]) {
      context.moveTo(32 + x, 28);
      context.lineTo(32 + x * 0.8, 50);
    }
  });
  context.restore();
}

/** Paints one shrimp: a clear long body of rings, very long feelers, thin legs and a small fan as its tail. */
export function paintShrimpWalker(
  context: CanvasRenderingContext2D,
  left: number,
  step: number,
): void {
  context.save();
  context.translate(left, 0);
  const bend = step === 0 ? -1.5 : 1.5;
  stroke(context, toneColor(SHRIMP_TONE, 0, 0.55), 0.9, () => {
    for (const side of [-1, 1]) {
      context.moveTo(32 + side * 1.5, 18);
      context.quadraticCurveTo(32 + side * 9, 8, 32 + side * 20, 5 + bend * side);
      context.moveTo(32 + side, 17);
      context.quadraticCurveTo(32 + side * 4, 8, 32 + side * 5, 2);
      for (const y of [25, 29, 33]) {
        context.moveTo(32 + side * 3, y);
        context.lineTo(32 + side * 10, y + 3 + bend * side);
      }
    }
  });
  fill(context, toneColor(SHRIMP_TONE, -10, 0.5), () => {
    for (const turn of [-0.5, 0, 0.5]) {
      traceOval(context, { x: 32 + turn * 9 + bend, y: 55 - Math.abs(turn) * 3 }, 2.2, 5, -turn, 0);
    }
  });
  // The body: rings that get smaller to the tail.
  for (let ring = 7; ring >= 0; ring--) {
    const part = ring / 7;
    const at = { x: 32 + bend * part * part, y: 21 + ring * 4.2 };
    const wide = 4.8 * (1 - 0.5 * part);
    fill(
      context,
      glow(context, { x: at.x - 1.6, y: at.y - 1.6 }, 0, wide * 1.8, [
        toneColor(SHRIMP_TONE, 10, 0.9),
        toneColor(SHRIMP_TONE, -6, 0.75),
        toneColor(SHRIMP_TONE, -26, 0.6),
      ]),
      () => {
        traceOval(context, at, wide, 3.6, 0, 0);
      },
    );
  }
  // The dark line of what it ate: it shows through the clear body.
  stroke(context, hsl(30, 16, 26, 0.5), 1.1, () => {
    context.moveTo(32, 21);
    context.quadraticCurveTo(32, 36, 32 + bend, 48);
  });
  context.restore();
}
