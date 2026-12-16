import { FIELD } from "../sim/field.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  away,
  between,
  FULL,
  hsl,
  leaf,
  toneColor,
  wrapShifts,
  type Blade,
  type Leaf,
  type Point,
  type Tone,
} from "./paint-shapes.ts";

export { FULL };

/**
 * The brushes of the painted backgrounds that all scenes use: canvases, outlines, fills and blur.
 * A painter (for example `garden-painter.ts`) paints each layer one time into a 2D canvas, with many soft brush shapes.
 * Each layer is as wide as the field and repeats in the direction of the flight after `tile` field units.
 */
export type Painting = { canvas: HTMLCanvasElement; tile: number };

export const WIDTH = FIELD.width;

/** A canvas on which the painter draws in field units. */
export type Sheet = { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D; tile: number };

export function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  // The canvas paints on the CPU. On a computer without a graphics card, Chrome paints a canvas
  // with WebGL in software, which needs seven times as long (1.2 seconds for the garden).
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (context === null) throw new Error("The browser has no 2D canvas.");
  return context;
}

export function createSheet(pixelsWide: number, pixelsHigh: number, tile: number): Sheet {
  const canvas = document.createElement("canvas");
  canvas.width = pixelsWide;
  canvas.height = pixelsHigh;
  const context = context2d(canvas);
  context.setTransform(pixelsWide / WIDTH, 0, 0, pixelsHigh / tile, 0, 0);
  return { canvas, context, tile };
}

/**
 * Draws in the units of a thing: the middle of the thing is at (0, 0) and x goes in the direction `angle`.
 * The drawing shows a second time at the other edge of the tile if the thing reaches over an edge. `draw` takes its
 * random numbers from `own`, so that the two copies at the seam are the same picture.
 */
export function drawTurned(
  sheet: Sheet,
  random: () => number,
  center: Point,
  angle: number,
  reach: number,
  draw: (context: CanvasRenderingContext2D, own: () => number) => void,
): void {
  const { context, tile } = sheet;
  const seed = Math.floor(random() * 2 ** 31);
  for (const shift of wrapShifts(center.y, reach, tile)) {
    context.save();
    context.translate(center.x, center.y + shift);
    context.rotate(angle);
    draw(context, cosmeticRandom(seed));
    context.restore();
  }
}

/** Fills all that `trace` adds to the path with one color, or with colors that change from a center to the outside. */
export function fill(
  context: CanvasRenderingContext2D,
  color: string | CanvasGradient,
  trace: () => void,
): void {
  context.fillStyle = color;
  context.beginPath();
  trace();
  context.fill();
}

/** Draws the lines that `trace` adds to the path, with round ends. `width` is in field units. */
export function stroke(
  context: CanvasRenderingContext2D,
  color: string | CanvasGradient,
  width: number,
  trace: () => void,
): void {
  context.strokeStyle = color;
  context.lineWidth = width;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  trace();
  context.stroke();
}

/** Adds a spot with a soft outline through the middle of each two corners. `shift` moves it down. */
export function traceBlob(
  context: CanvasRenderingContext2D,
  corners: Point[],
  shift: number,
): void {
  corners.forEach((corner, index) => {
    const next = corners[(index + 1) % corners.length] ?? corner;
    const middle = { x: (corner.x + next.x) / 2, y: (corner.y + next.y) / 2 + shift };
    if (index === 0) context.moveTo(middle.x, middle.y);
    else context.quadraticCurveTo(corner.x, corner.y + shift, middle.x, middle.y);
  });
  const first = corners[0];
  const second = corners[1];
  if (first === undefined || second === undefined) return;
  context.quadraticCurveTo(
    first.x,
    first.y + shift,
    (first.x + second.x) / 2,
    (first.y + second.y) / 2 + shift,
  );
  context.closePath();
}

/** Adds a line through the points. With `closed`, the line goes back to the first point: an outline. */
export function traceLine(
  context: CanvasRenderingContext2D,
  points: Point[],
  shift: number,
  closed = false,
): void {
  points.forEach((point, index) => {
    if (index === 0) context.moveTo(point.x, point.y + shift);
    else context.lineTo(point.x, point.y + shift);
  });
  if (closed) context.closePath();
}

export function traceBlade(context: CanvasRenderingContext2D, shape: Blade, shift: number): void {
  context.moveTo(shape.left.x, shape.left.y + shift);
  context.quadraticCurveTo(shape.outer.x, shape.outer.y + shift, shape.tip.x, shape.tip.y + shift);
  context.quadraticCurveTo(
    shape.inner.x,
    shape.inner.y + shift,
    shape.right.x,
    shape.right.y + shift,
  );
  context.closePath();
}

export function traceLeaf(context: CanvasRenderingContext2D, shape: Leaf, shift: number): void {
  context.moveTo(shape.base.x, shape.base.y + shift);
  context.bezierCurveTo(
    shape.outerNear.x,
    shape.outerNear.y + shift,
    shape.outerFar.x,
    shape.outerFar.y + shift,
    shape.tip.x,
    shape.tip.y + shift,
  );
  context.bezierCurveTo(
    shape.innerFar.x,
    shape.innerFar.y + shift,
    shape.innerNear.x,
    shape.innerNear.y + shift,
    shape.base.x,
    shape.base.y + shift,
  );
}

/** Adds an oval. The path starts new at its edge, so that no line joins it to the shape before. */
export function traceOval(
  context: CanvasRenderingContext2D,
  center: Point,
  radiusX: number,
  radiusY: number,
  angle: number,
  shift: number,
): void {
  context.moveTo(
    center.x + Math.cos(angle) * radiusX,
    center.y + shift + Math.sin(angle) * radiusX,
  );
  context.ellipse(center.x, center.y + shift, radiusX, radiusY, angle, 0, FULL);
}

/** One short stroke of a brush: an oval. `angle` is its direction. */
export type Stroke = { center: Point; length: number; width: number; angle: number };

/**
 * The most strokes in one path. The browser fills a path with many thousand ovals five times slower than the same ovals
 * in paths of this size (measured: 15,000 grains of sand took 102 ms, in paths of 500 they took 22 ms). Only where two
 * strokes of one color overlap, the color is a little stronger. In the floors of chapter 1, about 1 % of the pixels
 * changed, by 1 of 255 steps on average and by 20 at most: no eye sees it.
 */
const STROKES_PER_PATH = 500;

/** Paints strokes of a brush in one color. A stroke at the top or the bottom edge of the tile shows at the two edges. */
export function fillStrokes(sheet: Sheet, strokes: Stroke[], color: string): void {
  const { context, tile } = sheet;
  for (let first = 0; first < strokes.length; first += STROKES_PER_PATH) {
    fill(context, color, () => {
      for (const one of strokes.slice(first, first + STROKES_PER_PATH)) {
        for (const shift of wrapShifts(one.center.y, one.length, tile)) {
          traceOval(context, one.center, one.length / 2, one.width / 2, one.angle, shift);
        }
      }
    });
  }
}

/** Colors that change from a center to the outside: a plant is dark at its heart and light at its tips. */
export function glow(
  context: CanvasRenderingContext2D,
  center: Point,
  shift: number,
  radius: number,
  colors: string[],
): CanvasGradient {
  const gradient = context.createRadialGradient(
    center.x,
    center.y + shift,
    0,
    center.x,
    center.y + shift,
    radius,
  );
  colors.forEach((color, index) => {
    gradient.addColorStop(index / (colors.length - 1), color);
  });
  return gradient;
}

/**
 * Copies a sheet into a new canvas with a Gaussian blur. The blur goes around the seam:
 * the rows at the bottom edge are also drawn above the top edge, and the other way round.
 * The canvas adds these rows to the picture ("lighter"). Thus a row at the seam gets its full color:
 * one half from the picture and one half from the rows of the other edge.
 */
export function soften(sheet: Sheet, blurPixels: number): HTMLCanvasElement {
  const { width, height } = sheet.canvas;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = context2d(canvas);
  const strip = Math.min(Math.ceil(blurPixels * 6), height);
  context.filter = `blur(${blurPixels.toFixed(1)}px)`;
  context.drawImage(sheet.canvas, 0, 0);
  context.globalCompositeOperation = "lighter";
  context.drawImage(sheet.canvas, 0, height - strip, width, strip, 0, -strip, width, strip);
  context.drawImage(sheet.canvas, 0, 0, width, strip, 0, height, width, strip);
  context.globalCompositeOperation = "source-over";
  context.filter = "none";
  return canvas;
}

/**
 * The shade that the shapes of a sheet cast: a small, soft copy of the sheet in the color `color`.
 * `pixels` is the width of the copy. A smaller copy is faster to paint and softer.
 */
export function shadeOf(
  sheet: Sheet,
  color: string,
  pixels: number,
  blurPixels: number,
): HTMLCanvasElement {
  const high = Math.round((pixels * sheet.canvas.height) / sheet.canvas.width);
  const small = createSheet(pixels, high, sheet.tile);
  small.context.drawImage(sheet.canvas, 0, 0, WIDTH, sheet.tile);
  small.context.globalCompositeOperation = "source-in";
  small.context.fillStyle = color;
  small.context.fillRect(0, 0, WIDTH, sheet.tile);
  return soften(small, blurPixels);
}

/** Draws a picture of one tile on a sheet, moved by `by`. The part that leaves the tile at the bottom comes back at the top. */
export function drawMoved(
  sheet: Sheet,
  picture: HTMLCanvasElement,
  by: Point,
  alpha: number,
): void {
  sheet.context.globalAlpha = alpha;
  sheet.context.drawImage(picture, by.x, by.y, WIDTH, sheet.tile);
  if (by.y > 0) sheet.context.drawImage(picture, by.x, by.y - sheet.tile, WIDTH, sheet.tile);
  sheet.context.globalAlpha = 1;
}

/**
 * Makes a soft canvas from a sheet that must hide all behind it (the far layer of a scene).
 * The blur makes the left and the right edge a little transparent. Thus the color `under` fills these edges.
 */
export function softGround(sheet: Sheet, blurPixels: number, under: string): HTMLCanvasElement {
  const canvas = soften(sheet, blurPixels);
  const soft = context2d(canvas);
  soft.globalCompositeOperation = "destination-over";
  soft.fillStyle = under;
  soft.fillRect(0, 0, canvas.width, canvas.height);
  soft.globalCompositeOperation = "source-over";
  return canvas;
}

/** A soft white dot for the dust. */
export function paintDot(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = context2d(canvas);
  const glowing = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  glowing.addColorStop(0, "rgba(255, 255, 240, 1)");
  glowing.addColorStop(0.4, "rgba(255, 255, 240, 0.5)");
  glowing.addColorStop(1, "rgba(255, 255, 240, 0)");
  context.fillStyle = glowing;
  context.fillRect(0, 0, 64, 64);
  return canvas;
}

/**
 * The nearest layer of a scene with broad leaves: five large leaves in the color `color` that reach into the
 * picture from the left and the right edge, far out of focus. The garden by day and by night use it.
 */
export function paintBlurLeaves(random: () => number, color: string): Painting {
  const tile = 4000;
  const sheet = createSheet(256, 512, tile);
  const { context } = sheet;
  const leaves = 5;
  for (let index = 0; index < leaves; index++) {
    const right = index % 2 === 1;
    const base = {
      x: right ? WIDTH + 260 : -260,
      y: ((index + between(random, 0.25, 0.75)) * tile) / leaves,
    };
    const length = between(random, 520, 760);
    const shape = leaf(
      base,
      (right ? Math.PI : 0) + between(random, -0.5, 0.5),
      length,
      between(random, 300, 420),
      between(random, -60, 60),
    );
    fill(context, color, () => {
      for (const shift of wrapShifts(base.y, length, tile)) traceLeaf(context, shape, shift);
    });
  }
  return { canvas: soften(sheet, 4), tile };
}

/**
 * Paints an entrance of a nest of ants at (0, 0), in the units of a thing: a loose ring of fine crumbs of earth around
 * a dark hole, with no hard edge. The crumbs lie densest in the ring and thin out into the ground around it. Each crumb
 * is a small lump: lit at its top left, with a shade at its bottom right. `radius` is the radius of the ring, `tone`
 * the color of the crumbs: a little lighter than the ground, so that the dark ants show on it.
 */
export function paintNestHole(
  context: CanvasRenderingContext2D,
  random: () => number,
  radius: number,
  tone: Tone,
): void {
  // A soft brown underlay: the crumbs hide the lawn in the ring, but nowhere is there an edge.
  fill(
    context,
    glow(context, { x: 0, y: 0 }, 0, radius * 1.35, [
      toneColor(tone, -6, 0.75),
      toneColor(tone, -4, 0.55),
      toneColor(tone, -4, 0),
    ]),
    () => {
      traceOval(context, { x: 0, y: 0 }, radius * 1.35, radius * 1.35, 0, 0);
    },
  );
  // The hole, soft at its edge.
  for (const [size, alpha] of [
    [0.34, 0.45],
    [0.2, 0.95],
  ] as const) {
    fill(context, hsl(24, 30, 5, alpha), () => {
      traceOval(context, { x: 0, y: 0 }, radius * size, radius * size * 0.85, random(), 0);
    });
  }
  type Crumb = { at: Point; size: number; lighter: number };
  const crumbs: Crumb[] = Array.from({ length: Math.round(radius * 9) }, () => {
    // Most crumbs lie in the ring. Fewer crumbs lie far out in the ground.
    const reach = radius * (0.32 + Math.abs(between(random, -1, 1) * between(random, 0, 1)) * 1.1);
    const at = away({ x: 0, y: 0 }, random() * FULL, reach);
    return { at, size: between(random, 0.9, 2.1), lighter: between(random, -8, 10) };
  });
  fill(context, hsl(24, 30, 4, 0.5), () => {
    for (const { at, size } of crumbs) {
      traceOval(context, { x: at.x + size * 0.5, y: at.y + size * 0.6 }, size, size * 0.85, 0, 0);
    }
  });
  for (const lighter of [-8, 0, 8]) {
    fill(context, toneColor(tone, lighter), () => {
      for (const crumb of crumbs) {
        if (Math.abs(crumb.lighter - lighter) <= 4) {
          traceOval(context, crumb.at, crumb.size, crumb.size * 0.85, 0, 0);
        }
      }
    });
  }
  fill(context, toneColor(tone, 18, 0.6), () => {
    for (const { at, size } of crumbs) {
      traceOval(
        context,
        { x: at.x - size * 0.35, y: at.y - size * 0.4 },
        size * 0.4,
        size * 0.35,
        0,
        0,
      );
    }
  });
}

/**
 * Paints a lump with volume (a stone, a cap of a mushroom, a shell), in the units of a thing: the light comes from
 * the top left. Around its foot, a soft dark shade lies on the ground (the lump lies on it, and the light does not
 * reach under its edge). On the lump: its base color, a broad soft light at the top left, a shade at the bottom
 * right, and a thin light rim at its top edge. It has no dark outline: an outline makes a shape look cut out and put
 * on top.
 */
export function paintLump(
  context: CanvasRenderingContext2D,
  shape: Point[],
  size: number,
  tone: Tone,
  light: number,
): void {
  for (const [grow, alpha] of [
    [1.22, 0.12],
    [1.1, 0.18],
  ] as const) {
    fill(context, hsl(190, 30, 3, alpha), () => {
      traceBlob(
        context,
        shape.map((point) => ({
          x: point.x * grow + size * 0.12,
          y: point.y * grow + size * 0.16,
        })),
        0,
      );
    });
  }
  fill(context, toneColor(tone, -2 + 4 * light), () => {
    traceBlob(context, shape, 0);
  });
  context.save();
  context.beginPath();
  traceBlob(context, shape, 0);
  context.clip();
  fill(
    context,
    glow(context, { x: -size * 0.45, y: -size * 0.5 }, 0, size * 1.3, [
      toneColor(tone, 10 + 12 * light, 0.75),
      toneColor(tone, 4 + 6 * light, 0.35),
      toneColor(tone, 0, 0),
    ]),
    () => {
      traceBlob(context, shape, 0);
    },
  );
  fill(
    context,
    glow(context, { x: size * 0.6, y: size * 0.7 }, 0, size * 1.25, [
      hsl(190, 30, 3, 0.55),
      hsl(190, 30, 3, 0.2),
      hsl(190, 30, 3, 0),
    ]),
    () => {
      traceBlob(context, shape, 0);
    },
  );
  stroke(context, toneColor(tone, 18 + 12 * light, 0.35), Math.max(size * 0.08, 1.2), () => {
    traceBlob(
      context,
      shape.map((point) => ({ x: point.x + size * 0.05, y: point.y + size * 0.06 })),
      0,
    );
  });
  context.restore();
}
