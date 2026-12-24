import { Color } from "three";
import { smoothBetween, wallDepth, wallInset, type Walls } from "./cave-form-shapes.ts";
import {
  CAVE_FORM_SPEED,
  groundNoise,
  groundThings,
  layPools,
  ORIGIN,
  paintBoulder,
  paintNearRock,
  reliefSheet,
  shade,
  type Pool,
  type Random,
} from "./cave-form-kit.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FORM_TILE, scatter, thingsSheet, type Context } from "./forest-kit.ts";
import { paintAir } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  FULL,
  paintLump,
  softGround,
  stroke,
  traceBlob,
  traceOval,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { paintGravel } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { BEETLE_LOOK, loneWalkers, workersOn } from "./workers.ts";

/**
 * The painter of the form "roost" of the cave: the hall where the bats sleep. The ground is old guano in soft brown heaps
 * with pale crumbs, and beetles live in it. A shaft in the roof lets the moonlight in: it lies on the ground as a pale
 * silver pool. Bats hang at the rock near the camera, wrapped in their wings, and the shades of others pass over the
 * ground. The middle stays calm: here the count fights.
 */

const TILE = FORM_TILE;
const WALLS: Walls = {
  inset: 120,
  left: [
    { turns: 2, reach: 42, phase: 1.2 },
    { turns: 5, reach: 22, phase: 3.4 },
  ],
  right: [
    { turns: 2, reach: 42, phase: 4.6 },
    { turns: 6, reach: 20, phase: 0.6 },
  ],
};

const GUANO: Tone[] = [
  { hue: 270, saturation: 12, lightness: 6 },
  { hue: 300, saturation: 6, lightness: 15 },
  { hue: 20, saturation: 10, lightness: 25 },
  { hue: 34, saturation: 12, lightness: 38 },
];
const ROCK: Tone[] = [
  { hue: 230, saturation: 18, lightness: 6 },
  { hue: 226, saturation: 12, lightness: 17 },
  { hue: 220, saturation: 10, lightness: 30 },
];
const CRUMBS: Tone[] = [
  { hue: 24, saturation: 12, lightness: 19 },
  { hue: 36, saturation: 12, lightness: 32 },
  { hue: 280, saturation: 5, lightness: 23 },
];
const STONE: Tone = { hue: 226, saturation: 9, lightness: 26 };
const MOON: Tone = { hue: 190, saturation: 16, lightness: 76 };
const CAP: Tone = { hue: 34, saturation: 12, lightness: 42 };
const BONE: Tone = { hue: 50, saturation: 10, lightness: 50 };
const FUR: Tone = { hue: 280, saturation: 8, lightness: 11 };

/** The pools of the moonlight: a large one under each shaft, with a smaller, brighter heart. */
const MOONS: Pool[] = [
  { at: { x: 700, y: 760 }, radius: 480, tone: MOON, strength: 0.24, squash: 0.72, angle: 0.6 },
  { at: { x: 730, y: 790 }, radius: 250, tone: MOON, strength: 0.15, squash: 0.74, angle: 0.6 },
  { at: { x: 1010, y: 2330 }, radius: 520, tone: MOON, strength: 0.24, squash: 0.7, angle: 0.65 },
  { at: { x: 1040, y: 2360 }, radius: 280, tone: MOON, strength: 0.15, squash: 0.72, angle: 0.65 },
];

/** The heaps of guano under the places where most bats hang. */
type Heap = { at: Point; radius: number; high: number };
const HEAPS: Heap[] = [
  { at: { x: 330, y: 380 }, radius: 230, high: 90 },
  { at: { x: 1260, y: 180 }, radius: 210, high: 80 },
  { at: { x: 1290, y: 1010 }, radius: 250, high: 100 },
  { at: { x: 320, y: 1450 }, radius: 260, high: 100 },
  { at: { x: 1190, y: 1720 }, radius: 190, high: 66 },
  { at: { x: 380, y: 2190 }, radius: 210, high: 80 },
  { at: { x: 1310, y: 2760 }, radius: 240, high: 92 },
  { at: { x: 420, y: 2920 }, radius: 220, high: 84 },
];

/** The height of the heaps at a place. No heap goes over the seam of the tile. */
export function heapHeight(x: number, y: number): number {
  let height = 0;
  for (const { at, radius, high } of HEAPS) {
    const down = (y - at.y) / radius;
    // Most rows of the relief do not touch the heap.
    if (down > 1 || down < -1) continue;
    const across = (x - at.x) / radius;
    const far = across * across + down * down;
    if (far < 1) height += high * (1 - far) ** 2;
  }
  return height;
}

/** The far layer: the guano in its heaps, the rock at the sides, and the moonlight. */
function paintFloor(random: Random): Painting {
  const depth = wallDepth(WALLS, TILE);
  const { wide, rough, fine } = groundNoise(random);
  const rock = (x: number, y: number) =>
    smoothBetween(-30, 60, depth(x, y) + 80 * (rough(x, y) - 0.5) - 0.6 * heapHeight(x, y));
  const sheet = reliefSheet({
    height: (x, y) => {
      const stone = rock(x, y);
      return (
        stone * (90 + 90 * rough(x, y)) +
        1.5 * heapHeight(x, y) +
        44 * wide(x, y) +
        (13 - 5 * stone) * fine(x, y)
      );
    },
    material: rock,
    ramps: [GUANO, ROCK],
    flat: 0.42,
    steep: 1.2,
    light: (x, y) => 0.3 * (rough(x, y) - 0.5) - 0.18 * smoothBetween(0, 160, depth(x, y)),
  });
  // Crumbs: most of them lie on the heaps.
  paintGravel(sheet, random, {
    count: 5200,
    sizes: [1.6, 5],
    tones: CRUMBS,
    where: (own) => {
      const heap = HEAPS[Math.floor(own() * HEAPS.length * 1.7)];
      if (heap === undefined) return { x: own() * WIDTH, y: own() * TILE };
      const at = away(heap.at, own() * FULL, heap.radius * 0.95 * own() ** 0.6);
      return { x: at.x, y: Math.min(Math.max(at.y, 0), TILE - 1) };
    },
    shade: shade(0.36),
  });
  layPools(sheet, MOONS, "soft-light");
  layPools(sheet, MOONS, "source-over");
  return { canvas: softGround(sheet, 0.55, hsl(290, 8, 14)), tile: TILE };
}

/** Paints small mushrooms that grow on the guano, around (0, 0): thin pale caps with a dark heart. */
function paintCaps(context: Context, random: Random): void {
  const count = 4 + Math.floor(random() * 5);
  for (let index = 0; index < count; index++) {
    const at = away(ORIGIN, random() * FULL, 34 * Math.sqrt(random()));
    const size = between(random, 5, 12);
    context.save();
    context.translate(at.x, at.y);
    paintLump(context, blob(random, ORIGIN, size, 0.05, 11, 0.95), size, CAP, 0.3);
    stroke(context, toneColor(CAP, -15, 0.35), 0.8, () => {
      for (let rib = 0; rib < 11; rib++) {
        const turn = (rib / 11) * FULL;
        const from = away(ORIGIN, turn, size * 0.42);
        const to = away(ORIGIN, turn, size * 0.92);
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
      }
    });
    fill(context, toneColor(CAP, -14, 0.7), () => {
      traceOval(context, { x: -size * 0.06, y: -size * 0.08 }, size * 0.26, size * 0.24, 0, 0);
    });
    context.restore();
  }
}

/** Paints the bones of a bat's wing around (0, 0): a thin arm and long fingers that open as a fan. */
function paintWingBones(context: Context, random: Random): void {
  const arm = away(ORIGIN, Math.PI, 34);
  const lines: Point[][] = [[arm, ORIGIN]];
  for (let finger = 0; finger < 4; finger++) {
    const turn = -0.7 + finger * between(random, 0.42, 0.52);
    const knuckle = away(ORIGIN, turn, 26);
    lines.push([ORIGIN, knuckle, away(knuckle, turn + 0.28, between(random, 26, 38))]);
  }
  for (const [color, width, by] of [
    [shade(0.45), 3.4, 2.4],
    [toneColor(BONE, -10), 3, 0],
    [toneColor(BONE, 8, 0.8), 1.2, -0.7],
  ] as const) {
    stroke(context, color, width, () => {
      for (const line of lines) {
        line.forEach(({ x, y }, index) => {
          if (index === 0) context.moveTo(x + by, y + by);
          else context.lineTo(x + by, y + by);
        });
      }
    });
  }
  for (const line of lines) {
    fill(context, toneColor(BONE, 0), () => {
      for (const { x, y } of line) traceOval(context, { x, y }, 2.4, 2.4, 0, 0);
    });
  }
}

/** The middle layer: stones half in the guano, mushrooms on the heaps, and thin bones. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  scatter(sheet, random, {
    count: 48,
    apart: 74,
    where: (own) => {
      const y = own() * TILE;
      const right = own() < 0.5;
      const far = wallInset(WALLS, y, TILE, right) + between(own, -50, 240) * own();
      return { x: right ? WIDTH - far : far, y };
    },
    reach: 80,
    turned: false,
    paint: (context, own) => {
      paintBoulder(context, own, between(own, 14, 50), STONE);
    },
  });
  scatter(sheet, random, {
    count: 30,
    apart: 90,
    where: (own) => {
      const heap = HEAPS[Math.floor(own() * HEAPS.length)] ?? {
        at: { x: 300, y: 300 },
        radius: 200,
      };
      return away(heap.at, own() * FULL, heap.radius * 0.85 * Math.sqrt(own()));
    },
    reach: 60,
    turned: false,
    paint: paintCaps,
  });
  scatter(sheet, random, {
    count: 13,
    apart: 200,
    where: (own) => ({ x: between(own, 260, WIDTH - 260), y: own() * TILE }),
    reach: 74,
    turned: true,
    paint: paintWingBones,
  });
  layPools(
    sheet,
    MOONS.map((pool) => ({ ...pool, strength: pool.strength * 0.6 })),
    "source-atop",
  );
  return groundThings(sheet, 8, 0.55);
}

/**
 * Paints a bat that hangs at the rock near the camera, around (0, 0), from above: its feet hold the rock, its body hangs
 * down in its wings, which it folds around itself as a cape. The head is far below: only the tips of the ears show.
 */
function paintSleeper(context: Context, random: Random, size: number): void {
  fill(context, toneColor(FUR, -5), () => {
    for (const side of [-1, 1]) {
      context.moveTo(side * size * 0.1, size * 0.72);
      context.lineTo(side * size * 0.34, size * 1.1);
      context.lineTo(side * size * 0.46, size * 0.66);
    }
  });
  const shape = blob(random, ORIGIN, size, 0.05, 12, 1.0).map(({ x, y }) => ({
    x: x * 0.66,
    y: y * 0.9,
  }));
  paintLump(context, shape, size, FUR, 0.4);
  // The two wings meet in the middle, with the long fingers as folds.
  for (const side of [-1, 1]) {
    stroke(context, toneColor(FUR, 12, 0.45), size * 0.05, () => {
      for (const out of [0.16, 0.34, 0.5]) {
        context.moveTo(side * size * 0.12, -size * 0.8);
        context.quadraticCurveTo(
          side * size * out * 1.6,
          -size * 0.1,
          side * size * out * 0.7,
          size * 0.72,
        );
      }
    });
  }
  stroke(context, toneColor(FUR, -8, 0.9), size * 0.07, () => {
    context.moveTo(0, -size * 0.7);
    context.quadraticCurveTo(size * 0.1, 0, 0, size * 0.8);
  });
  fill(context, toneColor(FUR, 9), () => {
    for (const side of [-1, 1])
      traceOval(
        context,
        { x: side * size * 0.16, y: -size * 0.86 },
        size * 0.09,
        size * 0.13,
        0,
        0,
      );
  });
}

/** The near layer: the dark rock with the sleeping bats in groups. */
function paintNear(random: Random): Painting {
  return paintNearRock(random, {
    tile: 3500,
    tone: { hue: 240, saturation: 12, lightness: 11 },
    inset: 58,
    bend: 34,
    lumps: [26, 54],
    light: 0.3,
    soft: 1.1,
    more: (sheet, own, edge) => {
      for (let group = 0; group < 9; group++) {
        const right = group % 2 === 1;
        const y = ((group + between(own, 0.2, 0.8)) / 9) * sheet.tile;
        for (let index = 0; index < 5; index++) {
          const place = { y: (y + (index - 2) * 54 + sheet.tile) % sheet.tile };
          const at = edge(place.y, right);
          const out = (right ? 1 : -1) * between(own, -18, 26);
          drawTurned(
            sheet,
            own,
            { x: at.x + out, y: place.y },
            (right ? 1 : -1) * between(own, 1.1, 1.8),
            60,
            (context, inner) => {
              paintSleeper(context, inner, between(inner, 30, 40));
            },
          );
        }
      }
    },
  });
}

/** The shade of a bat in flight on the ground, in a picture from -0.5 to 0.5, its head at the right. */
export function paintBatShade(context: Context): void {
  // Soft at its edge: the bat flies high over the ground.
  for (const grow of [1, 0.94, 0.88, 0.82]) {
    const color = hsl(250, 30, 2, 0.3);
    // One path for each wing: two paths that turn against each other would leave a gap where they meet.
    for (const side of [-1, 1]) {
      fill(context, color, () => {
        const go = (overX: number, overY: number, x: number, y: number) => {
          context.quadraticCurveTo(overX * grow, side * overY * grow, x * grow, side * y * grow);
        };
        context.moveTo(0.1 * grow, 0);
        // The front edge goes out to the wrist, then back to the tip.
        go(0.11, 0.1, 0.17, 0.22);
        go(0.15, 0.38, 0, 0.48);
        // The back edge hangs in bows between the long fingers.
        go(0.03, 0.38, -0.09, 0.33);
        go(0.01, 0.25, -0.12, 0.17);
        go(-0.04, 0.1, -0.12, 0);
        context.closePath();
      });
    }
    fill(context, color, () => {
      traceOval(context, { x: 0.02, y: 0 }, 0.17 * grow, 0.06 * grow, 0, 0);
    });
    // The ears.
    for (const side of [-1, 1]) {
      fill(context, color, () => {
        traceOval(context, { x: 0.19, y: side * 0.035 }, 0.045, 0.018, side * 0.3, 0);
      });
    }
  }
}

/** Moonlight: silver and cool, from the top left, and a violet shade. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#e6eef6", strength: 1.95, from: [-0.55, 0.8, 1] }],
  around: { color: "#d2d2e6", strength: 0.92 },
};

/** The form "roost": the hall of the bats in the moonlight. */
export const ROOST_ART: SceneArt = {
  ground: { paint: paintFloor, speed: CAVE_FORM_SPEED },
  plants: { paint: paintThings, speed: CAVE_FORM_SPEED },
  workers: () => {
    const random = cosmeticRandom(8701);
    const ground = { tile: TILE, count: 34, left: 220, right: WIDTH - 220, keepFree: [] };
    return workersOn(TILE, loneWalkers(random, ground, BEETLE_LOOK), 8702);
  },
  fliers: null,
  near: paintNear,
  blur: (random) =>
    paintAir(random, {
      shafts: { count: 3, hue: 196, saturation: 18, lightness: 80, strength: 0.07 },
      clouds: {
        count: 6,
        color: { hue: 240, saturation: 12, lightness: 56 },
        strength: 0.05,
        edge: 320,
      },
      more: (sheet, own) => {
        fill(sheet.context, hsl(250, 20, 4, 0.55), () => {
          for (let index = 0; index < 7; index++) {
            const right = index % 2 === 1;
            const at = {
              x: right ? WIDTH + 14 : -14,
              y: ((index + between(own, 0.2, 0.8)) / 7) * sheet.tile,
            };
            traceBlob(sheet.context, blob(own, at, 96, 0.12, 9, 1.2), 0);
          }
        });
      },
    }),
  haze: new Color(0.016, 0.014, 0.024),
  lights: LIGHTS,
  dust: 0.16,
  water: {
    fish: {
      ...{ paint: paintBatShade, length: 210, slim: 1, schools: 3, each: 3 },
      ...{ speed: 190, opacity: 0.7, wings: true },
    },
  },
};
