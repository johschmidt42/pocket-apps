import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { butterflies, type Fliers } from "./fliers.ts";
import { castShade, paintPools, scatter, thingsSheet } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  FULL,
  paintBlurLeaves,
  paintNestHole,
  softGround,
  traceBlob,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import {
  away,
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
  paintStone,
  paintWornTrails,
  SAND,
  SAND_TONES,
  sandSheet,
  SHADE,
} from "./nest-form-kit.ts";
import {
  paintCrackedShells,
  paintMidden,
  paintSeedHead,
  paintSeedHeap,
  STRAW,
  type SeedKind,
} from "./nest-granary-things.ts";
import { DAY_DUST, type SceneArt } from "./scene-art.ts";
import { smoothPath, trailAlong, workersOn, type Trail, type Workers } from "./workers.ts";

/**
 * The painter of the form "granary" of the ant nest: the pit full of seeds at the left edge of the painted map of
 * chapter 1, where the seed cracker lives. The threshing floor of the harvester ants at the edge of the grass: a wide,
 * flat disc of packed sand that the ants cleared of all plants, around the entrance of their nest. Large heaps of seeds
 * of three kinds lie on it. Pale middens of empty husks and chaff lie at its rim. Seed heads of grass on their bent
 * stalks lie across the sand, with bits of straw and cracked shells. The ants carry seeds out of the grass to the nest.
 */

const TILE = NEST_TILE;

/** The packed sand of a threshing floor: lighter and smoother than the sand around it. */
const PACKED: Tone = { hue: 36, saturation: 24, lightness: 45 };
/** The crumbs at the entrances. */
const CRUMB: Tone = { hue: 33, saturation: 28, lightness: 44 };
/** Dry tufts of grass on the sand: straw with a little olive. */
const DRY_TUFT: Tone = { hue: 56, saturation: 22, lightness: 32 };

const PLAN_SEED = 8601;
const LIFE_SEED = 8621;

/** The grass at the two edges: wide and thick at the left, narrow at the right. */
const EDGES: GrassEdge[] = [
  {
    right: false,
    reach: 300,
    waves: [
      { turns: 2, reach: 120, phase: 2.6 },
      { turns: 5, reach: 36, phase: 0.8 },
    ],
  },
  {
    right: true,
    reach: 150,
    waves: [
      { turns: 3, reach: 70, phase: 0.2 },
      { turns: 8, reach: 22, phase: 1.9 },
    ],
  },
];

/** A threshing floor: the cleared disc, and the entrance of the nest in it. */
type Floor = { center: Point; radius: number; hole: Point };

/** Two threshing floors in the tile, near the grass at the left. */
const FLOORS: Floor[] = [
  { center: { x: 700, y: 760 }, radius: 440, hole: { x: 640, y: 720 } },
  { center: { x: 820, y: 2330 }, radius: 480, hole: { x: 900, y: 2280 } },
];

/** A heap of seeds: its place, its radius and its kinds. */
type Heap = Spot & { kind: SeedKind; other: SeedKind };

const KINDS: [SeedKind, SeedKind][] = [
  ["round", "long"],
  ["long", "flat"],
  ["flat", "round"],
  ["round", "flat"],
  ["long", "round"],
];

/** The heaps of seeds: on a ring around each entrance, each one at its own distance. */
function heapsOf(): Heap[] {
  const random = cosmeticRandom(PLAN_SEED);
  return FLOORS.flatMap(({ hole, radius }, floor) => {
    const count = floor === 0 ? 5 : 6;
    const start = random() * FULL;
    return Array.from({ length: count }, (_, index) => {
      const angle = start + (FULL * (index + between(random, -0.2, 0.2))) / count;
      const [kind, other] = KINDS[(index + floor) % KINDS.length] ?? ["round", "long"];
      return {
        center: away(hole, angle, radius * between(random, 0.42, 0.68)),
        radius: between(random, 42, 76),
        kind,
        other,
      };
    });
  });
}

/** The middens: long heaps of chaff at the rim of each floor, at the side of the grass. */
function middensOf(): (Spot & { angle: number })[] {
  const random = cosmeticRandom(PLAN_SEED + 1);
  return FLOORS.flatMap(({ center, radius }) =>
    [2.6, 3.6, 0.4].map((angle) => ({
      center: away(center, angle + between(random, -0.2, 0.2), radius * between(random, 0.8, 0.95)),
      radius: between(random, 60, 90),
      angle: angle + Math.PI / 2 + between(random, -0.3, 0.3),
    })),
  );
}

/** The foraging trails: from each entrance out into the grass, where the ants find the seeds. */
function foragePathsOf(): Point[][] {
  const random = cosmeticRandom(PLAN_SEED + 2);
  return FLOORS.flatMap(({ hole }) =>
    [-0.25, 2.75, 3.5].map((angle) => {
      const out = away(hole, angle + between(random, -0.15, 0.15), between(random, 520, 700));
      const end = { x: Math.min(Math.max(out.x, 30), WIDTH - 30), y: out.y };
      // The ants wind around the things on the ground: the trail has three bends.
      const bends = [0.25, 0.5, 0.75].map((part) =>
        away(
          { x: hole.x + (end.x - hole.x) * part, y: hole.y + (end.y - hole.y) * part },
          angle + Math.PI / 2,
          between(random, -70, 70),
        ),
      );
      return smoothPath([hole, ...bends, end], 16);
    }),
  );
}

/** The short trails from each entrance to its heaps. */
function heapPathsOf(): Point[][] {
  const random = cosmeticRandom(PLAN_SEED + 3);
  const heaps = heapsOf();
  return FLOORS.flatMap(({ hole }) =>
    heaps
      .filter(({ center }) => Math.hypot(center.x - hole.x, center.y - hole.y) < 420)
      .filter((_, index) => index % 3 === 0)
      .map(({ center, radius }) => {
        const angle = Math.atan2(center.y - hole.y, center.x - hole.x);
        const end = away(center, angle + Math.PI, radius * 0.9);
        const bend = away(
          { x: (hole.x + end.x) / 2, y: (hole.y + end.y) / 2 },
          angle + Math.PI / 2,
          between(random, -30, 30),
        );
        return smoothPath([hole, bend, end], 10);
      }),
  );
}

/** The pools of warm sun on the floors. */
const SUN: Spot[] = [
  { center: { x: 780, y: 700 }, radius: 480 },
  { center: { x: 1050, y: 1600 }, radius: 360 },
  { center: { x: 760, y: 2400 }, radius: 500 },
];

/** The far layer: the sand, the cleared floors, the trails, the grass at the edges and the sun. */
function paintFloor(random: () => number): Painting {
  const sheet = sandSheet(
    random,
    SAND,
    [
      { tones: SAND_TONES, count: 110, sizes: [70, 220], alpha: 0.45 },
      {
        tones: [{ hue: 44, saturation: 18, lightness: 36 }],
        count: 26,
        sizes: [60, 150],
        alpha: 0.3,
      },
    ],
    { tones: GRAIN_TONES, count: 15000, alpha: 0.3 },
    (under) => {
      // The threshing floors: packed, light and smooth, with a soft edge.
      for (const { center, radius } of FLOORS) {
        // The ants push the loose sand and the bits to the edge: a darker rim.
        fill(under.context, hsl(30, 26, 26, 0.32), () => {
          traceBlob(
            under.context,
            blob(random, center, radius * 1.09, 0.06, 18, 0.92, random()),
            0,
          );
        });
        const shape = blob(random, center, radius, 0.07, 18, 0.92, random());
        fill(under.context, toneColor(PACKED, 0, 0.85), () => {
          traceBlob(under.context, shape, 0);
        });
        fill(under.context, toneColor(PACKED, 3, 0.4), () => {
          traceBlob(under.context, blob(random, center, radius * 0.6, 0.12, 12, 0.9, random()), 0);
        });
      }
    },
  );
  paintWornTrails(sheet, foragePathsOf(), SAND, 12);
  paintWornTrails(sheet, heapPathsOf(), PACKED, 9);
  paintCracks(sheet, random, 30, (own) => onSand(own, EDGES), hsl(26, 26, 14, 0.4));
  paintGrassEdges(sheet, random, EDGES);
  paintPools(sheet, random, {
    color: (alpha) => hsl(40, 40, 72, alpha),
    strength: 0.2,
    pools: SUN,
    mode: "overlay",
  });
  return { canvas: softGround(sheet, 0.7, toneColor(SAND, 0)), tile: TILE };
}

/** True if a place is on one of the threshing floors, with `margin` more. */
function onFloor(place: Point, margin: number): boolean {
  return FLOORS.some(
    ({ center, radius }) => Math.hypot(place.x - center.x, place.y - center.y) < radius + margin,
  );
}

/** The middle layer: the entrances, the heaps, the middens, the seed heads and all that lies around. */
function paintThings(random: () => number): Painting {
  const sheet = thingsSheet();
  const heaps = heapsOf();
  const middens = middensOf();
  const holes: Spot[] = FLOORS.map(({ hole }) => ({ center: hole, radius: 70 }));
  const keep: Spot[] = [
    ...holes,
    ...heaps.map(({ center, radius }) => ({ center, radius: radius * 1.4 })),
    ...middens.map(({ center, radius }) => ({ center, radius: radius * 0.9 })),
  ];
  const free = (reach: number) => (place: Point) => clearOf(place, reach, keep, TILE);
  const sand = (reach: number) => (place: Point) =>
    free(reach)(place) && !inGrass(EDGES, place, TILE, reach * 0.5);
  // Clover in the grass, and dry tufts on the sand, but not on the cleared floors.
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
    ...{ count: 30, apart: 110, reach: 46, turned: false },
    where: (own) => onSand(own, EDGES, 50),
    free: (place) => sand(40)(place) && !onFloor(place, 40),
    paint: (context, own) => {
      paintGrassTuft(context, own, DRY_TUFT, between(own, 0.2, 0.8));
    },
  });
  for (const { hole } of FLOORS) {
    drawTurned(sheet, random, hole, 0, 80, (context, own) => {
      paintNestHole(context, own, 46, CRUMB);
    });
  }
  for (const { center, radius, angle } of middens) {
    drawTurned(sheet, random, center, angle, radius * 1.4, (context, own) => {
      paintMidden(context, own, radius * 2, radius * between(own, 0.7, 0.95));
    });
  }
  for (const { center, radius, kind, other } of heaps) {
    drawTurned(sheet, random, center, 0, radius * 1.7, (context, own) => {
      paintSeedHeap(context, own, radius, kind, other);
    });
  }
  // The seed heads lie across the sand, some over the edge of the grass.
  scatter(sheet, random, {
    ...{ count: 16, apart: 260, reach: 150, turned: true },
    where: (own) => onSand(own, EDGES, 30),
    free: free(70),
    paint: (context, own) => {
      paintSeedHead(context, own, between(own, 170, 280));
    },
  });
  scatter(sheet, random, {
    ...{ count: 20, apart: 140, reach: 34, turned: true },
    where: (own) => onSand(own, EDGES, 40),
    free: free(30),
    paint: (context, own) => {
      paintCrackedShells(context, own);
    },
  });
  // Loose bits of straw.
  scatter(sheet, random, {
    ...{ count: 40, apart: 70, reach: 40, turned: true },
    where: (own) => onSand(own, EDGES, 30),
    free: free(20),
    paint: (context, own) => {
      const length = between(own, 24, 60);
      for (const [color, wide, by] of [
        [hsl(26, 30, 5, 0.35), 4, 1.6],
        [toneColor(STRAW, -6), 2.6, 0],
        [toneColor(STRAW, 10, 0.6), 0.9, -0.6],
      ] as const) {
        context.strokeStyle = color;
        context.lineWidth = wide;
        context.lineCap = "round";
        context.beginPath();
        context.moveTo(-length / 2 + by, by);
        context.lineTo(length / 2 + by, by);
        context.stroke();
      }
    },
  });
  scatter(sheet, random, {
    ...{ count: 10, apart: 300, reach: 60, turned: false },
    where: (own) => onSand(own, EDGES, 60),
    free: (place) => sand(50)(place) && !onFloor(place, -40),
    paint: (context, own) => {
      paintStone(context, own, between(own, 14, 36));
    },
  });
  scatter(sheet, random, {
    ...{ count: 40, apart: 60, reach: 14, turned: false },
    where: (own) => onSand(own, EDGES, 30),
    free: free(12),
    paint: (context, own) => {
      paintStone(context, own, between(own, 4, 8));
    },
  });
  scatter(sheet, random, {
    ...{ count: 8, apart: 340, reach: 50, turned: true },
    where: (own) => onSand(own, EDGES, 50),
    free: (place) => sand(30)(place) && !onFloor(place, 0),
    paint: (context, own) => {
      paintDryLeaf(context, own, between(own, 40, 62));
    },
  });
  castShade(sheet, SHADE, { x: 4, y: 5 }, 0.55, 1.2);
  return { canvas: sheet.canvas, tile: TILE };
}

/** The harvester ants: they carry seeds out of the grass to the nest, and from the nest to the heaps. */
function workersOf(): Workers {
  const random = cosmeticRandom(LIFE_SEED);
  const trails: Trail[] = [
    ...foragePathsOf().map((path) =>
      trailAlong(path, {
        ...NEST_ANTS,
        speed: between(random, 13, 18),
        carriers: 0.6,
        load: "grain",
        carried: "back",
        size: 1.25,
        spacing: { least: 11, most: 28 },
      }),
    ),
    ...heapPathsOf().map((path) =>
      trailAlong(path, {
        ...NEST_ANTS,
        speed: between(random, 12, 16),
        carriers: 0.5,
        load: "grain",
        carried: "out",
        size: 1.25,
        spacing: { least: 10, most: 22 },
      }),
    ),
  ];
  return workersOn(TILE, trails, LIFE_SEED + 1);
}

/** A pair of speckled woods over the grass at the left. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(LIFE_SEED + 2);
  return {
    ...{ speed: NEST_FORM_SPEED, tile: TILE, light: { kind: "sun" }, lift: 0.14 },
    fliers: butterflies(random, "speckled-wood", [
      { center: { x: 200, y: 1500 }, reach: 200, pair: true },
      { center: { x: 1400, y: 300 }, reach: 160, pair: false },
    ]),
  };
}

/** The warm sun of the late morning. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fff0dc", strength: 2.0, from: [-0.6, 0.8, 1] }],
  around: { color: "#f6efe4", strength: 0.87 },
};

/** The form "granary": the threshing floor of the harvester ants at the edge of the grass. */
export const GRANARY_ART: SceneArt = {
  ground: { paint: paintFloor, speed: NEST_FORM_SPEED },
  plants: { paint: paintThings, speed: NEST_FORM_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: (random) => paintNearGrass(random, { groups: 9, hue: [52, 76], lengths: [220, 420] }),
  blur: (random) => paintBlurLeaves(random, hsl(62, 30, 8, 0.5)),
  haze: new Color(0.048, 0.044, 0.026),
  lights: LIGHTS,
  dust: DAY_DUST,
};
