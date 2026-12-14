import { DEATHWATCH as BOSS } from "../content/deathwatch.ts";
import { radiusAt } from "../sim/deathwatch-barrel.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, glow, stroke, traceLine, traceOval } from "./paint-canvas.ts";
import { between, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";

/**
 * The large pictures of the fight with the Deathwatch (`deathwatch-view.ts`), in field units with (0, 0) in their middle:
 * the wine barrel, the face of the clock (the lid of the barrel with its nails) and the two hands. They have the thick dark
 * line of the figures. All light comes along the ridge of the barrel, so that the picture can turn.
 */
type Context = CanvasRenderingContext2D;

export const LINE = "#1d120c";
const OAK: Tone = { hue: 27, saturation: 46, lightness: 37 };
const LID: Tone = { hue: 31, saturation: 42, lightness: 44 };
const HAND: Tone = { hue: 20, saturation: 38, lightness: 21 };
const IRON: Tone = { hue: 212, saturation: 11, lightness: 30 };
const WINE: Tone = { hue: 352, saturation: 58, lightness: 20 };

/** Paints inside a shape only. */
export function inside(context: Context, trace: () => void, paint: () => void): void {
  context.save();
  context.beginPath();
  trace();
  context.clip();
  paint();
  context.restore();
}

const { half, belly } = BOSS.barrel;
/** The size of the picture of the barrel: there is room for its line. */
export const BARREL_WIDE = 2 * half + 40;
export const BARREL_HIGH = 2 * belly + 40;

/** The line along the barrel at a part across it, from -1 to 1. */
function alongBarrel(part: number): Point[] {
  return Array.from({ length: 21 }, (_, step) => {
    const u = (step / 10 - 1) * half;
    return { x: u, y: part * radiusAt(u) };
  });
}

/** An iron hoop around the barrel, with its rivets. */
function paintHoop(context: Context, u: number, thick: number): void {
  const side = radiusAt(u) + 3;
  const bow = -u * 0.05;
  const line = (by: number) => () => {
    context.moveTo(u + by, -side);
    context.quadraticCurveTo(u + bow + by, 0, u + by, side);
  };
  stroke(context, LINE, thick + 7, line(0));
  const light = context.createLinearGradient(0, -side, 0, side);
  for (const [part, lift] of [
    [0, -14],
    [0.22, -4],
    [0.42, 26],
    [0.5, 34],
    [0.58, 20],
    [0.78, -6],
    [1, -15],
  ] as const)
    light.addColorStop(part, toneColor(IRON, lift));
  stroke(context, light, thick, line(0));
  stroke(context, hsl(16, 48, 24, 0.4), thick * 0.3, line(thick * 0.3));
  for (const y of [-0.34, 0.3]) {
    const at = { x: u + bow * (1 - y * y) * 0.5, y: y * side };
    fill(context, LINE, () => {
      traceOval(context, at, 4.6, 4.2, 0, 0);
    });
    fill(context, toneColor(IRON, 34), () => {
      traceOval(context, { x: at.x - 1, y: at.y - 1 }, 2.6, 2.3, 0, 0);
    });
  }
}

/** The wine barrel from above: thick oak staves, six hoops, old stains of wine, and the hole of a knot in the middle. */
export function paintBarrel(context: Context): void {
  const random = cosmeticRandom(511);
  const outline = [...alongBarrel(-1), ...alongBarrel(1).reverse()];
  const trace = () => {
    traceLine(context, outline, 0, true);
  };
  stroke(context, LINE, 15, trace);
  inside(context, trace, () => {
    const { rows } = BOSS.barrel;
    const edge = (index: number) => (index / rows) * 2 - 1;
    for (let row = 0; row < rows; row++) {
      const [from, to] = [edge(row), edge(row + 1)];
      const middle = (from + to) / 2;
      const light = 15 * Math.exp(-((middle / 0.42) ** 2)) - 18 * Math.abs(middle) ** 2.2;
      const own = light + between(random, -3, 3);
      fill(context, toneColor(OAK, own), () => {
        traceLine(context, [...alongBarrel(from), ...alongBarrel(to).reverse()], 0, true);
      });
      // The grain runs along the stave.
      for (let line = 0; line < 9; line++) {
        const part = from + (to - from) * between(random, 0.08, 0.92);
        const start = Math.floor(between(random, 0, 9));
        const points = alongBarrel(part).slice(start, start + Math.floor(between(random, 5, 12)));
        const color = toneColor(OAK, own + (line % 3 === 0 ? 9 : -9), 0.45);
        stroke(context, color, between(random, 1, 3), () => {
          traceLine(context, points, 0);
        });
      }
      stroke(context, toneColor(OAK, own - 21, 0.95), 4, () => {
        traceLine(context, alongBarrel(to), 0);
      });
      stroke(context, toneColor(OAK, own + 13, 0.55), 2, () => {
        traceLine(
          context,
          alongBarrel(from).map(({ x, y }) => ({ x, y: y + 3 })),
          0,
        );
      });
    }
    // Wine that ran down from the bung and from the tap.
    for (const [x, side, long] of [
      [0, 1, 76],
      [-9, 1, 50],
      [11, 1, 58],
      [0, -1, 60],
      [8, -1, 40],
    ] as const) {
      stroke(context, toneColor(WINE, 0, 0.42), 9, () => {
        context.moveTo(x, side * belly);
        context.quadraticCurveTo(x + 3, side * (belly - long * 0.5), x - 2, side * (belly - long));
      });
    }
  });
  // The hoops lie between the pieces of the staves: a hole does not cut them.
  for (const [u, thick] of [
    [-half + 9, 21],
    [-half / 3, 15],
    [half / 3, 15],
    [half - 9, 21],
  ] as const)
    paintHoop(context, u, thick);
  paintKnot(context);
}

/** The hole of a knot in the middle of the barrel: two eyes look out of it. */
export const KNOT = { wide: 33, high: 19 };

function paintKnot(context: Context): void {
  for (const [grow, lift] of [
    [1.5, -12],
    [1.26, 6],
  ] as const)
    fill(context, toneColor(OAK, lift), () => {
      traceOval(context, { x: 0, y: 0 }, KNOT.wide * grow, KNOT.high * grow, 0.05, 0);
    });
  fill(context, LINE, () => {
    traceOval(context, { x: 0, y: 0 }, KNOT.wide * 1.08, KNOT.high * 1.1, 0.05, 0);
  });
  fill(
    context,
    glow(context, { x: 0, y: 4 }, 0, KNOT.wide, ["#2c1712", "#150a08", "#080404"]),
    () => {
      traceOval(context, { x: 0, y: 0 }, KNOT.wide, KNOT.high, 0.05, 0);
    },
  );
}

/** Half the size of the picture of the clock. */
export const CLOCK_REACH = BOSS.clock.face + 34;

/** The face of the clock: the lid of the barrel. Its boards have stains of wine, and an iron hoop lies around it. */
export function paintClock(context: Context): void {
  const random = cosmeticRandom(77);
  const { face, nails } = BOSS.clock;
  const ring = (radius: number) => () => {
    traceOval(context, { x: 0, y: 0 }, radius, radius, 0, 0);
  };
  // Its soft shadow on the floor.
  for (let step = 0; step < 8; step++)
    fill(context, "rgba(0, 0, 0, 0.1)", () => {
      traceOval(context, { x: 8, y: 12 }, face + 20 - step * 3, face + 20 - step * 3, 0, 0);
    });
  fill(context, LINE, ring(face + 7));
  inside(context, ring(face), () => {
    const boards = 8;
    const high = (2 * face) / boards;
    for (let board = 0; board < boards; board++) {
      const left = -face + board * high;
      const tone = { ...LID, lightness: LID.lightness + between(random, -5, 4) };
      context.fillStyle = toneColor(tone, 0);
      context.fillRect(left, -face, high, 2 * face);
      for (let line = 0; line < 13; line++) {
        const x = left + high * between(random, 0.05, 0.95);
        const bend = between(random, -7, 7);
        stroke(
          context,
          toneColor(tone, line % 3 === 0 ? 9 : -8, 0.42),
          between(random, 1, 3.2),
          () => {
            const top = between(random, -face, 0);
            context.moveTo(x, top);
            context.bezierCurveTo(x + bend, top + 110, x - bend, top + 220, x, top + 330);
          },
        );
      }
      if (board % 2 === 1) {
        const knot = { x: left + high * 0.5, y: between(random, -190, 190) };
        for (const [size, lift] of [
          [15, -9],
          [9, 5],
          [5, -20],
        ] as const)
          fill(context, toneColor(tone, lift, 0.85), () => {
            traceOval(context, knot, size * 0.62, size, 0.1, 0);
          });
      }
      stroke(context, toneColor(tone, -26), 5, () => {
        context.moveTo(left, -face);
        context.lineTo(left, face);
      });
      stroke(context, toneColor(tone, 13, 0.5), 2, () => {
        context.moveTo(left + 4, -face);
        context.lineTo(left + 4, face);
      });
    }
    // A cellar master put his glasses on it for a hundred years.
    for (const [x, y, size, alpha] of [
      [-118, 96, 40, 0.5],
      [132, -128, 36, 0.4],
      [92, 168, 33, 0.35],
      [-176, -60, 34, 0.3],
    ] as const) {
      stroke(context, toneColor(WINE, 0, alpha), 7, () => {
        context.arc(x, y, size, 0.5, 5.9);
      });
      stroke(context, toneColor(WINE, -5, alpha), 2.4, () => {
        context.arc(x, y, size + 4, 1.2, 6.2);
      });
    }
    // The ring of the hours is burned into the wood.
    stroke(context, hsl(20, 50, 11, 0.6), 3.4, ring(nails - 27));
    stroke(context, hsl(20, 50, 11, 0.45), 2, ring(nails - 34));
    for (let minute = 0; minute < 60; minute++) {
      const angle = (minute * Math.PI) / 30;
      const far = minute % 5 === 0 ? 49 : 40;
      stroke(context, hsl(20, 50, 10, 0.62), minute % 5 === 0 ? 5 : 2.6, () => {
        context.moveTo(Math.sin(angle) * (nails - 29), Math.cos(angle) * (nails - 29));
        context.lineTo(Math.sin(angle) * (nails - far), Math.cos(angle) * (nails - far));
      });
    }
    fill(
      context,
      glow(context, { x: 0, y: 0 }, 0, face, [
        hsl(36, 50, 70, 0.2),
        hsl(30, 40, 40, 0),
        hsl(20, 50, 5, 0.12),
        hsl(20, 60, 4, 0.55),
      ]),
      ring(face),
    );
  });
  // The iron hoop.
  stroke(context, LINE, 25, ring(face));
  stroke(context, toneColor(IRON, -2), 17, ring(face));
  stroke(context, toneColor(IRON, 24, 0.9), 5, () => {
    context.arc(0, 0, face + 3, 3.3, 5.6);
  });
  stroke(context, toneColor(IRON, -12, 0.9), 5, () => {
    context.arc(0, 0, face + 3, 0.2, 2.4);
  });
  stroke(context, hsl(16, 52, 26, 0.5), 4, () => {
    context.arc(0, 0, face - 3, 1.8, 3.1);
  });
  for (let rivet = 0; rivet < 9; rivet++) {
    const angle = rivet * 0.7 + 0.2;
    const at = { x: Math.cos(angle) * face, y: Math.sin(angle) * face };
    fill(context, LINE, () => {
      traceOval(context, at, 5, 5, 0, 0);
    });
    fill(context, toneColor(IRON, 36), () => {
      traceOval(context, { x: at.x - 1.2, y: at.y - 1.4 }, 2.8, 2.6, 0, 0);
    });
  }
}

/** Half the size of the picture of a hand: its joint is in the middle of the picture, its point at the right end. */
export const handReach = (length: number): number => length + 45;
export const HAND_HIGH = 74;

/** The outline of a hand that points to the right: an old roof lath, hewn to a spear, with a hook of iron as its tip. */
function handLine(length: number): Point[] {
  const wide = BOSS.clock.half;
  return [
    { x: -38, y: -10 },
    { x: -34, y: 9 },
    { x: 22, y: 15 },
    { x: length * 0.5, y: 10.5 },
    { x: length - 74, y: 9 },
    { x: length - 62, y: wide + 6 },
    { x: length - 26, y: 9 },
    { x: length + 1, y: 0 },
    { x: length - 26, y: -9 },
    { x: length - 62, y: -wide - 6 },
    { x: length - 74, y: -9 },
    { x: length * 0.52, y: -11.5 },
    { x: 22, y: -15 },
  ];
}

/** One hand of the clock. `hot`: only its pink light, for the picture under it. */
export function paintHand(context: Context, length: number, hot: boolean): void {
  const line = handLine(length);
  const trace = () => {
    traceLine(context, line, 0, true);
  };
  if (hot) {
    for (let step = 0; step < 9; step++)
      stroke(context, "rgba(255, 52, 128, 0.12)", 46 - step * 4, trace);
    stroke(context, "rgba(255, 74, 144, 0.95)", 12, trace);
    return;
  }
  stroke(context, LINE, 8, trace);
  fill(context, toneColor(HAND, 0), trace);
  inside(context, trace, () => {
    const random = cosmeticRandom(Math.round(length));
    for (let index = 0; index < length / 13; index++) {
      const x = between(random, -30, length - 70);
      const y = between(random, -11, 11);
      stroke(context, toneColor(HAND, index % 2 === 0 ? 13 : -9, 0.7), 2.4, () => {
        context.moveTo(x, y);
        context.lineTo(x + between(random, 20, 60), y + between(random, -2, 2));
      });
    }
    stroke(context, toneColor(HAND, 22, 0.8), 3, () => {
      context.moveTo(-30, -7);
      context.lineTo(length - 78, -6);
    });
    // The iron of its tip.
    context.fillStyle = toneColor(IRON, 6);
    context.fillRect(length - 70, -40, 80, 80);
    stroke(context, toneColor(IRON, 40), 4, () => {
      context.moveTo(length - 58, -15);
      context.lineTo(length - 8, -1);
    });
    stroke(context, LINE, 4, () => {
      context.moveTo(length - 70, -30);
      context.lineTo(length - 70, 30);
    });
  });
  // Two bands of iron hold the lath.
  for (const x of [length * 0.34, length * 0.62]) {
    stroke(context, LINE, 13, () => {
      context.moveTo(x, -12);
      context.lineTo(x, 12);
    });
    stroke(context, toneColor(IRON, 12), 7, () => {
      context.moveTo(x, -11);
      context.lineTo(x, 11);
    });
  }
}
