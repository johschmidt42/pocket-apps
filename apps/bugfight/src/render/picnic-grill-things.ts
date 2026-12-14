import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  leaf,
  pick,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { traceLeaf } from "./paint-canvas.ts";
import {
  at,
  outlineShade,
  paintBall,
  roundShade,
  within,
  type Context,
} from "./picnic-form-kit.ts";
import { grateBars } from "./picnic-form-shapes.ts";
import { traceRounded } from "./picnic-things.ts";
import { boxOf } from "./picnic-table-things.ts";

/**
 * The painters of the things at the grill of the picnic, from above: charcoal with glowing cracks, the grate, sausages,
 * corn cobs, skewers with vegetables, a steel tray, the lid of the grill and the tongs. Each painter draws in the units
 * of its thing: its middle is at (0, 0). Round things by the fire get a warm light from it (`ember`).
 * The glow is a deep orange red. It is not golden (the pollen) and not pink (the enemy shots).
 */

type Random = () => number;

const ORIGIN: Point = { x: 0, y: 0 };
/** The glow of the embers, from the deep red of a cooling coal to the hot orange of a crack. */
export const EMBER: Tone = { hue: 14, saturation: 80, lightness: 30 };
const COAL: Tone = { hue: 225, saturation: 7, lightness: 9 };
const ASH: Tone = { hue: 218, saturation: 5, lightness: 38 };
const IRON: Tone = { hue: 225, saturation: 9, lightness: 13 };
const STEEL: Tone = { hue: 218, saturation: 8, lightness: 34 };
const SAUSAGE: Tone = { hue: 18, saturation: 42, lightness: 26 };
const CORN: Tone = { hue: 40, saturation: 42, lightness: 40 };
const HUSK: Tone = { hue: 88, saturation: 26, lightness: 33 };
const CHAR: Tone = { hue: 18, saturation: 34, lightness: 7 };

/**
 * Paints one lump of charcoal. `heat` (0 to 1) is how hot it is: its edges glow in the gaps, and a skin of ash covers its
 * top.
 */
export function paintCoal(context: Context, random: Random, size: number, heat: number): void {
  const shape = blob(random, ORIGIN, size, 0.2, 7, between(random, 0.72, 1), random() * FULL);
  const trace =
    (scale: number, by = 0) =>
    () => {
      traceLine(
        context,
        shape.map(({ x, y }) => ({ x: x * scale + by, y: y * scale + by })),
        0,
        true,
      );
    };
  if (heat > 0) {
    fill(context, toneColor(EMBER, -14 + 14 * heat, 0.5 * heat), trace(1.2));
    fill(context, toneColor(EMBER, -4 + 20 * heat, 0.85 * heat), trace(1.07));
  }
  fill(context, toneColor(COAL, -2), trace(1));
  fill(context, toneColor(COAL, 6), trace(0.82, -size * 0.05));
  within(context, trace(1), () => {
    // The ash lies on the top, in flakes.
    for (let flake = 0; flake < 7; flake++) {
      const place = away(ORIGIN, random() * FULL, size * 0.7 * random());
      fill(context, toneColor(ASH, between(random, -10, 6), between(random, 0.12, 0.34)), () => {
        traceBlob(context, blob(random, place, size * between(random, 0.14, 0.34), 0.4, 7), 0);
      });
    }
    // Cracks: some glow.
    for (let crack = 0; crack < 3; crack++) {
      const turn = random() * FULL;
      const from = away(ORIGIN, turn, size * 0.9);
      const bend = away(ORIGIN, turn + 0.5, size * 0.4);
      const to = away(ORIGIN, turn + between(random, 1.8, 3.4), size * 0.6);
      const hot = random() < heat;
      const color = hot ? toneColor(EMBER, 4 + 14 * heat, 0.9) : hsl(225, 20, 3, 0.8);
      stroke(context, color, size * (hot ? 0.07 : 0.06), () => {
        context.moveTo(from.x, from.y);
        context.quadraticCurveTo(bend.x, bend.y, to.x, to.y);
      });
    }
  });
}

/**
 * Paints the round grate over the embers: bars of iron, lit from below at both of their edges, two thick bars across
 * them, and the ring around it. `heatAt` gives the heat under a place, from 0 to 1.
 */
export function paintGrate(
  context: Context,
  radius: number,
  count: number,
  heatAt: (place: Point) => number,
): void {
  const bars = grateBars(radius, count);
  const pieces = 16;
  /** Strokes each bar in pieces: each one with the light of the embers under it. */
  const strokeBars = (wide: number, by: number, color: (heat: number) => string) => {
    for (const { at: place, half } of bars) {
      for (let piece = 0; piece < pieces; piece++) {
        const from = -half + (2 * half * piece) / pieces;
        const to = from + (2 * half) / pieces;
        const middle = { x: (from + to) / 2, y: place };
        context.strokeStyle = color(heatAt(middle));
        context.lineWidth = wide;
        context.lineCap = "butt";
        context.beginPath();
        context.moveTo(from - 0.5, place + by);
        context.lineTo(to + 0.5, place + by);
        context.stroke();
      }
    }
  };
  strokeBars(17, 0, (heat) => toneColor(EMBER, -20 + 22 * heat, 0.25 + 0.7 * heat));
  strokeBars(12, 0, () => toneColor(IRON, -3));
  strokeBars(6, -1.5, () => toneColor(IRON, 7));
  strokeBars(2, -3.5, () => hsl(222, 16, 44, 0.8));
  for (const place of [-radius * 0.42, radius * 0.42]) {
    const half = Math.sqrt(radius * radius - place * place);
    for (const [wide, color, by] of [
      [24, hsl(14, 70, 16, 0.6), 0],
      [18, toneColor(IRON, -2), 0],
      [9, toneColor(IRON, 8), -2.5],
      [2.5, hsl(222, 16, 46, 0.8), -5.5],
    ] as const) {
      stroke(context, color, wide, () => {
        context.moveTo(place + by, -half);
        context.lineTo(place + by, half);
      });
    }
  }
}

/** Paints a sausage along x with the dark marks of the grate across it, and its shine of fat. */
export function paintSausage(context: Context, random: Random, long: number): void {
  const bend = between(random, 0.06, 0.16) * long;
  const wide = long * 0.25;
  const line = () => {
    context.moveTo(-long * 0.38, 0);
    context.quadraticCurveTo(0, bend, long * 0.38, 0);
  };
  const strokeLine = (color: string, width: number, x: number, y: number) => {
    context.save();
    context.translate(x, y);
    stroke(context, color, width, line);
    context.restore();
  };
  strokeLine(hsl(20, 40, 3, 0.5), wide * 1.08, 5, 8);
  strokeLine(toneColor(SAUSAGE, -12), wide, 0, 0);
  strokeLine(toneColor(SAUSAGE, -2), wide * 0.86, -1, -2);
  strokeLine(toneColor(SAUSAGE, 5), wide * 0.6, -2, -wide * 0.1);
  for (let mark = 0; mark < 5; mark++) {
    const x = long * (-0.32 + mark * 0.16);
    const y = bend * 0.5 * (1 - (x / (long * 0.38)) ** 2);
    stroke(context, toneColor(CHAR, 0, 0.75), long * 0.034, () => {
      context.moveTo(x - 6, y - wide * 0.4);
      context.quadraticCurveTo(x + 5, y, x + 2, y + wide * 0.42);
    });
  }
  strokeLine(hsl(30, 26, 82, 0.28), wide * 0.1, -3, -wide * 0.27);
}

/** Paints a corn cob along x: rows of round kernels, some of them charred, and its pale husk at the left end. */
export function paintCorn(context: Context, random: Random, long: number): void {
  const half = long * 0.135;
  const shape = Array.from({ length: 32 }, (_, step) => {
    const turn = (step / 32) * FULL;
    const x = Math.cos(turn) * long * 0.42;
    const narrow = 1 - 0.16 * Math.max(Math.cos(turn), 0);
    return { x, y: Math.sign(Math.sin(turn)) * Math.abs(Math.sin(turn)) ** 0.62 * half * narrow };
  });
  outlineShade(context, shape, long * 0.04, 0.8);
  for (const [turn, size] of [
    [2.6, 0.36],
    [-2.6, 0.36],
    [2.95, 0.44],
    [-2.95, 0.44],
    [Math.PI, 0.46],
  ] as const) {
    const shaped = leaf({ x: -long * 0.3, y: 0 }, turn, long * size, long * 0.13, 6);
    fill(context, toneColor(HUSK, turn > 0 ? -5 : 2), () => {
      traceLeaf(context, shaped, 0);
    });
    stroke(context, toneColor(HUSK, 14, 0.5), 1.6, () => {
      context.moveTo(-long * 0.3, 0);
      context.lineTo(-long * 0.3 + Math.cos(turn) * long * size, Math.sin(turn) * long * size);
    });
  }
  const trace = () => {
    traceBlob(context, shape, 0);
  };
  fill(context, toneColor(CORN, -20), trace);
  within(context, trace, () => {
    const rows = 6;
    const columns = Math.round(long / 15);
    for (let row = 0; row < rows; row++) {
      // The rows at the two sides of the cob look narrow: it is round.
      const turn = ((row + 0.5) / rows - 0.5) * Math.PI * 0.94;
      const y = Math.sin(turn) * half;
      const high = Math.cos(turn) * half * 0.27 + 2;
      for (let column = 0; column < columns; column++) {
        const x = -long * 0.42 + ((column + 0.5 + (row % 2) * 0.12) * long * 0.84) / columns;
        const charred = Math.sin(x * 0.05 + row) + random() > 1.45;
        const tone = charred ? { ...CHAR, lightness: 15 } : CORN;
        const lift = -turn * 5 + between(random, -4, 4);
        const size = (long * 0.4) / columns;
        fill(context, toneColor(tone, lift - 8), () => {
          traceOval(context, { x: x + 0.8, y: y + 1 }, size, high, 0, 0);
        });
        fill(context, toneColor(tone, lift + 2), () => {
          traceOval(context, { x: x - 0.6, y: y - 0.8 }, size * 0.8, high * 0.78, 0, 0);
        });
      }
    }
    fill(
      context,
      glow(context, { x: 0, y: -half * 0.5 }, 0, half * 1.8, [
        hsl(30, 30, 90, 0.1),
        hsl(30, 30, 90, 0),
        hsl(20, 50, 4, 0.5),
      ]),
      () => {
        context.save();
        context.scale(3, 1);
        traceOval(context, ORIGIN, long * 0.16, half * 1.1, 0, 0);
        context.restore();
      },
    );
  });
}

/** The pieces of vegetables on a skewer. */
type Piece = "pepper" | "onion" | "zucchini" | "mushroom" | "tomato";
const PIECES: Piece[] = ["pepper", "onion", "zucchini", "tomato", "mushroom"];

/** Paints a skewer along x: a stick of wood with pieces of pepper, onion, zucchini, tomato and mushroom. */
export function paintSkewer(context: Context, random: Random, long: number): void {
  for (const [color, wide, by] of [
    [hsl(20, 40, 3, 0.5), 8, 6],
    [hsl(30, 24, 22), 8, 0],
    [hsl(30, 24, 40), 3, -1.6],
  ] as const) {
    stroke(context, color, wide, () => {
      context.moveTo(-long / 2, by);
      context.lineTo(long / 2, by);
    });
  }
  const count = Math.round(long / 62);
  const size = 30;
  for (let index = 0; index < count; index++) {
    const x = -long * 0.4 + ((index + 0.5) * long * 0.78) / count;
    const piece = PIECES[(index + Math.floor(random() * 2)) % PIECES.length] ?? "pepper";
    at(context, { x, y: between(random, -3, 3) }, between(random, -0.16, 0.16), () => {
      paintPiece(context, random, piece, size);
    });
  }
}

/** Paints one piece of vegetable on a skewer, with the dark spots of the fire. */
function paintPiece(context: Context, random: Random, piece: Piece, size: number): void {
  const shade = hsl(20, 40, 3, 0.45);
  switch (piece) {
    case "pepper": {
      const tone = pick<Tone>(
        random,
        [
          { hue: 112, saturation: 32, lightness: 25 },
          { hue: 22, saturation: 52, lightness: 32 },
        ],
        { hue: 112, saturation: 32, lightness: 25 },
      );
      for (const [part, lift, by] of [
        [1.04, -50, 5],
        [1, -8, 0],
        [0.86, 2, -1.5],
      ] as const) {
        fill(context, lift === -50 ? shade : toneColor(tone, lift), () => {
          const corners = boxOf(size * 1.3 * part, size * 1.9 * part);
          traceRounded(
            context,
            corners.map(({ x, y }) => ({ x: x + by, y: y + by })),
            size * 0.3,
          );
        });
      }
      stroke(context, toneColor(tone, 20, 0.5), 3, () => {
        context.moveTo(-size * 0.4, -size * 0.6);
        context.lineTo(-size * 0.42, size * 0.1);
      });
      break;
    }
    case "onion":
      for (let layer = 0; layer < 4; layer++) {
        const x = (layer - 1.5) * size * 0.26;
        fill(context, layer === 0 ? shade : hsl(276, 14, 34 + layer * 6), () => {
          traceOval(
            context,
            { x: x + (layer === 0 ? 8 : 0), y: 0 },
            size * 0.24,
            size * 0.96,
            0,
            0,
          );
        });
      }
      break;
    case "zucchini": {
      const disc = (part: number, color: string, by = 0) => {
        fill(context, color, () => {
          traceOval(context, { x: by, y: by }, size * 0.62 * part, size * part, 0, 0);
        });
      };
      disc(1.05, shade, 5);
      disc(1, hsl(124, 32, 17));
      disc(0.86, hsl(82, 24, 46));
      disc(0.5, hsl(78, 22, 52));
      break;
    }
    case "mushroom":
      paintBall(
        context,
        ORIGIN,
        size * 0.92,
        { hue: 30, saturation: 16, lightness: 40 },
        { gloss: 0.2 },
      );
      break;
    case "tomato":
      paintBall(
        context,
        ORIGIN,
        size * 0.86,
        { hue: 8, saturation: 50, lightness: 22 },
        { gloss: 0.5 },
      );
      break;
  }
  fill(context, toneColor(CHAR, 0, 0.5), () => {
    for (let spot = 0; spot < 3; spot++) {
      const place = { x: between(random, -0.4, 0.4) * size, y: between(random, -0.7, 0.7) * size };
      traceOval(context, place, size * between(random, 0.08, 0.2), size * 0.1, random() * 3, 0);
    }
  });
}

/** Paints a steel tray with round corners: a rolled rim, a low floor, and scratches that catch the light. */
export function paintTray(context: Context, random: Random, wide: number, high: number): void {
  const round = 46;
  const box = (inset: number) => boxOf(wide - inset * 2, high - inset * 2);
  outlineShade(context, box(14), 22, 0.95);
  const layer = (inset: number, color: string | CanvasGradient) => {
    fill(context, color, () => {
      traceRounded(context, box(inset), Math.max(round - inset * 0.6, 12));
    });
  };
  layer(0, toneColor(STEEL, -14));
  layer(3, toneColor(STEEL, 14));
  layer(10, toneColor(STEEL, -2));
  layer(18, toneColor(STEEL, -20));
  layer(
    26,
    glow(context, { x: wide * 0.2, y: high * 0.25 }, 0, wide * 0.8, [
      toneColor(STEEL, 1),
      toneColor(STEEL, -6),
      toneColor(STEEL, -17),
    ]),
  );
  within(
    context,
    () => {
      traceRounded(context, box(28), 30);
    },
    () => {
      for (let scratch = 0; scratch < 46; scratch++) {
        const from = {
          x: between(random, -0.5, 0.5) * wide,
          y: between(random, -0.5, 0.5) * high,
        };
        const to = away(from, between(random, -0.5, 0.3), between(random, 20, 120));
        stroke(context, toneColor(STEEL, random() < 0.5 ? 14 : -14, 0.2), 1.4, () => {
          context.moveTo(from.x, from.y);
          context.lineTo(to.x, to.y);
        });
      }
    },
  );
  // The warm light of the fire on the rim at its bottom right.
  stroke(context, toneColor(EMBER, 8, 0.5), 4, () => {
    context.moveTo(wide / 2 - 4, -high * 0.2);
    context.lineTo(wide / 2 - 4, high / 2 - round);
    context.arcTo(wide / 2 - 4, high / 2 - 4, wide / 2 - round, high / 2 - 4, round - 4);
    context.lineTo(-wide * 0.1, high / 2 - 4);
  });
}

/** Paints the lid of the grill: a dome of dark enamel with its handle, the sky at its top left and the fire below. */
export function paintLid(context: Context, radius: number): void {
  const enamel: Tone = { hue: 214, saturation: 26, lightness: 13 };
  roundShade(context, radius, radius * 0.2, 1);
  const disc = (size: number) => () => {
    traceOval(context, ORIGIN, size, size, 0, 0);
  };
  fill(context, toneColor(enamel, -7), disc(radius));
  fill(
    context,
    glow(context, { x: -radius * 0.4, y: -radius * 0.45 }, 0, radius * 1.6, [
      toneColor(enamel, 17),
      toneColor(enamel, 5),
      toneColor(enamel, -3),
      toneColor(enamel, -9),
    ]),
    disc(radius * 0.97),
  );
  // The fire on the enamel: many short bows that are strongest in the middle, so that it has no ends.
  for (let bow = 0; bow < 7; bow++) {
    const half = 0.75 - bow * 0.1;
    context.lineCap = "butt";
    stroke(context, toneColor(EMBER, 2, 0.075), radius * (0.13 - bow * 0.013), () => {
      context.arc(0, 0, radius * 0.9, 0.95 - half, 0.95 + half);
    });
  }
  fill(context, hsl(216, 24, 76, 0.2), () => {
    const sky = { x: -radius * 0.42, y: -radius * 0.46 };
    traceOval(context, sky, radius * 0.3, radius * 0.13, -0.78, 0);
  });
  // Two round air holes, and the bow of the handle over the middle.
  for (const turn of [0.6, 1]) {
    fill(context, hsl(220, 30, 3), () => {
      traceOval(context, away(ORIGIN, turn, radius * 0.58), radius * 0.045, radius * 0.045, 0, 0);
    });
  }
  at(context, ORIGIN, -0.5, () => {
    const bar = boxOf(radius * 0.62, radius * 0.15);
    outlineShade(context, bar, 16, 0.9);
    fill(context, hsl(18, 28, 12), () => {
      traceRounded(context, bar, radius * 0.07);
    });
    fill(context, hsl(20, 28, 25), () => {
      const top = boxOf(radius * 0.56, radius * 0.05).map(({ x, y }) => ({
        x,
        y: y - radius * 0.022,
      }));
      traceRounded(context, top, radius * 0.02);
    });
  });
}

/** Paints the tongs along x: two long arms of steel that meet at the left, with toothed ends at the right. */
export function paintTongs(context: Context, long: number): void {
  const arms = [-1, 1].map((side) => [
    { x: -long / 2, y: side * 6 },
    { x: -long * 0.2, y: side * 34 },
    { x: long * 0.3, y: side * 44 },
    { x: long * 0.42, y: side * 34 },
  ]);
  for (const [color, wide, by] of [
    [hsl(225, 30, 3, 0.55), 24, 9],
    [toneColor(STEEL, -16), 21, 0],
    [toneColor(STEEL, 2), 15, -1.5],
    [toneColor(STEEL, 22), 3.5, -5],
  ] as const) {
    for (const arm of arms) {
      stroke(context, color, wide, () => {
        arm.forEach(({ x, y }, index) => {
          if (index === 0) context.moveTo(x + by * 0.7, y + by);
          else context.lineTo(x + by * 0.7, y + by);
        });
      });
    }
  }
  for (const side of [-1, 1]) {
    at(context, { x: long * 0.45, y: side * 31 }, side * -0.3, () => {
      const claw = blob(() => 0.5, ORIGIN, 36, 0, 10, 0.62);
      fill(context, toneColor(STEEL, -14), () => {
        traceBlob(context, claw, 0);
      });
      fill(context, toneColor(STEEL, 6), () => {
        traceBlob(
          context,
          claw.map(({ x, y }) => ({ x: x * 0.8 - 2, y: y * 0.72 - 3 })),
          0,
        );
      });
    });
  }
  roundShade(context, 13, 4, 0.5);
}
