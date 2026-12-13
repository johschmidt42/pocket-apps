import { Color } from "three";
import { longOnGround, paintFallenLeaf } from "./autumn-painter.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { waveAt, winding } from "./forest-form-shapes.ts";
import {
  anywhere,
  castShade,
  floorSheet,
  FORM_TILE,
  paintEdgeTwigs,
  paintPools,
  paintShafts,
  paintStrokes,
  scatter,
  spot,
  thingsSheet,
  type Context,
  type Pools,
} from "./forest-kit.ts";
import { FLOOR_SPEED, paintCone, paintSpruce } from "./forest-painter.ts";
import { FOREST_GRASS, NEEDLE_TONES, SORREL } from "./forest-shapes.ts";
import { butterflies, type Fliers } from "./fliers.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  FULL,
  glow,
  paintLump,
  softGround,
  stroke,
  traceBlade,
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
  blade,
  blob,
  fan,
  flowAt,
  hsl,
  leaf,
  lightAt,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintGrassTuft, paintMossCushion, paintWoodSorrel } from "./plant-brushes.ts";
import type { SceneArt } from "./scene-art.ts";
import { smoothPath, trailAlong, workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the form "edge" of the forest: the sunny edge where the forest begins. At the left, the last spruces
 * drop their needles on the floor. To the right lies short grass with moss in warm sun, with small white anemones and
 * blue liverworts, leaves of a birch, and the fallen trunk of a young birch with its white bark.
 * The green is warm (an olive green): the lawn of the garden is cool. Nothing is pink and nothing is golden.
 */

/** The short grass: from the shade to the sun. */
const GRASS: Tone[] = [
  { hue: 92, saturation: 32, lightness: 19 },
  { hue: 86, saturation: 34, lightness: 24 },
  { hue: 80, saturation: 36, lightness: 30 },
  { hue: 74, saturation: 36, lightness: 36 },
  { hue: 70, saturation: 36, lightness: 38 },
];
const MEADOW: Tone = { hue: 82, saturation: 32, lightness: 25 };
const MOSS: Tone[] = [
  { hue: 78, saturation: 36, lightness: 27 },
  { hue: 88, saturation: 34, lightness: 23 },
];
/** The bark of a birch: a dull white, darker than a flower, and its black marks. */
const BIRCH: Tone = { hue: 44, saturation: 9, lightness: 54 };
const BIRCH_MARK = hsl(24, 14, 12, 0.85);
/** The leaves of the birch: green and half dry. */
const BIRCH_LEAVES: Tone[] = [
  { hue: 72, saturation: 36, lightness: 32 },
  { hue: 88, saturation: 32, lightness: 29 },
  { hue: 34, saturation: 36, lightness: 32 },
];
const SHADE = hsl(90, 30, 4);
const FLIER_SEED = 9101;
const TRAIL_SEED = 9113;
const POOL_SEED = 9127;

/** The edge of the carpet of needles at the height `y`: to its left lie the needles of the spruces. */
function needlesTo(y: number): number {
  return (
    330 +
    waveAt(y, FORM_TILE, [
      { turns: 1, reach: 120, phase: 0.4 },
      { turns: 3, reach: 60, phase: 2 },
      { turns: 7, reach: 18, phase: 1.1 },
    ])
  );
}

/** The warm pools of sun on the grass. The floor and the things get the same ones. */
function sunPools(): Pools["pools"] {
  const random = cosmeticRandom(POOL_SEED);
  return Array.from({ length: 13 }, (_, index) => ({
    center: {
      x: between(random, 460, WIDTH - 60),
      y: ((index + between(random, 0.1, 0.9)) * FORM_TILE) / 13,
    },
    radius: between(random, 130, 300),
  }));
}

const sun = (alpha: number) => hsl(48, 46, 68, alpha);

/** The far layer: grass in the sun at the right, the brown carpet of needles at the left, and moss between them. */
function paintFloor(random: () => number): Painting {
  const sheet = floorSheet(
    random,
    MEADOW,
    [
      { tones: GRASS.slice(0, 3), count: 60, sizes: [90, 220], alpha: 0.4 },
      { tones: GRASS.slice(2), count: 26, sizes: [70, 170], alpha: 0.35 },
    ],
    (under) => {
      // The carpet of needles at the left, with a torn edge.
      for (let index = 0; index < 150; index++) {
        const y = random() * FORM_TILE;
        const at = { x: needlesTo(y) - 60 - random() ** 1.5 * 360, y };
        spot(
          under,
          random,
          at,
          between(random, 40, 100),
          hsl(26, 30, between(random, 15, 22), 0.5),
        );
      }
    },
  );
  // Moss in soft cushions, most of it where the needles end.
  for (let index = 0; index < 42; index++) {
    const y = random() * FORM_TILE;
    const at =
      index % 2 === 0
        ? { x: needlesTo(y) + between(random, -90, 160), y }
        : { x: between(random, 300, WIDTH), y };
    const size = between(random, 26, 80);
    const tone = pick(random, MOSS, MEADOW);
    spot(sheet, random, at, size, toneColor(tone, -2, 0.5));
    fill(sheet.context, toneColor(tone, 9, 0.6), () => {
      for (let dot = 0; dot < size * 1.5; dot++) {
        const place = away(at, random() * FULL, size * Math.sqrt(random()));
        traceOval(sheet.context, place, between(random, 1, 2), between(random, 0.9, 1.6), 0, 0);
      }
    });
  }
  // The short grass: strokes that a light wind combed.
  paintStrokes(sheet, GRASS, 0.75, 9000, () => {
    const center = anywhere(random);
    if (center.x < needlesTo(center.y) + between(random, -130, 60)) return null;
    const light = lightAt(center.x, center.y, FORM_TILE);
    return {
      center,
      length: between(random, 12, 26),
      width: between(random, 1.8, 3.4),
      angle: flowAt(center.x, center.y, FORM_TILE) + between(random, -0.8, 0.8),
      light: 0.55 * random() + 0.45 * light,
    };
  });
  // The needles, in all directions; some of them lie out in the grass.
  paintStrokes(sheet, NEEDLE_TONES, 0.9, 5200, () => {
    const y = random() * FORM_TILE;
    const x = needlesTo(y) + 170 - random() ** 0.7 * 640;
    if (x < -10) return null;
    return {
      center: { x, y },
      length: between(random, 12, 24),
      width: between(random, 1.4, 2.3),
      angle: random() * FULL,
      light: random(),
    };
  });
  paintPools(sheet, random, { color: sun, strength: 0.5, pools: sunPools(), mode: "overlay" });
  paintPools(sheet, random, { color: sun, strength: 0.14, pools: sunPools(), mode: "source-over" });
  return { canvas: softGround(sheet, 0.6, toneColor(MEADOW, 0)), tile: FORM_TILE };
}

/**
 * Paints the fallen trunk of a young birch in its own units, along x from its middle: white bark that is lit at its top
 * and dark at its bottom, with short black lines across it, black scars where branches were, and strips of bark that
 * peel off.
 */
function paintBirch(context: Context, random: () => number, length: number, radius: number): void {
  const half = length / 2;
  for (const [grow, alpha] of [
    [12, 0.18],
    [5, 0.3],
  ] as const) {
    stroke(context, hsl(90, 30, 3, alpha), radius * 2 + grow, () => {
      context.moveTo(-half + radius + 6, 9);
      context.lineTo(half - radius + 6, 9);
    });
  }
  const round = context.createLinearGradient(0, -radius, 0, radius);
  round.addColorStop(0, toneColor(BIRCH, -4));
  round.addColorStop(0.25, toneColor(BIRCH, 8));
  round.addColorStop(0.65, toneColor(BIRCH, -8));
  round.addColorStop(1, toneColor(BIRCH, -32));
  // The outline: the trunk gets thinner to its broken top end, which has splinters.
  const outline: Point[] = [
    { x: -half, y: -radius },
    { x: half * 0.4, y: -radius * 0.86 },
    { x: half - 10, y: -radius * 0.72 },
    ...Array.from({ length: 6 }, (_, index) => ({
      x: half + (index % 2 === 0 ? between(random, 4, 22) : between(random, -18, -6)),
      y: radius * (-0.6 + (index / 5) * 1.2),
    })),
    { x: half - 10, y: radius * 0.72 },
    { x: -half, y: radius },
  ];
  const body = () => {
    traceLine(context, outline, 0, true);
  };
  fill(context, round, body);
  context.save();
  context.beginPath();
  body();
  context.clip();
  // The short lines across the bark. The bark is round: the lines bend.
  for (const [count, width, reach] of [
    [length * 0.28, 1.1, 0.16],
    [length * 0.05, 2.4, 0.4],
  ] as const) {
    stroke(context, BIRCH_MARK, width, () => {
      for (let mark = 0; mark < count; mark++) {
        const x = between(random, -half, half);
        const y = between(random, -0.95, 0.95) * radius;
        const high = radius * reach * between(random, 0.5, 1.3);
        const bend = (y / radius) * 4;
        context.moveTo(x, y - high);
        context.quadraticCurveTo(x + bend, y, x, y + high);
      }
    });
  }
  // The scars of branches: a black eye with a roof over it.
  for (let scar = 0; scar < 6; scar++) {
    const at = {
      x: -half + ((scar + between(random, 0.2, 0.8)) * length) / 6,
      y: between(random, -0.55, 0.5) * radius,
    };
    const size = radius * between(random, 0.16, 0.28);
    fill(context, BIRCH_MARK, () => {
      traceBlob(context, blob(random, at, size, 0.35, 7, 1.5), 0);
    });
    stroke(context, BIRCH_MARK, 2, () => {
      context.moveTo(at.x - size * 1.6, at.y - size * 1.8);
      context.quadraticCurveTo(at.x + size * 1.8, at.y, at.x - size * 1.6, at.y + size * 1.8);
    });
  }
  // Strips of bark that peel off: the orange brown inside shows, and a lit edge.
  for (let strip = 0; strip < 5; strip++) {
    const x = between(random, -0.85, 0.75) * half;
    const y = between(random, -0.6, 0.2) * radius;
    const wide = between(random, 16, 34);
    const high = radius * between(random, 0.4, 0.8);
    const shape = blob(random, { x, y }, 1, 0.2, 8).map((point) => ({
      x: x + (point.x - x) * wide,
      y: y + (point.y - y) * high,
    }));
    fill(context, hsl(26, 34, 34), () => {
      traceBlob(context, shape, 0);
    });
    fill(context, toneColor(BIRCH, 12), () => {
      traceOval(context, { x: x + wide * 0.85, y }, wide * 0.22, high * 0.85, 0, 0);
    });
  }
  context.restore();
  // The other end is sawn: a pale face with rings.
  const end = { x: -half + 2, y: 0 };
  fill(context, hsl(32, 26, 46), () => {
    traceOval(context, end, radius * 0.2, radius * 0.97, 0, 0);
  });
  stroke(context, hsl(26, 26, 28, 0.7), 0.9, () => {
    for (let ring = 1; ring <= 4; ring++)
      traceOval(context, end, radius * 0.045 * ring, radius * 0.22 * ring, 0, 0);
  });
}

/** Paints a piece of birch bark that fell off: a curled strip, white outside, orange brown inside. */
function paintBarkPiece(context: Context, random: () => number): void {
  const wide = between(random, 18, 34);
  const high = between(random, 9, 15);
  const shape = blob(random, { x: 0, y: 0 }, 1, 0.16, 9).map(({ x, y }) => ({
    x: x * wide,
    y: y * high,
  }));
  fill(context, toneColor(BIRCH, -2), () => {
    traceBlob(context, shape, 0);
  });
  stroke(context, BIRCH_MARK, 1.2, () => {
    for (let mark = 0; mark < 9; mark++) {
      const x = between(random, -0.7, 0.7) * wide;
      const y = between(random, -0.6, 0.5) * high;
      context.moveTo(x, y - 2.4);
      context.lineTo(x, y + 2.4);
    }
  });
  // The long edge curls up: the inside shows.
  fill(context, hsl(26, 36, 36), () => {
    traceOval(context, { x: 0, y: high * 0.72 }, wide * 0.86, high * 0.3, 0, 0);
  });
  stroke(context, toneColor(BIRCH, 12, 0.8), 1.2, () => {
    context.moveTo(-wide * 0.8, high * 0.5);
    context.quadraticCurveTo(0, high * 0.42, wide * 0.8, high * 0.5);
  });
}

/** Paints a leaf of a birch: a triangle with a pointed tip and small teeth, on a thin stalk. */
function paintBirchLeaf(context: Context, random: () => number): void {
  const tone = pick(random, BIRCH_LEAVES, MEADOW);
  const length = between(random, 26, 38);
  const half = length * between(random, 0.36, 0.44);
  const steps = 9;
  const side = (sign: number) =>
    Array.from({ length: steps }, (_, step) => {
      const part = step / steps;
      const full = half * (part < 0.28 ? Math.sqrt(part / 0.28) : (1 - part) / 0.72) ** 0.9;
      return { x: part * length, y: sign * (full + (step % 2 === 0 ? 0 : 1.6)) };
    });
  const outline = [...side(1), { x: length, y: 0 }, ...side(-1).reverse()];
  context.translate(-length / 2, 0);
  stroke(context, toneColor(tone, -6), 1.3, () => {
    context.moveTo(-length * 0.35, 2);
    context.lineTo(0, 0);
  });
  fill(
    context,
    glow(context, { x: length * 0.25, y: -half * 0.4 }, 0, length, [
      toneColor(tone, 7),
      toneColor(tone, -1),
      toneColor(tone, -7),
    ]),
    () => {
      traceLine(context, outline, 0, true);
    },
  );
  stroke(context, toneColor(tone, 12, 0.5), 0.8, () => {
    context.moveTo(0, 0);
    context.lineTo(length * 0.95, 0);
    for (const part of [0.2, 0.4, 0.6]) {
      for (const sign of [-1, 1]) {
        context.moveTo(length * part, 0);
        context.lineTo(length * (part + 0.22), sign * half * (0.85 - part));
      }
    }
  });
}

/** How a small flower of the edge looks: its petals, their colors and its heart. */
type FlowerLook = { petals: [number, number]; wide: number; colors: string[]; heart: string };

/** A wood anemone: white stars with a green heart. The white is a little green and dull. */
const ANEMONE: FlowerLook = {
  petals: [6, 8],
  wide: 0.42,
  colors: [hsl(84, 16, 56), hsl(80, 10, 72), hsl(76, 10, 78)],
  heart: hsl(86, 36, 36),
};
/** A liverwort flower: a clear blue that does not go to violet. */
const LIVERWORT: FlowerLook = {
  petals: [6, 9],
  wide: 0.46,
  colors: [hsl(220, 30, 60), hsl(224, 44, 50), hsl(226, 46, 42)],
  heart: hsl(210, 16, 72),
};

/** Paints a group of flowers of one look on their leaves: `count` flowers of the radius `size` in a circle of `reach`. */
function paintFlowers(
  context: Context,
  random: () => number,
  look: FlowerLook,
  count: number,
  size: number,
  reach: number,
): void {
  const places: Point[] = [];
  for (let tries = 0; places.length < count && tries < count * 20; tries++) {
    const at = away({ x: 0, y: 0 }, random() * FULL, reach * Math.sqrt(random()));
    if (places.every((other) => Math.hypot(other.x - at.x, other.y - at.y) > size * 1.5))
      places.push(at);
  }
  // Their leaves: each three parts, deep green, under the flowers.
  for (const at of places) {
    for (const angle of fan(random, 3, 0.4)) {
      for (const turn of [-0.5, 0, 0.5]) {
        const shape = leaf(at, angle + turn, size * between(random, 1.3, 1.8), size * 0.55, 0);
        fill(context, hsl(98, 30, between(random, 20, 27)), () => {
          traceLeaf(context, shape, 0);
        });
      }
    }
  }
  for (const at of places) {
    const own = size * between(random, 0.75, 1.1);
    const petals = fan(random, Math.floor(between(random, ...look.petals)), 0.3).map((angle) =>
      blade(away(at, angle, own * 0.12), angle, own * 0.92, own * 0.12, own * look.wide, 0),
    );
    fill(context, hsl(90, 30, 5, 0.35), () => {
      traceOval(context, { x: at.x + 2, y: at.y + 3 }, own * 0.9, own * 0.85, 0, 0);
    });
    fill(context, glow(context, at, 0, own, look.colors), () => {
      for (const petal of petals) traceBlade(context, petal, 0);
    });
    fill(context, look.heart, () => {
      traceOval(context, at, own * 0.2, own * 0.2, 0, 0);
    });
    fill(context, hsl(60, 14, 74, 0.9), () => {
      for (const angle of fan(random, 8, 0.3))
        traceOval(context, away(at, angle, own * 0.3), 0.9, 0.9, 0, 0);
    });
  }
}

/** Paints a stone in the grass: gray, with a cushion of moss on its one side. */
function paintMossyStone(context: Context, random: () => number): void {
  const size = between(random, 18, 34);
  const shape = blob(random, { x: 0, y: 0 }, size, 0.14, 9, between(random, 0.7, 0.9));
  paintLump(context, shape, size, { hue: 60, saturation: 6, lightness: 36 }, 0.6);
  context.save();
  context.beginPath();
  traceBlob(context, shape, 0);
  context.clip();
  const tone = pick(random, MOSS, MEADOW);
  const side = away({ x: 0, y: 0 }, random() * FULL, size * 0.8);
  fill(context, toneColor(tone, -2), () => {
    traceBlob(context, blob(random, side, size * 0.75, 0.3, 9), 0);
  });
  fill(context, toneColor(tone, 10, 0.7), () => {
    for (let dot = 0; dot < size * 2; dot++) {
      const at = away(side, random() * FULL, size * 0.7 * Math.sqrt(random()));
      traceOval(context, at, 1.3, 1.1, 0, 0);
    }
  });
  context.restore();
}

/** The place of the fallen birch: in the right half, across the grass. */
const TRUNK = { center: { x: 1190, y: 2060 }, angle: -0.62, length: 720, radius: 34 };
/** A second, short piece of birch at the other end of the tile. */
const PIECE = { center: { x: 700, y: 640 }, angle: 0.9, length: 260, radius: 24 };

/** True if a thing of the size `reach` at `place` does not touch the two trunks. */
function offTrunks(place: Point, reach: number): boolean {
  return [TRUNK, PIECE].every(({ center, angle, length, radius }) => {
    const dx = place.x - center.x;
    const dy = place.y - center.y;
    const ahead = dx * Math.cos(angle) + dy * Math.sin(angle);
    const aside = -dx * Math.sin(angle) + dy * Math.cos(angle);
    return Math.abs(ahead) > length / 2 + reach + 12 || Math.abs(aside) > radius + reach + 8;
  });
}

/** True if a place is in the grass, at least `margin` from the carpet of needles. */
function inGrass(place: Point, margin: number): boolean {
  return place.x > needlesTo(place.y) + margin;
}

/** The middle layer: the birch, the flowers in their groups, birch leaves, stones with moss, and tufts of grass. */
function paintThings(random: () => number): Painting {
  const sheet = thingsSheet();
  const sunny = (inset: number) => (own: () => number) => anywhere(own, inset);
  const free = (reach: number, margin: number) => (place: Point) =>
    offTrunks(place, reach) && inGrass(place, margin);
  for (const { center, angle, length, radius } of [TRUNK, PIECE]) {
    drawTurned(sheet, random, center, angle, length * 0.6, (context, own) => {
      paintBirch(context, own, length, radius);
    });
  }
  scatter(sheet, random, {
    count: 30,
    apart: 120,
    where: sunny(30),
    free: free(40, 20),
    reach: 56,
    turned: true,
    paint: (context, own) => {
      paintGrassTuft(context, own, { ...FOREST_GRASS, hue: 76, saturation: 34 }, 0.9);
    },
  });
  scatter(sheet, random, {
    count: 15,
    apart: 150,
    where: sunny(40),
    free: (place) => offTrunks(place, 40) && !inGrass(place, 180),
    reach: 56,
    turned: true,
    paint: (context, own) => {
      paintMossCushion(context, own, between(own, 18, 36), 0.4, MOSS);
    },
  });
  scatter(sheet, random, {
    count: 11,
    apart: 230,
    where: sunny(60),
    free: free(40, 30),
    reach: 60,
    turned: false,
    paint: paintMossyStone,
  });
  scatter(sheet, random, {
    count: 12,
    apart: 220,
    where: sunny(60),
    free: free(50, -20),
    reach: 64,
    turned: true,
    paint: (context, own) => {
      paintWoodSorrel(context, own, { ...SORREL, hue: 92 }, 0.7);
    },
  });
  scatter(sheet, random, {
    count: 11,
    apart: 260,
    where: sunny(70),
    free: free(60, 30),
    reach: 90,
    turned: false,
    paint: (context, own) => {
      paintFlowers(context, own, ANEMONE, 4 + Math.floor(own() * 6), 14, 62);
    },
  });
  scatter(sheet, random, {
    count: 8,
    apart: 300,
    where: sunny(70),
    free: free(50, 0),
    reach: 70,
    turned: false,
    paint: (context, own) => {
      paintFlowers(context, own, LIVERWORT, 4 + Math.floor(own() * 5), 9, 40);
    },
  });
  // Cones lie only under the spruces, at the left.
  scatter(sheet, random, {
    count: 9,
    apart: 160,
    where: (own) => ({ x: between(own, 40, 420), y: own() * FORM_TILE }),
    free: (place) => !inGrass(place, -20),
    reach: 34,
    turned: true,
    paint: paintCone,
  });
  scatter(sheet, random, {
    count: 46,
    apart: 60,
    where: sunny(20),
    free: free(16, -80),
    reach: 30,
    turned: true,
    paint: paintBirchLeaf,
  });
  scatter(sheet, random, {
    count: 11,
    apart: 170,
    where: sunny(60),
    free: free(26, 0),
    reach: 40,
    turned: true,
    paint: paintBarkPiece,
  });
  // Some dry beech leaves of the last year.
  for (let index = 0; index < 14; index++) {
    const at = anywhere(random, 40);
    if (!offTrunks(at, 30)) continue;
    const tone = {
      hue: between(random, 18, 28),
      saturation: 34,
      lightness: between(random, 25, 32),
    };
    paintFallenLeaf(sheet, longOnGround(random, at, between(random, 34, 50)), tone, 0.8);
  }
  paintPools(sheet, random, { color: sun, strength: 0.16, pools: sunPools(), mode: "source-atop" });
  castShade(sheet, SHADE, { x: 4, y: 6 }, 0.55);
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** A twig of a young beech that reaches in: thin dark wood with fresh leaves in two rows, the sun behind them. */
function growBeech(
  sheet: Sheet,
  random: () => number,
  start: Point,
  angle: number,
  length: number,
): void {
  const { context, tile } = sheet;
  const line = smoothPath(winding(random, start, angle, length, 4, 0.25), 5);
  const leaves = line.slice(5).map((point, index) => ({
    shape: leaf(
      point,
      angle + (index % 2 === 0 ? 1 : -1) * between(random, 0.5, 1),
      between(random, 74, 108),
      between(random, 40, 54),
      between(random, -6, 6),
    ),
    light: between(random, 13, 21),
  }));
  for (const shift of wrapShifts(start.y, length + 120, tile)) {
    stroke(context, hsl(30, 22, 10), 6, () => {
      traceLine(context, line, shift);
    });
    for (const { shape, light } of leaves) {
      fill(context, hsl(84, 40, light), () => {
        traceLeaf(context, shape, shift);
      });
      stroke(context, hsl(76, 38, light + 11, 0.7), 2, () => {
        context.moveTo(shape.base.x, shape.base.y + shift);
        context.lineTo(shape.tip.x, shape.tip.y + shift);
      });
    }
  }
}

/** The near layer: branches of spruces at the left, over the needles, and fresh twigs of a beech at the right. */
function paintNear(random: () => number): Painting {
  return paintEdgeTwigs(random, {
    tile: 2800,
    count: 8,
    lengths: [220, 330],
    grow: (sheet, own, start, angle, length) => {
      if (start.x < WIDTH / 2) paintSpruce(sheet, own, start, angle);
      else growBeech(sheet, own, start, angle, length);
    },
    shade: SHADE,
  });
}

/** Two pairs of speckled woods that chase each other in the sun, and a cabbage white over the grass. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(FLIER_SEED);
  return {
    speed: FLOOR_SPEED,
    tile: FORM_TILE,
    light: { kind: "sun" },
    lift: 0.12,
    fliers: [
      ...butterflies(random, "speckled-wood", [
        { center: { x: 420, y: 2500 }, reach: 200, pair: true },
        { center: { x: WIDTH - 320, y: 900 }, reach: 220, pair: false },
      ]),
      ...butterflies(random, "cabbage-white", [
        { center: { x: WIDTH - 340, y: 2750 }, reach: 240, pair: false },
        { center: { x: WIDTH - 500, y: 1500 }, reach: 260, pair: true },
      ]),
    ],
  };
}

/** One trail of wood ants along the edge of the needles: they come out of the forest and go into the grass. */
function workersOf(): Workers {
  const points = Array.from({ length: 8 }, (_, index) => {
    const y = 2980 - index * 250;
    return { x: needlesTo(y) + 30 + index * 26, y };
  });
  const trail = trailAlong(smoothPath(points, 18), {
    gap: 7,
    ends: "holes",
    speed: 17,
    opacity: 1,
    spacing: { least: 14, most: 34 },
    carriers: 0.4,
    load: "grain",
    carried: "back",
    walker: "ant",
    gait: null,
  });
  return workersOn(FORM_TILE, [trail], TRAIL_SEED);
}

/** The lights of the edge: the full warm sun. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fff6e2", strength: 2.2, from: [-0.6, 0.8, 1] }],
  around: { color: "#f6f4e8", strength: 0.95 },
};

/** The form "edge": the sunny edge of the forest. */
export const EDGE_ART: SceneArt = {
  ground: { paint: paintFloor, speed: FLOOR_SPEED },
  plants: { paint: paintThings, speed: FLOOR_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: paintNear,
  blur: (random) => paintShafts(random, { count: 5, hue: 52, saturation: 56, strength: 0.085 }),
  haze: new Color(0.065, 0.078, 0.026),
  lights: LIGHTS,
  dust: 0.25,
};
