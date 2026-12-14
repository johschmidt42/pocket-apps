import { FORM_TILE, type Context } from "./forest-kit.ts";
import {
  createSheet,
  drawMoved,
  fill,
  FULL,
  shadeOf,
  soften,
  stroke,
  traceBlob,
  traceLeaf,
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
  leaf,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";

/**
 * The tools that the forms of the pond share (`pond-forms.ts`): gravel and sand on the ground, snail shells, the leaves and
 * the sticks that float, dew on the thread of a spider, foam, the sky on the water, and the layer out of focus. The plants
 * are in `pond-plants.ts`, the floors and the round wood come from `forest-kit.ts`. All is seen straight from above,
 * with the light from the top left. Nothing is pink (the enemy shots) and nothing is golden (the pollen).
 */

type Random = () => number;

/** The speed of the ground of each form under the water, in field units per second. */
export const BED_SPEED = 30;
/**
 * The speed of all that floats on the water. The surface is nearer to the camera than the ground. The raft of the
 * workshop floats on it at the same speed: the perspective of its height gives it this factor (`MOUND_SCALE`).
 */
export const SURFACE_SPEED = 35;

const ORIGIN: Point = { x: 0, y: 0 };

/** Where something is on the ground: a random place in the tile. */
export type Where = (random: Random) => Point;

/** A random place at the two sides: the chance gets less to the middle, and nothing is farther in than `band`. */
export function shoreOf(band: number, power = 1.6): Where {
  return (random) => {
    const inset = band * random() ** power;
    return { x: random() < 0.5 ? inset : WIDTH - inset, y: random() * FORM_TILE };
  };
}

/** Many small stones: their number, sizes, colors and places. */
export type Gravel = {
  count: number;
  sizes: [number, number];
  tones: Tone[];
  where: Where;
  shade: string;
};

/**
 * Paints gravel: each stone has a shade at its bottom right, its color, and a light at its top left. All stones of one
 * color are one path: thus thousands of stones cost little.
 */
export function paintGravel(sheet: Sheet, random: Random, look: Gravel): void {
  const { context, tile } = sheet;
  type Stone = { center: Point; size: number; flat: number; angle: number };
  const groups = look.tones.map((tone): { tone: Tone; stones: Stone[] } => ({ tone, stones: [] }));
  for (let index = 0; index < look.count; index++) {
    const [least, most] = look.sizes;
    groups[index % groups.length]?.stones.push({
      center: look.where(random),
      size: least + (most - least) * random() ** 2.2,
      flat: between(random, 0.66, 0.95),
      angle: random() * Math.PI,
    });
  }
  const lay = (stones: Stone[], color: string, grow: number, by: number) => {
    fill(context, color, () => {
      for (const { center, size, flat, angle } of stones) {
        const middle = { x: center.x + by * size, y: center.y + by * 1.25 * size };
        for (const shift of wrapShifts(center.y, size * 2, tile)) {
          traceOval(context, middle, size * grow, size * flat * grow, angle, shift);
        }
      }
    });
  };
  for (const { tone, stones } of groups) {
    lay(stones, look.shade, 1.08, 0.2);
    lay(stones, toneColor(tone, -3), 1, 0);
    lay(stones, toneColor(tone, 4), 0.72, -0.13);
    lay(stones, toneColor(tone, 11, 0.7), 0.34, -0.28);
  }
}

/** Adds a ribbon along a line: at each point as wide as `widthAt` says (its part of the way, 0 to 1). */
export function traceRibbon(
  context: Context,
  points: Point[],
  widthAt: (part: number) => number,
  shift = 0,
): void {
  const last = Math.max(points.length - 1, 1);
  const side = (sign: number) =>
    points.map((point, index) => {
      const before = points[Math.max(index - 1, 0)] ?? point;
      const after = points[Math.min(index + 1, last)] ?? point;
      const across = Math.atan2(after.y - before.y, after.x - before.x) + Math.PI / 2;
      return away(point, across, (sign * widthAt(index / last)) / 2);
    });
  traceLine(context, [...side(1), ...side(-1).reverse()], shift, true);
}

/** Paints the ripples of sand: long soft bows across the stream, thick in their middle, each with a light and a shade. */
export function paintSandRipples(
  sheet: Sheet,
  random: Random,
  look: { count: number; where: Where; light: string; dark: string; length: [number, number] },
): void {
  const { context, tile } = sheet;
  const bows = Array.from({ length: look.count }, () => {
    const start = look.where(random);
    const long = between(random, ...look.length);
    const bend = between(random, -16, 16);
    const turn = random() * FULL;
    return Array.from({ length: 17 }, (_, step) => {
      const part = step / 16 - 0.5;
      return {
        x: start.x + part * long,
        y: start.y + bend * Math.cos(part * Math.PI) + 5 * Math.sin(part * 7 + turn),
      };
    });
  });
  for (const [color, by, width] of [
    [look.dark, 6, 13],
    [look.light, 0, 9],
  ] as const) {
    fill(context, color, () => {
      for (const bow of bows) {
        for (const shift of wrapShifts(bow[8]?.y ?? 0, 40, tile)) {
          traceRibbon(context, bow, (part) => width * Math.sin(Math.PI * part), shift + by);
        }
      }
    });
  }
}

/** A shell of a pond snail from above: its coils from the wide mouth to the middle, with lines of growth. */
export function paintSnailShell(context: Context, random: Random, size: number, tone: Tone): void {
  for (const [grow, alpha] of [
    [1.2, 0.16],
    [1.07, 0.26],
  ] as const) {
    fill(context, hsl(200, 40, 3, alpha), () => {
      traceOval(context, { x: size * 0.14, y: size * 0.2 }, size * grow, size * grow * 0.9, 0.3, 0);
    });
  }
  const coil = Array.from({ length: 64 }, (_, step) => {
    const angle = (step / 63) * FULL * 2.6;
    return { angle, at: away(ORIGIN, angle, size * 0.6 * (1 - step / 66) ** 1.15) };
  });
  // From the outer coil to the middle: each piece is a ball that lies on the ones before it.
  coil.forEach(({ at: place }, step) => {
    const wide = size * 0.44 * (1 - step / 70) ** 1.1;
    fill(context, toneColor(tone, -14), () => {
      traceOval(context, { x: place.x + 1.4, y: place.y + 1.8 }, wide, wide, 0, 0);
    });
    fill(context, toneColor(tone, step % 5 === 0 ? -4 : 0), () => {
      traceOval(context, place, wide, wide, 0, 0);
    });
    fill(context, toneColor(tone, 12, 0.5), () => {
      const lit = { x: place.x - wide * 0.3, y: place.y - wide * 0.34 };
      traceOval(context, lit, wide * 0.46, wide * 0.4, 0, 0);
    });
  });
  fill(context, toneColor(tone, -18, 0.7), () => {
    traceOval(
      context,
      { x: size * 0.66, y: size * 0.16 },
      size * 0.3,
      size * 0.2,
      1.3 + random() * 0.3,
      0,
    );
  });
}

/** Half a mussel: a broad shell with rings of growth, pale at its inner side. */
export function paintMussel(context: Context, size: number, tone: Tone): void {
  const shape = (grow: number): Point[] =>
    Array.from({ length: 22 }, (_, corner) => {
      const angle = (FULL * corner) / 22;
      const far = size * grow * (1 + 0.22 * Math.cos(angle) - 0.05 * Math.cos(3 * angle));
      return { x: Math.cos(angle) * far - size * 0.22 * grow, y: Math.sin(angle) * far * 0.58 };
    });
  fill(context, hsl(200, 40, 3, 0.4), () => {
    traceBlob(
      context,
      shape(1.05).map(({ x, y }) => ({ x: x + size * 0.08, y: y + size * 0.12 })),
      0,
    );
  });
  [1, 0.84, 0.68, 0.5, 0.32].forEach((grow, ring) => {
    fill(context, toneColor(tone, ring % 2 === 0 ? ring * 3 - 4 : ring * 3 + 3), () => {
      traceBlob(
        context,
        shape(grow).map(({ x, y }) => ({ x: x - size * (1 - grow) * 0.5, y })),
        0,
      );
    });
  });
}

/** A fallen leaf on the water, around the origin along x, `size` long: a round leaf of an alder or a narrow one of a willow. */
export function paintFallenLeaf(
  context: Context,
  random: Random,
  size: number,
  tone: Tone,
  narrow: boolean,
): void {
  const wide = size * (narrow ? 0.26 : between(random, 0.6, 0.72));
  const base = { x: -size / 2, y: 0 };
  const shape = leaf(base, 0, size, wide, size * between(random, -0.05, 0.05));
  fill(context, toneColor(tone, -2), () => {
    traceLeaf(context, shape, 0);
  });
  context.save();
  context.beginPath();
  traceLeaf(context, shape, 0);
  context.clip();
  // One half of the leaf is in the shade of its fold.
  fill(context, toneColor(tone, 6, 0.8), () => {
    context.rect(-size, -size, size * 2, size);
  });
  stroke(context, toneColor(tone, 13, 0.6), size * 0.016, () => {
    for (let vein = 1; vein < 6; vein++) {
      const x = -size / 2 + (size * vein) / 6.6;
      for (const side of [-1, 1]) {
        context.moveTo(x, 0);
        context.lineTo(x + size * 0.14, side * wide * 0.5);
      }
    }
  });
  context.restore();
  stroke(context, toneColor(tone, 16, 0.8), size * 0.026, () => {
    context.moveTo(-size * 0.62, size * 0.02);
    context.lineTo(size * 0.42, 0);
  });
}

/** A stick on the water, around the origin along x: bark with a light ridge, and the stump of a twig. */
export function paintStick(context: Context, random: Random, size: number, tone: Tone): void {
  const line = Array.from({ length: 6 }, (_, step) => ({
    x: (step / 5 - 0.5) * size,
    y: size * 0.03 * Math.sin(step * 1.9 + random() * 2),
  }));
  const twig = line[2] ?? ORIGIN;
  for (const [color, width, by] of [
    [toneColor(tone, -9), 0.07, 0],
    [toneColor(tone, 0), 0.05, -0.006],
    [toneColor(tone, 13, 0.7), 0.014, -0.02],
  ] as const) {
    stroke(context, color, size * width, () => {
      const moved = line.map(({ x, y }) => ({ x, y: y + size * by }));
      traceLine(context, moved, 0);
      context.moveTo(twig.x, twig.y + size * by);
      context.lineTo(twig.x + size * 0.1, twig.y - size * 0.11);
    });
  }
}

/** A thread of a spider between two points: it sags a little, with drops of dew on it, as a necklace. */
export function paintDewThread(
  context: Context,
  random: Random,
  from: Point,
  to: Point,
  drops: number,
): void {
  const long = Math.hypot(to.x - from.x, to.y - from.y);
  const sag = long * between(random, 0.03, 0.08);
  const at = (part: number): Point => ({
    x: from.x + (to.x - from.x) * part,
    y: from.y + (to.y - from.y) * part + sag * Math.sin(Math.PI * part),
  });
  stroke(context, hsl(200, 22, 78, 0.4), 1.5, () => {
    traceLine(
      context,
      Array.from({ length: 13 }, (_, step) => at(step / 12)),
      0,
    );
  });
  const beads = Array.from({ length: drops }, (_, index) => ({
    center: at((index + between(random, 0.2, 0.8)) / drops),
    size: between(random, 1.8, 4.6),
  }));
  for (const [color, grow, by] of [
    [hsl(204, 30, 34, 0.8), 1, 0],
    [hsl(200, 26, 62, 0.8), 0.72, 0.1],
    [hsl(196, 30, 88, 0.9), 0.34, -0.34],
  ] as const) {
    fill(context, color, () => {
      for (const { center, size } of beads) {
        const middle = { x: center.x + by * size, y: center.y + by * size };
        traceOval(context, middle, size * grow, size * grow, 0, 0);
      }
    });
  }
}

/**
 * Foam on the water around a center: clots of many tiny bubbles in a soft pale veil. The clots lie at random places, and
 * each is dense in its middle: thus the patch has no clean edge. `bend` curves a long streak.
 */
export function paintFoam(
  context: Context,
  random: Random,
  reach: Point,
  count: number,
  tone: Tone,
  bend = 0,
): void {
  const least = Math.min(reach.x, reach.y);
  const clots = Array.from({ length: 9 }, () => {
    const angle = random() * FULL;
    const far = 0.8 * Math.sqrt(random());
    const part = Math.cos(angle) * far;
    return {
      x: part * reach.x,
      y: Math.sin(angle) * far * reach.y + bend * Math.sin(part * 2.6),
      wide: (0.14 + 0.2 * random()) * Math.min(reach.x, least * 4),
      high: (0.16 + 0.3 * random()) * Math.min(reach.y, least * 4),
    };
  });
  // Around 0 and dense there: the sum of three random numbers.
  const soft = () => (random() + random() + random() - 1.5) * 1.5;
  for (const { x, y, wide, high } of clots) {
    const size = Math.min(wide, high) * 1.7;
    const shape = blob(random, { x: 0, y: 0 }, size, 0.4, 9, 1, 0);
    for (const [grow, alpha] of [
      [1.3, 0.05],
      [0.8, 0.07],
    ] as const) {
      fill(context, toneColor(tone, 0, alpha), () => {
        const at = (point: Point) => ({
          x: x + (point.x * grow * wide) / Math.min(wide, high),
          y: y + (point.y * grow * high) / Math.min(wide, high),
        });
        traceBlob(context, shape.map(at), 0);
      });
    }
  }
  const unit = Math.min(Math.sqrt(least / 14), 1.5);
  for (const [color, size, part] of [
    [toneColor(tone, -8, 0.2), 2.7, 1],
    [toneColor(tone, 2, 0.28), 1.6, 1.4],
    [toneColor(tone, 10, 0.42), 0.9, 1.4],
  ] as const) {
    fill(context, color, () => {
      for (let index = 0; index < count * part; index++) {
        const clot = clots[index % clots.length];
        if (clot === undefined) return;
        const at = { x: clot.x + soft() * clot.wide, y: clot.y + soft() * clot.high };
        const far = size * unit * between(random, 0.5, 1.3);
        traceOval(context, at, far, far * 0.85, 0, 0);
      }
    });
  }
}

/** Soft flat patches of the sky on the water: wide and low, in one color. */
export function paintSky(
  sheet: Sheet,
  random: Random,
  look: { count: number; wide: [number, number]; flat: number; color: string; where: Where },
): void {
  const sky = createSheet(256, 512, sheet.tile);
  for (let index = 0; index < look.count; index++) {
    const at = look.where(random);
    const wide = between(random, ...look.wide);
    const shape = blob(random, at, wide, 0.3, 9, look.flat * between(random, 0.7, 1.3), 0);
    fill(sky.context, look.color, () => {
      for (const shift of wrapShifts(at.y, wide, sheet.tile)) traceBlob(sky.context, shape, shift);
    });
  }
  sheet.context.drawImage(soften(sky, 3), 0, 0, WIDTH, sheet.tile);
}

/** The nearest layer of a form: shapes far out of focus that `draw` paints on a small sheet. */
export function paintFar(tile: number, soft: number, draw: (sheet: Sheet) => void): Painting {
  const sheet = createSheet(256, 512, tile);
  draw(sheet);
  return { canvas: soften(sheet, soft), tile };
}

/** The layer near the camera: what `draw` paints, with its shade under it, a little out of focus. */
export function paintNearby(
  tile: number,
  look: { shade: string; by: Point; alpha: number; soft?: number },
  draw: (sheet: Sheet) => void,
): Painting {
  const sheet = createSheet(512, 1024, tile);
  draw(sheet);
  sheet.context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, look.shade, 256, 3), look.by, look.alpha);
  sheet.context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, look.soft ?? 1.1), tile };
}

/** So many plants of duckweed are in one path of the canvas. */
const PLANTS_IN_PATH = 40;

/**
 * A carpet of duckweed: thousands of small round leaves in three greens. `dense` (0 to 1) says where they float. Only the
 * outer parts of the field have carpets: the leaves look for their places there.
 */
export function paintCarpet(
  sheet: Sheet,
  random: Random,
  look: {
    count: number;
    tones: Tone[];
    sizes: [number, number];
    dense: (at: Point) => number;
    shade: string;
  },
): void {
  const { context, tile } = sheet;
  const groups = look.tones.map((tone): { tone: Tone; list: { at: Point; size: number }[] } => ({
    tone,
    list: [],
  }));
  for (let index = 0; index < look.count; index++) {
    const inset = random() * WIDTH * 0.36;
    const at = { x: index % 2 === 0 ? inset : WIDTH - inset, y: random() * tile };
    if (random() > look.dense(at)) continue;
    const tone = pick(
      random,
      groups,
      groups[0] ?? { tone: { hue: 90, saturation: 20, lightness: 20 }, list: [] },
    );
    tone.list.push({ at, size: between(random, ...look.sizes) });
  }
  // A plant has two leaves next to each other. One path with all of them is slow: the canvas looks for each place where
  // two shapes of a path cross (580 ms for the carpets of the swamp). Thus a path has only `PLANTS_IN_PATH` plants.
  const paint = (list: { at: Point; size: number }[], color: string, grow: number, by: Point) => {
    for (let start = 0; start < list.length; start += PLANTS_IN_PATH) {
      fill(context, color, () => {
        for (const { at, size } of list.slice(start, start + PLANTS_IN_PATH)) {
          for (const shift of wrapShifts(at.y, size * 3, tile)) {
            const x = at.x + by.x;
            const y = at.y + by.y;
            const second = { x: x + size * 1.3, y: y + size * 0.5 };
            traceOval(context, { x, y }, size * grow, size * grow * 0.8, size, shift);
            traceOval(context, second, size * 0.8 * grow, size * 0.66 * grow, 0, shift);
          }
        }
      });
    }
  };
  for (const { list } of groups) paint(list, look.shade, 1.15, { x: 2.5, y: 3.5 });
  for (const { tone, list } of groups) {
    paint(list, toneColor(tone, 0), 1, ORIGIN);
    paint(list, toneColor(tone, 9, 0.7), 0.4, { x: -1, y: -1.2 });
  }
}
