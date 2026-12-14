import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, stroke, traceLine, traceOval } from "./paint-canvas.ts";
import { between, FULL, hsl, litRim } from "./paint-shapes.ts";
import { lilyPad, padVeins } from "./pond-shapes.ts";

/**
 * One big lily pad of the arena of the Emperor Dragonfly (`dragonfly-marks-view.ts`), seen from above: a thick green leaf
 * with its cut, light veins, a red rim that bends up, drops of water on it, and its shadow in the water. It is clearer than
 * the pads of the painted pond: the dragonfly lands on it. `flower`: a white water lily grows at its edge.
 */

/** The size of the picture in pixels. The pad has the radius `PAD_PART` of half the picture. */
export const PAD_PICTURE = 512;
export const PAD_PART = 0.8;

const CENTER = { x: 0, y: 0 };
const RADIUS = 100;

export function paintLilyPad(
  context: CanvasRenderingContext2D,
  seed: number,
  flower: boolean,
): void {
  const random = cosmeticRandom(seed);
  const scale = (PAD_PICTURE * PAD_PART) / 2 / RADIUS;
  context.setTransform(scale, 0, 0, scale, PAD_PICTURE / 2, PAD_PICTURE / 2);
  context.lineJoin = "round";
  context.lineCap = "round";
  const notch = between(random, 0.2, FULL - 0.2);
  const outline = lilyPad(random, CENTER, RADIUS, notch, 44, 0.025);
  const hue = between(random, 108, 124);

  // The shadow in the water: two steps, soft enough without a blur.
  for (const [grow, alpha] of [
    [1.1, 0.16],
    [1.05, 0.24],
  ] as const) {
    context.save();
    context.translate(7, 11);
    context.scale(grow, grow);
    fill(context, `rgba(2, 18, 24, ${String(alpha)})`, () => {
      traceLine(context, outline, 0, true);
    });
    context.restore();
  }

  // The leaf: dark at its heart, light at its edge.
  const green = context.createRadialGradient(-18, -22, 6, 0, 0, RADIUS);
  green.addColorStop(0, hsl(hue + 12, 42, 20));
  green.addColorStop(0.55, hsl(hue + 4, 40, 26));
  green.addColorStop(1, hsl(hue - 8, 40, 33));
  fill(context, green, () => {
    traceLine(context, outline, 0, true);
  });

  context.save();
  context.beginPath();
  traceLine(context, outline, 0, true);
  context.clip();
  // Broad strokes of a brush between the veins.
  for (let index = 0; index < 26; index++) {
    const angle = random() * FULL;
    const far = between(random, 34, 84);
    fill(context, hsl(hue + between(random, -14, 12), 40, between(random, 20, 38), 0.28), () => {
      traceOval(
        context,
        { x: Math.cos(angle) * far, y: Math.sin(angle) * far },
        between(random, 12, 26),
        between(random, 3, 8),
        angle,
        0,
      );
    });
  }
  const veins = padVeins(CENTER, RADIUS, notch, 15);
  stroke(context, hsl(hue + 14, 46, 17, 0.55), 3, () => {
    for (const vein of veins) traceLine(context, vein, 1.6);
  });
  stroke(context, hsl(hue - 26, 48, 56, 0.75), 1.8, () => {
    for (const vein of veins) traceLine(context, vein, 0);
  });
  // The light of the sky on its upper left side.
  fill(context, hsl(hue - 24, 50, 70, 0.17), () => {
    traceOval(context, { x: -32, y: -36 }, 46, 26, -0.72, 0);
  });
  context.restore();

  // Its rim: red as on many water lilies, with a line of light inside.
  stroke(context, hsl(186, 60, 6, 0.9), 5.4, () => {
    traceLine(context, outline, 0, true);
  });
  stroke(context, hsl(12, 44, 30), 2.6, () => {
    traceLine(context, outline, 0, true);
  });
  stroke(context, hsl(hue - 30, 56, 62, 0.8), 1.8, () => {
    for (const line of litRim(outline, CENTER, 0.94)) traceLine(context, line, 0);
  });

  // Drops of water, each with a dark side and a point of light.
  for (let index = 0; index < 8; index++) {
    const angle = random() * FULL;
    const far = between(random, 26, 80);
    const at = { x: Math.cos(angle) * far, y: Math.sin(angle) * far };
    const size = between(random, 2, 4.6);
    fill(context, hsl(190, 50, 12, 0.45), () => {
      traceOval(context, { x: at.x + 0.9, y: at.y + 1.3 }, size, size, 0, 0);
    });
    fill(context, hsl(178, 46, 72, 0.75), () => {
      traceOval(context, at, size, size * 0.92, 0, 0);
    });
    fill(context, "#ffffff", () => {
      const light = { x: at.x - size * 0.3, y: at.y - size * 0.32 };
      traceOval(context, light, size * 0.3, size * 0.24, 0, 0);
    });
  }
  if (flower) paintFlower(context, { x: 62, y: -64 });
}

/** A white water lily: two rings of pointed petals and a pale green heart. */
function paintFlower(context: CanvasRenderingContext2D, at: { x: number; y: number }): void {
  const ring = (count: number, long: number, wide: number, turn: number, color: string) => {
    for (let index = 0; index < count; index++) {
      const angle = turn + (index / count) * FULL;
      const middle = {
        x: at.x + Math.cos(angle) * long * 0.5,
        y: at.y + Math.sin(angle) * long * 0.5,
      };
      context.fillStyle = color;
      context.strokeStyle = "#31534f";
      context.lineWidth = 1.5;
      context.beginPath();
      context.save();
      context.translate(middle.x, middle.y);
      context.rotate(angle);
      context.moveTo(-long * 0.5, 0);
      context.quadraticCurveTo(0, -wide, long * 0.5, 0);
      context.quadraticCurveTo(0, wide, -long * 0.5, 0);
      context.restore();
      context.fill();
      context.stroke();
    }
  };
  ring(10, 30, 11, 0.1, "#c9dcd8");
  ring(8, 23, 10, 0.5, "#eef6f3");
  ring(6, 14, 7, 0.2, "#ffffff");
  fill(context, "#a9c98a", () => {
    traceOval(context, at, 4.4, 4.4, 0, 0);
  });
}
