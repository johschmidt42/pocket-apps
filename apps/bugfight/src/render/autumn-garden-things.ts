import { autumnShade } from "./autumn-form-kit.ts";
import { ORIGIN, type Context, type Random } from "./greenhouse-form-kit.ts";
import { within } from "./nest-form-kit.ts";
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
import { away, between, blade, blob, hsl, toneColor, type Tone } from "./paint-shapes.ts";

/**
 * Things of the autumn garden that more than one form shows, or that belong to its beds: a head of cabbage, the feather of
 * a crow, a wooden stake, and the rake for the leaves. All are painted around (0, 0), straight from above.
 */

/** Paints one round leaf of a cabbage that reaches from `from` to `to` (parts of the radius) in the direction `angle`. */
function paintCabbageLeaf(
  context: Context,
  random: Random,
  radius: number,
  angle: number,
  reach: number,
  tone: Tone,
): void {
  const middle = away(ORIGIN, angle, reach * 0.52);
  const shape = blob(random, middle, reach * 0.6, 0.1, 14, 0.86, angle + Math.PI / 2);
  const lit = -(Math.cos(angle) * 0.6 + Math.sin(angle) * 0.8);
  fill(context, autumnShade(0.4), () => {
    traceBlob(
      context,
      shape.map(({ x, y }) => ({ x: x + radius * 0.05, y: y + radius * 0.07 })),
      0,
    );
  });
  fill(
    context,
    glow(context, middle, 0, reach * 0.72, [
      toneColor(tone, lit * 3 - 3),
      toneColor(tone, lit * 4),
      toneColor(tone, lit * 5 + 6),
    ]),
    () => {
      traceBlob(context, shape, 0);
    },
  );
  within(
    context,
    () => {
      traceBlob(context, shape, 0);
    },
    () => {
      const foot = away(ORIGIN, angle, reach * 0.06);
      stroke(context, toneColor(tone, 13, 0.6), radius * 0.035, () => {
        const tip = away(ORIGIN, angle, reach * 1.02);
        context.moveTo(foot.x, foot.y);
        context.lineTo(tip.x, tip.y);
      });
      stroke(context, toneColor(tone, 12, 0.4), radius * 0.018, () => {
        for (const part of [0.25, 0.42, 0.6, 0.78]) {
          for (const side of [-1, 1]) {
            const from = away(ORIGIN, angle, reach * part);
            const to = away(from, angle + side * 0.85, reach * 0.46 * (1.15 - part));
            context.moveTo(from.x, from.y);
            context.lineTo(to.x, to.y);
          }
        }
      });
    },
  );
}

/** Paints a head of cabbage: loose leaves around a tight head. */
export function paintCabbage(context: Context, random: Random, radius: number, tone: Tone): void {
  fill(
    context,
    glow(context, { x: radius * 0.1, y: radius * 0.14 }, 0, radius * 1.25, [
      autumnShade(0.7),
      autumnShade(0.55),
      autumnShade(0),
    ]),
    () => {
      traceOval(context, { x: radius * 0.1, y: radius * 0.14 }, radius * 1.25, radius * 1.25, 0, 0);
    },
  );
  const start = random() * FULL;
  for (const [count, reach, lift] of [
    [6, 1, -5],
    [5, 0.78, -1],
    [4, 0.55, 3],
  ] as const) {
    for (let leaf = 0; leaf < count; leaf++) {
      const angle = start + reach * 5 + (leaf / count) * FULL + between(random, -0.2, 0.2);
      paintCabbageLeaf(
        context,
        random,
        radius,
        angle,
        radius * reach * between(random, 0.9, 1.05),
        { ...tone, lightness: tone.lightness + lift },
      );
    }
  }
  const light = { x: -radius * 0.1, y: -radius * 0.12 };
  fill(
    context,
    glow(context, light, 0, radius * 0.38, [
      toneColor(tone, 10),
      toneColor(tone, 5),
      toneColor(tone, -6),
    ]),
    () => {
      traceOval(context, ORIGIN, radius * 0.31, radius * 0.29, 0, 0);
    },
  );
  stroke(context, toneColor(tone, -8, 0.6), radius * 0.02, () => {
    context.arc(-radius * 0.04, radius * 0.05, radius * 0.22, start, start + 2.6);
  });
}

/** Paints the feather of a crow, `length` long: black brown with a dull shine, and a thin pale shaft. */
export function paintFeather(context: Context, random: Random, length: number): void {
  const angle = random() * FULL;
  const foot = away(ORIGIN, angle + Math.PI, length / 2);
  const vane = blade(
    away(foot, angle, length * 0.18),
    angle,
    length * 0.82,
    length * 0.09,
    length * 0.13,
    length * between(random, -0.09, 0.09),
  );
  fill(context, autumnShade(0.45), () => {
    traceBlade(context, vane, 4);
  });
  const tone: Tone = { hue: 220, saturation: 7, lightness: 10 };
  fill(context, toneColor(tone, 0), () => {
    traceBlade(context, vane, 0);
  });
  stroke(context, toneColor(tone, 9, 0.5), 1, () => {
    for (let barb = 0; barb < 17; barb++) {
      const from = away(foot, angle, length * (0.24 + 0.7 * (barb / 17)));
      for (const side of [-1, 1]) {
        const to = away(from, angle + side * 0.5, length * 0.09);
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
      }
    }
  });
  stroke(context, hsl(40, 8, 42), 1.8, () => {
    const tip = away(foot, angle, length * 0.9);
    context.moveTo(foot.x, foot.y);
    context.lineTo(tip.x, tip.y);
  });
}

/** Paints a wooden stake from above: its round end with rings, and its long faint shade. */
export function paintStake(context: Context, random: Random, radius: number): void {
  const wood: Tone = { hue: 32, saturation: 12, lightness: 27 };
  const shade = blade(ORIGIN, 0.92, radius * 5.5, radius * 1.9, radius * 1.5, 0);
  const fade = context.createLinearGradient(0, 0, radius * 3.4, radius * 4.4);
  fade.addColorStop(0, autumnShade(0.4));
  fade.addColorStop(1, autumnShade(0));
  fill(context, fade, () => {
    traceBlade(context, shade, 0);
  });
  for (const [grow, lift, by] of [
    [1.1, -13, 0.06],
    [0.98, 3, 0],
    [0.72, -3, 0],
    [0.62, 2, 0],
    [0.4, -4, 0],
    [0.32, 1, 0],
    [0.12, -8, 0],
  ] as const) {
    fill(context, toneColor(wood, lift), () => {
      traceOval(
        context,
        { x: radius * by, y: radius * by },
        radius * grow,
        radius * grow * 0.95,
        0.4,
        0,
      );
    });
  }
  const shape = blade(ORIGIN, random() * FULL, radius * 0.85, radius * 0.1, radius * 0.06, 0);
  fill(context, hsl(24, 24, 8, 0.8), () => {
    traceBlade(context, shape, 0);
  });
}

/** Paints a rake for leaves along x: a long wooden handle, and at its left end a fan of thin bent tines. */
export function paintLeafRake(context: Context, length: number): void {
  const wood: Tone = { hue: 30, saturation: 28, lightness: 29 };
  const iron: Tone = { hue: 26, saturation: 10, lightness: 25 };
  const head = -length / 2;
  const fan = length * 0.24;
  const tines = 15;
  const ends = Array.from({ length: tines }, (_, tine) => {
    const angle = Math.PI + (tine / (tines - 1) - 0.5) * 1.15;
    return { angle, tip: away({ x: head + fan * 0.2, y: 0 }, angle, fan) };
  });
  for (const [color, wide, by] of [
    [autumnShade(0.45), 7, 12],
    [toneColor(iron, -6), 6.5, 0],
    [toneColor(iron, 6), 3.4, -1],
    [toneColor(iron, 18, 0.7), 1.2, -1.8],
  ] as const) {
    stroke(context, color, wide, () => {
      for (const { angle, tip } of ends) {
        context.moveTo(head + fan * 0.2 + by, by);
        context.lineTo(tip.x + by, tip.y + by);
        // The tip of the tine bends down to the ground.
        const bent = away(tip, angle + 0.9, 13);
        context.lineTo(bent.x + by, bent.y + by);
      }
      // The two bars that hold the tines.
      for (const part of [0.42, 0.7]) {
        ends.forEach(({ angle }, index) => {
          const at = away({ x: head + fan * 0.2, y: 0 }, angle, fan * part);
          if (index === 0) context.moveTo(at.x + by, at.y + by);
          else context.lineTo(at.x + by, at.y + by);
        });
      }
    });
  }
  for (const [color, wide, by] of [
    [autumnShade(0.45), 24, 15],
    [toneColor(wood, -10), 22, 0],
    [toneColor(wood, 0), 16, -1.5],
    [toneColor(wood, 9, 0.8), 6, -4],
  ] as const) {
    stroke(context, color, wide, () => {
      context.moveTo(head + fan * 0.14, by);
      context.lineTo(length / 2, by);
    });
  }
  // The iron sleeve between the handle and the fan.
  const sleeve = context.createLinearGradient(0, -15, 0, 15);
  sleeve.addColorStop(0, toneColor(iron, 15));
  sleeve.addColorStop(0.4, toneColor(iron, 3));
  sleeve.addColorStop(1, toneColor(iron, -11));
  fill(context, sleeve, () => {
    traceLine(
      context,
      [
        { x: head + fan * 0.02, y: -20 },
        { x: head + fan * 0.6, y: -13 },
        { x: head + fan * 0.6, y: 13 },
        { x: head + fan * 0.02, y: 20 },
      ],
      0,
      true,
    );
  });
}
