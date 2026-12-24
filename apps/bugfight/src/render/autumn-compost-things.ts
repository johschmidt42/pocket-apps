import { autumnShade } from "./autumn-form-kit.ts";
import type { CapLook } from "./forest-caps.ts";
import { ORIGIN, type Context, type Random } from "./greenhouse-form-kit.ts";
import { fill, FULL, glow, stroke, traceBlade, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blade, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { traceRibbon } from "./pond-form-kit.ts";

/**
 * The waste of the kitchen on the compost heap of the autumn garden: curled peels, broken shells of eggs, an old skin of a
 * banana, and empty cobs of corn. All is painted around (0, 0), straight from above, in brown and gray: nothing here shows
 * more than an enemy.
 */

/** The honey mushrooms that grow out of the old wood: a dull tan. */
export const HONEY_CAP: CapLook = {
  cap: { hue: 28, saturation: 30, lightness: 22 },
  middle: { hue: 24, saturation: 36, lightness: 16 },
  rim: { hue: 36, saturation: 24, lightness: 28 },
  skin: "stripes",
};

/** Paints a long curled peel of the length `length`: its skin at one side, its pale flesh at the other as it turns over. */
export function paintPeel(context: Context, random: Random, length: number, skin: Tone): void {
  const start = random() * FULL;
  // A long peel rolls up. A short one only bends.
  const rolls = random() < 0.4;
  const [turns, inner] = rolls
    ? [8.5, 0.13]
    : [between(random, 1.3, 2.6), between(random, 0.24, 0.34)];
  const line: Point[] = Array.from({ length: 46 }, (_, step) =>
    away(
      ORIGIN,
      start + (step / 45) * turns,
      length * (inner + ((rolls ? 0.3 : 0.05) * step) / 45),
    ),
  );
  const flesh: Tone = {
    hue: skin.hue + 14,
    saturation: skin.saturation * 0.55,
    lightness: skin.lightness + 5,
  };
  const wide = length * (rolls ? 0.1 : 0.15);
  const width = (part: number) =>
    wide * Math.sin(Math.PI * Math.min(Math.max(part, 0.03), 0.97)) ** 0.4;
  const moved = (by: number) => line.map(({ x, y }) => ({ x: x + by, y: y + by * 1.3 }));
  fill(context, autumnShade(0.45), () => {
    traceRibbon(context, moved(wide * 0.5), (part) => width(part) * 1.1);
  });
  fill(context, toneColor(flesh, -2), () => {
    traceRibbon(context, line, width);
  });
  // The skin covers another part of the width at each place: thus the band looks as if it turns.
  fill(context, toneColor(skin, 0), () => {
    traceRibbon(
      context,
      moved(wide * 0.1),
      (part) => width(part) * (0.62 + 0.3 * Math.sin(part * 11 + start)),
    );
  });
  fill(context, toneColor(skin, 11, 0.5), () => {
    traceRibbon(context, moved(-wide * 0.16), (part) => width(part) * 0.2);
  });
}

/** Paints a half shell of an egg: a gray tan bowl with a broken edge, dark inside. */
export function paintEggshell(context: Context, random: Random, radius: number): void {
  const tone: Tone = { hue: 30, saturation: 14, lightness: 40 };
  const edge = Array.from({ length: 22 }, (_, step) =>
    away(ORIGIN, (step / 22) * FULL, radius * (step % 2 === 0 ? 1 : between(random, 0.78, 0.98))),
  );
  fill(context, autumnShade(0.5), () => {
    traceOval(context, { x: radius * 0.22, y: radius * 0.3 }, radius * 1.05, radius, 0, 0);
  });
  fill(
    context,
    glow(context, { x: -radius * 0.4, y: -radius * 0.5 }, 0, radius * 1.7, [
      toneColor(tone, 7),
      toneColor(tone, -3),
      toneColor(tone, -15),
    ]),
    () => {
      traceLine(context, edge, 0, true);
    },
  );
  fill(
    context,
    glow(context, { x: radius * 0.28, y: radius * 0.34 }, 0, radius * 1.3, [
      toneColor(tone, 1),
      toneColor(tone, -11),
      toneColor(tone, -24),
    ]),
    () => {
      traceLine(
        context,
        edge.map(({ x, y }) => ({ x: x * 0.86, y: y * 0.86 })),
        0,
        true,
      );
    },
  );
}

/** Paints an old skin of a banana: four brown flaps around the stalk. */
export function paintBananaSkin(context: Context, random: Random, size: number): void {
  const start = random() * FULL;
  const tone: Tone = { hue: 34, saturation: 36, lightness: 21 };
  for (let flap = 0; flap < 4; flap++) {
    const angle = start + flap * 1.35 + between(random, -0.2, 0.2);
    const shape = blade(
      ORIGIN,
      angle,
      size * between(random, 0.8, 1.1),
      size * 0.26,
      size * 0.22,
      size * between(random, -0.24, 0.24),
    );
    const inside = flap % 2 === 0;
    const own: Tone = inside ? { hue: 40, saturation: 24, lightness: 33 } : tone;
    fill(context, autumnShade(0.45), () => {
      traceBlade(context, shape, size * 0.07);
    });
    fill(context, toneColor(own, 0), () => {
      traceBlade(context, shape, 0);
    });
    stroke(context, toneColor(own, inside ? -10 : -9, 0.6), size * 0.02, () => {
      context.moveTo(0, 0);
      context.quadraticCurveTo(
        (shape.outer.x + shape.inner.x) / 2,
        (shape.outer.y + shape.inner.y) / 2,
        shape.tip.x,
        shape.tip.y,
      );
    });
    fill(context, hsl(24, 40, 8, 0.6), () => {
      for (let mark = 0; mark < 5; mark++) {
        const part = between(random, 0.2, 0.75);
        const at = {
          x: ((shape.outer.x + shape.inner.x) / 2) * 1.5 * part,
          y: ((shape.outer.y + shape.inner.y) / 2) * 1.5 * part,
        };
        traceOval(context, at, size * between(random, 0.015, 0.05), size * 0.02, angle, 0);
      }
    });
  }
  fill(context, hsl(26, 36, 11), () => {
    traceOval(context, ORIGIN, size * 0.12, size * 0.1, start, 0);
  });
}

/** Paints an empty cob of corn along a random direction: rows of small dark sockets on a gray tan stick. */
export function paintCob(context: Context, random: Random, length: number): void {
  context.save();
  context.rotate(random() * FULL);
  const half = length * 0.12;
  const tone: Tone = { hue: 32, saturation: 24, lightness: 30 };
  const body = context.createLinearGradient(0, -half, 0, half);
  body.addColorStop(0, toneColor(tone, 3));
  body.addColorStop(0.4, toneColor(tone, 5));
  body.addColorStop(1, toneColor(tone, -14));
  fill(context, autumnShade(0.5), () => {
    context.roundRect(-length / 2 + 6, -half + 9, length, half * 2, half);
  });
  fill(context, body, () => {
    context.roundRect(-length / 2, -half, length, half * 2, half);
  });
  for (const [color, by, size] of [
    [toneColor(tone, -15), 0, 0.2],
    [toneColor(tone, 9, 0.6), -0.09, 0.1],
  ] as const) {
    fill(context, color, () => {
      for (let row = -3; row <= 3; row++) {
        const y = half * Math.sin((row / 3.6) * (Math.PI / 2));
        const flat = Math.cos((row / 3.6) * (Math.PI / 2));
        for (let x = -length * 0.43; x < length * 0.44; x += half * 0.5) {
          traceOval(
            context,
            { x: x + (row % 2 === 0 ? half * 0.25 : 0) + by * half, y: y + by * half },
            half * size,
            half * size * Math.max(flat, 0.35),
            0,
            0,
          );
        }
      }
    });
  }
  context.restore();
}
