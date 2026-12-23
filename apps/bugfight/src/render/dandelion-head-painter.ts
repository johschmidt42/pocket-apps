import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  fill,
  FULL,
  glow,
  stroke,
  traceBlade,
  traceBlob,
  traceLine,
  traceOval,
} from "./paint-canvas.ts";
import { away, between, blade, blob, fan, hsl, type Point } from "./paint-shapes.ts";
import { seedSpiral } from "./sunflower-shapes.ts";

/**
 * The painted pictures of the clocks of the giant dandelions in the forest (chapter 2), from above. They have the same frames as
 * the ripe sunflower heads (`HeadPictures` in `seedhead-painter.ts`): the green bracts, the clock in three steps (bald, half
 * full, a full ball of fine stars), the thin hollow stalk along +x, a leaf with teeth, a seed on its parachute, a bit of fluff
 * and the soft light of a ripe clock. The white is cool: the pollen is golden, and the stones of Seven are warm.
 */

type Context = CanvasRenderingContext2D;

const MIDDLE: Point = { x: 0, y: 0 };
/** The radius of the full ball, and of the bald bottom of the flower in its middle. */
const BALL = 82;
const BOTTOM = 17;
const STARS = 150;

/** The white of the fluff: `light` moves it to the light or to the shade. */
const fluff = (light: number, alpha: number) => hsl(205, 16, 84 + light, alpha);

/** The bracts hang down behind the ball: only a bald clock shows them well. */
export function paintBracts(context: Context, seed: number): void {
  const random = cosmeticRandom(seed);
  for (const [count, long, light] of [
    [13, 44, 19],
    [11, 32, 27],
  ] as const) {
    for (const angle of fan(random, count, 0.5)) {
      const base = away(MIDDLE, angle, BOTTOM * 0.6);
      const shape = blade(
        base,
        angle,
        long * between(random, 0.85, 1.1),
        9,
        12,
        between(random, -6, 6),
      );
      fill(context, hsl(96, 34, light - 5 * Math.sin(angle + Math.PI / 4)), () => {
        traceBlade(context, shape, 0);
      });
    }
  }
}

/** The clock. `ripe` goes from 0 (bald) to 1 (a full ball): its stars grow from the edge to the middle. */
export function paintClock(context: Context, ripe: number): void {
  const random = cosmeticRandom(4177);
  if (ripe > 0) {
    // The ball lets a little of the ground through.
    const light = { x: -BALL * 0.35, y: -BALL * 0.4 };
    const body = [fluff(8, 0.62 * ripe), fluff(-8, 0.46 * ripe), fluff(-34, 0.4 * ripe)];
    fill(context, glow(context, light, 0, BALL * 1.45, body), () => {
      traceBlob(context, blob(random, MIDDLE, BALL * 0.95, 0.03, 28), 0);
    });
  }
  const bottom = [hsl(48, 26, 62), hsl(42, 26, 46), hsl(34, 30, 26)];
  fill(context, glow(context, { x: -5, y: -6 }, 0, BOTTOM * 1.5, bottom), () => {
    traceOval(context, MIDDLE, BOTTOM, BOTTOM, 0, 0);
  });
  fill(context, hsl(30, 34, 20, 0.75), () => {
    for (const { center } of seedSpiral(MIDDLE, BOTTOM * 0.9, 40)) {
      traceOval(context, center, 1.2, 1.2, 0, 0);
    }
  });
  const stars = seedSpiral(MIDDLE, 1, STARS, 0.3)
    .filter(() => random() < ripe * 1.2 - 0.1)
    .map(({ angle, part }) => ({
      angle,
      // A ball from above: its stars are close together at the edge.
      far: Math.sin((part * Math.PI) / 2),
      grown: between(random, 0.9, 1.1) * (0.6 + 0.4 * ripe),
    }));
  stroke(context, fluff(-26, 0.5), 1, () => {
    for (const { angle, far } of stars) {
      traceLine(
        context,
        [away(MIDDLE, angle, BOTTOM * 0.7 * far), away(MIDDLE, angle, BALL * 0.9 * far)],
        0,
      );
    }
  });
  // The seeds sit at the bottom of the stalks.
  fill(context, hsl(26, 36, 24, 0.9), () => {
    for (const { angle, far } of stars) {
      traceOval(context, away(MIDDLE, angle, BOTTOM + 9 * far), 3.4, 1.3, angle, 0);
    }
  });
  for (const { angle, far, grown } of stars) {
    const tip = away(MIDDLE, angle, BALL * 0.9 * far);
    const lit = -9 * Math.sin(angle + Math.PI / 4) * far;
    // A star at the edge shows from its side: it is flat.
    const flat = Math.sqrt(1 - (far * 0.85) ** 2);
    const across = { x: -Math.sin(angle), y: Math.cos(angle) };
    const along = { x: Math.cos(angle), y: Math.sin(angle) };
    stroke(context, fluff(4 + lit, 0.82), 1.05, () => {
      for (const ray of fan(random, 11, 0.4)) {
        const on = Math.cos(ray) * 13 * grown * flat;
        const by = Math.sin(ray) * 13 * grown;
        const end = {
          x: tip.x + along.x * on + across.x * by,
          y: tip.y + along.y * on + across.y * by,
        };
        traceLine(context, [tip, end], 0);
      }
    });
    fill(context, fluff(10, 0.9), () => {
      traceOval(context, tip, 1.5, 1.5, 0, 0);
    });
  }
}

/** The stalk along +x: a thin hollow tube, green with a red-brown shine. The head hides its right end. */
export function paintTube(context: Context, half: number): void {
  const body = context.createLinearGradient(0, -8, 0, 8);
  body.addColorStop(0, hsl(70, 30, 50));
  body.addColorStop(0.45, hsl(62, 28, 36));
  body.addColorStop(1, hsl(24, 32, 18));
  fill(context, body, () => {
    context.moveTo(-half, -8);
    context.quadraticCurveTo(0, -5, half, -6);
    context.lineTo(half, 6);
    context.quadraticCurveTo(0, 5, -half, 8);
    context.closePath();
  });
  stroke(context, hsl(70, 34, 68, 0.4), 1.3, () => {
    context.moveTo(-half, -3.6);
    context.quadraticCurveTo(0, -2, half, -2.6);
  });
}

/** One leaf along +x with large teeth that point back to its base. */
export function paintToothedLeaf(context: Context): void {
  const teeth = 6;
  const start = -88;
  const long = 172;
  const edge = (side: number) =>
    Array.from({ length: teeth * 2 + 1 }, (_, step) => {
      const part = 0.08 + (0.92 * step) / (teeth * 2);
      const wide = 34 * Math.sin(Math.PI * part ** 1.25) ** 0.8;
      const tooth = step % 2 === 1;
      return {
        x: start + long * (tooth ? part - 0.05 : part),
        y: side * wide * (tooth ? 1 : 0.38),
      };
    });
  const outline = [{ x: start, y: 0 }, ...edge(-1), ...edge(1).reverse()];
  const colors = [hsl(94, 38, 34), hsl(98, 38, 27), hsl(104, 38, 18)];
  fill(context, glow(context, { x: -20, y: -16 }, 0, 110, colors), () => {
    traceLine(context, outline, 0, true);
  });
  fill(context, "rgba(10, 26, 8, 0.24)", () => {
    traceLine(context, [{ x: start, y: 0 }, ...edge(1)], 0, true);
  });
  stroke(context, hsl(78, 30, 56, 0.7), 3, () => {
    traceLine(
      context,
      [
        { x: start, y: 0 },
        { x: start + long * 0.93, y: 0 },
      ],
      0,
    );
  });
}

/** A seed on its parachute, along +x: the brown seed flies in front, the white umbrella behind it. */
export function paintParachute(context: Context): void {
  const hub = { x: -8, y: 0 };
  fill(
    context,
    glow(context, { x: -44, y: 0 }, 0, 58, [fluff(6, 0.5), fluff(6, 0.3), fluff(6, 0)]),
    () => {
      traceOval(context, { x: -44, y: 0 }, 58, 58, 0, 0);
    },
  );
  stroke(context, fluff(6, 0.95), 4.5, () => {
    for (let ray = -6; ray <= 6; ray++) {
      const angle = Math.PI + ray * 0.2;
      traceLine(context, [hub, away(hub, angle, 78 - Math.abs(ray) * 2.4)], 0);
    }
  });
  stroke(context, fluff(-6, 1), 6, () => {
    traceLine(context, [hub, { x: 48, y: 0 }], 0);
  });
  fill(context, hsl(28, 44, 26), () => {
    traceOval(context, { x: 62, y: 0 }, 26, 11, 0, 0);
  });
  fill(context, hsl(36, 44, 56, 0.8), () => {
    traceOval(context, { x: 60, y: -4 }, 17, 3.4, 0, 0);
  });
}

/** A bit of fluff: a small loose star. */
export function paintFluff(context: Context): void {
  const random = cosmeticRandom(63);
  stroke(context, fluff(8, 0.9), 7, () => {
    for (const angle of fan(random, 9, 0.5)) {
      traceLine(context, [MIDDLE, away(MIDDLE, angle, between(random, 56, 84))], 0);
    }
  });
}

/** The soft light of a ripe clock: pale, not golden. */
export function paintPaleShine(context: Context): void {
  const colors = [0.42, 0.42, 0.36, 0.22, 0.09, 0.02, 0].map(
    (part) => `rgba(214, 232, 255, ${String(part)})`,
  );
  fill(context, glow(context, MIDDLE, 0, 98, colors), () => {
    context.arc(0, 0, 98, 0, FULL);
  });
}
