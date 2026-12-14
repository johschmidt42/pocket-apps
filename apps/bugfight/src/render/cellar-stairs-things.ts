import {
  ORIGIN,
  ovalOutline,
  paintBar,
  paintShade,
  shade,
  type Context,
  type Random,
} from "./cellar-form-kit.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { at, within } from "./picnic-form-kit.ts";
import { traceRounded } from "./picnic-things.ts";
import { boxOf } from "./picnic-table-things.ts";

/**
 * The things on the cellar stairs (`cellar-stairs-painter.ts`), seen from above, each around its own middle: a doormat of
 * coconut, a broom, pots of clay and rubber boots.
 */

const CLAY: Tone = { hue: 17, saturation: 34, lightness: 38 };
const COCONUT: Tone = { hue: 27, saturation: 28, lightness: 31 };
const HANDLE: Tone = { hue: 30, saturation: 28, lightness: 44 };
const STRAW: Tone = { hue: 33, saturation: 30, lightness: 42 };

/** A doormat of coconut fibers along x: its bristles in short strokes, a dark border and two bars, and a frayed edge. */
export function paintDoormat(context: Context, random: Random, wide: number, high: number): void {
  const edge = boxOf(wide, high).flatMap((corner, side, all) => {
    const next = all[(side + 1) % 4] ?? corner;
    return Array.from({ length: 40 }, (_, step) => ({
      x: corner.x + ((next.x - corner.x) * step) / 40 + between(random, -3.5, 3.5),
      y: corner.y + ((next.y - corner.y) * step) / 40 + between(random, -3.5, 3.5),
    }));
  });
  paintShade(context, edge, 13, 0.8);
  fill(context, toneColor(COCONUT, -10), () => {
    traceLine(context, edge, 0, true);
  });
  /** The pattern: a dark border and two bars across. */
  const isDark = ({ x, y }: Point) => {
    const [side, end] = [high / 2 - Math.abs(y), wide / 2 - Math.abs(x)];
    const border = Math.min(side, end);
    return (border > 20 && border < 40) || (border > 40 && Math.abs(Math.abs(x) - wide * 0.3) < 15);
  };
  const bristles = Array.from({ length: Math.round((wide * high) / 24) }, () => ({
    x: between(random, -0.49, 0.49) * wide,
    y: between(random, -0.49, 0.49) * high,
  }));
  for (const [lift, share] of [
    [-5, 0.5],
    [2, 0.8],
    [10, 1],
  ] as const) {
    for (const dark of [false, true]) {
      const from = Math.floor(bristles.length * (share === 0.5 ? 0 : share - 0.3));
      const some = bristles
        .slice(from, Math.floor(bristles.length * share))
        .filter((place) => isDark(place) === dark);
      for (let first = 0; first < some.length; first += 300) {
        stroke(context, toneColor(COCONUT, lift - (dark ? 15 : 0), 0.85), 1.8, () => {
          for (const { x, y } of some.slice(first, first + 300)) {
            context.moveTo(x, y);
            context.lineTo(x + between(random, -5, 5), y - between(random, 2, 8));
          }
        });
      }
    }
  }
  // It is worn where the feet stood.
  for (const x of [-0.16, 0.12]) {
    const place = { x: x * wide, y: high * 0.06 };
    fill(
      context,
      glow(context, place, 0, high * 0.36, [hsl(30, 14, 52, 0.22), hsl(30, 14, 52, 0)]),
      () => {
        traceOval(context, place, high * 0.2, high * 0.34, 0.05, 0);
      },
    );
  }
}

/** A clay pot from above, upright: its thick rim, dry earth in it, and the dead stalks of last summer (or nothing). */
export function paintClayPot(
  context: Context,
  random: Random,
  radius: number,
  full: boolean,
): void {
  const disc = (size: number, by = 0) => {
    traceOval(context, { x: by * 0.8, y: by }, size, size, 0, 0);
  };
  paintShade(context, ovalOutline(radius), radius * 0.32, 0.75);
  fill(
    context,
    glow(context, { x: -radius * 0.5, y: -radius * 0.55 }, 0, radius * 1.9, [
      toneColor(CLAY, 13),
      toneColor(CLAY, 1),
      toneColor(CLAY, -13),
    ]),
    () => {
      disc(radius);
    },
  );
  stroke(context, toneColor(CLAY, 20, 0.6), radius * 0.05, () => {
    context.arc(0, 0, radius * 0.93, 3.2, 4.9);
  });
  // White lime on old clay.
  for (let spot = 0; spot < 7; spot++) {
    fill(context, hsl(30, 10, 66, 0.28), () => {
      const place = away(ORIGIN, random() * FULL, radius * 0.9);
      traceBlob(context, blob(random, place, radius * between(random, 0.05, 0.13), 0.4, 7), 0);
    });
  }
  fill(context, hsl(20, 26, 12), () => {
    disc(radius * 0.8);
  });
  const inside = () => {
    disc(radius * 0.8);
  };
  within(context, inside, () => {
    if (!full) {
      // The light falls on the lower inner wall. The hole for the water is in the middle of the bottom.
      fill(
        context,
        glow(context, { x: radius * 0.5, y: radius * 0.55 }, 0, radius * 1.1, [
          toneColor(CLAY, -4),
          toneColor(CLAY, -22),
        ]),
        inside,
      );
      fill(context, toneColor(CLAY, -17), () => {
        disc(radius * 0.5, radius * 0.06);
      });
      fill(context, shade(0.9), () => {
        disc(radius * 0.11, radius * 0.06);
      });
      return;
    }
    fill(context, hsl(24, 24, 17), () => {
      disc(radius * 0.74, radius * 0.05);
    });
    for (let crumb = 0; crumb < 60; crumb++) {
      const place = away(ORIGIN, random() * FULL, radius * 0.72 * Math.sqrt(random()));
      fill(context, hsl(24, 20, between(random, 9, 27), 0.8), () => {
        traceOval(context, place, radius * 0.06 * random() + 1, radius * 0.04 + 0.6, random(), 0);
      });
    }
  });
  if (!full) return;
  for (let stalk = 0; stalk < 9; stalk++) {
    const from = away(ORIGIN, random() * FULL, radius * 0.22 * random());
    const turn = (stalk / 9) * FULL + between(random, -0.3, 0.3);
    const tip = away(from, turn, radius * between(random, 0.6, 1.25));
    const bend = away(
      away(from, turn, radius * 0.5),
      turn + 1.57,
      radius * between(random, -0.2, 0.2),
    );
    for (const [color, width, by] of [
      [shade(0.4), 5, 4],
      [hsl(32, 22, 30), 4, 0],
      [hsl(36, 22, 48, 0.8), 1.4, -0.8],
    ] as const) {
      stroke(context, color, width, () => {
        context.moveTo(from.x + by, from.y + by);
        context.quadraticCurveTo(bend.x + by, bend.y + by, tip.x + by, tip.y + by);
      });
    }
  }
}

/**
 * A rubber boot that stands, from above: its toe along x, and the shaft over its heel. The shaft is as high as a hand: it
 * is near to us, wide and dark inside, with a light rim and the loop to pull it on.
 */
export function paintBoot(context: Context, size: number, tone: Tone, left: boolean): void {
  const side = left ? -1 : 1;
  const sole = [
    { x: -0.42, y: -0.15 },
    { x: -0.1, y: -0.17 },
    { x: 0.2, y: -0.17 - 0.02 * side },
    { x: 0.46, y: -0.2 - 0.03 * side },
    { x: 0.62, y: -0.1 },
    { x: 0.63, y: 0.06 },
    { x: 0.5, y: 0.19 - 0.03 * side },
    { x: 0.2, y: 0.17 - 0.03 * side },
    { x: -0.1, y: 0.17 },
    { x: -0.42, y: 0.14 },
  ].map(({ x, y }) => ({ x: x * size, y: y * size }));
  const shape = (grow: number) => () => {
    traceBlob(
      context,
      sole.map(({ x, y }) => ({ x: (x - 0.1 * size) * grow + 0.1 * size, y: y * grow })),
      0,
    );
  };
  paintShade(context, sole, size * 0.08, 0.8);
  // The sole sticks out around the foot.
  fill(context, toneColor(tone, -15), shape(1.07));
  fill(
    context,
    glow(context, { x: size * 0.28, y: -size * 0.1 }, 0, size * 0.5, [
      toneColor(tone, 15),
      toneColor(tone, 3),
      toneColor(tone, -8),
    ]),
    shape(0.97),
  );
  // Mud on its toe, the folds where the foot bends, and the shine of the rubber.
  fill(context, hsl(28, 20, 30, 0.6), () => {
    traceOval(context, { x: size * 0.54, y: size * 0.07 }, size * 0.1, size * 0.13, 0.3, 0);
  });
  stroke(context, toneColor(tone, -12, 0.75), size * 0.014, () => {
    for (const x of [0.22, 0.28]) {
      context.moveTo(size * x, -size * 0.16);
      context.quadraticCurveTo(size * (x + 0.07), 0, size * x, size * 0.15);
    }
  });
  fill(context, hsl(200, 16, 84, 0.4), () => {
    traceOval(context, { x: size * 0.44, y: -size * 0.1 }, size * 0.09, size * 0.026, 0.1, 0);
  });
  // The shaft, with its shade on the foot.
  const ring =
    (grow: number, by = 0) =>
    () => {
      traceOval(
        context,
        { x: -size * 0.22 + by, y: by },
        size * 0.3 * grow,
        size * 0.25 * grow,
        0,
        0,
      );
    };
  for (const [grow, by] of [
    [1.1, 0.06],
    [1.04, 0.05],
    [1, 0.035],
  ] as const) {
    fill(context, shade(0.2), ring(grow, size * by));
  }
  fill(
    context,
    glow(context, { x: -size * 0.4, y: -size * 0.2 }, 0, size * 0.62, [
      toneColor(tone, 22),
      toneColor(tone, 8),
      toneColor(tone, -8),
    ]),
    ring(1),
  );
  fill(context, toneColor(tone, -14), ring(0.87));
  // The lining of gray cloth: the light falls on the wall at the bottom right.
  fill(
    context,
    glow(context, { x: -size * 0.05, y: size * 0.14 }, 0, size * 0.42, [
      hsl(34, 10, 44),
      hsl(30, 10, 22),
      hsl(220, 16, 5),
    ]),
    ring(0.82),
  );
  stroke(context, toneColor(tone, 4), size * 0.03, () => {
    context.arc(-size * 0.52, 0, size * 0.05, 1.5, 4.8);
  });
}

/** A rubber boot that fell over: it lies on its side, its shaft along x to the left and its foot down. */
export function paintFallenBoot(context: Context, size: number, tone: Tone): void {
  const points = [
    { x: -0.62, y: -0.16 },
    { x: -0.2, y: -0.17 },
    { x: 0.22, y: -0.19 },
    { x: 0.36, y: -0.12 },
    { x: 0.37, y: 0.1 },
    { x: 0.36, y: 0.42 },
    { x: 0.3, y: 0.5 },
    { x: 0.16, y: 0.47 },
    { x: 0.09, y: 0.3 },
    { x: 0.04, y: 0.17 },
    { x: -0.2, y: 0.14 },
    { x: -0.62, y: 0.17 },
  ].map(({ x, y }) => ({ x: x * size, y: y * size }));
  const body = () => {
    traceBlob(context, points, 0);
  };
  paintShade(context, points, size * 0.09, 0.8);
  fill(
    context,
    glow(context, { x: 0, y: -size * 0.12 }, 0, size * 0.62, [
      toneColor(tone, 13),
      toneColor(tone, 2),
      toneColor(tone, -10),
    ]),
    body,
  );
  within(context, body, () => {
    // The sole with its heel: a dark band with grooves.
    stroke(context, hsl(30, 12, 22), size * 0.1, () => {
      context.moveTo(size * 0.38, -size * 0.2);
      context.lineTo(size * 0.38, size * 0.56);
    });
    stroke(context, hsl(30, 10, 12), size * 0.018, () => {
      for (let groove = 0; groove < 12; groove++) {
        context.moveTo(size * 0.335, size * (-0.14 + groove * 0.055));
        context.lineTo(size * 0.4, size * (-0.14 + groove * 0.055));
      }
    });
    stroke(context, toneColor(tone, -13, 0.7), size * 0.016, () => {
      for (const [x, y] of [
        [-0.02, 0.13],
        [0.05, 0.2],
      ] as const) {
        context.moveTo(size * x, size * y);
        context.quadraticCurveTo(size * 0.14, size * 0.02, size * 0.3, -size * 0.03 + y * 100);
      }
    });
    fill(context, hsl(200, 16, 86, 0.36), () => {
      traceOval(context, { x: -size * 0.2, y: -size * 0.1 }, size * 0.28, size * 0.022, -0.02, 0);
    });
    fill(context, hsl(28, 20, 32, 0.6), () => {
      traceOval(context, { x: size * 0.2, y: size * 0.48 }, size * 0.16, size * 0.07, 0.2, 0);
    });
  });
  // The opening of the shaft.
  const mouth = (grow: number) => () => {
    traceOval(context, { x: -size * 0.63, y: 0 }, size * 0.055 * grow, size * 0.172 * grow, 0, 0);
  };
  fill(context, toneColor(tone, 12), mouth(1));
  fill(context, hsl(220, 20, 6), mouth(0.78));
}

/** A broom that lies on the steps, along x: its round handle to the left, the wood of its head and its bent bristles. */
export function paintBroom(context: Context, random: Random, length: number): void {
  const head = { x: length * 0.5, y: 0 };
  paintBar(
    context,
    [
      { x: -length * 0.5, y: 0 },
      { x: length * 0.48, y: 0 },
    ],
    21,
    HANDLE,
    9,
  );
  stroke(context, hsl(8, 34, 30), 21, () => {
    context.moveTo(-length * 0.5, 0);
    context.lineTo(-length * 0.46, 0);
  });
  at(context, head, 0, () => {
    const half = 112;
    for (const [color, shift] of [
      [shade(0.28), 14],
      [shade(0.35), 7],
    ] as const) {
      fill(context, color, () => {
        traceRounded(
          context,
          [
            { x: 0, y: -half + shift },
            { x: 112 + shift, y: -half - 10 + shift },
            { x: 112 + shift, y: half + 10 + shift },
            { x: 0, y: half + shift },
          ],
          10,
        );
      });
    }
    for (const lift of [-16, -6, 4, 12]) {
      stroke(context, toneColor(STRAW, lift), 4, () => {
        for (let hair = 0; hair < 74; hair++) {
          const y = between(random, -half, half) * 0.97;
          const long = between(random, 84, 116);
          context.moveTo(20, y);
          context.quadraticCurveTo(60, y, long, y * 1.08 + between(random, -9, 9));
        }
      });
    }
    const wood = boxOf(46, 2 * half + 8).map(({ x, y }) => ({ x: x + 14, y }));
    fill(context, toneColor(HANDLE, -16), () => {
      traceRounded(context, wood, 12);
    });
    const across = context.createLinearGradient(-9, 0, 37, 0);
    across.addColorStop(0, toneColor(HANDLE, 9));
    across.addColorStop(0.5, toneColor(HANDLE, -2));
    across.addColorStop(1, toneColor(HANDLE, -14));
    fill(context, across, () => {
      traceRounded(
        context,
        wood.map(({ x, y }) => ({ x: (x - 14) * 0.88 + 13, y: y * 0.98 })),
        10,
      );
    });
    fill(context, shade(0.6), () => {
      traceOval(context, { x: 4, y: 0 }, 14, 13, 0, 0);
    });
  });
}
