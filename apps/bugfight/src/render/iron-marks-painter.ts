import { ORIGIN, ovalOutline, paintStone } from "./cellar-form-kit.ts";
import { crack } from "./cellar-shapes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, FULL, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";

/**
 * The painted pictures on the floor of the arena of the Iron Woodlouse (`iron-marks-view.ts`): the heap of crates at its
 * entrance and the planks that are left of it, the hole of the well with its broken rim, a crack in the floor, and a brick
 * of the vault with its rubble. Each function paints around (0, 0), in a picture of the size of its constant.
 */

type Context = CanvasRenderingContext2D;

const LINE = "#0d0f1a";
const WOOD: Tone = { hue: 27, saturation: 34, lightness: 34 };
const STONE: Tone = { hue: 226, saturation: 13, lightness: 45 };
const BRICK: Tone = { hue: 12, saturation: 30, lightness: 29 };

export const HEAP_PICTURE = { width: 512, height: 384 };
export const HOLE_PICTURE = { width: 1024, height: 1024, unit: 490 };
export const FLOOR_CRACK_PICTURE = { width: 320, height: 320 };
export const BRICK_PICTURE = { width: 128, height: 128 };

/** The outline of a rectangle around a middle, with corners that are a little uneven. */
function box(random: () => number, wide: number, high: number, rough: number): Point[] {
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([x = 0, y = 0]) => ({
    x: (x * wide) / 2 + between(random, -rough, rough),
    y: (y * high) / 2 + between(random, -rough, rough),
  }));
}

/** A board along x, with its grain, a light edge at the top and a dark outline. */
function paintPlank(
  context: Context,
  random: () => number,
  wide: number,
  high: number,
  lift: number,
) {
  const outline = box(random, wide, high, 2);
  fill(context, toneColor(WOOD, lift), () => {
    traceLine(context, outline, 0, true);
  });
  stroke(context, toneColor(WOOD, lift - 13, 0.7), 1.6, () => {
    for (let line = 0; line < 3; line++) {
      const y = between(random, -0.34, 0.34) * high;
      context.moveTo(-wide * 0.46, y);
      context.quadraticCurveTo(0, y + between(random, -3, 3), wide * between(random, 0.1, 0.46), y);
    }
  });
  stroke(context, toneColor(WOOD, lift + 18, 0.7), 2.4, () => {
    context.moveTo(-wide * 0.47, -high * 0.36);
    context.lineTo(wide * 0.47, -high * 0.36);
  });
  stroke(context, LINE, 3.4, () => {
    traceLine(context, outline, 0, true);
  });
}

/** A closed crate from above: five boards, two bars over them, and nails. */
function paintCrate(context: Context, random: () => number, size: number): void {
  fill(context, "rgba(3, 4, 10, 0.5)", () => {
    context.roundRect(-size / 2 + 9, -size / 2 + 12, size, size, 6);
  });
  for (let board = 0; board < 5; board++) {
    context.save();
    context.translate(0, ((board + 0.5) / 5 - 0.5) * size);
    paintPlank(context, random, size, size / 5 - 1, between(random, -5, 4));
    context.restore();
  }
  for (const side of [-1, 1]) {
    context.save();
    context.translate(side * size * 0.39, 0);
    context.rotate(Math.PI / 2);
    paintPlank(context, random, size, size * 0.17, 7);
    context.restore();
    fill(context, hsl(220, 12, 72), () => {
      for (let nail = 0; nail < 5; nail++)
        traceOval(
          context,
          { x: side * size * 0.39, y: ((nail + 0.5) / 5 - 0.5) * size },
          2.6,
          2.6,
          0,
          0,
        );
    });
  }
}

/** Paints the heap: six crates, the top ones over the others, and a barrel hoop at its side. */
export function paintCrateHeap(context: Context): void {
  const random = cosmeticRandom(4107);
  for (const [x, y, size, angle] of [
    [-158, -52, 116, 0.16],
    [152, -62, 124, -0.2],
    [0, -90, 120, 0.05],
    [-104, 66, 128, -0.12],
    [112, 70, 120, 0.22],
    [2, 18, 138, -0.06],
  ] as const) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    paintCrate(context, random, size);
    context.restore();
  }
}

/** Paints what is left of the heap: planks in all directions, around the way of the ball. */
export function paintPlanks(context: Context): void {
  const random = cosmeticRandom(4108);
  for (let plank = 0; plank < 19; plank++) {
    const side = plank % 2 === 0 ? -1 : 1;
    const place = { x: side * between(random, 96, 220), y: between(random, -140, 140) };
    const [wide, high] = [between(random, 34, 96), between(random, 12, 21)];
    context.save();
    context.translate(place.x, place.y);
    context.rotate(random() * FULL);
    fill(context, "rgba(3, 4, 10, 0.4)", () => {
      context.rect(-wide / 2 + 5, -high / 2 + 7, wide, high);
    });
    paintPlank(context, random, wide, high, between(random, -8, 4));
    context.restore();
  }
}

/**
 * Paints the open well over its cover: black water with a cold light, the broken rim of the cover with its thick edge, and
 * pieces of it that lie around. `unit` pixels are the radius of the cover.
 */
export function paintWellHole(context: Context, hole: number): void {
  const random = cosmeticRandom(771);
  const { unit } = HOLE_PICTURE;
  const radius = hole * unit;
  const rim = (reach: number, seed: number): Point[] => {
    const own = cosmeticRandom(seed);
    return Array.from({ length: 26 }, (_, corner) =>
      away(ORIGIN, (corner / 26) * FULL, reach * between(own, 0.93, 1.07)),
    );
  };
  // Cracks run from the hole over the rest of the cover.
  for (let line = 0; line < 13; line++) {
    const turn = (line / 13) * FULL + between(random, -0.15, 0.15);
    const way = crack(
      random,
      away(ORIGIN, turn, radius),
      turn,
      unit * between(random, 0.2, 0.46),
      6,
    );
    stroke(context, "rgba(190, 206, 228, 0.35)", 3, () => {
      traceLine(
        context,
        way.map(({ x, y }) => ({ x: x + 2.5, y: y + 3 })),
        0,
      );
    });
    stroke(context, "rgba(4, 6, 14, 0.9)", between(random, 4, 8), () => {
      traceLine(context, way, 0);
    });
  }
  // The thick edge of the broken stone, then the shaft.
  const outside = rim(radius * 1.12, 5);
  fill(context, toneColor(STONE, -13), () => {
    traceLine(context, outside, 0, true);
  });
  stroke(context, LINE, 6, () => {
    traceLine(context, outside, 0, true);
  });
  const inside = rim(radius, 6);
  fill(context, hsl(212, 46, 6), () => {
    traceLine(context, inside, 0, true);
  });
  // The wall of the shaft, seen from above: rings of stones that get dark.
  context.save();
  context.beginPath();
  traceLine(context, inside, 0, true);
  context.clip();
  for (let ring = 0; ring < 3; ring++) {
    const reach = radius * (0.98 - ring * 0.1);
    stroke(context, hsl(212, 24, 21 - ring * 5), radius * 0.085, () => {
      traceOval(context, { x: 0, y: -ring * 3 }, reach, reach, 0, 0);
    });
    stroke(context, hsl(212, 40, 5), 4, () => {
      for (let joint = 0; joint < 24; joint++) {
        const turn = ((joint + ring * 0.5) / 24) * FULL;
        const [from, to] = [away(ORIGIN, turn, reach * 0.95), away(ORIGIN, turn, reach * 1.05)];
        context.moveTo(from.x, from.y - ring * 3);
        context.lineTo(to.x, to.y - ring * 3);
      }
    });
  }
  // The water: deep and cold, with the light of the vault on it.
  const water = radius * 0.73;
  // Flat water is dark in its depth and gets light at its edge. (Light in its middle, it looked as a ball.)
  const deep = context.createRadialGradient(water * 0.12, water * 0.1, water * 0.1, 0, 0, water);
  deep.addColorStop(0, hsl(206, 70, 6));
  deep.addColorStop(0.55, hsl(200, 62, 12));
  deep.addColorStop(1, hsl(191, 50, 25));
  fill(context, deep, () => {
    traceOval(context, { x: 0, y: -8 }, water, water, 0, 0);
  });
  for (const [x, y, wide, alpha] of [
    [-0.34, -0.42, 0.34, 0.5],
    [-0.14, -0.28, 0.2, 0.35],
    [0.3, 0.36, 0.26, 0.22],
    [0.08, 0.52, 0.16, 0.16],
  ] as const) {
    stroke(context, hsl(184, 70, 78, alpha), 7, () => {
      context.moveTo((x - wide / 2) * water, y * water);
      context.quadraticCurveTo(x * water, (y - 0.07) * water, (x + wide / 2) * water, y * water);
    });
  }
  // The shade of the rim on the water: the light comes from the top left.
  stroke(context, "rgba(2, 4, 10, 0.55)", radius * 0.16, () => {
    context.arc(0, -4, water * 1.04, Math.PI * 0.95, Math.PI * 1.75);
  });
  context.restore();
  stroke(context, LINE, 7, () => {
    traceLine(context, inside, 0, true);
  });
  stroke(context, "rgba(206, 220, 240, 0.5)", 3.5, () => {
    traceLine(context, rim(radius * 1.1, 5).slice(12, 20), 0);
  });
  // Pieces of the cover lie around the hole.
  for (let piece = 0; piece < 17; piece++) {
    const turn = (piece / 17) * FULL + between(random, -0.12, 0.12);
    const size = between(random, 16, 42);
    const at = away(ORIGIN, turn, radius * 1.16 + between(random, size, unit * 0.36));
    paintLump(context, random, at, size, STONE);
  }
}

/** A lump of stone with its shade, its light top and a dark outline. */
function paintLump(
  context: Context,
  random: () => number,
  at: Point,
  size: number,
  tone: Tone,
): void {
  const outline = blob(random, ORIGIN, size, 0.24, 7, 0.82, random() * FULL);
  context.save();
  context.translate(at.x, at.y);
  fill(context, "rgba(3, 4, 12, 0.5)", () => {
    traceBlob(
      context,
      outline.map(({ x, y }) => ({ x: x + size * 0.2, y: y + size * 0.28 })),
      0,
    );
  });
  fill(context, toneColor(tone, -6), () => {
    traceBlob(context, outline, 0);
  });
  fill(context, toneColor(tone, 11), () => {
    traceBlob(
      context,
      outline.map(({ x, y }) => ({ x: x * 0.68 - size * 0.1, y: y * 0.62 - size * 0.14 })),
      0,
    );
  });
  stroke(context, LINE, Math.max(size * 0.1, 2), () => {
    traceBlob(context, outline, 0);
  });
  context.restore();
}

/** Paints a star of cracks in the floor, as its weight makes it. */
export function paintFloorCrack(context: Context): void {
  const random = cosmeticRandom(90210);
  for (let arm = 0; arm < 9; arm++) {
    const turn = (arm / 9) * FULL + between(random, -0.2, 0.2);
    const way = crack(random, away(ORIGIN, turn, 10), turn, between(random, 70, 136), 6);
    stroke(context, "rgba(176, 192, 220, 0.3)", 2, () => {
      traceLine(
        context,
        way.map(({ x, y }) => ({ x: x + 2, y: y + 2.5 })),
        0,
      );
    });
    way.slice(1).forEach((to, index) => {
      const from = way[index];
      if (from === undefined) return;
      stroke(context, "rgba(4, 5, 12, 0.85)", 7 * (1 - index / way.length) + 1, () => {
        traceLine(context, [from, to], 0);
      });
    });
  }
  fill(context, "rgba(4, 5, 12, 0.6)", () => {
    traceBlob(context, blob(random, ORIGIN, 26, 0.3, 9, 0.9, 0), 0);
  });
}

/** Paints a brick of the vault with mortar at its ends. `look`: which one. */
export function paintVaultBrick(context: Context, look: number): void {
  const random = cosmeticRandom(300 + look * 17);
  const tone = look % 2 === 0 ? BRICK : { ...STONE, lightness: 38 };
  const outline = box(random, 102, 62, 5);
  fill(context, LINE, () => {
    traceLine(context, box(cosmeticRandom(1), 113, 73, 2), 0, true);
  });
  paintStone(context, random, outline, { tone, lift: 3, edge: 5, grain: 26 });
  fill(context, hsl(36, 12, 62, 0.8), () => {
    for (const x of [-46, 43])
      traceBlob(context, blob(random, { x, y: between(random, -12, 12) }, 12, 0.35, 7, 0.9, 0), 0);
  });
}

/** Paints the rubble of a brick: broken pieces and crumbs on a pale cloud of mortar. */
export function paintBrickRubble(context: Context): void {
  const random = cosmeticRandom(515);
  fill(context, "rgba(150, 146, 158, 0.28)", () => {
    traceBlob(context, ovalOutline(52, 46), 0);
  });
  for (let piece = 0; piece < 13; piece++) {
    const at = away(ORIGIN, random() * FULL, 42 * Math.sqrt(random()));
    paintLump(
      context,
      random,
      at,
      between(random, 4, piece < 4 ? 15 : 8),
      piece % 3 === 0 ? STONE : BRICK,
    );
  }
}

export const RIPPLE_PICTURE = { width: 256, height: 256 };

/** Paints a ring of a ripple on the water: broken bows of cold light. */
export function paintRipple(context: Context): void {
  const random = cosmeticRandom(64);
  for (const [reach, width, alpha] of [
    [112, 7, 0.75],
    [92, 4, 0.4],
  ] as const) {
    stroke(context, hsl(184, 74, 80, alpha), width, () => {
      for (let bow = 0; bow < 3; bow++) {
        const start = (bow / 3) * FULL + random() * 0.7;
        const end = start + between(random, 0.5, 1.5);
        const from = away(ORIGIN, start, reach);
        context.moveTo(from.x, from.y);
        context.arc(0, 0, reach, start, end);
      }
    });
  }
}
