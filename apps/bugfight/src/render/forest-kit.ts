import type { Root } from "./antnest-shapes.ts";
import { along, placesApart, type PlaceSearch } from "./forest-form-shapes.ts";
import {
  createSheet,
  drawMoved,
  drawTurned,
  fill,
  fillStrokes,
  FULL,
  glow,
  shadeOf,
  soften,
  stroke,
  traceBlob,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
  type Stroke,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { LIGHT, strokeRoot } from "./tree-painter.ts";

/**
 * The tools that all forms of the forest share (`forest-forms.ts`): the floor in soft clouds of color and many strokes
 * of a brush, pools and shafts of light, the shade of the things, round wood (branches and roots), and the layers near
 * the camera. Each form has its own painter with its own colors, for example `forest-glade-painter.ts`.
 */

export type Context = CanvasRenderingContext2D;

/** The tile of the floor of each form: longer than the way of a level, so that nobody sees a place two times. */
export const FORM_TILE = 3200;

/** Soft clouds of color on the floor: their colors, how many, their sizes, how strong, and where (else: anywhere). */
export type Clouds = {
  tones: Tone[];
  count: number;
  sizes: [number, number];
  alpha: number;
  where?: (random: () => number) => Point;
};

/** A random place in the tile, at least `inset` from the two sides. */
export function anywhere(random: () => number, inset = 0): Point {
  return { x: between(random, inset, WIDTH - inset), y: random() * FORM_TILE };
}

/** A random place in a band at one of the two sides, at most `band` wide. */
export function atSides(random: () => number, band: number): Point {
  const inset = band * random() ** 1.3;
  return { x: random() < 0.5 ? inset : WIDTH - inset, y: random() * FORM_TILE };
}

/** Adds a soft spot at its place, also at the other edge of the tile. */
export function spot(sheet: Sheet, random: () => number, at: Point, size: number, color: string) {
  const shape = blob(random, at, size, 0.3, 8, between(random, 0.55, 1), random() * FULL);
  fill(sheet.context, color, () => {
    for (const shift of wrapShifts(at.y, size * 1.4, sheet.tile))
      traceBlob(sheet.context, shape, shift);
  });
}

/**
 * The sheet of a floor: the color `base`, soft clouds of color on it, and what `more` adds before the blur (for example
 * the road). The painter puts its strokes on it.
 */
export function floorSheet(
  random: () => number,
  base: Tone,
  clouds: Clouds[],
  more?: (under: Sheet) => void,
): Sheet {
  const under = createSheet(256, 512, FORM_TILE);
  under.context.fillStyle = toneColor(base, 0);
  under.context.fillRect(0, 0, WIDTH, FORM_TILE);
  for (const { tones, count, sizes, alpha, where = anywhere } of clouds) {
    for (let index = 0; index < count; index++) {
      const tone = pick(random, tones, base);
      spot(under, random, where(random), between(random, ...sizes), toneColor(tone, 0, alpha));
    }
  }
  more?.(under);
  const sheet = createSheet(1024, 2048, FORM_TILE);
  sheet.context.drawImage(soften(under, 3), 0, 0, WIDTH, FORM_TILE);
  return sheet;
}

/** A stroke of a brush on the floor. `light` (0 to 1) chooses its color: 0 is the darkest tone of the list. */
export type FloorStroke = Stroke & { light: number };

/** Paints `count` strokes, the dark tones first and the light tones on top. `make` gives null for no stroke. */
export function paintStrokes(
  sheet: Sheet,
  tones: Tone[],
  alpha: number,
  count: number,
  make: () => FloorStroke | null,
): void {
  const groups = tones.map((tone): { tone: Tone; list: Stroke[] } => ({ tone, list: [] }));
  for (let index = 0; index < count; index++) {
    const one = make();
    if (one === null) continue;
    const place = Math.min(Math.max(Math.floor(one.light * tones.length), 0), tones.length - 1);
    groups[place]?.list.push(one);
  }
  for (const { tone, list } of groups) fillStrokes(sheet, list, toneColor(tone, 0, alpha));
}

/** Soft pools of light (or of shade) on a layer: one color, at their own places. */
export type Pools = {
  color: (alpha: number) => string;
  strength: number;
  pools: { center: Point; radius: number }[];
  mode: GlobalCompositeOperation;
};

/**
 * Lays soft pools of light over a layer. Light that falls through leaves is dappled: each pool is a soft glow with
 * spots of different sizes in it.
 */
export function paintPools(sheet: Sheet, random: () => number, look: Pools): void {
  const light = createSheet(256, 512, sheet.tile);
  const { context } = light;
  for (const { center, radius } of look.pools) {
    for (const shift of wrapShifts(center.y, radius, sheet.tile)) {
      fill(
        context,
        glow(context, center, shift, radius, [look.color(look.strength * 0.6), look.color(0)]),
        () => {
          traceOval(context, center, radius, radius, 0, shift);
        },
      );
    }
    for (let index = 0; index < 5 + radius / 25; index++) {
      const at = away(center, random() * FULL, radius * 0.75 * Math.sqrt(random()));
      spot(light, random, at, radius * between(random, 0.1, 0.28), look.color(look.strength * 0.5));
    }
  }
  sheet.context.globalCompositeOperation = look.mode;
  sheet.context.drawImage(soften(light, 1.5), 0, 0, WIDTH, sheet.tile);
  sheet.context.globalCompositeOperation = "source-over";
}

/** Lays one color over all that is painted on a layer: the evening, the dusk. */
export function wash(sheet: Sheet, color: string): void {
  sheet.context.globalCompositeOperation = "source-atop";
  sheet.context.fillStyle = color;
  sheet.context.fillRect(0, 0, WIDTH, sheet.tile);
  sheet.context.globalCompositeOperation = "source-over";
}

/** The sheet of the things on the floor: the sharp layer. */
export function thingsSheet(): Sheet {
  return createSheet(2048, 4096, FORM_TILE);
}

/** Puts a soft shade under all things of a layer, moved by `by`: the light comes from the top left. */
export function castShade(sheet: Sheet, color: string, by: Point, alpha: number, soft = 1.5): void {
  sheet.context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, color, 512, soft), by, alpha);
  sheet.context.globalCompositeOperation = "source-over";
}

/** How to put things of one kind on the floor: their places, their size, and their painter. */
export type Scatter = PlaceSearch & {
  /** The largest distance of a part of the thing from its middle. */
  reach: number;
  /** Turns each thing at random. False: it stands as it is painted (the light is in the picture). */
  turned: boolean;
  paint: (context: Context, random: () => number) => void;
};

/** Puts things of one kind on the floor, each at its own place. Returns the places. */
export function scatter(sheet: Sheet, random: () => number, look: Scatter): Point[] {
  const places = placesApart(random, sheet.tile, look);
  for (const place of places) {
    drawTurned(sheet, random, place, look.turned ? random() * FULL : 0, look.reach, look.paint);
  }
  return places;
}

/** Draws a thing that is in the units of the tile (not around its own middle) at each copy that shows. */
export function onTile(sheet: Sheet, points: Point[], reach: number, draw: () => void): void {
  const ys = points.map(({ y }) => y);
  const middle = (Math.min(...ys) + Math.max(...ys)) / 2;
  const half = (Math.max(...ys) - Math.min(...ys)) / 2 + reach;
  for (const shift of wrapShifts(middle, half, sheet.tile)) {
    sheet.context.save();
    sheet.context.translate(0, shift);
    draw();
    sheet.context.restore();
  }
}

/** The steps of the light on round wood, from its dark edge to its ridge: the part of its width and the lightness. */
const ROUND: { part: number; lift: number }[] = [
  { part: 1, lift: -13 },
  { part: 0.9, lift: -8 },
  { part: 0.76, lift: -3 },
  { part: 0.58, lift: 2 },
  { part: 0.38, lift: 6 },
  { part: 0.2, lift: 9 },
];

/**
 * Paints round wood along a line: a branch or a root, lit from the top left in each direction, with a soft contact
 * shade on the floor and long ridges of bark. `ridges` is the number of the ridges across its width.
 */
export function paintWood(
  context: Context,
  random: () => number,
  one: Root,
  tone: Tone,
  ridges: number,
): void {
  for (const [grow, alpha] of [
    [14, 0.2],
    [5, 0.35],
  ] as const) {
    strokeLine(context, one, hsl(20, 30, 3, alpha), grow, { x: 5, y: 7 });
  }
  for (const { part, lift } of ROUND) {
    strokeRoot(
      context,
      one,
      toneColor(tone, lift),
      (width) => width * part,
      (width) => ({
        x: LIGHT.x * width * (1 - part) * 0.32,
        y: LIGHT.y * width * (1 - part) * 0.32,
      }),
    );
  }
  // The ridges of the bark: dark furrows along the wood, each with a light edge at the side of the light.
  for (let ridge = 0; ridge < ridges; ridge++) {
    const across = -0.86 + (1.72 * (ridge + between(random, 0.2, 0.8))) / ridges;
    const line = along(one, across, random, 0.06);
    const from = Math.floor(random() * line.length * 0.3);
    const piece = line.slice(from, from + Math.ceil(line.length * between(random, 0.5, 1)));
    stroke(context, toneColor(tone, -13, 0.6), between(random, 1.2, 2.4), () => {
      traceLine(context, piece, 0);
    });
    stroke(context, toneColor(tone, 13, 0.3), 1, () => {
      traceLine(
        context,
        piece.map((point) => ({ x: point.x - 1.4, y: point.y - 1.6 })),
        0,
      );
    });
  }
}

/** Strokes the whole line of a branch at one time, in parts of one width: a half clear color shows no joints. */
function strokeLine(context: Context, one: Root, color: string, grow: number, by: Point): void {
  const sides = [1, -1].map((across) =>
    one.points.map((point, index) => {
      const before = one.points[Math.max(index - 1, 0)] ?? point;
      const after = one.points[Math.min(index + 1, one.points.length - 1)] ?? point;
      const heading = Math.atan2(after.y - before.y, after.x - before.x);
      const half = (one.widths[index] ?? 1) / 2 + grow;
      const at = away(point, heading + (across * Math.PI) / 2, half);
      return { x: at.x + by.x, y: at.y + by.y };
    }),
  );
  fill(context, color, () => {
    traceLine(context, [...(sides[0] ?? []), ...(sides[1] ?? []).reverse()], 0, true);
  });
}

/** Cushions of moss that grow on wood, on its side to the light. */
export function paintMossOnWood(
  context: Context,
  random: () => number,
  one: Root,
  tones: Tone[],
  count: number,
): void {
  for (let index = 0; index < count; index++) {
    const step = Math.floor(random() * one.points.length);
    const line = along(one, between(random, -0.5, 0.2), random, 0);
    const at = line[step];
    if (at === undefined) continue;
    const wide = Math.min(
      (one.widths[step] ?? 10) * between(random, 0.22, 0.42),
      between(random, 16, 36),
    );
    const tone = pick(random, tones, { hue: 96, saturation: 30, lightness: 22 });
    const before = one.points[Math.max(step - 1, 0)] ?? at;
    const after = one.points[Math.min(step + 1, one.points.length - 1)] ?? at;
    const heading = Math.atan2(after.y - before.y, after.x - before.x);
    const shape = blob(random, at, wide * 1.5, 0.35, 10, 0.5, heading);
    fill(context, toneColor(tone, -8, 0.6), () => {
      traceBlob(
        context,
        shape.map((point) => ({ x: point.x + 1.5, y: point.y + 2 })),
        0,
      );
    });
    fill(context, toneColor(tone, 0, 0.95), () => {
      traceBlob(context, shape, 0);
    });
    paintMossDots(context, random, at, wide * 1.2, tone, heading);
  }
}

/** The fine dots of moss in an oval: dark ones, and light ones a little to the top left. */
function paintMossDots(
  context: Context,
  random: () => number,
  center: Point,
  size: number,
  tone: Tone,
  angle: number,
): void {
  for (const [lift, by] of [
    [-6, 0.8],
    [8, -0.6],
  ] as const) {
    fill(context, toneColor(tone, lift, 0.75), () => {
      for (let dot = 0; dot < size * 1.6; dot++) {
        const turn = random() * FULL;
        const far = Math.sqrt(random()) * size;
        const x = Math.cos(turn) * far;
        const y = Math.sin(turn) * far * 0.5;
        traceOval(
          context,
          {
            x: center.x + x * Math.cos(angle) - y * Math.sin(angle) + by,
            y: center.y + x * Math.sin(angle) + y * Math.cos(angle) + by,
          },
          between(random, 0.9, 1.8),
          between(random, 0.8, 1.4),
          0,
          0,
        );
      }
    });
  }
}

/** How the layer of light near the camera looks: its shafts, from the top left down into the picture. */
export type Shafts = {
  count: number;
  hue: number;
  saturation: number;
  lightness?: number;
  strength: number;
};

/**
 * The nearest layer of a form with light: soft shafts of light between the trees, far out of focus. A shaft has no
 * bright spot: a bright spot looks like pollen or like a shot. `more` adds other blurred shapes.
 */
export function paintShafts(
  random: () => number,
  look: Shafts,
  more?: (sheet: Sheet) => void,
): Painting {
  const tile = 4000;
  const sheet = createSheet(256, 512, tile);
  const { context } = sheet;
  for (let index = 0; index < look.count; index++) {
    const start = {
      x: between(random, -260, WIDTH * 0.55),
      y: ((index + between(random, 0.2, 0.8)) * tile) / look.count,
    };
    const angle = between(random, 0.75, 0.95);
    const end = away(start, angle, between(random, 900, 1300));
    const width = between(random, 40, 110);
    const side = { x: -Math.sin(angle) * width, y: Math.cos(angle) * width };
    const gradient = context.createLinearGradient(start.x, start.y, end.x, end.y);
    const color = (alpha: number) => hsl(look.hue, look.saturation, look.lightness ?? 56, alpha);
    gradient.addColorStop(0, color(0));
    gradient.addColorStop(0.25, color(look.strength));
    gradient.addColorStop(1, color(0));
    for (const part of [1.2, 0.8, 0.4]) {
      for (const shift of wrapShifts(start.y, 1400, tile)) {
        fill(context, gradient, () => {
          context.moveTo(start.x - side.x * part, start.y - side.y * part + shift);
          context.lineTo(start.x + side.x * part, start.y + side.y * part + shift);
          context.lineTo(end.x + side.x * 1.5 * part, end.y + side.y * 1.5 * part + shift);
          context.lineTo(end.x - side.x * 1.5 * part, end.y - side.y * 1.5 * part + shift);
          context.closePath();
        });
      }
    }
  }
  more?.(sheet);
  return { canvas: soften(sheet, 3), tile };
}

/** Large soft wisps of mist that pass in front of the floor, very faint. */
export function paintMist(sheet: Sheet, random: () => number, count: number, color: string): void {
  for (let index = 0; index < count; index++) {
    const at = { x: random() * WIDTH, y: random() * sheet.tile };
    const wide = between(random, 260, 520);
    const shape = blob(
      random,
      at,
      wide,
      0.3,
      9,
      between(random, 0.25, 0.45),
      between(random, -0.3, 0.3),
    );
    fill(sheet.context, color, () => {
      for (const shift of wrapShifts(at.y, wide, sheet.tile))
        traceBlob(sheet.context, shape, shift);
    });
  }
}

/** How the near layer looks: twigs that reach in from the two edges, with what `grow` paints on each. */
export type EdgeTwigs = {
  tile: number;
  count: number;
  /** The length of a twig. */
  lengths: [number, number];
  /** Paints one twig at `start` in the direction `angle`, in the units of the tile. */
  grow: (sheet: Sheet, random: () => number, start: Point, angle: number, length: number) => void;
  shade: string;
};

/** The near layer: twigs at the two edges, by turns left and right, dark and a little out of focus. */
export function paintEdgeTwigs(random: () => number, look: EdgeTwigs): Painting {
  const sheet = createSheet(512, 1024, look.tile);
  for (let index = 0; index < look.count; index++) {
    const right = index % 2 === 1;
    const start = {
      x: right ? WIDTH + 30 : -30,
      y: ((index + random()) * look.tile) / look.count,
    };
    const length = between(random, ...look.lengths);
    const angle = (right ? Math.PI : 0) + between(random, -0.5, 0.5);
    look.grow(sheet, random, start, angle, length);
  }
  sheet.context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, look.shade, 256, 3), { x: 26, y: 36 }, 0.45);
  sheet.context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.3), tile: look.tile };
}
