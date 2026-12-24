import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { between, blob, hsl, type Point } from "./paint-shapes.ts";

/**
 * The painted slabs of slate on which the whip spiders ride (`spinners-view.ts`), from above, side by side on one sheet:
 * three broken slabs, each with its sling of silk, and a soft shadow. A slab has thin layers at its edge, a lit rim at the
 * top left, scratches and some pale lichen. No outlines: soft volume.
 */

type Context = CanvasRenderingContext2D;

export const SLATE_FRAMES = { slab: 0, shadow: 3 } as const;
/** The number of the different slabs. */
export const SLATE_KINDS = 3;
export const SLATE_FRAME_COUNT = 4;
/** Half the side of a picture, in field units. */
export const SLATE_HALF = 84;
const SIDE = SLATE_HALF * 2;
const MIDDLE = { x: 0, y: 0 };

/** The outline of a slab: broken along straight edges, wider than high. */
function outline(random: () => number): Point[] {
  return blob(random, MIDDLE, 68, 0.13, 9, 0.82, between(random, -0.2, 0.2));
}

const shifted = (corners: Point[], scale: number, x: number, y: number): Point[] =>
  corners.map((corner) => ({ x: corner.x * scale + x, y: corner.y * scale + y }));

/** A soft edge: short lines with round corners between the corners of the slab. */
function traceSlab(context: Context, corners: Point[]): void {
  corners.forEach((corner, index) => {
    const next = corners[(index + 1) % corners.length] ?? corner;
    const near = { x: corner.x * 0.8 + next.x * 0.2, y: corner.y * 0.8 + next.y * 0.2 };
    const far = { x: corner.x * 0.2 + next.x * 0.8, y: corner.y * 0.2 + next.y * 0.8 };
    if (index === 0) context.moveTo(near.x, near.y);
    context.lineTo(far.x, far.y);
    const after = corners[(index + 2) % corners.length] ?? next;
    context.quadraticCurveTo(
      next.x,
      next.y,
      next.x * 0.8 + after.x * 0.2,
      next.y * 0.8 + after.y * 0.2,
    );
  });
  context.closePath();
}

function paintSlab(context: Context, seed: number): void {
  const random = cosmeticRandom(seed);
  const corners = outline(random);
  // The layers under the top one look out at the bottom right, darker and darker.
  for (const [scale, by, light] of [
    [1.0, 7, 9],
    [0.99, 4.4, 14],
    [0.985, 2, 19],
  ] as const) {
    fill(context, hsl(150, 5, light), () => {
      traceSlab(context, shifted(corners, scale, by * 0.8, by));
    });
  }
  const top = shifted(corners, 0.965, -1, -1.6);
  // The top: warm grey-green slate, light at the top left.
  fill(
    context,
    glow(context, { x: -30, y: -34 }, 0, 128, [hsl(95, 5, 49), hsl(120, 4, 37), hsl(150, 6, 22)]),
    () => {
      traceSlab(context, top);
    },
  );
  context.save();
  context.beginPath();
  traceSlab(context, top);
  context.clip();
  // Flakes that broke off: a lit edge and a dark edge on each one.
  for (let index = 0; index < 5; index++) {
    const center = { x: between(random, -52, 52), y: between(random, -42, 42) };
    const flake = blob(
      random,
      center,
      between(random, 13, 30),
      0.3,
      8,
      0.6,
      between(random, -0.5, 0.5),
    );
    fill(context, hsl(140, 9, 15, 0.3), () => {
      traceBlob(context, shifted(flake, 1, 1.6, 2), 0);
    });
    fill(context, hsl(100, 5, between(random, 34, 45), 0.62), () => {
      traceBlob(context, flake, 0);
    });
  }
  // Fine scratches along its grain, and cracks.
  for (let index = 0; index < 26; index++) {
    const from = { x: between(random, -66, 50), y: between(random, -54, 54) };
    const long = between(random, 8, 34);
    stroke(context, hsl(120, 8, random() < 0.5 ? 56 : 17, 0.22), between(random, 0.6, 1.5), () => {
      traceLine(
        context,
        [from, { x: from.x + long, y: from.y + long * between(random, -0.32, -0.12) }],
        0,
      );
    });
  }
  // Pale lichen.
  for (let index = 0; index < 4; index++) {
    const center = { x: between(random, -54, 54), y: between(random, -44, 44) };
    for (let dot = 0; dot < 9; dot++) {
      const at = { x: center.x + between(random, -11, 11), y: center.y + between(random, -8, 8) };
      fill(context, hsl(95, 15, between(random, 48, 60), 0.4), () => {
        traceOval(
          context,
          at,
          between(random, 1.4, 4.2),
          between(random, 1.2, 3.4),
          random() * 3,
          0,
        );
      });
    }
  }
  context.restore();
  // The lit rim at the top left.
  context.save();
  context.beginPath();
  context.rect(-SLATE_HALF, -SLATE_HALF, SIDE, SLATE_HALF * 0.95);
  context.clip();
  stroke(context, hsl(100, 12, 66, 0.4), 1.8, () => {
    traceSlab(context, shifted(top, 0.985, 0.4, 0.6));
  });
  context.restore();
  // The sling: bands of silk around the slab, dull grey-green.
  for (const x of [-38, 36]) {
    for (let thread = 0; thread < 6; thread++) {
      const off = between(random, -5, 5);
      const bow = between(random, -6, 6);
      stroke(context, hsl(108, 9, between(random, 52, 68), 0.62), between(random, 0.8, 1.7), () => {
        context.moveTo(x + off, -46);
        context.quadraticCurveTo(x + off + bow, 0, x + off * 0.6, 47);
      });
    }
  }
}

/** All pictures side by side. */
export function paintSlates(): HTMLCanvasElement {
  return canvasOf(SIDE * SLATE_FRAME_COUNT, SIDE, 1.7, (context) => {
    const at = (frame: number, paint: () => void) => {
      context.save();
      context.translate((frame + 0.5 - SLATE_FRAME_COUNT / 2) * SIDE, 0);
      context.beginPath();
      context.rect(-SLATE_HALF, -SLATE_HALF, SIDE, SIDE);
      context.clip();
      paint();
      context.restore();
    };
    [4127, 881, 2903].forEach((seed, index) => {
      at(SLATE_FRAMES.slab + index, () => {
        paintSlab(context, seed);
      });
    });
    at(SLATE_FRAMES.shadow, () => {
      const colors = ["rgba(4, 6, 5, 0.75)", "rgba(4, 6, 5, 0.55)", "rgba(4, 6, 5, 0)"];
      fill(context, glow(context, MIDDLE, 0, 82, colors), () => {
        context.arc(0, 0, 82, 0, FULL);
      });
    });
  });
}
