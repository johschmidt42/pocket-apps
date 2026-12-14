import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import {
  at,
  paintBall,
  paintStripes,
  paintWeave,
  roundShade,
  within,
  type ClothLook,
  type Context,
} from "./picnic-form-kit.ts";
import { lobedRing, ringPiece } from "./picnic-form-shapes.ts";
import { traceRounded } from "./picnic-things.ts";
import { boxOf } from "./picnic-table-things.ts";

/**
 * The painters of the things of the evening, from above: jars of jam with a cloth tied over them, open jars, bottles and
 * glasses, and lanterns. Each painter draws in the units of its thing: its middle is at (0, 0). Glass from above is a
 * set of rings: the foot, the wall, the rim, with the light of the sky at the top left.
 * The jams are dark: blackberry, plum, and an orange brown of apricots. None is pink.
 */

type Random = () => number;

const ORIGIN: Point = { x: 0, y: 0 };
/** The warm light of the lanterns: a deep orange, not the gold of the pollen. */
export const LAMP: Tone = { hue: 26, saturation: 64, lightness: 46 };
export const BLACKBERRY: Tone = { hue: 262, saturation: 34, lightness: 14 };
export const PLUM: Tone = { hue: 354, saturation: 44, lightness: 15 };
export const APRICOT: Tone = { hue: 22, saturation: 56, lightness: 25 };
const IRON: Tone = { hue: 218, saturation: 14, lightness: 12 };

const disc =
  (context: Context, size: number, center: Point = ORIGIN) =>
  () => {
    traceOval(context, center, size, size, 0, 0);
  };

/** Paints a jar with a round cloth tied over its lid: the ruffle of the cloth, its folds, the string and its bow. */
export function paintClothJar(
  context: Context,
  random: Random,
  radius: number,
  look: ClothLook,
): void {
  const ruffles = 17;
  const edge = lobedRing(radius * 1.36, ruffles, 0.12, ruffles * 8).map((point) => ({
    x: point.x * between(random, 0.985, 1.015),
    y: point.y * between(random, 0.985, 1.015),
  }));
  roundShade(context, radius * 1.3, radius * 0.34, 0.95);
  const trace = () => {
    traceBlob(context, edge, 0);
  };
  within(context, trace, () => {
    const half = radius * 1.4;
    const area = { left: -half, top: -half, wide: half * 2, high: half * 2 };
    paintStripes(context, area, look);
    paintWeave(context, random, area, 4.5, 0.8);
    // The folds of the ruffle: from the string out to the edge, light and dark by turns.
    for (let ruffle = 0; ruffle < ruffles; ruffle++) {
      const turn = ((ruffle + 0.5) / ruffles) * FULL;
      const light = -Math.cos(turn) * 0.6 - Math.sin(turn) * 0.7;
      const fold = (from: number, to: number, color: string) => {
        fill(context, color, () => {
          traceLine(
            context,
            ringPiece(
              radius * 0.98,
              radius * 1.4,
              turn + (from * FULL) / ruffles,
              turn + (to * FULL) / ruffles,
              3,
            ),
            0,
            true,
          );
        });
      };
      fold(-0.24, 0.24, hsl(216, 20, 88, 0.09 + 0.08 * light));
      fold(0.24, 0.76, hsl(228, 44, 4, 0.36 - 0.08 * light));
      fold(0.4, 0.6, hsl(228, 44, 4, 0.3));
    }
  });
  // The flat lid under the cloth: a low dome with a soft edge.
  fill(
    context,
    glow(context, { x: -radius * 0.36, y: -radius * 0.42 }, 0, radius * 1.6, [
      hsl(216, 24, 90, 0.2),
      hsl(216, 24, 90, 0.02),
      hsl(228, 44, 4, 0.3),
      hsl(228, 44, 4, 0.5),
    ]),
    disc(context, radius),
  );
  for (const [color, wide, size] of [
    [hsl(228, 44, 4, 0.6), radius * 0.1, 1.02],
    [hsl(30, 22, 26), radius * 0.06, 1],
    [hsl(32, 22, 46, 0.9), radius * 0.025, 0.992],
  ] as const) {
    stroke(context, color, wide, disc(context, radius * size));
  }
  // The bow of the string, at the bottom right.
  at(context, away(ORIGIN, 0.85, radius * 1.02), 0.85 + Math.PI / 2, () => {
    for (const [color, wide, by] of [
      [hsl(228, 44, 4, 0.5), radius * 0.07, radius * 0.04],
      [hsl(30, 22, 28), radius * 0.055, 0],
      [hsl(32, 22, 48, 0.9), radius * 0.02, -radius * 0.01],
    ] as const) {
      stroke(context, color, wide, () => {
        for (const side of [-1, 1]) {
          context.moveTo(by, by);
          context.bezierCurveTo(
            side * radius * 0.2 + by,
            -radius * 0.26 + by,
            side * radius * 0.5 + by,
            -radius * 0.04 + by,
            by,
            by,
          );
          context.moveTo(by, by);
          context.quadraticCurveTo(
            side * radius * 0.1 + by,
            -radius * 0.22 + by,
            side * radius * 0.26 + by,
            -radius * 0.42 + by,
          );
        }
      });
    }
  });
}

/** Paints an open jar of jam: the thread of the glass, the dark jam in it with some lumps of fruit, and the sky on it. */
export function paintOpenJar(context: Context, random: Random, radius: number, jam: Tone): void {
  roundShade(context, radius, radius * 0.34, 0.95);
  fill(context, hsl(206, 20, 18, 0.9), disc(context, radius));
  for (const [size, lightness, alpha, wide] of [
    [0.985, 52, 0.7, 0.02],
    [0.9, 34, 0.8, 0.05],
    [0.84, 60, 0.5, 0.018],
  ] as const) {
    stroke(context, hsl(206, 18, lightness, alpha), radius * wide, disc(context, radius * size));
  }
  const well = radius * 0.8;
  fill(
    context,
    glow(context, { x: well * 0.4, y: well * 0.45 }, 0, well * 1.7, [
      toneColor(jam, 13),
      toneColor(jam, 3),
      toneColor(jam, -6),
      toneColor(jam, -10),
    ]),
    disc(context, well),
  );
  within(context, disc(context, well), () => {
    for (let lump = 0; lump < 13; lump++) {
      const place = away(ORIGIN, random() * FULL, well * 0.86 * Math.sqrt(random()));
      const size = well * between(random, 0.1, 0.22);
      fill(
        context,
        toneColor(jam, -7, 0.6),
        disc(context, size, { x: place.x + 3, y: place.y + 4 }),
      );
      fill(
        context,
        glow(context, { x: place.x - size * 0.3, y: place.y - size * 0.4 }, 0, size * 1.4, [
          toneColor(jam, 15, 0.9),
          toneColor(jam, 4, 0.9),
        ]),
        disc(context, size, place),
      );
      fill(context, hsl(214, 24, 86, 0.4), () => {
        const light = { x: place.x - size * 0.3, y: place.y - size * 0.4 };
        traceOval(context, light, size * 0.24, size * 0.12, -0.7, 0);
      });
    }
    // The wall of the jar throws its shade on the jam.
    stroke(context, hsl(228, 44, 3, 0.5), well * 0.2, () => {
      context.arc(0, 0, well * 0.98, 2.5, 5.3);
    });
  });
  shineRim(context, radius);
}

/** The light on the rim of a glass: the cool sky at the top left, the warm lantern at the bottom right. */
function shineRim(context: Context, radius: number): void {
  stroke(context, hsl(210, 26, 82, 0.75), radius * 0.035, () => {
    context.arc(0, 0, radius * 0.94, 3.4, 4.5);
  });
  stroke(context, hsl(210, 26, 82, 0.5), radius * 0.02, () => {
    context.arc(0, 0, radius * 0.94, 4.7, 5);
  });
  stroke(context, toneColor(LAMP, 10, 0.5), radius * 0.025, () => {
    context.arc(0, 0, radius * 0.95, 0.2, 1.2);
  });
}

/**
 * Paints a bottle that stands, from above: the round body of colored glass, its shoulder that goes up to the neck, and
 * the mouth with its cork or the dark opening. The light through the glass lies as a colored spot on the table.
 */
export function paintBottle(context: Context, radius: number, glass: Tone, cork: boolean): void {
  roundShade(context, radius, radius * 0.8, 0.9);
  // The light that goes through the glass: a bent spot in the shade.
  at(context, { x: radius * 1.05, y: radius * 1.35 }, 0.9, () => {
    for (const part of [1, 0.66, 0.36]) {
      fill(context, toneColor(glass, 22, 0.13), () => {
        traceOval(context, ORIGIN, radius * 0.8 * part, radius * 0.5 * part, 0, 0);
      });
    }
  });
  fill(
    context,
    glow(context, { x: radius * 0.4, y: radius * 0.45 }, 0, radius * 1.7, [
      toneColor(glass, 14),
      toneColor(glass, 2),
      toneColor(glass, -9),
    ]),
    disc(context, radius),
  );
  stroke(context, toneColor(glass, 24, 0.4), radius * 0.03, disc(context, radius * 0.97));
  for (const [size, lift] of [
    [0.8, -5],
    [0.62, -1],
    [0.48, -7],
  ] as const) {
    stroke(context, toneColor(glass, lift, 0.7), radius * 0.06, disc(context, radius * size));
  }
  fill(
    context,
    hsl(228, 44, 3, 0.4),
    disc(context, radius * 0.4, { x: radius * 0.05, y: radius * 0.07 }),
  );
  fill(
    context,
    glow(context, { x: -radius * 0.16, y: -radius * 0.18 }, 0, radius * 0.6, [
      toneColor(glass, 30),
      toneColor(glass, 10),
      toneColor(glass, -4),
    ]),
    disc(context, radius * 0.35),
  );
  fill(context, cork ? hsl(28, 30, 42) : hsl(225, 40, 3), disc(context, radius * 0.24));
  if (cork) {
    fill(context, hsl(26, 30, 26, 0.7), () => {
      for (let pore = 0; pore < 9; pore++) {
        const place = away(ORIGIN, pore * 2.4, radius * 0.07 * Math.sqrt(pore));
        traceOval(context, place, radius * 0.022, radius * 0.014, pore, 0);
      }
    });
  }
  stroke(context, hsl(210, 26, 84, 0.6), radius * 0.05, () => {
    context.arc(0, 0, radius * 0.88, 3.5, 4.35);
  });
  stroke(context, hsl(210, 26, 84, 0.35), radius * 0.035, () => {
    context.arc(0, 0, radius * 0.7, 3.6, 4.3);
  });
  stroke(context, toneColor(LAMP, 8, 0.4), radius * 0.035, () => {
    context.arc(0, 0, radius * 0.9, 0.3, 1.2);
  });
}

/** Paints a drinking glass from above with what is in it, and a slice of cucumber or of lemon peel on it. */
export function paintDrink(context: Context, random: Random, radius: number, drink: Tone): void {
  roundShade(context, radius, radius * 0.5, 0.85);
  fill(context, hsl(206, 18, 30, 0.6), disc(context, radius));
  fill(
    context,
    glow(context, { x: radius * 0.35, y: radius * 0.4 }, 0, radius * 1.5, [
      toneColor(drink, 12, 0.95),
      toneColor(drink, 0, 0.95),
      toneColor(drink, -9, 0.95),
    ]),
    disc(context, radius * 0.88),
  );
  // Cubes of ice: clear boxes with a light edge.
  for (let cube = 0; cube < 3; cube++) {
    const place = away(ORIGIN, cube * 2.2 + random(), radius * 0.42);
    at(context, place, random() * 2, () => {
      const size = radius * 0.52;
      fill(context, hsl(206, 22, 66, 0.2), () => {
        traceRounded(context, boxOf(size, size), size * 0.2);
      });
      stroke(context, hsl(206, 24, 82, 0.4), 2, () => {
        traceRounded(context, boxOf(size * 0.94, size * 0.94), size * 0.18);
      });
      fill(context, hsl(206, 24, 86, 0.22), () => {
        traceRounded(context, boxOf(size * 0.5, size * 0.4), size * 0.1);
      });
    });
  }
  stroke(context, hsl(206, 20, 64, 0.65), radius * 0.05, disc(context, radius * 0.95));
  shineRim(context, radius);
}

/**
 * Paints a lantern from above: an iron roof with four ribs and a ring to carry it, and the light that falls out under
 * its edge at all four sides.
 */
export function paintLantern(context: Context, radius: number): void {
  roundShade(context, radius * 0.95, radius * 0.16, 0.9);
  const square = (size: number, round: number) => () => {
    traceRounded(context, boxOf(size * 2, size * 2), round);
  };
  // The panes: the candle shines through them, seen under the edge of the roof.
  fill(context, toneColor(LAMP, -14), square(radius * 1.02, radius * 0.16));
  fill(context, toneColor(LAMP, 4), square(radius * 0.97, radius * 0.14));
  fill(context, toneColor(IRON, -4), square(radius * 0.88, radius * 0.1));
  const sides: { lift: number; corners: [number, number][] }[] = [
    {
      lift: 13,
      corners: [
        [-1, -1],
        [1, -1],
      ],
    },
    {
      lift: 2,
      corners: [
        [1, -1],
        [1, 1],
      ],
    },
    {
      lift: -4,
      corners: [
        [1, 1],
        [-1, 1],
      ],
    },
    {
      lift: 9,
      corners: [
        [-1, 1],
        [-1, -1],
      ],
    },
  ];
  const size = radius * 0.86;
  for (const { lift, corners } of sides) {
    fill(context, toneColor(IRON, lift), () => {
      traceLine(
        context,
        [ORIGIN, ...corners.map(([x, y]) => ({ x: x * size, y: y * size }))],
        0,
        true,
      );
    });
  }
  for (const [color, wide] of [
    [toneColor(IRON, -7), radius * 0.07],
    [toneColor(IRON, 20, 0.8), radius * 0.018],
  ] as const) {
    stroke(context, color, wide, () => {
      for (const [x, y] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const) {
        context.moveTo(0, 0);
        context.lineTo(x * size, y * size);
      }
    });
  }
  // The chimney with its holes: the light falls out of them.
  fill(
    context,
    hsl(228, 44, 3, 0.5),
    disc(context, radius * 0.4, { x: radius * 0.04, y: radius * 0.06 }),
  );
  fill(context, toneColor(IRON, 3), disc(context, radius * 0.36));
  fill(context, toneColor(LAMP, 8), () => {
    for (let hole = 0; hole < 10; hole++) {
      traceOval(
        context,
        away(ORIGIN, (hole / 10) * FULL, radius * 0.28),
        radius * 0.04,
        radius * 0.024,
        (hole / 10) * FULL,
        0,
      );
    }
  });
  paintBall(context, ORIGIN, radius * 0.17, { ...IRON, lightness: 20 }, { gloss: 0.5 });
  // The ring to carry it lies to one side.
  for (const [color, wide, by] of [
    [hsl(228, 44, 3, 0.5), radius * 0.07, radius * 0.05],
    [toneColor(IRON, 0), radius * 0.065, 0],
    [toneColor(IRON, 26, 0.9), radius * 0.02, -radius * 0.012],
  ] as const) {
    stroke(context, color, wide, () => {
      traceOval(
        context,
        { x: radius * 0.34 + by, y: -radius * 0.3 + by },
        radius * 0.42,
        radius * 0.2,
        -0.75,
        0,
      );
    });
  }
}
