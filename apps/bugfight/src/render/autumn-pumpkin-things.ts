import { autumnShade } from "./autumn-form-kit.ts";
import { pumpkinRibs, turned } from "./autumn-form-shapes.ts";
import { ORIGIN, type Context, type Random } from "./greenhouse-form-kit.ts";
import { within } from "./nest-form-kit.ts";
import { fill, FULL, glow, stroke, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";

/**
 * The pumpkins of the autumn garden, their leaves, and the carved one that glows on the compost. All is painted around
 * (0, 0), straight from above. The orange is dull and brown: the pollen is golden.
 */

export const PUMPKIN: Tone = { hue: 23, saturation: 48, lightness: 28 };
export const GREEN_PUMPKIN: Tone = { hue: 66, saturation: 24, lightness: 25 };

/** Paints a pumpkin: soft ribs around a hollow, each with its own light, and the dry stem in the middle. */
export function paintPumpkin(context: Context, random: Random, radius: number, tone: Tone): void {
  const by = { x: radius * 0.16, y: radius * 0.22 };
  fill(
    context,
    glow(context, by, 0, radius * 1.2, [
      autumnShade(0.75),
      autumnShade(0.7),
      autumnShade(0.45),
      autumnShade(0),
    ]),
    () => {
      traceOval(context, by, radius * 1.2, radius * 1.2, 0, 0);
    },
  );
  const ribs = pumpkinRibs(random, radius, 11);
  for (const { outline, angle, reach } of ribs) {
    const lit = -(Math.cos(angle) * 0.6 + Math.sin(angle) * 0.8);
    // Along a rib: dark in the hollow, light on its back, and dark where it goes down to the ground.
    const along = context.createRadialGradient(0, 0, 0, 0, 0, reach);
    along.addColorStop(0, toneColor(tone, -17));
    along.addColorStop(0.2, toneColor(tone, -8 + lit * 2));
    along.addColorStop(0.55, toneColor(tone, 3 + lit * 7));
    along.addColorStop(0.82, toneColor(tone, -3 + lit * 6));
    along.addColorStop(1, toneColor(tone, -14 + lit * 4));
    fill(context, along, () => {
      traceLine(context, outline, 0, true);
    });
    within(
      context,
      () => {
        traceLine(context, outline, 0, true);
      },
      () => {
        // The groove beside the rib, and a soft shine on its back.
        for (const [side, wide, color] of [
          [1, 0.16, toneColor(tone, -17, 0.24)],
          [-1, 0.16, toneColor(tone, -17, 0.24)],
          [1, 0.07, toneColor(tone, -20, 0.45)],
          [-1, 0.07, toneColor(tone, -20, 0.45)],
        ] as const) {
          const edge = away(ORIGIN, angle + side * (Math.PI / 11) * 1.14, reach);
          const bend = away(ORIGIN, angle + side * (Math.PI / 11) * 1.32, reach * 0.55);
          stroke(context, color, radius * wide, () => {
            context.moveTo(0, 0);
            context.quadraticCurveTo(bend.x, bend.y, edge.x, edge.y);
          });
        }
        const [from, to] = [away(ORIGIN, angle, reach * 0.36), away(ORIGIN, angle, reach * 0.8)];
        stroke(context, toneColor(tone, 12 + lit * 5, 0.12), radius * 0.17, () => {
          context.moveTo(from.x, from.y);
          context.lineTo(to.x, to.y);
        });
        stroke(context, toneColor(tone, 14 + lit * 5, 0.1), radius * 0.08, () => {
          context.moveTo(from.x, from.y);
          context.lineTo(to.x, to.y);
        });
      },
    );
  }
  // Warts, scratches and earth on the skin.
  fill(context, toneColor(tone, -13, 0.4), () => {
    for (let mark = 0; mark < 26; mark++) {
      const at = away(ORIGIN, random() * FULL, radius * between(random, 0.3, 0.92));
      traceOval(
        context,
        at,
        radius * between(random, 0.008, 0.026),
        radius * 0.012,
        random() * 3,
        0,
      );
    }
  });
  paintStem(context, random, radius);
}

/** The dry stem of a pumpkin: a star of five ridges at its foot, and a bent piece that stands up from it. */
function paintStem(context: Context, random: Random, radius: number): void {
  const wood: Tone = { hue: 52, saturation: 18, lightness: 24 };
  const start = random() * FULL;
  const foot = Array.from({ length: 30 }, (_, step) =>
    away(
      ORIGIN,
      start + (step / 30) * FULL,
      radius * (0.145 + 0.055 * Math.cos((step / 30) * FULL * 5)),
    ),
  );
  fill(context, autumnShade(0.5), () => {
    traceLine(
      context,
      foot.map(({ x, y }) => ({ x: x * 1.12 + radius * 0.03, y: y * 1.12 + radius * 0.045 })),
      0,
      true,
    );
  });
  fill(context, toneColor(wood, -4), () => {
    traceLine(context, foot, 0, true);
  });
  const angle = start + 0.4;
  const end = away(ORIGIN, angle, radius * 0.34);
  const bend = away(ORIGIN, angle - 0.5, radius * 0.22);
  for (const [color, wide, by] of [
    [autumnShade(0.45), 0.13, 0.055],
    [toneColor(wood, -8), 0.125, 0],
    [toneColor(wood, 2), 0.085, -0.008],
    [toneColor(wood, 11, 0.7), 0.03, -0.024],
  ] as const) {
    const off = radius * by;
    stroke(context, color, radius * wide, () => {
      context.moveTo(off, off);
      context.quadraticCurveTo(bend.x + off, bend.y + off, end.x + off, end.y + off);
    });
  }
  fill(context, hsl(44, 20, 36), () => {
    traceOval(context, end, radius * 0.06, radius * 0.045, angle, 0);
  });
}

/** Paints a large leaf of a pumpkin: five round lobes, pale veins, gray mildew, and brown holes at an old one. */
export function paintPumpkinLeaf(context: Context, random: Random, size: number, tone: Tone): void {
  const angle = random() * FULL;
  const lobes = Array.from({ length: 52 }, (_, step) => {
    const turn = (step / 52) * FULL;
    const lobe = 0.82 + 0.13 * Math.cos(turn * 5) - (Math.abs(turn - Math.PI) < 0.24 ? 0.42 : 0);
    return away(ORIGIN, turn + angle, size * lobe * (1 + between(random, -0.035, 0.035)));
  });
  fill(context, autumnShade(0.45), () => {
    traceLine(
      context,
      lobes.map(({ x, y }) => ({ x: x + size * 0.07, y: y + size * 0.1 })),
      0,
      true,
    );
  });
  const across = context.createLinearGradient(-size * 0.7, -size * 0.8, size * 0.6, size * 0.75);
  across.addColorStop(0, toneColor(tone, 6));
  across.addColorStop(0.5, toneColor(tone, 0));
  across.addColorStop(1, toneColor(tone, -6));
  fill(context, across, () => {
    traceLine(context, lobes, 0, true);
  });
  within(
    context,
    () => {
      traceLine(context, lobes, 0, true);
    },
    () => {
      const foot = turned({ x: -size * 0.36, y: 0 }, angle);
      const tips = [0, 1, -1, 2, -2].map((lobe) =>
        away(ORIGIN, angle + (lobe / 5) * FULL, size * 0.9),
      );
      // The blade sinks along each vein: a soft dark side, then the pale vein.
      for (const [color, wide, by] of [
        [toneColor(tone, -11, 0.3), 0.16, 0.035],
        [toneColor(tone, 15, 0.6), 0.032, 0],
      ] as const) {
        stroke(context, color, size * wide, () => {
          for (const tip of tips) {
            context.moveTo(foot.x + size * by, foot.y + size * by);
            context.lineTo(tip.x + size * by, tip.y + size * by);
          }
        });
      }
      stroke(context, toneColor(tone, 12, 0.35), size * 0.016, () => {
        for (const tip of tips) {
          for (const part of [0.35, 0.55, 0.75]) {
            const from = {
              x: foot.x + (tip.x - foot.x) * part,
              y: foot.y + (tip.y - foot.y) * part,
            };
            const turn = Math.atan2(tip.y - foot.y, tip.x - foot.x);
            for (const side of [-0.7, 0.7]) {
              const to = away(from, turn + side, size * 0.26 * (1.2 - part));
              context.moveTo(from.x, from.y);
              context.lineTo(to.x, to.y);
            }
          }
        }
      });
      // Mildew: a dust of pale dots. Old spots: brown.
      fill(context, hsl(80, 8, 56, 0.2), () => {
        for (let dot = 0; dot < 46; dot++) {
          traceOval(
            context,
            away(ORIGIN, random() * FULL, size * 0.85 * Math.sqrt(random())),
            size * between(random, 0.01, 0.045),
            size * 0.018,
            random() * 3,
            0,
          );
        }
      });
      fill(context, hsl(26, 34, 15, 0.7), () => {
        for (let mark = 0; mark < 5; mark++) {
          const at = away(ORIGIN, random() * FULL, size * between(random, 0.4, 0.9));
          traceOval(
            context,
            at,
            size * between(random, 0.03, 0.09),
            size * between(random, 0.03, 0.06),
            random() * 3,
            0,
          );
        }
      });
    },
  );
}

/** The holes of the carved face, for a pumpkin of the radius 1: two eyes, a nose and a crooked mouth with teeth. */
const FACE: Point[][] = [
  [
    { x: -0.56, y: -0.22 },
    { x: -0.2, y: -0.24 },
    { x: -0.4, y: -0.58 },
  ],
  [
    { x: 0.2, y: -0.22 },
    { x: 0.57, y: -0.26 },
    { x: 0.36, y: -0.6 },
  ],
  [
    { x: -0.1, y: 0.06 },
    { x: 0.12, y: 0.05 },
    { x: 0.01, y: -0.15 },
  ],
  [
    { x: -0.64, y: 0.18 },
    { x: -0.4, y: 0.32 },
    { x: -0.31, y: 0.24 },
    { x: -0.2, y: 0.38 },
    { x: 0.02, y: 0.41 },
    { x: 0.1, y: 0.3 },
    { x: 0.2, y: 0.39 },
    { x: 0.42, y: 0.31 },
    { x: 0.65, y: 0.15 },
    { x: 0.53, y: 0.45 },
    { x: 0.3, y: 0.61 },
    { x: 0.2, y: 0.5 },
    { x: 0.1, y: 0.65 },
    { x: -0.14, y: 0.65 },
    { x: -0.22, y: 0.53 },
    { x: -0.34, y: 0.6 },
    { x: -0.54, y: 0.45 },
  ],
];

/**
 * Paints the carved pumpkin: it lies on its back, thus its face looks up to the sky. A dim deep orange light glows in its
 * holes. It is darker than the pollen and has no hard bright middle.
 */
export function paintCarvedPumpkin(
  context: Context,
  random: Random,
  radius: number,
  turn: number,
): void {
  const by = { x: radius * 0.14, y: radius * 0.2 };
  fill(
    context,
    glow(context, by, 0, radius * 1.22, [autumnShade(0.8), autumnShade(0.7), autumnShade(0)]),
    () => {
      traceOval(context, by, radius * 1.22, radius * 1.14, turn, 0);
    },
  );
  context.save();
  context.rotate(turn);
  const light = turned({ x: -0.36 * radius, y: -0.45 * radius }, -turn);
  const body = () => {
    traceOval(context, ORIGIN, radius, radius * 0.9, 0, 0);
  };
  fill(
    context,
    glow(context, light, 0, radius * 1.6, [
      toneColor(PUMPKIN, 4),
      toneColor(PUMPKIN, -3),
      toneColor(PUMPKIN, -14),
      toneColor(PUMPKIN, -21),
    ]),
    body,
  );
  within(context, body, () => {
    // The ribs run from the stem at the top to the bottom, as on a globe that lies on its back.
    for (const [wide, alpha] of [
      [0.13, 0.22],
      [0.05, 0.5],
    ] as const) {
      stroke(context, toneColor(PUMPKIN, -21, alpha), radius * wide, () => {
        for (const rib of [-0.86, -0.56, -0.2, 0.2, 0.56, 0.86]) {
          context.moveTo(rib * radius * 0.2, -radius * 0.95);
          context.bezierCurveTo(
            rib * radius * 1.25,
            -radius * 0.4,
            rib * radius * 1.25,
            radius * 0.4,
            rib * radius * 0.2,
            radius * 0.95,
          );
        }
      });
    }
  });
  const hole = (points: Point[], grow: number, off: number) => () => {
    const middle = points.reduce(
      (sum, { x, y }) => ({ x: sum.x + x / points.length, y: sum.y + y / points.length }),
      ORIGIN,
    );
    const placed = points.map(({ x, y }) => ({
      x: (middle.x + (x - middle.x) * grow + off) * radius,
      y: (middle.y + (y - middle.y) * grow + off) * radius,
    }));
    traceLine(context, placed, 0, true);
  };
  for (const points of FACE) {
    // The cut edge of the thick flesh, then the light inside, and the dark wall at the side of the sun.
    fill(context, hsl(24, 50, 25), hole(points, 1.16, 0));
    fill(context, hsl(14, 60, 12), hole(points, 1.02, 0));
    fill(
      context,
      glow(context, { x: 0, y: radius * 0.1 }, 0, radius * 0.8, [
        hsl(22, 78, 37),
        hsl(18, 76, 29),
        hsl(14, 70, 18),
      ]),
      hole(points, 0.92, 0.022),
    );
  }
  context.restore();
  // The light falls a little on the skin around the holes.
  fill(
    context,
    glow(context, ORIGIN, 0, radius * 0.9, [
      hsl(20, 80, 40, 0.24),
      hsl(18, 80, 34, 0.1),
      hsl(16, 80, 30, 0),
    ]),
    () => {
      traceOval(context, ORIGIN, radius * 0.9, radius * 0.9, 0, 0);
    },
  );
  const mold = away(ORIGIN, random() * FULL, radius * 0.7);
  fill(context, hsl(100, 8, 24, 0.4), () => {
    traceOval(context, mold, radius * 0.12, radius * 0.08, turn, 0);
  });
}
