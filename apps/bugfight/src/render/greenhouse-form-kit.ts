import { cosmeticRandom } from "./cosmetic-random.ts";
import { castShade, FORM_TILE, paintShafts, type Shafts } from "./forest-kit.ts";
import { paintDrops, paintSkyBand } from "./greenhouse-painter.ts";
import { dropTrack, paneDrops, type Box } from "./greenhouse-shapes.ts";
import {
  context2d,
  createSheet,
  drawMoved,
  fill,
  FULL,
  glow,
  soften,
  softGround,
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
  lightAt,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { trailAlong, workersOn, type Trail, type Workers } from "./workers.ts";

/**
 * The tools that the seven forms of the greenhouse share (`greenhouse-forms.ts`): the light of the sun through the glass
 * with the soft shade of the bars of the roof, the shade of the things, the wet panes of the roof at the two edges, the
 * air near the camera, and the ants on the floor. All forms have the same glass roof, in their own weather: thus they
 * read as one greenhouse. All is seen from above, with the light from the top left.
 * Nothing is pink (the enemy shots), nothing is golden (the pollen), and the lights on the glass are small and soft.
 */

export type Context = CanvasRenderingContext2D;
export type Random = () => number;

/** The speed of the floor of each form and of all that lies or stands low on it. */
export const GREENHOUSE_FORM_SPEED = 28;

/** The middle of a thing that a painter draws in its own units. */
export const ORIGIN: Point = { x: 0, y: 0 };

/** The color of all shade in the greenhouse: a very dark green. */
export const shade = (alpha: number) => hsl(150, 40, 3, alpha);

/** The distance between two bars of the roof, along the flight. */
export const BAR_STEP = 400;

/**
 * The light of the sun through the glass: soft areas of sun in the color `sun`, and the soft shade of the bars of the
 * roof across the floor. `seed` gives the same picture for the floor and for the things on it: they move together.
 */
export type Daylight = {
  seed: number;
  /** How many areas of sun in one tile, their color and how strong they are at most. */
  count: number;
  sun: Tone;
  strength: number;
  /** How dark the shade of the bars is (0: no bars). */
  bars: number;
};

/** The picture of the daylight: one tile, soft. Draw it over the floor and over the things. */
export function daylightOf(look: Daylight): HTMLCanvasElement {
  const random = cosmeticRandom(look.seed);
  const sheet = createSheet(256, 512, FORM_TILE);
  const { context, tile } = sheet;
  for (let index = 0; index < look.count; index++) {
    const center = { x: between(random, 0, WIDTH), y: random() * tile };
    const lit = lightAt(center.x, center.y, tile);
    const radius = between(random, 180, 320);
    const shape = blob(random, center, radius, 0.3, 7, between(random, 0.5, 0.8), 0.4);
    fill(context, toneColor(look.sun, 0, look.strength * (0.4 + 0.6 * lit)), () => {
      for (const shift of wrapShifts(center.y, radius * 1.3, tile))
        traceBlob(context, shape, shift);
    });
  }
  if (look.bars > 0) {
    fill(context, shade(look.bars), () => {
      for (let y = 120; y < tile; y += BAR_STEP) context.rect(-20, y, WIDTH + 40, 16);
    });
  }
  return soften(sheet, 3);
}

/** Lays the daylight over all that is painted on a sheet: on the things, not on the free places between them. */
export function lightOver(sheet: Sheet, light: HTMLCanvasElement): void {
  sheet.context.globalCompositeOperation = "source-atop";
  drawMoved(sheet, light, ORIGIN, 1);
  sheet.context.globalCompositeOperation = "source-over";
}

/**
 * Finishes the sheet of the things: their soft shade on the floor to the bottom right, and the daylight on them. `by` is
 * how far the shade falls: more for higher things.
 */
export function finishThings(
  sheet: Sheet,
  light: HTMLCanvasElement,
  look: { by: Point; alpha: number; soft?: number },
): void {
  castShade(sheet, shade(1), look.by, look.alpha, look.soft);
  lightOver(sheet, light);
}

/**
 * The far layer of a form whose plants layer is high above the floor: the soft floor, with the things that lie or stand
 * on it painted sharp over it (they move with the floor). `paint` puts the things on their own sheet. They cast their
 * shade on the floor, and the daylight falls on them.
 */
export function floorWithThings(
  floor: Sheet,
  under: string,
  light: HTMLCanvasElement,
  paint: (things: Sheet) => void,
): Painting {
  const { tile } = floor;
  // A little less sharp than the things of the plants layer: the floor is farther from the camera.
  const things = createSheet(1536, 3072, tile);
  paint(things);
  finishThings(things, light, { by: { x: 7, y: 10 }, alpha: 0.5 });
  // The soft floor goes under the sharp things.
  things.context.globalCompositeOperation = "destination-over";
  things.context.drawImage(softGround(floor, 0.7, under), 0, 0, WIDTH, tile);
  things.context.globalCompositeOperation = "source-over";
  return { canvas: things.canvas, tile };
}

/** Paints a soft shade under a thing around its own middle: an oval, some times, each a little smaller and nearer. */
export function softShade(
  context: Context,
  wide: number,
  high: number,
  by: number,
  alpha: number,
): void {
  for (let step = 0; step < 6; step++) {
    const part = step / 5;
    const grow = 1.12 - 0.16 * part;
    fill(context, shade(alpha / 6), () => {
      traceOval(
        context,
        { x: by * 0.7 * (1 - 0.3 * part), y: by * (1 - 0.3 * part) },
        wide * grow,
        high * grow,
        0,
        0,
      );
    });
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The glass roof
// ---------------------------------------------------------------------------------------------------------------

/** The width of the band of roof panes at each edge of the field. */
export const PANES = 170;

/**
 * How the wet glass of the roof looks in a form: the color and the strength of the mist on the panes, the number of drops
 * on a pane, a white wash (the orchids need shade: the gardener paints the glass with lime), the color of the bars, and
 * what shows under the glass at the edges (dark leaves, out of focus).
 */
export type Roof = {
  mist: Tone;
  /** The strength of the mist at the wall. */
  strength: number;
  drops: number;
  /** The strength of the strokes of the white wash, 0 for none. */
  wash: number;
  bars: Tone;
  under: ((sheet: Sheet, random: Random) => void) | null;
};

/**
 * The near layer: the wet glass of the roof at the two edges, with the bars, the mist, the drops and the tracks of drops
 * that ran down. It is a little out of focus, because it is near to the camera.
 */
export function paintGlassRoof(random: Random, look: Roof): Painting {
  const tile = FORM_TILE;
  const sheet = createSheet(768, 1536, tile);
  const { context } = sheet;
  look.under?.(sheet, random);
  const mist = createSheet(768, 1536, tile);
  const panes: Box[] = [];
  for (const right of [false, true]) {
    for (let y = 0; y < tile; y += BAR_STEP) {
      panes.push({ left: right ? WIDTH - PANES : 0, top: y, width: PANES, height: BAR_STEP });
    }
  }
  for (const pane of panes) {
    const right = pane.left > 0;
    const veil = mist.context.createLinearGradient(
      right ? pane.left : pane.left + pane.width,
      0,
      right ? pane.left + pane.width : pane.left,
      0,
    );
    veil.addColorStop(0, toneColor(look.mist, 0, 0));
    veil.addColorStop(0.4, toneColor(look.mist, 0, look.strength * 0.5));
    veil.addColorStop(1, toneColor(look.mist, 0, look.strength));
    mist.context.fillStyle = veil;
    mist.context.fillRect(pane.left, pane.top, pane.width, pane.height);
    if (look.wash > 0) {
      // The lime wash: broad strokes of a brush across the pane, uneven.
      stroke(mist.context, hsl(60, 12, 86, look.wash), between(random, 26, 40), () => {
        for (let line = 0; line < 4; line++) {
          const y = pane.top + between(random, 30, pane.height - 30);
          mist.context.moveTo(pane.left + 10, y);
          mist.context.quadraticCurveTo(
            pane.left + pane.width / 2,
            y + between(random, -30, 30),
            pane.left + pane.width - 10,
            y + between(random, -20, 20),
          );
        }
      });
    }
  }
  mist.context.globalCompositeOperation = "destination-out";
  for (const pane of panes) {
    const right = pane.left > 0;
    for (let track = 0; track < Math.floor(between(random, 1, 4)); track++) {
      const start = {
        x: right
          ? pane.left + between(random, 10, 80)
          : pane.left + pane.width - between(random, 10, 80),
        y: pane.top + between(random, 20, pane.height - 20),
      };
      const line = dropTrack(random, start, right ? 0 : Math.PI, between(random, 90, 180), 6);
      stroke(mist.context, "rgba(0, 0, 0, 0.8)", between(random, 5, 8), () => {
        traceLine(mist.context, line, 0);
      });
    }
  }
  mist.context.globalCompositeOperation = "source-over";
  context.drawImage(mist.canvas, 0, 0, WIDTH, tile);
  for (const pane of panes) {
    if (look.drops > 0) {
      const inside = { ...pane, left: pane.left + 8, width: pane.width - 16 };
      paintDrops(context, paneDrops(random, inside, look.drops, 4, 12), 6);
    }
    paintSkyBand(context, pane, 0.08);
  }
  // The bars: the gutter at the wall, a bar along the inner edge of the panes, and the bars across.
  for (const right of [false, true]) {
    const inner = right ? WIDTH - PANES - 7 : PANES - 7;
    context.fillStyle = toneColor(look.bars, 0);
    context.fillRect(right ? WIDTH - 26 : -10, 0, 36, tile);
    context.fillRect(inner, 0, 14, tile);
    for (let y = 0; y < tile; y += BAR_STEP)
      context.fillRect(right ? inner : -10, y - 6, PANES + 17, 12);
    // A small soft light on the edge of each bar that faces the sun.
    context.fillStyle = toneColor(look.bars, 34, 0.35);
    context.fillRect(inner + 1, 0, 2.5, tile);
    for (let y = 0; y < tile; y += BAR_STEP)
      context.fillRect(right ? inner : -10, y - 5, PANES + 17, 2);
  }
  return { canvas: soften(sheet, 0.9), tile };
}

/**
 * Paints a large dark leaf under the glass at an edge, in the units of the tile: a long blade with a middle rib, from
 * `base` in the direction `angle`. The roof is near to the camera: the leaf is a dark shape.
 */
export function paintDarkBlade(
  sheet: Sheet,
  base: Point,
  angle: number,
  length: number,
  width: number,
  tone: Tone,
): void {
  const { context, tile } = sheet;
  const tip = away(base, angle, length);
  const side = (sign: number) =>
    away(away(base, angle, length * 0.45), angle + (sign * Math.PI) / 2, width);
  for (const shift of wrapShifts(base.y, length, tile)) {
    fill(context, toneColor(tone, 0), () => {
      const [left, right] = [side(1), side(-1)];
      context.moveTo(base.x, base.y + shift);
      context.quadraticCurveTo(left.x, left.y + shift, tip.x, tip.y + shift);
      context.quadraticCurveTo(right.x, right.y + shift, base.x, base.y + shift);
    });
    stroke(context, toneColor(tone, 5, 0.6), width * 0.08, () => {
      context.moveTo(base.x, base.y + shift);
      context.lineTo(tip.x, tip.y + shift);
    });
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The air near the camera
// ---------------------------------------------------------------------------------------------------------------

/**
 * How the air near the camera looks in a form: soft shafts of light (or none), and large soft clouds of steam or mist,
 * most at the edges. `more` adds other blurred shapes, for example large leaves out of focus.
 */
export type Air = {
  shafts: Shafts | null;
  clouds: { count: number; color: Tone; strength: number; edge: number };
  more?: (sheet: Sheet, random: Random) => void;
};

/** The nearest layer: far out of focus, and faint, so that it never hides the fight. */
export function paintAir(random: Random, look: Air): Painting {
  const tile = 4000;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  look.more?.(sheet, random);
  const { count, color, strength, edge } = look.clouds;
  for (let index = 0; index < count; index++) {
    const right = random() < 0.5;
    const center = {
      x: right ? WIDTH - between(random, 0, edge) : between(random, 0, edge),
      y: random() * tile,
    };
    const radius = between(random, 200, 380);
    for (const shift of wrapShifts(center.y, radius, tile)) {
      fill(
        context,
        glow(context, center, shift, radius, [
          toneColor(color, 0, strength),
          toneColor(color, 0, 0),
        ]),
        () => {
          traceOval(context, center, radius, radius * 0.7, between(random, -0.4, 0.4), shift);
        },
      );
    }
  }
  const air = { canvas: soften(sheet, 3), tile };
  if (look.shafts === null) return air;
  const shafts = paintShafts(random, look.shafts);
  context2d(shafts.canvas).drawImage(air.canvas, 0, 0, shafts.canvas.width, shafts.canvas.height);
  return shafts;
}

// ---------------------------------------------------------------------------------------------------------------
// Things that many forms have
// ---------------------------------------------------------------------------------------------------------------

/**
 * Paints a few stones with volume, around (0, 0): each lighter at its top left, with a soft shade at its bottom right.
 * `size` is the radius of the largest stone.
 */
export function paintStones(
  context: Context,
  random: Random,
  size: number,
  tone: Tone,
  count: number,
): void {
  for (let stone = 0; stone < count; stone++) {
    const radius = size * (stone === 0 ? 1 : between(random, 0.3, 0.6));
    const center =
      stone === 0 ? ORIGIN : away(ORIGIN, random() * FULL, size * between(random, 0.9, 1.5));
    const shape = blob(
      random,
      center,
      radius,
      0.18,
      9,
      between(random, 0.7, 0.95),
      random() * FULL,
    );
    const lift = between(random, -4, 4);
    const trace = (grow: number, by: number) => () => {
      traceBlob(
        context,
        shape.map(({ x, y }) => ({
          x: center.x + (x - center.x) * grow + by * 0.8,
          y: center.y + (y - center.y) * grow + by,
        })),
        0,
      );
    };
    fill(context, shade(0.3), trace(1.12, radius * 0.22));
    fill(context, toneColor(tone, lift - 6), trace(1, 0));
    fill(context, toneColor(tone, lift + 2), trace(0.8, -radius * 0.1));
    fill(context, toneColor(tone, lift + 8, 0.7), trace(0.42, -radius * 0.32));
  }
}

/** Paints crumbs of soil in the units of the tile, in some tones, the dark ones first. Each crumb has a light top. */
export function paintCrumbs(
  sheet: Sheet,
  places: Point[],
  sizes: [number, number],
  tone: Tone,
  random: Random,
): void {
  const { context, tile } = sheet;
  const crumbs = places.map((at) => ({
    at,
    size: between(random, ...sizes),
    turn: random() * Math.PI,
  }));
  for (const [lift, part, by, alpha] of [
    [-12, 1.15, 0.25, 0.5],
    [0, 1, 0, 1],
    [9, 0.5, -0.25, 0.7],
  ] as const) {
    for (let from = 0; from < crumbs.length; from += 300) {
      fill(context, toneColor(tone, lift, alpha), () => {
        for (const { at, size, turn } of crumbs.slice(from, from + 300)) {
          const middle = { x: at.x + by * size, y: at.y + by * size };
          for (const shift of wrapShifts(at.y, size * 2, tile)) {
            traceOval(context, middle, size * part, size * part * 0.8, turn, shift);
          }
        }
      });
    }
  }
}

/** A line of ants on the floor: along x from `from` to `to` (y in the tile), with a hole at each end. */
export type AntLine = { points: Point[] };

/** Ants on lines of the floor: each line has a hole at each end. The places come from `seed`. */
export function antsOn(lines: AntLine[], seed: number): Workers {
  const random = cosmeticRandom(seed);
  const trails: Trail[] = lines.map(({ points }) =>
    trailAlong(points, {
      gap: 16,
      ends: "holes",
      speed: between(random, 13, 17),
      opacity: 0.9,
      spacing: { least: 20, most: 56 },
      carriers: 0.3,
      load: "grain",
      carried: "out",
      walker: "ant",
      gait: null,
    }),
  );
  return workersOn(FORM_TILE, trails, seed + 1);
}
