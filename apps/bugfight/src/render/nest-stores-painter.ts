import { Color } from "three";
import { heap } from "./antnest-shapes.ts";
import { moundLift, paintGrain, paintSmall } from "./antnest-painter.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { lampFlies, type Fliers } from "./fliers.ts";
import { castShade, paintPools, scatter, thingsSheet } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  glow,
  paintBlurLeaves,
  paintNestHole,
  softGround,
  stroke,
  traceBlob,
  traceOval,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import {
  between,
  blob,
  clearOf,
  hsl,
  toneColor,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import { paintClover } from "./picnic-flowers.ts";
import { paintGrassTuft } from "./plant-brushes.ts";
import {
  type Context,
  GRAIN_TONES,
  type GrassEdge,
  inGrass,
  NEST_ANTS,
  NEST_CLOVER,
  NEST_FORM_SPEED,
  NEST_TILE,
  onGrass,
  onSand,
  paintCracks,
  paintDryLeaf,
  paintGrassEdges,
  paintNearGrass,
  paintPit,
  paintStone,
  paintTwig,
  paintWornTrails,
  type Pit,
  pitFloor,
  pitRim,
  sandSheet,
  SHADE,
} from "./nest-form-kit.ts";
import { DAY_DUST, type SceneArt } from "./scene-art.ts";
import { smoothPath, trailAlong, workersOn, type Trail, type Workers } from "./workers.ts";

/**
 * The painter of the form "stores" of the ant nest: the pit with seeds and the puddle of honey on the painted map of
 * chapter 1. Trodden warm earth between two narrow edges of grass. The ants dug storerooms into it: open pits with
 * crumbly walls, with a heap of seeds on the floor of each. One pit holds honey. A puddle of honey lies at the right
 * side, and a trail of honey drops goes from it across the earth to the honey pit. The honey is a dull dark amber with
 * a soft gloss, never golden: golden drops are the honey of the hazard. The ants carry seeds out of the grass into the
 * pits, and from the pits to the entrances of the nest. A large dry leaf, spilled seeds, stones and twigs lie around.
 */

const TILE = NEST_TILE;
const ORIGIN: Point = { x: 0, y: 0 };

/** The trodden earth: a little darker and browner than the sand of the other forms. */
const SOIL: Tone = { hue: 31, saturation: 30, lightness: 34 };
const SOIL_TONES: Tone[] = [
  { hue: 29, saturation: 30, lightness: 30 },
  { hue: 33, saturation: 28, lightness: 37 },
  { hue: 27, saturation: 32, lightness: 27 },
  { hue: 34, saturation: 24, lightness: 40 },
];
/** The packed earth of the trails: lighter. */
const TRODDEN: Tone = { hue: 33, saturation: 26, lightness: 41 };
const PIT_WALL: Tone = { hue: 30, saturation: 30, lightness: 34 };
const PIT_FLOOR: Tone = { hue: 29, saturation: 28, lightness: 25 };
const CRUMB: Tone = { hue: 31, saturation: 28, lightness: 41 };
const TUFT: Tone = { hue: 72, saturation: 24, lightness: 28 };

const PLAN_SEED = 8701;
const THING_SEED = 8711;
const LIFE_SEED = 8721;

/** Narrow grass at the two edges. */
const EDGES: GrassEdge[] = [
  {
    right: false,
    reach: 170,
    waves: [
      { turns: 2, reach: 70, phase: 1.1 },
      { turns: 6, reach: 24, phase: 0.2 },
    ],
  },
  {
    right: true,
    reach: 160,
    waves: [
      { turns: 3, reach: 60, phase: 2.6 },
      { turns: 7, reach: 22, phase: 1.4 },
    ],
  },
];

/** A storeroom: a pit with seeds or with honey on its floor. `full` is how full of seeds it is (0 to 1). */
type Store = { center: Point; wide: number; high: number; honey: boolean; full: number };

const STORES: Store[] = [
  { center: { x: 420, y: 300 }, wide: 128, high: 106, honey: false, full: 1 },
  { center: { x: 1160, y: 860 }, wide: 142, high: 118, honey: false, full: 0.9 },
  { center: { x: 440, y: 1460 }, wide: 120, high: 100, honey: true, full: 0 },
  { center: { x: 1180, y: 2080 }, wide: 124, high: 104, honey: false, full: 1 },
  { center: { x: 430, y: 2680 }, wide: 116, high: 98, honey: false, full: 0.45 },
];

/** The puddles of honey on the earth, at the right side. */
const PUDDLES: { center: Point; wide: number; high: number }[] = [
  { center: { x: 1250, y: 1440 }, wide: 78, high: 50 },
  { center: { x: 1300, y: 2990 }, wide: 44, high: 30 },
];

/** The entrances of the nest: small craters in the middle band. */
const CRATERS: Spot[] = [
  { center: { x: 800, y: 560 }, radius: 30 },
  { center: { x: 760, y: 1800 }, radius: 34 },
  { center: { x: 860, y: 2560 }, radius: 28 },
];

/** The line of the honey drops: from the large puddle to the honey pit, with a bend. */
function dripLine(): Point[] {
  const puddle = PUDDLES[0]?.center ?? ORIGIN;
  const pit = STORES[2]?.center ?? ORIGIN;
  return smoothPath(
    [
      { x: puddle.x - 60, y: puddle.y + 6 },
      { x: 960, y: 1530 },
      { x: 720, y: 1380 },
      { x: pit.x + 110, y: pit.y + 10 },
    ],
    20,
  );
}

/** The point of the rim of a store that is nearest to `toward`. */
function rimToward(store: Store, toward: Point): Point {
  const angle = Math.atan2(toward.y - store.center.y, toward.x - store.center.x);
  return {
    x: store.center.x + Math.cos(angle) * store.wide * 0.9,
    y: store.center.y + Math.sin(angle) * store.high * 0.9,
  };
}

/** The trails of the ants. */
type Paths = { harvest: Point[][]; nest: Point[][]; honey: Point[] };

function pathsOf(): Paths {
  const random = cosmeticRandom(PLAN_SEED);
  const harvest: Point[][] = [];
  const nest: Point[][] = [];
  STORES.forEach((store) => {
    if (store.honey) return;
    // From the grass at the near edge to the pit: the ants bring seeds.
    const left = store.center.x < WIDTH / 2;
    const y = store.center.y + between(random, -260, 260);
    const start = { x: left ? -20 : WIDTH + 20, y };
    const end = rimToward(store, start);
    const bend = {
      x: (start.x + end.x) / 2 + between(random, -30, 30),
      y: (start.y + end.y) / 2 + between(random, -50, 50),
    };
    harvest.push(smoothPath([start, bend, end], 16));
  });
  // From each crater to the stores above and below it: the ants take seeds to the nest.
  for (const { center } of CRATERS) {
    const near = [...STORES]
      .filter((store) => !store.honey)
      .sort((one, other) => Math.abs(one.center.y - center.y) - Math.abs(other.center.y - center.y))
      .slice(0, 2);
    for (const store of near) {
      const end = rimToward(store, center);
      const bend = {
        x: (center.x + end.x) / 2 + between(random, -60, 60),
        y: (center.y + end.y) / 2 + between(random, -80, 80),
      };
      nest.push(smoothPath([center, bend, end], 18));
    }
  }
  return { harvest, nest, honey: dripLine() };
}

/** The pools of sun on the earth. */
const SUN: Spot[] = [
  { center: { x: 820, y: 300 }, radius: 400 },
  { center: { x: 700, y: 1300 }, radius: 360 },
  { center: { x: 900, y: 2400 }, radius: 420 },
];

/** The far layer: the earth, the trodden trails, the grass at the edges and the sun. */
function paintFloor(random: () => number): Painting {
  const sheet = sandSheet(
    random,
    SOIL,
    [
      { tones: SOIL_TONES, count: 130, sizes: [70, 220], alpha: 0.45 },
      // Damp dark patches around the stores, where the ants walk most.
      {
        tones: [{ hue: 28, saturation: 30, lightness: 27 }],
        count: 24,
        sizes: [100, 200],
        alpha: 0.28,
      },
    ],
    { tones: GRAIN_TONES, count: 15000, alpha: 0.3 },
  );
  const { harvest, nest, honey } = pathsOf();
  paintWornTrails(sheet, [...harvest, ...nest], TRODDEN, 13);
  paintWornTrails(sheet, [honey], TRODDEN, 10);
  paintCracks(sheet, random, 36, (own) => onSand(own, EDGES), hsl(26, 26, 13, 0.45));
  paintGrassEdges(sheet, random, EDGES);
  paintPools(sheet, random, {
    color: (alpha) => hsl(40, 34, 70, alpha),
    strength: 0.26,
    pools: SUN,
    mode: "overlay",
  });
  return { canvas: softGround(sheet, 0.7, toneColor(SOIL, 0)), tile: TILE };
}

/** Paints a heap of seeds at (0, 0) on the floor of a pit: a low mound, lit at its top left. */
function paintSeedHeap(context: Context, random: () => number, reach: number, count: number): void {
  const middle = { x: reach * 0.15, y: reach * 0.2 };
  fill(
    context,
    glow(context, { x: middle.x + reach * 0.2, y: middle.y + reach * 0.25 }, 0, reach * 1.3, [
      hsl(24, 40, 5, 0.25),
      hsl(24, 40, 5, 0),
    ]),
    () => {
      traceOval(
        context,
        { x: middle.x + reach * 0.15, y: middle.y + reach * 0.2 },
        reach * 1.1,
        reach,
        0,
        0,
      );
    },
  );
  for (const place of heap(random, middle, reach, 0.85, count)) {
    paintGrain(context, random, place, 0, 10 + moundLift(place, middle, reach) * 2);
  }
}

/** Paints a pool of honey at (0, 0): dull dark amber, darker at its top left, with a soft gloss and a damp rim. */
function paintHoney(context: Context, random: () => number, wide: number, high: number): void {
  const shape = blob(random, ORIGIN, wide, 0.12, 20, high / wide, 0);
  const trace = (points: Point[], by: number) => () => {
    traceBlob(
      context,
      points.map(({ x, y }) => ({ x: x * 1.08 + by, y: y * 1.08 + by * 1.2 })),
      0,
    );
  };
  // The damp earth around the honey.
  fill(context, hsl(26, 36, 12, 0.45), trace(shape, 2));
  fill(
    context,
    glow(context, { x: wide * 0.35, y: high * 0.4 }, 0, wide * 1.4, [
      hsl(30, 50, 30),
      hsl(27, 56, 21),
      hsl(24, 58, 14),
    ]),
    () => {
      traceBlob(context, shape, 0);
    },
  );
  // The light comes through the honey and shows at its far edge, at the bottom right.
  const edge = context.createLinearGradient(-wide * 0.3, -high * 0.3, wide * 0.7, high * 0.7);
  edge.addColorStop(0, hsl(30, 46, 34, 0));
  edge.addColorStop(1, hsl(30, 46, 36, 0.7));
  stroke(context, edge, Math.max(wide * 0.05, 1.5), () => {
    traceBlob(
      context,
      shape.map(({ x, y }) => ({ x: x * 0.9, y: y * 0.9 })),
      0,
    );
  });
  // The gloss: a soft light at the top left.
  const gloss = { x: -wide * 0.35, y: -high * 0.4 };
  fill(
    context,
    glow(context, gloss, 0, wide * 0.4, [
      hsl(34, 24, 74, 0.5),
      hsl(34, 24, 74, 0.15),
      hsl(34, 24, 74, 0),
    ]),
    () => {
      traceOval(context, gloss, wide * 0.4, high * 0.3, -0.4, 0);
    },
  );
}

/** The middle layer: the stores, the craters, the leaf and all that lies on the earth. */
function paintThings(random: () => number): Painting {
  const sheet = thingsSheet();
  const keep: Spot[] = [
    ...STORES.map(({ center, wide }) => ({ center, radius: wide * 1.35 })),
    ...PUDDLES.map(({ center, wide }) => ({ center, radius: wide * 1.3 })),
    ...CRATERS.map(({ center, radius }) => ({ center, radius: radius * 1.7 })),
  ];
  const free = (reach: number) => (place: Point) =>
    clearOf(place, reach, keep, TILE) && !inGrass(EDGES, place, TILE, reach * 0.5);
  for (const store of STORES) {
    const pit: Pit = {
      rim: pitRim(random, store.wide, store.high),
      floorPart: 0.72,
      floor: PIT_FLOOR,
      wall: PIT_WALL,
      roots: 2,
    };
    drawTurned(sheet, random, store.center, 0, store.wide * 1.4, (context, own) => {
      paintPit(context, own, pit, (inner) => {
        const floor = pitFloor(pit);
        const reach = Math.max(...floor.map(({ x }) => Math.abs(x))) * 0.75;
        if (store.honey) {
          paintHoney(inner, own, reach * 1.05, reach * 0.85);
          for (let index = 0; index < 5; index++) {
            const place = {
              x: between(own, -reach, reach) * 0.6,
              y: between(own, -reach, reach) * 0.5,
            };
            paintGrain(inner, own, place, 0, -6);
          }
        } else {
          paintSeedHeap(
            inner,
            own,
            reach * (0.6 + store.full * 0.4),
            Math.round(50 + store.full * 170),
          );
        }
      });
    });
  }
  for (const { center, radius } of CRATERS) {
    drawTurned(sheet, random, center, 0, radius * 1.5, (context, own) => {
      paintNestHole(context, own, radius, CRUMB);
    });
  }
  // Seeds that the ants dropped: near the rims of the stores and along the trails.
  const { harvest, nest } = pathsOf();
  for (const path of [...harvest, ...nest]) {
    for (let index = 0; index < 4; index++) {
      const on = path[Math.floor(random() * path.length)] ?? ORIGIN;
      const place = { x: on.x + between(random, -16, 16), y: on.y + between(random, -16, 16) };
      paintSmall(sheet, random, place, paintGrain, -2);
    }
  }
  for (const store of STORES) {
    if (store.honey) continue;
    for (let index = 0; index < 10; index++) {
      const angle = random() * Math.PI * 2;
      const far = between(random, 1.05, 1.5);
      const place = {
        x: store.center.x + Math.cos(angle) * store.wide * far,
        y: store.center.y + Math.sin(angle) * store.high * far,
      };
      paintSmall(sheet, random, place, paintGrain, 0);
    }
  }
  // The large dry leaf at the right, and smaller leaves.
  drawTurned(sheet, random, { x: 1200, y: 2620 }, 2.4, 160, (context, own) => {
    paintDryLeaf(context, own, 250);
  });
  scatter(sheet, random, {
    ...{ count: 10, apart: 260, reach: 50, turned: true },
    where: (own) => onSand(own, EDGES, 60),
    free: free(40),
    paint: (context, own) => {
      paintDryLeaf(context, own, between(own, 40, 66));
    },
  });
  // Clover at the foot of the grass.
  for (let patch = 0; patch < 12; patch++) {
    const middle = onGrass(random, EDGES);
    for (let leaf = 0; leaf < 10; leaf++) {
      const place = {
        x: middle.x + between(random, -60, 60),
        y: (middle.y + between(random, -50, 50) + TILE) % TILE,
      };
      drawTurned(sheet, random, place, 0, 40, (context, own) => {
        paintClover(context, own, between(own, 14, 22), NEST_CLOVER);
      });
    }
  }
  scatter(sheet, random, {
    ...{ count: 22, apart: 140, reach: 46, turned: false },
    where: (own) => onSand(own, EDGES, 60),
    free: free(40),
    paint: (context, own) => {
      paintGrassTuft(context, own, TUFT, between(own, 0.3, 1));
    },
  });
  scatter(sheet, random, {
    ...{ count: 10, apart: 300, reach: 60, turned: false },
    where: (own) => onSand(own, EDGES, 60),
    free: free(50),
    paint: (context, own) => {
      paintStone(context, own, between(own, 16, 40));
    },
  });
  scatter(sheet, random, {
    ...{ count: 50, apart: 50, reach: 14, turned: false },
    where: (own) => onSand(own, EDGES, 30),
    free: free(10),
    paint: (context, own) => {
      paintStone(context, own, between(own, 4, 9));
    },
  });
  scatter(sheet, random, {
    ...{ count: 9, apart: 320, reach: 90, turned: true },
    where: (own) => onSand(own, EDGES, 80),
    free: free(50),
    paint: (context, own) => {
      paintTwig(context, own, between(own, 70, 140), between(own, 4, 6));
    },
  });
  castShade(sheet, SHADE, { x: 4, y: 5 }, 0.55, 1.2);
  // The honey on the earth is flat: it comes after the shade.
  for (const { center, wide, high } of PUDDLES) {
    drawTurned(sheet, random, center, 0, wide * 1.3, (context, own) => {
      paintHoney(context, own, wide, high);
    });
  }
  const drips = cosmeticRandom(THING_SEED);
  dripLine().forEach((place) => {
    if (drips() < 0.25) return;
    const size = between(drips, 5, 11);
    const at = { x: place.x + between(drips, -8, 8), y: place.y + between(drips, -8, 8) };
    drawTurned(sheet, drips, at, 0, size * 2, (context, own) => {
      paintHoney(context, own, size, size * between(own, 0.6, 0.9));
    });
  });
  return { canvas: sheet.canvas, tile: TILE };
}

/** The ants: they bring seeds out of the grass into the stores, take seeds from the stores to the nest, and lick honey. */
function workersOf(): Workers {
  const random = cosmeticRandom(LIFE_SEED);
  const { harvest, nest, honey } = pathsOf();
  const trails: Trail[] = [
    ...harvest.map((path) =>
      trailAlong(path, {
        ...NEST_ANTS,
        carried: "out",
        carriers: 0.6,
        speed: between(random, 13, 17),
      }),
    ),
    ...nest.map((path) => trailAlong(path, { ...NEST_ANTS, speed: between(random, 13, 18) })),
    trailAlong(honey, { ...NEST_ANTS, load: null, carriers: 0, spacing: { least: 14, most: 30 } }),
  ];
  return workersOn(TILE, trails, LIFE_SEED + 1);
}

/** Two flies over the large puddle of honey. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(LIFE_SEED + 2);
  return {
    ...{ speed: NEST_FORM_SPEED, tile: TILE, light: { kind: "sun" }, lift: 0.14 },
    fliers: lampFlies(random, PUDDLES[0]?.center ?? ORIGIN, 2),
  };
}

const LIGHTS: SceneLights = {
  beams: [{ color: "#fff3e2", strength: 2.05, from: [-0.6, 0.8, 1] }],
  around: { color: "#f6f1ea", strength: 0.88 },
};

/** The form "stores": the storerooms and the honey of the nest. */
export const STORES_ART: SceneArt = {
  ground: { paint: paintFloor, speed: NEST_FORM_SPEED },
  plants: { paint: paintThings, speed: NEST_FORM_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: (random) => paintNearGrass(random, { groups: 9, hue: [76, 96], lengths: [200, 380] }),
  blur: (random) => paintBlurLeaves(random, hsl(78, 28, 8, 0.5)),
  haze: new Color(0.05, 0.04, 0.022),
  lights: LIGHTS,
  dust: DAY_DUST,
};
