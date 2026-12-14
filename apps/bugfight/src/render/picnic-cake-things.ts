import { strokeRoot } from "./tree-painter.ts";
import { winding } from "./forest-form-shapes.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  pick,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { at, outlineShade, paintBall, within, type Context } from "./picnic-form-kit.ts";
import { creamRing, lobedRing, ringPiece } from "./picnic-form-shapes.ts";

/**
 * The painters of the cake of the picnic, from above: rosettes of whipped cream, cherries and blueberries, curls of
 * chocolate, the lace paper, a slice that lies on its side, and the cake server. Each painter draws in the units of its
 * thing: its middle is at (0, 0).
 * The cream is a cool, dull gray violet white: the seeds of Seven are warm and lighter. The cherries are nearly black.
 */

type Random = () => number;

const ORIGIN: Point = { x: 0, y: 0 };
export const CREAM: Tone = { hue: 226, saturation: 9, lightness: 63 };
export const CHOCOLATE: Tone = { hue: 16, saturation: 30, lightness: 14 };
const CURLS: Tone[] = [
  { hue: 14, saturation: 32, lightness: 11 },
  { hue: 18, saturation: 32, lightness: 16 },
  { hue: 22, saturation: 30, lightness: 20 },
];
const CHERRY: Tone = { hue: 352, saturation: 46, lightness: 18 };
const BLUEBERRY: Tone = { hue: 230, saturation: 26, lightness: 22 };
const LACE: Tone = { hue: 224, saturation: 10, lightness: 47 };
const SPONGE: Tone = { hue: 18, saturation: 32, lightness: 19 };

/**
 * Paints a rosette of whipped cream from a star nozzle: rings of ridges that turn as they get smaller, each ring with
 * its shade on the ring below.
 */
export function paintRosette(context: Context, random: Random, radius: number): void {
  const twist = random() * FULL;
  fill(context, hsl(230, 30, 4, 0.3), () => {
    traceOval(context, { x: radius * 0.12, y: radius * 0.17 }, radius * 1.06, radius * 1.06, 0, 0);
  });
  const rings = 5;
  for (let ring = 0; ring < rings; ring++) {
    const part = ring / (rings - 1);
    const size = radius * (1 - 0.82 * part ** 0.92);
    // The cream goes up in a spiral: the middle of each ring is a little off.
    const middle = away(ORIGIN, twist + ring * 1.9, radius * 0.06 * (1 - part));
    const outline = creamRing(size, 9, 0.2, twist + ring * 0.34).map(({ x, y }) => ({
      x: x + middle.x,
      y: y + middle.y,
    }));
    const trace = (by: number) => () => {
      traceBlob(
        context,
        outline.map(({ x, y }) => ({ x: x + by * 0.7, y: y + by })),
        0,
      );
    };
    if (ring > 0) {
      fill(context, hsl(234, 26, 12, 0.22), trace(radius * 0.085));
      fill(context, hsl(234, 26, 12, 0.3), trace(radius * 0.04));
    }
    fill(
      context,
      glow(context, { x: -size * 0.4, y: -size * 0.46 }, 0, size * 1.75, [
        toneColor(CREAM, 9 + 3 * part),
        toneColor(CREAM, 1 + 3 * part),
        toneColor(CREAM, -15),
        toneColor(CREAM, -24),
      ]),
      trace(0),
    );
    // The valleys between the ridges.
    stroke(context, hsl(234, 20, 22, 0.3), Math.max(size * 0.035, 1), () => {
      for (let ridge = 0; ridge < 9; ridge++) {
        const turn = twist + ring * 0.34 + (ridge / 9) * FULL;
        const from = away(middle, turn + 0.5, size * 0.5);
        const bend = away(middle, turn + 0.2, size * 0.74);
        const to = away(middle, turn, size * 0.84);
        context.moveTo(from.x, from.y);
        context.quadraticCurveTo(bend.x, bend.y, to.x, to.y);
      }
    });
  }
}

/** Paints a dark cherry with its stem, as it sits on the cream or lies on the cloth. */
export function paintDarkCherry(
  context: Context,
  random: Random,
  size: number,
  stem: boolean,
): void {
  paintBall(context, ORIGIN, size, CHERRY, { gloss: 0.72 });
  const dent = { x: size * 0.12, y: -size * 0.1 };
  fill(context, toneColor(CHERRY, -10, 0.8), () => {
    traceOval(context, dent, size * 0.24, size * 0.16, 0.6, 0);
  });
  if (!stem) return;
  const turn = random() * FULL;
  const bend = away(dent, turn, size * 1.3);
  const tip = away(bend, turn + 0.7, size * 1.3);
  for (const [color, wide, by] of [
    [hsl(230, 30, 4, 0.35), size * 0.17, size * 0.3],
    [hsl(86, 26, 20), size * 0.15, 0],
    [hsl(84, 26, 36, 0.8), size * 0.05, -size * 0.03],
  ] as const) {
    stroke(context, color, wide, () => {
      context.moveTo(dent.x, dent.y);
      context.quadraticCurveTo(bend.x + by, bend.y + by, tip.x + by, tip.y + by);
    });
  }
}

/** Paints a blueberry with its small crown and the pale bloom of its skin. */
export function paintBlueberry(context: Context, random: Random, size: number): void {
  paintBall(context, ORIGIN, size, BLUEBERRY, { gloss: 0.3, bloom: 0.26 });
  const crown = away(ORIGIN, random() * FULL, size * 0.3);
  fill(context, toneColor(BLUEBERRY, -15), () => {
    for (let tooth = 0; tooth < 5; tooth++) {
      const tip = away(crown, (tooth / 5) * FULL, size * 0.17);
      traceOval(context, tip, size * 0.12, size * 0.07, (tooth / 5) * FULL, 0);
    }
    traceOval(context, crown, size * 0.15, size * 0.15, 0, 0);
  });
}

/** Paints a curl of chocolate: a thin shaving that rolled up, round as a small tube. */
export function paintCurl(context: Context, random: Random, long: number, tone: Tone): void {
  const points = winding(random, { x: -long / 2, y: 0 }, 0, long, 4, 0.5);
  const wide = long * between(random, 0.15, 0.24);
  const one = {
    points,
    widths: points.map((_, index) => wide * (index === points.length - 1 ? 0.75 : 1)),
  };
  for (const [lift, part, by] of [
    [-9, 1, 2.4],
    [0, 1, 0],
    [8, 0.5, -wide * 0.13],
    [17, 0.14, -wide * 0.24],
  ] as const) {
    strokeRoot(
      context,
      one,
      toneColor(tone, lift, lift === -9 ? 0.6 : 1),
      (width) => width * part,
      () => ({ x: by, y: by }),
    );
  }
}

/** Paints many curls of chocolate in a circle: the dark top of the cake. The light ones lie on top. */
export function paintCurls(context: Context, random: Random, radius: number, count: number): void {
  for (let index = 0; index < count; index++) {
    const far = radius * Math.sqrt(random());
    const place = away(ORIGIN, random() * FULL, far);
    const high = index / count;
    const tone = CURLS[Math.min(Math.floor(high * 1.3 + random() * 1.9), 2)] ?? CHOCOLATE;
    at(context, place, random() * FULL, () => {
      paintCurl(context, random, between(random, 26, 72), tone);
    });
  }
}

/** Paints the lace paper under a cake: a round paper with a lobed edge and holes cut in rings. */
export function paintLace(context: Context, radius: number): void {
  const lobes = 34;
  const outline = lobedRing(radius, lobes, 0.06, lobes * 10);
  outlineShade(context, outline, 8, 0.7);
  fill(
    context,
    glow(context, { x: -radius * 0.4, y: -radius * 0.45 }, 0, radius * 1.8, [
      toneColor(LACE, 8),
      toneColor(LACE, 0),
      toneColor(LACE, -13),
    ]),
    () => {
      traceLine(context, outline, 0, true);
    },
  );
  // Each hole shows the dark cloth, with a light cut edge at its bottom right.
  const hole = (far: number, turn: number, size: number, narrow: number) => {
    const place = away(ORIGIN, turn, radius * far);
    fill(context, toneColor(LACE, 13, 0.7), () => {
      traceOval(context, { x: place.x + 1.6, y: place.y + 2 }, size, size * narrow, turn, 0);
    });
    fill(context, hsl(252, 22, 13), () => {
      traceOval(context, place, size, size * narrow, turn, 0);
    });
  };
  for (let lobe = 0; lobe < lobes; lobe++) {
    const turn = ((lobe + 0.5) / lobes) * FULL;
    const size = radius / lobes;
    hole(0.945, turn, size * 1.05, 0.75);
    for (const side of [-1, 1]) hole(0.9, turn + (side * 0.26 * FULL) / lobes, size * 0.5, 0.8);
    hole(0.845, turn + (0.5 * FULL) / lobes, size * 1.25, 0.42);
    hole(0.845, turn, size * 0.42, 1);
  }
  stroke(context, toneColor(LACE, -14, 0.6), radius * 0.006, () => {
    traceOval(context, ORIGIN, radius * 0.79, radius * 0.79, 0, 0);
  });
}

/** Paints the side of a slice in its own units: the slice lies on its side, so its layers show. x goes to its back. */
export function paintSlice(context: Context, random: Random, long: number): void {
  const high = long * 0.56;
  const top = -high / 2;
  const face = [
    { x: -long / 2, y: top + high * 0.06 },
    { x: long / 2, y: top },
    { x: long / 2, y: top + high },
    { x: -long / 2, y: top + high * 0.94 },
  ];
  outlineShade(context, face, 16, 0.85);
  const trace = () => {
    traceLine(context, face, 0, true);
  };
  within(context, trace, () => {
    const layers: [Tone, number, number][] = [
      [CREAM, 0, 0.12],
      [SPONGE, 0.12, 0.35],
      [CREAM, 0.35, 0.46],
      [SPONGE, 0.46, 0.66],
      [{ ...CHERRY, lightness: 16 }, 0.66, 0.71],
      [CREAM, 0.71, 0.8],
      [SPONGE, 0.8, 1],
    ];
    for (const [tone, from, to] of layers) {
      const edge = (part: number, waves: number) =>
        Array.from({ length: 25 }, (_, step) => ({
          x: -long / 2 + (long * step) / 24,
          y: top + high * part + (part === 0 || part === 1 ? 0 : waves * between(random, -1, 1)),
        }));
      fill(context, toneColor(tone, 0), () => {
        traceLine(context, [...edge(from, 2.5), ...edge(to + 0.02, 2.5).reverse()], 0, true);
      });
      if (tone !== SPONGE) continue;
      for (const lift of [-7, 6]) {
        fill(context, toneColor(tone, lift, 0.7), () => {
          for (let pore = 0; pore < 170; pore++) {
            const place = {
              x: between(random, -0.5, 0.5) * long,
              y: top + high * between(random, from + 0.02, to - 0.01),
            };
            traceOval(context, place, between(random, 1.2, 4.4), between(random, 1, 2.6), 0, 0);
          }
        });
      }
    }
    // Cherries in the cream: cut in two, they show as dark half circles.
    for (const [x, y] of [
      [-0.2, 0.41],
      [0.16, 0.4],
      [0.36, 0.42],
    ] as const) {
      at(context, { x: x * long, y: top + high * y }, 0, () => {
        paintBall(context, ORIGIN, high * 0.085, CHERRY, { gloss: 0.3 });
      });
    }
    fill(
      context,
      glow(context, { x: -long * 0.25, y: top }, 0, long * 1.05, [
        hsl(220, 20, 92, 0.14),
        hsl(220, 20, 92, 0),
        hsl(234, 40, 4, 0.34),
      ]),
      trace,
    );
  });
  // The cream at the back of the slice, and the rosette on its top.
  fill(context, toneColor(CREAM, -4), () => {
    const wall = blob(random, { x: long * 0.5, y: 0 }, high * 0.5, 0.05, 14, 1).map(({ x, y }) => ({
      x: long * 0.5 + (x - long * 0.5) * 0.14,
      y,
    }));
    traceBlob(context, wall, 0);
  });
  at(context, { x: long * 0.31, y: top - high * 0.1 }, 0, () => {
    paintRosette(context, random, high * 0.24);
    paintDarkCherry(context, random, high * 0.13, true);
  });
}

/** Paints crumbs of chocolate cake and a smear of cream where the server went through. */
export function paintSmear(context: Context, random: Random, long: number): void {
  const smear = blob(random, ORIGIN, long, 0.22, 14, 0.26, 0);
  fill(context, hsl(230, 30, 4, 0.3), () => {
    traceBlob(
      context,
      smear.map(({ x, y }) => ({ x: x + 4, y: y + 6 })),
      0,
    );
  });
  fill(context, toneColor(CREAM, -10), () => {
    traceBlob(context, smear, 0);
  });
  for (const lift of [-16, 4]) {
    stroke(context, toneColor(CREAM, lift, 0.55), 3, () => {
      for (let line = 0; line < 6; line++) {
        const y = (line - 2.5) * long * 0.06 + (lift > 0 ? -3 : 0);
        context.moveTo(-long * between(random, 0.5, 0.8), y);
        context.quadraticCurveTo(
          0,
          y + between(random, -6, 6),
          long * between(random, 0.5, 0.8),
          y,
        );
      }
    });
  }
}

/** Paints the cake server along x: a blade as a long triangle with a pierced pattern, and a handle of dark wood. */
export function paintServer(context: Context): void {
  const steel: Tone = { hue: 222, saturation: 9, lightness: 45 };
  const wood: Tone = { hue: 18, saturation: 26, lightness: 19 };
  const blade = [
    { x: 0, y: -18 },
    { x: 40, y: -74 },
    { x: 130, y: -80 },
    { x: 330, y: -22 },
    { x: 350, y: 0 },
    { x: 330, y: 22 },
    { x: 130, y: 80 },
    { x: 40, y: 74 },
    { x: 0, y: 18 },
  ];
  const neck = [
    { x: -90, y: -8 },
    { x: 10, y: -13 },
    { x: 10, y: 13 },
    { x: -90, y: 8 },
  ];
  const handle = [
    { x: -330, y: -17 },
    { x: -210, y: -25 },
    { x: -80, y: -14 },
    { x: -80, y: 14 },
    { x: -210, y: 25 },
    { x: -330, y: 17 },
  ];
  for (const part of [blade, neck, handle]) outlineShade(context, part, 12, 0.65);
  const across = (half: number, tone: Tone) => {
    const gradient = context.createLinearGradient(0, -half, 0, half);
    for (const [part, lift] of [
      [0, 2],
      [0.18, 15],
      [0.45, 3],
      [0.75, -9],
      [1, -15],
    ] as const) {
      gradient.addColorStop(part, toneColor(tone, lift));
    }
    return gradient;
  };
  fill(context, across(13, steel), () => {
    traceLine(context, neck, 0, true);
  });
  fill(context, across(80, steel), () => {
    traceBlob(context, blade, 0);
  });
  stroke(context, toneColor(steel, 20, 0.5), 2.5, () => {
    traceBlob(
      context,
      blade.map(({ x, y }) => ({ x: 14 + x * 0.92, y: y * 0.88 })),
      0,
    );
  });
  // The pierced flower in the blade: the cloth shows dark through it.
  fill(context, hsl(250, 24, 12), () => {
    for (let petal = 0; petal < 6; petal++) {
      const turn = (petal / 6) * FULL;
      traceOval(context, away({ x: 112, y: 0 }, turn, 22), 14, 5.5, turn, 0);
    }
    for (const x of [176, 208, 238]) traceOval(context, { x, y: 0 }, 11, 5, 0, 0);
  });
  fill(context, across(25, wood), () => {
    traceBlob(context, handle, 0);
  });
  fill(context, toneColor(steel, 2), () => {
    for (const x of [-270, -140]) traceOval(context, { x, y: 0 }, 6, 6, 0, 0);
  });
}

/** A wedge of a cake as an outline around the middle of the cake: the slice that somebody took. */
export function missingSlice(radius: number, turn: number, wide: number): Point[] {
  return ringPiece(0, radius, turn - wide / 2, turn + wide / 2, 12);
}

/** A blob of cream that fell on the cloth. */
export function paintCreamDrop(context: Context, random: Random, size: number): void {
  const tone = pick(random, [CREAM], CREAM);
  const shape = blob(random, ORIGIN, size, 0.18, 9);
  for (const [scale, by, lift] of [
    [1.05, 0.2, -50],
    [1, 0, -16],
    [0.8, -0.1, -2],
    [0.42, -0.24, 9],
  ] as const) {
    fill(context, lift === -50 ? hsl(230, 30, 4, 0.35) : toneColor(tone, lift), () => {
      traceBlob(
        context,
        shape.map(({ x, y }) => ({ x: x * scale + by * size * 0.7, y: y * scale + by * size })),
        0,
      );
    });
  }
}
