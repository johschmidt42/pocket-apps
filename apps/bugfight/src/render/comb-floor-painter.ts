import { COMB } from "../content/waspqueen.ts";
import { BOARD, cellCenter, QUEEN_CELL } from "../sim/comb-cells.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, FULL, glow, stroke, traceLine, traceOval } from "./paint-canvas.ts";
import { between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";

/**
 * The painter of the floor of the hall of combs (`comb-floor-view.ts`): the arena of the wasp queen. A comb of large
 * cells, seen from above: thick walls of chewed wood, and a cap of paper on each cell, spun in bands of gray, beige and
 * brown. The cells lie exactly where the board of the fight has them (`sim/comb-cells.ts`). The cell of the queen has a
 * thick double wall.
 *
 * All is dull gray and brown paper: nothing is golden or pink. Under the figures it is darker than they are.
 */

type Context = CanvasRenderingContext2D;

/** The picture: its size in pixels, and in field units. Its middle is the middle of the field. */
export const COMB_FLOOR_PICTURE = { width: 2280, height: 1500, wide: 1900, high: 1250 };

/** The papers of the caps: each one is from another wood. */
export const PAPERS: readonly Tone[] = [
  { hue: 32, saturation: 15, lightness: 40 },
  { hue: 28, saturation: 18, lightness: 36 },
  { hue: 36, saturation: 12, lightness: 43 },
  { hue: 24, saturation: 20, lightness: 33 },
  { hue: 40, saturation: 8, lightness: 38 },
];
const WALL: Tone = { hue: 31, saturation: 17, lightness: 50 };
const PIT: Tone = { hue: 22, saturation: 30, lightness: 9 };
const INK = (alpha: number) => hsl(22, 34, 7, alpha);

/** The corners of a cell around a point: it stands on a corner. `wobble` makes it uneven, as made by hand. */
export function hexagon(at: Point, size: number, random?: () => number, wobble = 0): Point[] {
  return Array.from({ length: 6 }, (_, index) => {
    const angle = ((index + 0.5) / 6) * FULL;
    const far = size * (1 + (random === undefined ? 0 : between(random, -wobble, wobble)));
    return { x: at.x + Math.cos(angle) * far, y: at.y + Math.sin(angle) * far };
  });
}

/** A hexagon with round corners: `part` of each side is bent. */
export function traceHexagon(context: Context, corners: readonly Point[], part = 0.16): void {
  corners.forEach((corner, index) => {
    const before = corners[(index + corners.length - 1) % corners.length] ?? corner;
    const next = corners[(index + 1) % corners.length] ?? corner;
    const from = {
      x: corner.x + (before.x - corner.x) * part,
      y: corner.y + (before.y - corner.y) * part,
    };
    const to = {
      x: corner.x + (next.x - corner.x) * part,
      y: corner.y + (next.y - corner.y) * part,
    };
    if (index === 0) context.moveTo(from.x, from.y);
    else context.lineTo(from.x, from.y);
    context.quadraticCurveTo(corner.x, corner.y, to.x, to.y);
  });
  context.closePath();
}

/**
 * The bands of chewed paper on a hexagon: a wasp lays one narrow arc after the other, each from another wood. The path of
 * the hexagon is the clip.
 */
export function paintPaperBands(
  context: Context,
  random: () => number,
  at: Point,
  size: number,
  tones: readonly Tone[],
  lift = 0,
): void {
  // The arcs bend around a point at the edge, as the scales of a shell.
  const angle = random() * FULL;
  const from = { x: at.x + Math.cos(angle) * size * 1.2, y: at.y + Math.sin(angle) * size * 1.2 };
  const step = size * 0.13;
  for (let radius = size * 0.2; radius < size * 2.4; radius += step) {
    const tone = tones[Math.floor(random() * tones.length)];
    if (tone === undefined) continue;
    const bend = between(random, -0.04, 0.04);
    const points = Array.from({ length: 13 }, (_, index) => {
      const turn = angle + Math.PI + (index / 12 - 0.5) * 2.6;
      const wave = 1 + bend + 0.025 * Math.sin(index * 1.7 + radius);
      return {
        x: from.x + Math.cos(turn) * radius * wave,
        y: from.y + Math.sin(turn) * radius * wave,
      };
    });
    stroke(context, toneColor(tone, lift + between(random, -5, 6), 0.85), step * 1.05, () => {
      traceLine(context, points, 0);
    });
    stroke(context, INK(0.2), size * 0.012, () => {
      traceLine(
        context,
        points.map((point) => ({ x: point.x + step * 0.35, y: point.y + step * 0.35 })),
        0,
      );
    });
  }
}

/** One cell: its wall, the dark groove, and the cap that stands out as a low dome, lit from the top left. */
function paintCell(context: Context, random: () => number, at: Point, royal: boolean): void {
  const { size } = COMB;
  const inner = size * (royal ? 0.84 : 0.87);
  const cap = hexagon(at, inner, random, 0.018);
  // The groove between the wall and the cap.
  fill(context, toneColor(PIT, 0), () => {
    traceHexagon(context, hexagon(at, inner + size * 0.045), 0.18);
  });
  context.save();
  context.beginPath();
  traceHexagon(context, cap, 0.24);
  context.clip();
  fill(context, toneColor(PAPERS[0] ?? WALL, -4), () => {
    traceHexagon(context, cap, 0.2);
  });
  paintPaperBands(context, random, at, size, PAPERS, royal ? 4 : 0);
  // The dome: light at its top left, shade at its bottom right.
  fill(
    context,
    glow(context, { x: at.x - size * 0.26, y: at.y - size * 0.3 }, 0, size * 1.15, [
      hsl(38, 24, 78, 0.3),
      hsl(34, 20, 60, 0.1),
      INK(0.16),
      INK(0.5),
      INK(0.75),
    ]),
    () => {
      traceHexagon(context, cap, 0.2);
    },
  );
  context.restore();
  stroke(context, INK(0.75), size * 0.03, () => {
    traceHexagon(context, cap, 0.24);
  });
  // Some caps have a small wrinkle or a crack.
  if (random() < 0.4) {
    const turn = random() * FULL;
    const start = { x: at.x + Math.cos(turn) * size * 0.2, y: at.y + Math.sin(turn) * size * 0.2 };
    const points = [0, 1, 2, 3].map((index) => ({
      x: start.x + Math.cos(turn) * index * size * 0.13 + between(random, -5, 5),
      y: start.y + Math.sin(turn) * index * size * 0.13 + between(random, -5, 5),
    }));
    stroke(context, INK(0.4), size * 0.016, () => {
      traceLine(context, points, 0);
    });
  }
}

/** The walls of chewed wood: one sheet, light at their tops, with fine fibers along them. */
function paintWalls(context: Context, random: () => number): void {
  const { size } = COMB;
  for (const cell of BOARD) {
    const at = cellCenter(cell);
    const center = { x: at.x, y: -at.y };
    const tone = { ...WALL, lightness: WALL.lightness + between(random, -6, 4) };
    fill(context, toneColor(tone, 0), () => {
      traceHexagon(context, hexagon(center, size * 1.02), 0.02);
    });
    const corners = hexagon(center, size * 0.985);
    corners.forEach((corner, index) => {
      const next = corners[(index + 1) % corners.length] ?? corner;
      for (let fiber = 0; fiber < 7; fiber++) {
        const start = random() * 0.8;
        const end = start + between(random, 0.1, 0.3);
        const off = between(random, -5, 5);
        const place = (part: number) => ({
          x: corner.x + (next.x - corner.x) * part + off,
          y: corner.y + (next.y - corner.y) * part + off,
        });
        stroke(context, toneColor(tone, random() < 0.5 ? -16 : 12, 0.6), 1.5, () => {
          traceLine(context, [place(start), place(end)], 0);
        });
      }
    });
  }
}

/** Paints the whole floor into a canvas of `COMB_FLOOR_PICTURE`. Around the comb, the picture is clear. */
export function paintCombFloor(context: Context): void {
  const { width, wide, high } = COMB_FLOOR_PICTURE;
  const random = cosmeticRandom(3607);
  context.save();
  context.scale(width / wide, width / wide);
  context.translate(wide / 2, high / 2);
  // The soft shade of the comb on the paper under it.
  for (const [grow, alpha] of [
    [1.5, 0.16],
    [1.32, 0.2],
    [1.16, 0.3],
  ] as const) {
    for (const cell of BOARD) {
      const at = cellCenter(cell);
      fill(context, INK(alpha * 0.5), () => {
        traceHexagon(context, hexagon({ x: at.x + 6, y: -at.y + 10 }, COMB.size * grow), 0.2);
      });
    }
  }
  paintWalls(context, random);
  for (const cell of BOARD) {
    const at = cellCenter(cell);
    const royal = cell.q === QUEEN_CELL.q && cell.r === QUEEN_CELL.r;
    if (!royal) paintCell(context, random, { x: at.x, y: -at.y }, false);
  }
  paintRoyalCell(context, random);
  // The light of the hall falls on the middle: the sides are in the shade.
  context.globalCompositeOperation = "source-atop";
  const lamp = context.createRadialGradient(-60, -150, 0, -60, -150, 620);
  lamp.addColorStop(0, hsl(38, 42, 72, 0.26));
  lamp.addColorStop(0.5, hsl(36, 36, 62, 0.12));
  lamp.addColorStop(1, hsl(34, 30, 50, 0));
  const sides = context.createRadialGradient(-30, -60, 260, -30, -60, 960);
  sides.addColorStop(0, INK(0));
  sides.addColorStop(0.45, INK(0.3));
  sides.addColorStop(1, INK(0.88));
  for (const light of [lamp, sides]) {
    context.fillStyle = light;
    context.fillRect(-wide / 2, -high / 2, wide, high);
  }
  context.restore();
}

/** The cell of the queen: a thick double wall around it, laid by her own jaws, with small pearls of paper. */
function paintRoyalCell(context: Context, random: () => number): void {
  const at = { x: 0, y: -COMB.originY };
  const { size } = COMB;
  fill(context, INK(0.6), () => {
    traceHexagon(context, hexagon({ x: at.x + 4, y: at.y + 7 }, size * 1.2), 0.2);
  });
  fill(context, toneColor(WALL, 2), () => {
    traceHexagon(context, hexagon(at, size * 1.17), 0.2);
  });
  stroke(context, INK(0.55), 3, () => {
    traceHexagon(context, hexagon(at, size * 1.17), 0.2);
  });
  stroke(context, toneColor(WALL, -18, 0.8), 2.5, () => {
    traceHexagon(context, hexagon(at, size * 1.04), 0.2);
  });
  const corners = hexagon(at, size * 1.1);
  corners.forEach((corner, index) => {
    const next = corners[(index + 1) % corners.length] ?? corner;
    for (let pearl = 0; pearl < 5; pearl++) {
      const part = (pearl + 0.5) / 5;
      const place = {
        x: corner.x + (next.x - corner.x) * part,
        y: corner.y + (next.y - corner.y) * part,
      };
      fill(context, toneColor(WALL, 14), () => {
        traceOval(context, place, 5, 4.4, random() * 3, 0);
      });
      stroke(context, INK(0.45), 1.6, () => {
        traceOval(context, place, 5, 4.4, 0, 0);
      });
    }
  });
  paintCell(context, random, at, true);
}

/** The size of the picture of her cap, and of the open cell under it, in pixels. `unit` pixels are the size of a cell. */
export const QUEEN_CAP_PICTURE = { size: 320, unit: 150 };

/** Her cap alone: a round dome of paper, as she cuts it out. */
export function paintQueenCap(context: Context): void {
  const { size, unit } = QUEEN_CAP_PICTURE;
  const random = cosmeticRandom(911);
  const at = { x: size / 2, y: size / 2 };
  const radius = unit * 0.7;
  const edge = blob(random, at, radius, 0.02, 40, 1, 0);
  const trace = () => {
    traceLine(context, edge, 0, true);
  };
  context.save();
  context.beginPath();
  trace();
  context.clip();
  paintPaperBands(context, random, at, unit, PAPERS, 9);
  fill(
    context,
    glow(context, { x: at.x - radius * 0.35, y: at.y - radius * 0.4 }, 0, radius * 1.5, [
      hsl(38, 30, 84, 0.4),
      hsl(34, 20, 60, 0.1),
      INK(0.2),
      INK(0.6),
    ]),
    trace,
  );
  context.restore();
  stroke(context, INK(0.9), 6, trace);
}

/** The open cell of the queen: a deep dark hole with the light on its lower walls. */
export function paintOpenCell(context: Context): void {
  const { size, unit } = QUEEN_CAP_PICTURE;
  const random = cosmeticRandom(977);
  const at = { x: size / 2, y: size / 2 };
  const radius = unit * 0.7;
  const rim = blob(random, at, radius * 1.02, 0.03, 34, 1, 0);
  const trace = () => {
    traceLine(context, rim, 0, true);
  };
  fill(context, toneColor(PIT, -4), trace);
  context.save();
  context.beginPath();
  trace();
  context.clip();
  for (const [index, corner] of hexagon(at, radius * 1.15).entries()) {
    const deep = hexagon({ x: at.x - 4, y: at.y - 8 }, radius * 0.52);
    const next = hexagon(at, radius * 1.15)[(index + 1) % 6] ?? corner;
    const under = deep[index] ?? at;
    const underNext = deep[(index + 1) % 6] ?? at;
    fill(context, toneColor(PIT, [6, 3, 5, 12, 17, 11][index] ?? 5), () => {
      traceLine(context, [corner, next, underNext, under], 0, true);
    });
  }
  context.restore();
  stroke(context, toneColor(WALL, 16), 5, trace);
  stroke(context, INK(0.8), 2, trace);
}
