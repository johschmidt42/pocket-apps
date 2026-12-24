import { autumnShade } from "./autumn-form-kit.ts";
import { crack } from "./forest-form-shapes.ts";
import { ORIGIN, type Context, type Random } from "./greenhouse-form-kit.ts";
import { within } from "./nest-form-kit.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";

/** The puddles of the autumn garden, painted around (0, 0): with open water, or with thin ice after the first frost. */

/** The outline of a puddle: long, with soft bays, as water fills a hollow. */
export function puddleOutline(random: Random, radius: number): Point[] {
  const turn = random() * FULL;
  const phases = [random() * FULL, random() * FULL, random() * FULL];
  const [two = 0, three = 0, five = 0] = phases;
  return Array.from({ length: 72 }, (_, step) => {
    const angle = (step / 72) * FULL;
    const reach =
      0.82 +
      0.15 * Math.sin(2 * angle + two) +
      0.09 * Math.sin(3 * angle + three) +
      0.035 * Math.sin(5 * angle + five);
    return away(ORIGIN, angle + turn, radius * reach);
  });
}

/** Paints a puddle of about the radius `radius`: wet ground around it, dark water, and the pale sky in it. */
export function paintAutumnPuddle(
  context: Context,
  random: Random,
  radius: number,
  water: Tone,
  ice = false,
): void {
  const outline = puddleOutline(random, radius);
  const trace =
    (grow: number, by = 0) =>
    () => {
      traceLine(
        context,
        outline.map(({ x, y }) => ({ x: x * (1 + grow) + by, y: y * (1 + grow) + by * 1.3 })),
        0,
        true,
      );
    };
  // The wet ground, darker to the water.
  for (const [grow, alpha] of [
    [0.26, 0.12],
    [0.18, 0.15],
    [0.1, 0.2],
    [0.035, 0.3],
  ] as const) {
    fill(context, autumnShade(alpha), trace(grow));
  }
  const sky = context.createLinearGradient(
    -radius * 0.7,
    -radius * 0.9,
    radius * 0.6,
    radius * 0.8,
  );
  sky.addColorStop(0, toneColor(water, -13));
  sky.addColorStop(0.45, toneColor(water, -5));
  sky.addColorStop(1, toneColor(water, 1));
  fill(context, sky, trace(0));
  within(context, trace(0), () => {
    // The bank at the side of the light throws its shade on the water.
    for (const [wide, alpha] of [
      [0.26, 0.1],
      [0.14, 0.15],
      [0.05, 0.2],
    ] as const) {
      stroke(context, autumnShade(alpha), radius * wide, trace(0, -radius * 0.03));
    }
    if (ice) {
      paintIce(context, random, radius, water);
      return;
    }
    // Clouds in the water: soft pale patches, all from the lower right.
    for (let cloud = 0; cloud < 4; cloud++) {
      const at = {
        x: radius * between(random, -0.2, 0.55),
        y: radius * between(random, -0.1, 0.55),
      };
      const wide = radius * between(random, 0.22, 0.42);
      fill(
        context,
        glow(context, at, 0, wide, [
          toneColor(water, 10, 0.3),
          toneColor(water, 9, 0.14),
          toneColor(water, 8, 0),
        ]),
        () => {
          traceOval(context, at, wide, wide * 0.6, -0.5, 0);
        },
      );
    }
    // Three rings of a drop that fell from a leaf.
    const drop = away(ORIGIN, random() * FULL, radius * 0.3);
    for (const [ring, alpha] of [
      [0.08, 0.32],
      [0.15, 0.22],
      [0.23, 0.12],
    ] as const) {
      stroke(context, toneColor(water, 22, alpha), 1.6, () => {
        traceOval(context, drop, radius * ring, radius * ring * 0.94, 0, 0);
      });
    }
  });
}

/** The thin ice on a puddle: pale rings as the water sank under it, air under it, long needles, and some cracks. */
function paintIce(context: Context, random: Random, radius: number, water: Tone): void {
  const middle = away(ORIGIN, random() * FULL, radius * 0.18);
  for (let ring = 0; ring < 5; ring++) {
    const size = radius * (0.26 + ring * 0.17);
    const shape = blob(random, middle, size, 0.14, 12, 0.84, random() * 0.6);
    stroke(
      context,
      toneColor(water, 15 - ring, 0.26),
      radius * between(random, 0.018, 0.05),
      () => {
        traceBlob(context, shape, 0);
      },
    );
    if (ring % 2 === 0) {
      fill(context, toneColor(water, 12, 0.13), () => {
        traceBlob(context, shape, 0);
      });
    }
  }
  // Needles of ice from the edge to the middle.
  stroke(context, toneColor(water, 22, 0.32), 1.4, () => {
    for (let needle = 0; needle < 34; needle++) {
      const angle = random() * FULL;
      const from = away(ORIGIN, angle, radius * between(random, 0.5, 1.05));
      const to = away(
        from,
        angle + Math.PI + between(random, -0.6, 0.6),
        radius * between(random, 0.12, 0.4),
      );
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    }
  });
  for (let line = 0; line < 4; line++) {
    const angle = line * 1.7 + random();
    const shape = crack(random, middle, angle, radius * between(random, 0.5, 0.95), 4.5);
    fill(context, hsl(water.hue, 12, 8, 0.6), () => {
      traceLine(context, shape, 0, true);
    });
    stroke(context, toneColor(water, 26, 0.4), 1.2, () => {
      traceLine(
        context,
        shape.map(({ x, y }) => ({ x: x - 1.6, y: y - 2 })),
        0,
      );
    });
  }
  fill(context, toneColor(water, 22, 0.32), () => {
    for (let bubble = 0; bubble < 26; bubble++) {
      const size = radius * between(random, 0.008, 0.03);
      traceOval(
        context,
        away(middle, random() * FULL, radius * 0.55 * Math.sqrt(random())),
        size,
        size,
        0,
        0,
      );
    }
  });
}
