import { Color } from "three";
import {
  anchorsAround,
  smoothBetween,
  wallDepth,
  wallInset,
  type Walls,
} from "./cave-form-shapes.ts";
import {
  CAVE_FORM_SPEED,
  groundNoise,
  groundThings,
  layPools,
  ORIGIN,
  paintFunnel,
  paintNearRock,
  paintSilk,
  paintSilkRope,
  putCocoon,
  reliefSheet,
  shade,
  type Pool,
  type Prey,
  type Random,
} from "./cave-form-kit.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FORM_TILE, onTile, scatter, thingsSheet, type Context } from "./forest-kit.ts";
import { paintAir } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  FULL,
  glow,
  softGround,
  stroke,
  traceLine,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import {
  away,
  between,
  hsl,
  pick,
  tileDistance,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintGravel } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { loneSpiders, workersOn } from "./workers.ts";

/**
 * The painter of the form "larder" of the cave: the store of the giant spider. The ground is a thick brown carpet of silk
 * and dust. Large cocoons lie in rows at the sides, and what is in them still shows: a leg, a wing. Ropes as thick as an ant
 * run from wall to wall. Empty wing cases of beetles lie in heaps. A dim warm light comes from nowhere: it is the most
 * uneasy place of the way.
 */

const TILE = FORM_TILE;
const WALLS: Walls = {
  inset: 120,
  left: [
    { turns: 2, reach: 36, phase: 2.7 },
    { turns: 6, reach: 18, phase: 0.1 },
  ],
  right: [
    { turns: 2, reach: 36, phase: 5.9 },
    { turns: 5, reach: 20, phase: 1.5 },
  ],
};

const CARPET: Tone[] = [
  { hue: 12, saturation: 28, lightness: 6 },
  { hue: 20, saturation: 20, lightness: 16 },
  { hue: 26, saturation: 16, lightness: 27 },
  { hue: 30, saturation: 16, lightness: 40 },
];
const BARE: Tone[] = [
  { hue: 10, saturation: 26, lightness: 4 },
  { hue: 14, saturation: 20, lightness: 11 },
  { hue: 20, saturation: 16, lightness: 22 },
];
/** The silk of the larder: old, brown and dull. */
const OLD_SILK: Tone = { hue: 28, saturation: 11, lightness: 50 };
const COCOONS: Tone[] = [
  { hue: 30, saturation: 12, lightness: 44 },
  { hue: 24, saturation: 14, lightness: 37 },
  { hue: 34, saturation: 9, lightness: 41 },
];
const CASES: Tone[] = [
  { hue: 150, saturation: 12, lightness: 13 },
  { hue: 14, saturation: 26, lightness: 16 },
  { hue: 214, saturation: 8, lightness: 13 },
  { hue: 26, saturation: 24, lightness: 15 },
];
const EMBER: Tone = { hue: 24, saturation: 46, lightness: 52 };
const PREYS: Prey[] = ["legs", "wings", "hidden", "legs", "scales", "wings", "hidden"];

const POOLS: Pool[] = [
  { at: { x: 420, y: 480 }, radius: 520, tone: EMBER, strength: 0.17 },
  { at: { x: 1220, y: 1240 }, radius: 560, tone: EMBER, strength: 0.18 },
  { at: { x: 460, y: 2060 }, radius: 520, tone: EMBER, strength: 0.17 },
  { at: { x: 1160, y: 2740 }, radius: 440, tone: EMBER, strength: 0.18 },
];

/** The far layer: the carpet of silk in long folds, with holes where the dark ground shows. */
function paintFloor(random: Random): Painting {
  const depth = wallDepth(WALLS, TILE);
  const { wide, rough, fine } = groundNoise(random);
  const turn = FULL / TILE;
  const hole = (x: number, y: number) => 0.8 * smoothBetween(0.58, 0.72, wide(x + 300, y));
  const sheet = reliefSheet({
    height: (x, y) => {
      // The folds of the carpet run from wall to wall, and they bend around each other.
      const fold =
        Math.sin(16 * turn * y + 0.006 * x + 15 * wide(x, y)) +
        0.4 * Math.sin(43 * turn * y - 0.01 * x + 16 * wide(x + 700, y));
      const open = hole(x, y);
      return (
        110 * smoothBetween(-60, 70, depth(x, y) + 60 * (rough(x, y) - 0.5)) +
        (1 - open) * (5.5 * fold + 8) +
        50 * wide(x, y) +
        (2 + 7 * open) * fine(x, y)
      );
    },
    material: hole,
    ramps: [CARPET, BARE],
    flat: 0.42,
    steep: 1.35,
    light: (x, y) => 0.26 * (wide(x + 900, y) - 0.5) - 0.22 * smoothBetween(-10, 150, depth(x, y)),
  });
  // Threads in the carpet: long, thin, in all directions.
  const { context } = sheet;
  for (const [alpha, width] of [
    [0.1, 1],
    [0.17, 0.8],
  ] as const) {
    stroke(context, toneColor(OLD_SILK, 0, alpha), width, () => {
      for (let thread = 0; thread < 420; thread++) {
        const from = { x: random() * WIDTH, y: between(random, 0.05, 0.95) * TILE };
        const heading = between(random, -0.7, 0.7) + (random() < 0.3 ? Math.PI / 2 : 0);
        const to = away(from, heading, between(random, 60, 150));
        context.moveTo(from.x, from.y);
        context.quadraticCurveTo(
          (from.x + to.x) / 2 + between(random, -14, 14),
          (from.y + to.y) / 2 + between(random, -14, 14),
          to.x,
          to.y,
        );
      }
    });
  }
  paintGravel(sheet, random, {
    count: 900,
    sizes: [1.6, 5],
    tones: [
      { hue: 20, saturation: 16, lightness: 20 },
      { hue: 30, saturation: 14, lightness: 31 },
    ],
    where: (own) => ({ x: own() * WIDTH, y: own() * TILE }),
    shade: shade(0.34),
  });
  layPools(sheet, POOLS, "screen");
  return { canvas: softGround(sheet, 0.6, hsl(22, 20, 14)), tile: TILE };
}

/** Paints a heap of empty wing cases around (0, 0): long domed halves with a dull shine and a straight seam. */
function paintCases(context: Context, random: Random, size: number): void {
  const count = 5 + Math.floor(random() * 5);
  for (let index = 0; index < count; index++) {
    const at = away(ORIGIN, random() * FULL, size * 0.9 * Math.sqrt(random()));
    const angle = random() * FULL;
    const long = size * between(random, 0.4, 0.62);
    const wide = long * 0.44;
    const tone = pick(random, CASES, OLD_SILK);
    context.save();
    context.translate(at.x, at.y);
    context.rotate(angle);
    const half = (dx: number, dy: number) => () => {
      context.moveTo(-long + dx, dy);
      context.bezierCurveTo(
        -long * 0.9 + dx,
        -wide * 1.5 + dy,
        long * 0.6 + dx,
        -wide * 1.4 + dy,
        long + dx,
        dy,
      );
      context.closePath();
    };
    const lx = Math.cos(-angle) * -0.6 - Math.sin(-angle) * -0.8;
    const ly = Math.sin(-angle) * -0.6 + Math.cos(-angle) * -0.8;
    fill(context, shade(0.4), half(-lx * 5, -ly * 5));
    fill(
      context,
      glow(context, { x: lx * long * 0.4, y: -wide * 0.55 + ly * wide * 0.5 }, 0, long * 1.3, [
        toneColor(tone, 14),
        toneColor(tone, 4),
        toneColor(tone, -8),
      ]),
      half(0, 0),
    );
    stroke(context, toneColor(tone, -10, 0.6), 1, () => {
      for (const line of [0.35, 0.65, 0.95]) {
        context.moveTo(-long * 0.8, -wide * line * 0.5);
        context.quadraticCurveTo(0, -wide * line * 1.05, long * 0.8, -wide * line * 0.35);
      }
    });
    context.restore();
  }
}

/** The places of the large cocoons: in two loose rows at the sides. */
function cocoonPlaces(random: Random): { at: Point; size: number }[] {
  const places: { at: Point; size: number }[] = [];
  for (let tries = 0; tries < 900 && places.length < 46; tries++) {
    const y = random() * TILE;
    const right = random() < 0.5;
    const large = places.length < 26;
    const far =
      wallInset(WALLS, y, TILE, right) +
      (large ? between(random, -30, 190) : between(random, 120, 430));
    const at = { x: right ? WIDTH - far : far, y };
    const size = large ? between(random, 130, 230) : between(random, 46, 96);
    if (places.some((one) => tileDistance(one.at, at, TILE) < (one.size + size) * 0.36)) continue;
    places.push({ at, size });
  }
  return places;
}

/** The middle layer: sheets of silk, the wing cases, the cocoons, and the ropes over them. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { context } = sheet;
  for (let index = 0; index < 14; index++) {
    const right = index % 2 === 1;
    const inset = between(random, 90, 280);
    const at = { x: right ? WIDTH - inset : inset, y: ((index + random()) / 14) * TILE };
    const corners = anchorsAround(
      random,
      at,
      { x: between(random, 150, 250), y: between(random, 110, 180) },
      10,
    );
    const seed = Math.floor(random() * 1e6);
    onTile(sheet, corners, 80, () => {
      paintSilk(context, cosmeticRandom(seed), corners, {
        ...{ tone: OLD_SILK, strength: 0.3, threads: 60, sag: 0.09 },
      });
    });
  }
  for (let index = 0; index < 4; index++) {
    const right = index % 2 === 0;
    const y = ((index + between(random, 0.3, 0.7)) / 4) * TILE;
    const far = wallInset(WALLS, y, TILE, right) + 30;
    const size = between(random, 170, 220);
    drawTurned(sheet, random, { x: right ? WIDTH - far : far, y }, 0, size * 1.3, (inner, own) => {
      paintFunnel(inner, own, size, right ? Math.PI : 0, { tone: OLD_SILK, strength: 0.6 });
    });
  }
  scatter(sheet, random, {
    count: 22,
    apart: 130,
    where: (own) => ({
      x: own() < 0.5 ? between(own, 170, 560) : WIDTH - between(own, 170, 560),
      y: own() * TILE,
    }),
    reach: 90,
    turned: false,
    paint: (inner, own) => {
      paintCases(inner, own, between(own, 30, 52));
    },
  });
  cocoonPlaces(random)
    .toSorted((one, two) => one.size - two.size)
    .forEach(({ at, size }, index) => {
      putCocoon(sheet, random, at, size, {
        tone: COCOONS[index % COCOONS.length] ?? OLD_SILK,
        prey: PREYS[index % PREYS.length] ?? "hidden",
        // Most lie as they were pulled in: from the side to the middle.
        angle: (at.x < WIDTH / 2 ? 0 : Math.PI) + between(random, -0.9, 0.9),
      });
    });
  // The ropes: from wall to wall, some of them only to the ground.
  for (let index = 0; index < 11; index++) {
    const y = ((index + between(random, 0.2, 0.8)) / 11) * TILE;
    const right = index % 2 === 1;
    const whole = index % 4 === 0;
    const start = { x: right ? WIDTH + 20 : -20, y };
    const heading = (right ? Math.PI : 0) + between(random, -0.5, 0.5);
    const long = whole ? WIDTH + 80 : between(random, 330, 560);
    const end = away(start, whole ? heading * (right ? 1 : 0.5) : heading, long);
    const middle = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 + between(random, 20, 60) };
    const points = [start, middle, end];
    const wide = whole ? between(random, 5, 7) : between(random, 8, 15);
    const seed = Math.floor(random() * 1e6);
    onTile(sheet, points, 60, () => {
      paintSilkRope(context, cosmeticRandom(seed), points, wide, OLD_SILK, whole ? 0.5 : 0.85);
      if (whole) return;
      // A rope that ends on the ground: its threads spread there.
      const own = cosmeticRandom(seed + 1);
      stroke(context, toneColor(OLD_SILK, 0, 0.5), 1.3, () => {
        for (let thread = 0; thread < 13; thread++) {
          const to = away(end, heading + between(own, -0.9, 0.9), between(own, 24, 62));
          traceLine(context, [end, to], 0);
        }
      });
    });
  }
  layPools(
    sheet,
    POOLS.map((pool) => ({ ...pool, strength: 0.1 })),
    "source-atop",
  );
  return groundThings(sheet, 12, 0.6);
}

/** The near layer: dark rock with ropes and small cocoons that hang at it, out of focus. */
function paintNear(random: Random): Painting {
  return paintNearRock(random, {
    tile: 3500,
    tone: { hue: 16, saturation: 18, lightness: 9 },
    inset: 42,
    bend: 30,
    lumps: [24, 52],
    light: 0.25,
    more: (sheet, own, edge) => {
      for (let index = 0; index < 12; index++) {
        const right = index % 2 === 1;
        const y = ((index + between(own, 0.2, 0.8)) / 12) * sheet.tile;
        const at = edge(y, right);
        const heading = (right ? Math.PI : 0) + between(own, -0.4, 0.4);
        const end = away(at, heading, between(own, 70, 120));
        stroke(sheet.context, toneColor(OLD_SILK, -14, 0.6), 4, () => {
          traceLine(sheet.context, [at, end], 0);
        });
        putCocoon(sheet, own, end, between(own, 74, 112), {
          ...{
            tone: { ...OLD_SILK, lightness: 32 },
            prey: index % 3 === 0 ? "legs" : "hidden",
            angle: heading,
          },
        });
      }
    },
  });
}

/** A dim warm light, and a cold edge: something is not right here. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#ffeedd", strength: 1.92, from: [-0.6, 0.8, 1] },
    { color: "#9fc4b6", strength: 0.26, from: [0.7, -0.7, 0.1] },
  ],
  around: { color: "#ecd8c8", strength: 0.86 },
};

/** The form "larder": the store of the giant spider. */
export const LARDER_ART: SceneArt = {
  ground: { paint: paintFloor, speed: CAVE_FORM_SPEED },
  plants: { paint: paintThings, speed: CAVE_FORM_SPEED },
  workers: () => {
    const random = cosmeticRandom(8901);
    const ground = { tile: TILE, count: 18, left: 240, right: WIDTH - 240, keepFree: [] };
    return workersOn(TILE, loneSpiders(random, ground), 8902);
  },
  fliers: null,
  near: paintNear,
  blur: (random) =>
    paintAir(random, {
      shafts: null,
      clouds: {
        count: 9,
        color: { hue: 22, saturation: 34, lightness: 46 },
        strength: 0.09,
        edge: 380,
      },
    }),
  haze: new Color(0.027, 0.013, 0.008),
  lights: LIGHTS,
  dust: 0.16,
  water: { near: { x: 4, y: 3, length: 700, seconds: 6 } },
};
