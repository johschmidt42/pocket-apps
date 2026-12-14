import {
  hewnBox,
  ORIGIN,
  paintShade,
  shade,
  type Context,
  type Random,
} from "./cellar-form-kit.ts";
import { fill, FULL, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { at, within } from "./picnic-form-kit.ts";

/**
 * The things of the wine cellar (`cellar-wine-painter.ts`), seen from above, each around its own middle: lying barrels,
 * racks with bottles, corks and the stains of wine. The wine is a dull brown red, never pink.
 */

const OAK: Tone = { hue: 26, saturation: 34, lightness: 31 };
const IRON: Tone = { hue: 216, saturation: 8, lightness: 24 };
const CORK: Tone = { hue: 29, saturation: 30, lightness: 45 };
/** Wine that dried on stones. */
export const WINE: Tone = { hue: 356, saturation: 40, lightness: 15 };

/** Half the width of a barrel at a place along it (`along` from -1 to 1): it is thick in its middle. */
const belly = (along: number) => 1 - 0.2 * along ** 2;

/**
 * Paints a large barrel that lies along x: its staves with the light along its ridge, its iron hoops, and the bung in
 * its middle. `long` and `wide` are its two sizes.
 */
export function paintLyingBarrel(
  context: Context,
  random: Random,
  long: number,
  wide: number,
  tone: Tone = OAK,
): void {
  const [half, side] = [long / 2, wide / 2];
  const outline = [1, -1].flatMap((sign) =>
    Array.from({ length: 15 }, (_, step) => {
      const along = sign * (1 - step / 7);
      return { x: along * half, y: -sign * side * belly(along) };
    }),
  );
  paintShade(context, outline, wide * 0.2, 0.95);
  const body = () => {
    traceLine(context, outline, 0, true);
  };
  within(context, body, () => {
    // The staves: each is a band from end to end. The barrel is round, so the staves get narrow at its two sides.
    const staves = 13;
    const edge = (index: number) => -Math.cos((index / staves) * Math.PI);
    for (let index = 0; index < staves; index++) {
      const [from, to] = [edge(index), edge(index + 1)];
      const middle = (from + to) / 2;
      // The light comes from the top left: the ridge of light lies a little over the middle.
      const light = 12 * Math.exp(-(((middle + 0.32) / 0.34) ** 2)) - 17 * Math.abs(middle) ** 2.4;
      const own = between(random, -2.4, 2.4);
      const line = (part: number) =>
        Array.from({ length: 9 }, (_, step) => {
          const along = step / 4 - 1;
          return { x: along * half, y: part * side * belly(along) };
        });
      fill(context, toneColor(tone, light + own), () => {
        traceLine(context, [...line(from), ...line(to).reverse()], 0, true);
      });
      stroke(context, toneColor(tone, light - 15, 0.8), 2.2, () => {
        traceLine(context, line(to), 0);
      });
      stroke(context, toneColor(tone, light + (index % 2 === 0 ? 7 : -7), 0.35), 1.6, () => {
        for (const part of [0.3, 0.62]) traceLine(context, line(from + (to - from) * part), 0);
      });
    }
    for (const [place, thick] of [
      [-0.93, 17],
      [-0.66, 12],
      [-0.34, 12],
      [0.34, 12],
      [0.66, 12],
      [0.93, 17],
    ] as const) {
      paintHoop(context, place * half, side * belly(place), thick);
    }
    paintBung(context, { x: 0, y: -side * 0.12 }, wide * 0.052);
  });
  // The far ends are in the shade, and the rim of the head catches a little light.
  for (const sign of [-1, 1]) {
    stroke(context, toneColor(tone, -16), 5, () => {
      context.moveTo(sign * (half - 1), -side * belly(1));
      context.lineTo(sign * (half - 1), side * belly(1));
    });
  }
}

/** An iron hoop over a barrel at `x`: dark at its two ends, with the light on the ridge, and some rust. */
function paintHoop(context: Context, x: number, side: number, thick: number): void {
  const bow = x > 0 ? 5 : -5;
  const line = (by: number) => () => {
    context.moveTo(x + by, -side);
    context.quadraticCurveTo(x + bow + by, 0, x + by, side);
  };
  stroke(context, shade(0.4), thick, line(4));
  const light = context.createLinearGradient(0, -side, 0, side);
  for (const [part, lift] of [
    [0, -13],
    [0.2, -2],
    [0.34, 22],
    [0.5, 2],
    [0.75, -8],
    [1, -16],
  ] as const) {
    light.addColorStop(part, toneColor(IRON, lift));
  }
  stroke(context, light, thick, line(0));
  stroke(context, hsl(18, 40, 24, 0.35), thick * 0.4, line(thick * 0.25));
}

/** The bung of a barrel: the round plug of cork in its hole, with a dark stain around it. */
function paintBung(context: Context, place: Point, size: number): void {
  for (const [part, alpha] of [
    [3.2, 0.14],
    [2.2, 0.2],
    [1.5, 0.3],
  ] as const) {
    fill(context, toneColor(WINE, -6, alpha), () => {
      traceOval(
        context,
        { x: place.x, y: place.y + size * 0.5 },
        size * part * 1.2,
        size * part,
        0,
        0,
      );
    });
  }
  for (const [color, part, by] of [
    [shade(0.7), 1.25, 1],
    [toneColor(CORK, -14), 1, 0],
    [toneColor(CORK, -2), 0.8, -1],
  ] as const) {
    fill(context, color, () => {
      traceOval(context, { x: place.x + by, y: place.y + by }, size * part, size * part, 0, 0);
    });
  }
}

/** The wooden tap in the head of a barrel, along x, and the bowl of clay that catches the drops. */
export function paintTap(context: Context, random: Random): void {
  const clay: Tone = { hue: 18, saturation: 30, lightness: 31 };
  const bowl = { x: 34, y: 0 };
  paintStain(context, random, 92, 0.5);
  at(context, bowl, 0, () => {
    paintShade(
      context,
      blob(random, ORIGIN, 46, 0.02, 14).map(({ x, y }) => ({ x, y })),
      16,
      0.8,
    );
    for (const [color, part] of [
      [toneColor(clay, 2), 46],
      [toneColor(clay, 12), 43],
      [toneColor(clay, -13), 38],
      [toneColor(WINE, 2), 33],
      [toneColor(WINE, 9), 22],
    ] as const) {
      fill(context, color, () => {
        traceOval(context, ORIGIN, part, part * 0.97, 0, 0);
      });
    }
    // The ring of the last drop.
    stroke(context, hsl(10, 26, 46, 0.5), 2, () => {
      traceOval(context, { x: 2, y: 1 }, 12, 11, 0, 0);
    });
  });
  stroke(context, shade(0.4), 15, () => {
    context.moveTo(-40, 11);
    context.lineTo(30, 11);
  });
  stroke(context, toneColor(OAK, -5), 16, () => {
    context.moveTo(-40, 0);
    context.lineTo(26, 0);
  });
  stroke(context, toneColor(OAK, 13), 6, () => {
    context.moveTo(-38, -4);
    context.lineTo(26, -4);
  });
  stroke(context, toneColor(OAK, -9), 11, () => {
    context.moveTo(6, -19);
    context.lineTo(6, 19);
  });
  stroke(context, toneColor(OAK, 9), 4, () => {
    context.moveTo(4, -18);
    context.lineTo(4, 17);
  });
}

/** A stain of old wine: some uneven films with a dark rim, as drops that dried one after the other. */
export function paintStain(context: Context, random: Random, size: number, alpha: number): void {
  for (let layer = 0; layer < 3; layer++) {
    const center = away(ORIGIN, random() * FULL, size * 0.2 * layer);
    const shape = blob(
      random,
      center,
      size * between(random, 0.55, 1),
      0.24,
      13,
      between(random, 0.6, 0.95),
      random() * FULL,
    );
    const trace = () => {
      traceBlob(context, shape, 0);
    };
    fill(context, toneColor(WINE, 0, alpha * 0.5), trace);
    stroke(context, toneColor(WINE, -4, alpha * 0.3), size * 0.06, trace);
  }
  fill(context, toneColor(WINE, -2, alpha), () => {
    for (let drop = 0; drop < 14; drop++) {
      const place = away(ORIGIN, random() * FULL, size * between(random, 0.9, 1.7));
      const own = size * between(random, 0.015, 0.06);
      traceOval(context, place, own, own * 0.8, random() * 3, 0);
    }
  });
}

/** A cork from above that lies: a short round piece with pores, its end red from the wine. */
export function paintCork(context: Context, random: Random, size: number): void {
  const box = (by: number): Point[] => [
    { x: -size + by, y: -size * 0.46 + by },
    { x: size + by, y: -size * 0.5 + by },
    { x: size + by, y: size * 0.5 + by },
    { x: -size + by, y: size * 0.46 + by },
  ];
  const trace = (by: number) => () => {
    traceLine(context, box(by), 0, true);
  };
  fill(context, shade(0.45), trace(size * 0.25));
  fill(context, toneColor(CORK, -9), trace(0));
  within(context, trace(0), () => {
    stroke(context, toneColor(CORK, 8), size * 0.4, () => {
      context.moveTo(-size, -size * 0.16);
      context.lineTo(size, -size * 0.18);
    });
    fill(context, toneColor(CORK, -22, 0.8), () => {
      for (let pore = 0; pore < 9; pore++) {
        const place = {
          x: size * between(random, -0.9, 0.9),
          y: size * between(random, -0.4, 0.4),
        };
        traceOval(context, place, size * 0.09, size * 0.04, random() * 3, 0);
      }
    });
    stroke(context, toneColor(WINE, 5, 0.9), size * 0.36, () => {
      context.moveTo(size, -size);
      context.lineTo(size, size);
    });
  });
}

/** A bottle that lies along x, its neck at the right: dark glass with a label, dust and a wax seal. */
export function paintLyingBottle(
  context: Context,
  random: Random,
  long: number,
  glass: Tone,
  label: boolean,
): void {
  const thick = long * 0.27;
  const half = long / 2;
  const outline = (part: number, by = 0): Point[] => {
    const [wide, neck] = [(thick / 2) * part, (thick / 6) * part];
    const top = [
      { x: -half, y: -wide * 0.86 },
      { x: -half * 0.94, y: -wide },
      { x: half * 0.18, y: -wide },
      { x: half * 0.42, y: -wide * 0.72 },
      { x: half * 0.54, y: -neck },
      { x: half, y: -neck },
    ];
    const low = top.map(({ x, y }) => ({ x, y: -y })).reverse();
    return [...top, ...low].map(({ x, y }) => ({ x, y: y + by }));
  };
  const trace =
    (part: number, by = 0) =>
    () => {
      traceLine(context, outline(part, by), 0, true);
    };
  fill(context, shade(0.5), trace(1.06, thick * 0.2));
  fill(context, toneColor(glass, -7), trace(1));
  fill(context, toneColor(glass, 2), trace(0.74, -thick * 0.05));
  fill(context, toneColor(glass, 11, 0.8), trace(0.36, -thick * 0.14));
  if (label) {
    const paper: Tone = { hue: 38, saturation: 18, lightness: 52 };
    for (const [from, to, lift] of [
      [-0.5, 0.5, -10],
      [-0.42, 0.22, 0],
      [-0.34, -0.02, 8],
    ] as const) {
      fill(context, toneColor(paper, lift), () => {
        context.rect(-half * 0.62, from * thick, half * 0.6, (to - from) * thick);
      });
    }
    stroke(context, hsl(20, 30, 22, 0.7), 1.8, () => {
      for (const y of [-0.2, 0, 0.18]) {
        context.moveTo(-half * 0.52, y * thick);
        context.lineTo(-half * between(random, 0.12, 0.3), y * thick);
      }
    });
  }
  stroke(context, hsl(205, 18, 78, 0.6), thick * 0.07, () => {
    context.moveTo(half * 0.05, -thick * 0.3);
    context.lineTo(half * 0.2, -thick * 0.3);
    context.moveTo(half * 0.6, -thick * 0.06);
    context.lineTo(half * 0.78, -thick * 0.06);
  });
  // The seal of dull red wax.
  fill(context, hsl(8, 42, 23), () => {
    context.rect(half * 0.84, -thick * 0.2, half * 0.2, thick * 0.4);
  });
  fill(context, hsl(10, 40, 35), () => {
    context.rect(half * 0.84, -thick * 0.14, half * 0.2, thick * 0.12);
  });
}

/** A rack of old boards with lying bottles, their necks at the right (x). `rows` bottles lie one under the other. */
export function paintBottleRack(
  context: Context,
  random: Random,
  long: number,
  rows: number,
): void {
  const step = 66;
  const high = rows * step;
  const box = { left: -long / 2, right: long / 2, top: -high / 2, bottom: high / 2 };
  const frame = hewnBox(random, box, 1.5, 120);
  paintShade(context, frame, 26, 0.9);
  fill(context, hsl(22, 26, 7), () => {
    traceLine(context, frame, 0, true);
  });
  for (let row = 0; row < rows; row++) {
    if (row === Math.floor(rows * 0.6)) continue;
    const y = box.top + (row + 0.5) * step;
    const green = row % 3 !== 1;
    at(context, { x: 10 + between(random, -8, 8), y }, between(random, -0.015, 0.015), () => {
      const glass: Tone = green
        ? { hue: 142, saturation: 26, lightness: 17 }
        : { hue: 24, saturation: 34, lightness: 16 };
      paintLyingBottle(context, random, long * 0.98, glass, row % 2 === 0);
    });
  }
  const boards = Array.from({ length: rows + 1 }, (_, row) => box.top + row * step);
  for (const [color, width, by] of [
    [shade(0.4), 13, 6],
    [toneColor(OAK, -12), 12, 0],
    [toneColor(OAK, 3), 5, -2.5],
  ] as const) {
    stroke(context, color, width, () => {
      for (const y of boards) {
        context.moveTo(box.left, y + by);
        context.lineTo(box.right, y + by);
      }
      for (const x of [box.left, box.left + long * 0.4, box.right]) {
        context.moveTo(x + by, box.top);
        context.lineTo(x + by, box.bottom);
      }
    });
  }
}
