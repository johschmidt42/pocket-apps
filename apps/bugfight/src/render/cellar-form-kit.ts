import { cornerWeb } from "./cellar-shapes.ts";
import { paintShafts, type Shafts } from "./forest-kit.ts";
import {
  context2d,
  createSheet,
  drawTurned,
  fill,
  FULL,
  glow,
  soften,
  stroke,
  traceBlob,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";

/**
 * The tools that the eight forms of the cellar share (`cellar-forms.ts`): worn stones, boards and bricks with a light and a
 * dark edge, round metal, rivets, burned candles, puddles of light and the old webs in the corners. All is seen from
 * above, with the light from the top left. The floors, the pools of light and the layers near the camera come from
 * `forest-kit.ts` and `pond-form-kit.ts`.
 * Nothing is pink (the enemy shots) and nothing is golden (the pollen).
 * The floors are brighter than they look in the game: the dark of the cellar lies over them, and the lamps multiply them
 * with their light (`dark-view.ts`).
 */

export type Context = CanvasRenderingContext2D;
export type Random = () => number;

/** The speed of the floor of each form and of all that stands on it: the lamps go with it (`LAMPS.groundSpeed`). */
export const CELLAR_SPEED = 28;

/** The middle of a thing that a painter draws in its own units. */
export const ORIGIN: Point = { x: 0, y: 0 };

/** The color of all shade in the cellar: a blue that is nearly black. */
export const shade = (alpha: number) => hsl(226, 42, 3, alpha);

/** Puts one thing on a sheet, around its own middle. `reach` is the largest distance of a part from the middle. */
export type Put = (
  center: Point,
  angle: number,
  reach: number,
  draw: (context: Context, own: Random) => void,
) => void;

export function putOn(sheet: Sheet, random: Random): Put {
  return (center, angle, reach, draw) => {
    drawTurned(sheet, random, center, angle, reach, draw);
  };
}

/** So many shapes are in one path of the canvas: a path with hundreds of shapes is slow. */
const SHAPES_IN_PATH = 40;

/** Fills many small shapes in one color. `trace` adds one of them to the path. */
export function fillEach<Item>(
  context: Context,
  color: string,
  items: Item[],
  trace: (item: Item) => void,
): void {
  for (let from = 0; from < items.length; from += SHAPES_IN_PATH) {
    fill(context, color, () => {
      items.slice(from, from + SHAPES_IN_PATH).forEach(trace);
    });
  }
}

/**
 * The soft shade of a thing with any outline around its own middle: the outline some times, each a little smaller and
 * nearer, all in the same faint color. `by` is how far the shade falls to the bottom right: more for a higher thing.
 */
export function paintShade(context: Context, outline: Point[], by: number, alpha: number): void {
  const size = Math.max(...outline.map(({ x, y }) => Math.hypot(x, y)));
  const steps = Math.min(Math.max(Math.round(by / 4), 7), 22);
  for (let step = 0; step < steps; step++) {
    const part = step / (steps - 1);
    const grow = 1 + ((1 - 1.6 * part) * by * 0.5) / size;
    const away = by * (1 - 0.35 * part);
    fill(context, shade(alpha / steps), () => {
      traceBlob(
        context,
        outline.map(({ x, y }) => ({ x: x * grow + away * 0.7, y: y * grow + away })),
        0,
      );
    });
  }
}

/** The outline of a round thing for `paintShade`: `wide` and `high` are its two radii. */
export function ovalOutline(wide: number, high = wide): Point[] {
  return Array.from({ length: 20 }, (_, corner) => ({
    x: Math.cos((corner / 20) * FULL) * wide,
    y: Math.sin((corner / 20) * FULL) * high,
  }));
}

/** How a worn stone looks: how much lighter it is than its tone, its light edge, its dark edge, and its grain. */
export type StoneLook = {
  tone: Tone;
  lift: number;
  /** The width of the light edge at the top left and of the dark edge at the bottom right. */
  edge: number;
  /** How many specks of its grain for 10 000 square units. */
  grain: number;
};

/**
 * Paints a worn stone (a slab, a step, a wedge) with any outline: lighter at its top left, with soft patches, its grain, a
 * light edge to the light and a dark edge at the other side. The outline is closed.
 */
export function paintStone(
  context: Context,
  random: Random,
  outline: Point[],
  look: StoneLook,
): void {
  const { tone, lift, edge } = look;
  const xs = outline.map(({ x }) => x);
  const ys = outline.map(({ y }) => y);
  const [left, right, top, bottom] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const [wide, high] = [right - left, bottom - top];
  const trace = (by: number) => {
    traceLine(
      context,
      outline.map(({ x, y }) => ({ x: x + by, y: y + by })),
      0,
      true,
    );
  };
  const inside = (): Point => ({ x: left + random() * wide, y: top + random() * high });
  context.save();
  context.beginPath();
  trace(0);
  context.clip();
  const light = context.createLinearGradient(left, top, left + wide * 0.4, bottom);
  light.addColorStop(0, toneColor(tone, lift + 3));
  light.addColorStop(0.5, toneColor(tone, lift));
  light.addColorStop(1, toneColor(tone, lift - 4));
  context.fillStyle = light;
  context.fillRect(left, top, wide, high);
  const size = Math.min(Math.sqrt(wide * high), 320);
  for (let patch = 0; patch < 5; patch++) {
    const place = inside();
    const reach = size * between(random, 0.22, 0.5);
    const colors =
      patch % 2 === 0
        ? [toneColor(tone, lift + 5, 0.45), toneColor(tone, lift + 5, 0)]
        : [toneColor(tone, lift - 6, 0.5), toneColor(tone, lift - 6, 0)];
    fill(context, glow(context, place, 0, reach, colors), () => {
      traceOval(context, place, reach, reach, 0, 0);
    });
  }
  const specks = Array.from({ length: Math.round((look.grain * wide * high) / 10000) }, () => ({
    at: inside(),
    size: 0.8 + 2.4 * random() ** 2,
  }));
  const half = Math.floor(specks.length / 2);
  for (const [color, list] of [
    [toneColor(tone, lift - 11, 0.55), specks.slice(0, half)],
    [toneColor(tone, lift + 11, 0.4), specks.slice(half)],
  ] as const) {
    fillEach(context, color, [...list], (speck) => {
      traceOval(context, speck.at, speck.size * 1.3, speck.size, 0.4, 0);
    });
  }
  // The edges: the outline, moved inward. The clip cuts the other half of each line.
  stroke(context, toneColor(tone, lift - 15, 0.55), edge * 2, () => {
    trace(-edge * 0.5);
  });
  stroke(context, toneColor(tone, lift + 14, 0.5), edge, () => {
    trace(edge * 0.45);
  });
  context.restore();
}

/** Points on the four sides of a box, uneven as hewn stone: each moves by at most `wobble`. `step` is their distance. */
export function hewnBox(
  random: Random,
  box: { left: number; top: number; right: number; bottom: number },
  wobble: number,
  step: number,
): Point[] {
  const { left, top, right, bottom } = box;
  const corners = [
    { x: left, y: top },
    { x: right, y: top },
    { x: right, y: bottom },
    { x: left, y: bottom },
  ];
  return corners.flatMap((corner, index) => {
    const next = corners[(index + 1) % 4] ?? corner;
    const parts = Math.max(Math.round(Math.hypot(next.x - corner.x, next.y - corner.y) / step), 1);
    return Array.from({ length: parts }, (_, nth) => {
      // The corners are worn: they lie a little inside.
      const part = nth === 0 ? 0.12 / parts : nth / parts;
      return {
        x: corner.x + (next.x - corner.x) * part + between(random, -wobble, wobble),
        y: corner.y + (next.y - corner.y) * part + between(random, -wobble, wobble),
      };
    });
  });
}

/**
 * Paints a round bar of metal along a line: a pipe, a rod, a handle. It is dark at its edges and light along its ridge, and
 * it throws a shade on the floor. `lift` is how high it lies over the floor.
 */
export function paintBar(
  context: Context,
  points: Point[],
  thick: number,
  tone: Tone,
  lift: number,
): void {
  const line = (by: number) => () => {
    traceLine(
      context,
      points.map(({ x, y }) => ({ x: x + by * 0.7, y: y + by })),
      0,
    );
  };
  for (const [grow, alpha] of [
    [1.35, 0.16],
    [1.1, 0.24],
    [0.9, 0.24],
  ] as const) {
    stroke(context, shade(alpha), thick * grow, line(lift));
  }
  for (const [part, by, change] of [
    [1, 0, -17],
    [0.9, -0.02, -9],
    [0.72, -0.07, -2],
    [0.5, -0.12, 5],
    [0.3, -0.17, 12],
    [0.12, -0.21, 25],
  ] as const) {
    stroke(context, toneColor(tone, change), thick * part, line(thick * by));
  }
}

/** Paints round heads of rivets or bolts: each with its shade, lit at its top left. */
export function paintRivets(context: Context, places: Point[], size: number, tone: Tone): void {
  for (const [color, by, part] of [
    [shade(0.5), size * 0.45, 1.15],
    [toneColor(tone, -10), 0, 1],
    [toneColor(tone, 4), -size * 0.14, 0.76],
    [toneColor(tone, 20, 0.85), -size * 0.32, 0.36],
  ] as const) {
    fillEach(context, color, places, ({ x, y }) => {
      traceOval(context, { x: x + by * 0.8, y: y + by }, size * part, size * part, 0, 0);
    });
  }
}

/** Paints a wet place on a hard floor: a soft dark film with some drops next to it, and a dull light on its rim. */
export function paintWet(context: Context, random: Random, size: number): void {
  const flat = between(random, 0.55, 0.8);
  const shape = blob(random, ORIGIN, size, 0.2, 12, flat, random() * FULL);
  const trace =
    (part: number, by = 0) =>
    () => {
      traceBlob(
        context,
        shape.map(({ x, y }) => ({ x: x * part + by, y: y * part + by * 1.2 })),
        0,
      );
    };
  for (let step = 0; step < 7; step++) fill(context, shade(0.042), trace(1.1 - step * 0.045));
  stroke(context, hsl(205, 22, 78, 0.07), size * 0.06, trace(0.86, size * 0.012));
  const streaks = Array.from({ length: 3 }, (_, index) => ({
    x: size * between(random, -0.4, 0),
    y: size * (index * 0.14 - 0.3),
    long: size * between(random, 0.16, 0.34),
  }));
  fill(context, hsl(205, 24, 84, 0.16), () => {
    for (const { x, y, long } of streaks) traceOval(context, { x, y }, long, size * 0.028, -0.4, 0);
  });
  for (let drop = 0; drop < 6; drop++) {
    const place = away(ORIGIN, random() * FULL, size * between(random, 1, 1.4));
    const own = size * between(random, 0.03, 0.08);
    fill(context, shade(0.2), () => {
      traceOval(context, place, own, own * 0.85, 0, 0);
    });
    fill(context, hsl(205, 24, 84, 0.3), () => {
      traceOval(
        context,
        { x: place.x - own * 0.3, y: place.y - own * 0.3 },
        own * 0.3,
        own * 0.2,
        0,
        0,
      );
    });
  }
}

/** The old wax of a candle: a dull cream, darker than the stones of Seven. */
const WAX: Tone = { hue: 38, saturation: 20, lightness: 60 };

/** Paints wax that dripped on the floor and got hard: a flat puddle with a light rim, and some drops next to it. */
export function paintWax(context: Context, random: Random, size: number): void {
  const spots = [
    { at: ORIGIN, size },
    ...Array.from({ length: 5 }, () => ({
      at: away(ORIGIN, random() * FULL, size * between(random, 1.1, 1.9)),
      size: size * between(random, 0.1, 0.26),
    })),
  ];
  for (const spot of spots) {
    const shape = blob(random, spot.at, spot.size, 0.16, 11, between(random, 0.8, 1), random() * 3);
    const trace = (by: number) => () => {
      traceBlob(
        context,
        shape.map(({ x, y }) => ({ x: x + by * 0.7, y: y + by })),
        0,
      );
    };
    fill(context, shade(0.4), trace(size * 0.07));
    fill(context, toneColor(WAX, -13), trace(0));
    stroke(context, toneColor(WAX, 2, 0.8), Math.max(size * 0.07, 1), trace(-size * 0.03));
  }
}

/** Paints an old candle that burned down, with no flame: its wax on the floor, the stump, its hollow and the black wick. */
export function paintCandleStump(context: Context, random: Random, size: number): void {
  paintWax(context, random, size * 1.7);
  const disc = (part: number, by = 0) => {
    fill(
      context,
      glow(context, { x: -size * 0.4, y: -size * 0.45 }, 0, size * 1.7, [
        toneColor(WAX, 8 + by),
        toneColor(WAX, -2 + by),
        toneColor(WAX, -20 + by),
      ]),
      () => {
        traceOval(context, ORIGIN, size * part, size * part * 0.97, 0, 0);
      },
    );
  };
  fill(context, shade(0.45), () => {
    traceOval(context, { x: size * 0.28, y: size * 0.4 }, size * 1.08, size * 1.05, 0, 0);
  });
  disc(1);
  // A tongue of wax ran down its side.
  fill(context, toneColor(WAX, 0), () => {
    traceOval(context, away(ORIGIN, 0.9, size * 0.95), size * 0.3, size * 0.2, 0.9, 0);
  });
  disc(0.72, -14);
  stroke(context, hsl(24, 20, 9), size * 0.12, () => {
    context.moveTo(0, 0);
    context.quadraticCurveTo(size * 0.14, -size * 0.1, size * 0.1, -size * 0.3);
  });
}

/** How the old webs in the corners look: how many in one tile, and their color. */
export type Webs = { count: number; reach: [number, number]; alpha: number; hue: number };

/**
 * The nearest layer of a cellar: faint shafts of light with the dust, and old webs at the two sides, far out of focus. A
 * web is only a soft gray shape: a sharp web is the web of an orb weaver, which catches the stones of Seven.
 */
export function paintAir(random: Random, light: Shafts, webs: Webs): Painting {
  const painting = paintShafts(random, light);
  const { tile } = painting;
  const sheet = createSheet(512, 1024, tile);
  for (let index = 0; index < webs.count; index++) {
    const right = index % 2 === 1;
    const corner = {
      x: right ? WIDTH + 20 : -20,
      y: ((index + between(random, 0.2, 0.8)) * tile) / webs.count,
    };
    const facing = right ? Math.PI : 0;
    const lines = cornerWeb(
      corner,
      facing - 1.15,
      facing + 1.15,
      between(random, ...webs.reach),
      7,
      5,
    );
    stroke(sheet.context, hsl(webs.hue, 10, 70, webs.alpha), 4.5, () => {
      for (const shift of wrapShifts(corner.y, webs.reach[1], tile)) {
        for (const line of lines) traceLine(sheet.context, line, shift);
      }
    });
  }
  const canvas = document.createElement("canvas");
  canvas.width = sheet.canvas.width;
  canvas.height = sheet.canvas.height;
  const context = context2d(canvas);
  context.drawImage(painting.canvas, 0, 0, canvas.width, canvas.height);
  context.drawImage(soften(sheet, 2.2), 0, 0);
  return { canvas, tile };
}
