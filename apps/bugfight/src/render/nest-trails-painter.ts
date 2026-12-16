import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { butterflies, BUMBLEBEE_PLAN, flowerRoute, stopFliers, type Fliers } from "./fliers.ts";
import { waveAt, type Wave } from "./forest-form-shapes.ts";
import { castShade, paintPools, scatter, thingsSheet } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  paintBlurLeaves,
  paintNestHole,
  softGround,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import {
  between,
  clearOf,
  hsl,
  toneColor,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import { paintClover, paintDaisy } from "./picnic-flowers.ts";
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
  paintNeedles,
  paintStone,
  paintTwig,
  paintWornTrails,
  SAND,
  SAND_TONES,
  sandSheet,
  SHADE,
} from "./nest-form-kit.ts";
import { DAY_DUST, type SceneArt } from "./scene-art.ts";
import { smoothPath, trailAlong, workersOn, type Trail, type Workers } from "./workers.ts";

/**
 * The painter of the form "trails" of the ant nest: the place of the entrance on the painted map of chapter 1, at its
 * top left. Morning sun on open sandy ground between two edges of grass. A wide road, trodden by many feet, winds along
 * the flight. The entrances of the nest are small craters of crumbs in the sand, and the thin trails of the ants run
 * from crater to crater and to the road. Tufts of grass, clover, daisies, stones, twigs, needles and dry leaves lie
 * around, also in the middle.
 */

const TILE = NEST_TILE;

/** The crumbs at the craters: a little lighter and warmer than the sand. */
const CRUMB: Tone = { hue: 32, saturation: 30, lightness: 43 };
/** The packed sand of the road. */
const ROAD: Tone = { hue: 36, saturation: 30, lightness: 43 };
/** Short grass on the sand: a dull olive. */
const TUFT: Tone = { hue: 74, saturation: 26, lightness: 28 };

const PLAN_SEED = 8201;
const THING_SEED = 8211;
const LIFE_SEED = 8221;

/** The grass at the two edges: wide at the left, narrower at the right. */
const EDGES: GrassEdge[] = [
  {
    right: false,
    reach: 250,
    waves: [
      { turns: 2, reach: 110, phase: 0.4 },
      { turns: 5, reach: 34, phase: 2.1 },
    ],
  },
  {
    right: true,
    reach: 190,
    waves: [
      { turns: 3, reach: 90, phase: 1.7 },
      { turns: 7, reach: 26, phase: 0.3 },
    ],
  },
];

/** The middle of the road at a height: it winds along the flight. */
const ROAD_WAVES: Wave[] = [
  { turns: 1, reach: 230, phase: 0.6 },
  { turns: 3, reach: 60, phase: 2.2 },
];
const roadAt = (y: number) => WIDTH * 0.47 + waveAt(y, TILE, ROAD_WAVES);
/** The half width of the road. */
const ROAD_HALF = 46;

/** The points of the road along the tile, and a little past its two ends. */
function roadLine(): Point[] {
  return Array.from({ length: 82 }, (_, step) => {
    const y = -80 + ((TILE + 160) * step) / 81;
    return { x: roadAt(y), y };
  });
}

/** The radius of a hole on the road, where a busy part of the road ends. */
const ROAD_HOLE = 15;

/** The entrances of the nest: small craters on the sand, away from the road and from each other. */
function cratersOf(): Spot[] {
  const random = cosmeticRandom(PLAN_SEED);
  const craters: Spot[] = [];
  for (let tries = 0; tries < 600 && craters.length < 9; tries++) {
    const center = onSand(random, EDGES, 150);
    const radius = between(random, 22, 38);
    const free =
      Math.abs(center.x - roadAt(center.y)) > ROAD_HALF + radius + 60 &&
      !inGrass(EDGES, center, TILE, radius + 30) &&
      center.y > 120 &&
      center.y < TILE - 120 &&
      clearOf(center, radius + 240, craters, TILE);
    if (free) craters.push({ center, radius });
  }
  return craters;
}

/** The trails: from each crater to the road (a bend on the way), and from some craters to the next one. */
function pathsOf(): Point[][] {
  const random = cosmeticRandom(PLAN_SEED + 1);
  const craters = cratersOf();
  const paths: Point[][] = [];
  craters.forEach(({ center }, index) => {
    const y = center.y + between(random, -140, 140);
    const end = { x: roadAt(y) + Math.sign(center.x - roadAt(y)) * (ROAD_HALF - 6), y };
    const bend = {
      x: (center.x + end.x) / 2 + between(random, -40, 40),
      y: (center.y + end.y) / 2 + between(random, -60, 60),
    };
    paths.push(smoothPath([center, bend, end], 18));
    const next = craters[index + 1];
    if (next !== undefined && index % 3 === 1 && Math.abs(next.center.y - center.y) < 900) {
      const middle = {
        x: (center.x + next.center.x) / 2 + between(random, -80, 80),
        y: (center.y + next.center.y) / 2,
      };
      paths.push(smoothPath([center, middle, next.center], 18));
    }
  });
  return paths;
}

/** The pools of morning sun on the sand. */
const SUN: Spot[] = [
  { center: { x: 760, y: 420 }, radius: 420 },
  { center: { x: 900, y: 1500 }, radius: 380 },
  { center: { x: 640, y: 2500 }, radius: 440 },
];

/** The far layer: the sand, the road, the trails of the ants, the grass at the edges and the sun. */
function paintFloor(random: () => number): Painting {
  const sheet = sandSheet(
    random,
    SAND,
    [
      { tones: SAND_TONES, count: 120, sizes: [70, 220], alpha: 0.45 },
      {
        tones: [{ hue: 36, saturation: 30, lightness: 42 }],
        count: 30,
        sizes: [90, 180],
        alpha: 0.3,
      },
    ],
    { tones: GRAIN_TONES, count: 16000, alpha: 0.32 },
    (under) => {
      // The road: packed and lighter, with a soft edge.
      under.context.strokeStyle = toneColor(ROAD, 0, 0.75);
      under.context.lineWidth = ROAD_HALF * 2;
      under.context.lineCap = "round";
      under.context.lineJoin = "round";
      under.context.beginPath();
      roadLine().forEach(({ x, y }, index) => {
        if (index === 0) under.context.moveTo(x, y);
        else under.context.lineTo(x, y);
      });
      under.context.stroke();
    },
  );
  // The road has ruts: the two trodden lanes of the ants, a little lighter.
  const road = roadLine();
  paintWornTrails(
    sheet,
    [-18, 18].map((by) => road.map(({ x, y }) => ({ x: x + by, y }))),
    ROAD,
    16,
  );
  paintWornTrails(sheet, pathsOf(), SAND, 11);
  paintCracks(sheet, random, 40, (own) => onSand(own, EDGES), hsl(26, 26, 13, 0.45));
  paintGrassEdges(sheet, random, EDGES);
  paintPools(sheet, random, {
    color: (alpha) => hsl(44, 40, 72, alpha),
    strength: 0.3,
    pools: SUN,
    mode: "overlay",
  });
  return { canvas: softGround(sheet, 0.7, toneColor(SAND, 0)), tile: TILE };
}

/** The middle layer: the craters, the plants and all that lies on the sand. */
function paintThings(random: () => number): Painting {
  const sheet = thingsSheet();
  const craters = cratersOf();
  const keep: Spot[] = craters.map(({ center, radius }) => ({ center, radius: radius * 1.6 }));
  const offRoad = (reach: number) => (place: Point) =>
    Math.abs(place.x - roadAt(place.y)) > ROAD_HALF + reach && clearOf(place, reach, keep, TILE);
  const sand = (reach: number) => (place: Point) =>
    offRoad(reach)(place) && !inGrass(EDGES, place, TILE, reach * 0.5);
  for (const { center, radius } of craters) {
    drawTurned(sheet, random, center, 0, radius * 1.5, (context, own) => {
      paintNestHole(context, own, radius, CRUMB);
    });
  }
  for (const center of roadHolesOf()) {
    drawTurned(sheet, random, center, 0, ROAD_HOLE * 1.5, (context, own) => {
      paintNestHole(context, own, ROAD_HOLE, CRUMB);
    });
  }
  // Clover at the foot of the grass, daisies in it.
  for (let patch = 0; patch < 14; patch++) {
    const middle = onGrass(random, EDGES);
    for (let leaf = 0; leaf < 12; leaf++) {
      const place = {
        x: middle.x + between(random, -70, 70),
        y: (middle.y + between(random, -60, 60) + TILE) % TILE,
      };
      drawTurned(sheet, random, place, 0, 40, (context, own) => {
        paintClover(context, own, between(own, 14, 22), NEST_CLOVER);
      });
    }
  }
  for (const { center, radius } of daisiesOf()) {
    drawTurned(sheet, random, center, 0, radius * 1.5, (context, own) => {
      paintDaisy(context, own, radius);
    });
  }
  // Tufts of grass on the sand: some in the middle too.
  scatter(sheet, random, {
    ...{ count: 34, apart: 110, reach: 46, turned: false },
    where: (own) => onSand(own, EDGES, 60),
    free: sand(40),
    paint: (context, own) => {
      paintGrassTuft(context, own, TUFT, between(own, 0.3, 1));
    },
  });
  scatter(sheet, random, {
    ...{ count: 16, apart: 260, reach: 70, turned: false },
    where: (own) => onSand(own, EDGES, 60),
    free: sand(50),
    paint: (context, own) => {
      paintStone(context, own, between(own, 16, 46));
    },
  });
  scatter(sheet, random, {
    ...{ count: 60, apart: 50, reach: 14, turned: false },
    where: (own) => onSand(own, EDGES, 30),
    free: offRoad(10),
    paint: (context, own) => {
      paintStone(context, own, between(own, 4, 9));
    },
  });
  scatter(sheet, random, {
    ...{ count: 12, apart: 300, reach: 90, turned: true },
    where: (own) => onSand(own, EDGES, 80),
    free: sand(50),
    paint: (context, own) => {
      paintTwig(context, own, between(own, 70, 150), between(own, 4, 6));
    },
  });
  scatter(sheet, random, {
    ...{ count: 22, apart: 140, reach: 40, turned: true },
    where: (own) => onSand(own, EDGES, 40),
    free: sand(20),
    paint: (context, own) => {
      paintNeedles(context, own, between(own, 34, 52));
    },
  });
  scatter(sheet, random, {
    ...{ count: 18, apart: 220, reach: 50, turned: true },
    where: (own) => onSand(own, EDGES, 50),
    free: sand(30),
    paint: (context, own) => {
      paintDryLeaf(context, own, between(own, 40, 66));
    },
  });
  castShade(sheet, SHADE, { x: 4, y: 5 }, 0.55, 1.2);
  return { canvas: sheet.canvas, tile: TILE };
}

/**
 * The busy parts of the road: each goes from a hole on the road to another hole, at one side of the road. The ants go
 * into the far hole and come back out of it.
 */
function roadTrailsOf(): Point[][] {
  const road = roadLine();
  return (
    [
      [3, 30, -18],
      [36, 64, 18],
      [52, 78, -18],
    ] as const
  ).map(([from, to, by]) =>
    smoothPath(
      road.slice(from, to).map(({ x, y }) => ({ x: x + by, y })),
      2,
    ),
  );
}

/** The small holes at the ends of the busy parts of the road: without them, the ants went into nothing (the user). */
function roadHolesOf(): Point[] {
  return roadTrailsOf().flatMap((path) =>
    [path[0], path.at(-1)].filter((end) => end !== undefined),
  );
}

/** The ants: on the trails from the craters to the road, and in both ways along the road. */
function workersOf(): Workers {
  const random = cosmeticRandom(LIFE_SEED);
  const trails: Trail[] = pathsOf().map((path) =>
    trailAlong(path, { ...NEST_ANTS, speed: between(random, 13, 18) }),
  );
  for (const path of roadTrailsOf()) {
    trails.push(
      trailAlong(path, {
        ...NEST_ANTS,
        ends: "holes",
        carriers: 0.5,
        spacing: { least: 9, most: 20 },
      }),
    );
  }
  return workersOn(TILE, trails, LIFE_SEED + 1);
}

/** The daisies in the grass: the things layer and the bumblebees need the same places. */
function daisiesOf(): Spot[] {
  const random = cosmeticRandom(THING_SEED);
  return Array.from({ length: 26 }, () => ({
    center: onGrass(random, EDGES),
    radius: between(random, 18, 28),
  }));
}

/** Cabbage whites over the sand, and a bumblebee in the grass. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(LIFE_SEED + 2);
  const routes = [
    { x: 120, y: 600 },
    { x: WIDTH - 100, y: 2200 },
  ]
    .map((home) => flowerRoute(random, daisiesOf(), home, 320, TILE))
    .filter((route) => route.length >= 2);
  return {
    ...{ speed: NEST_FORM_SPEED, tile: TILE, light: { kind: "sun" }, lift: 0.14 },
    fliers: [
      ...butterflies(random, "cabbage-white", [
        { center: { x: 300, y: 900 }, reach: 220, pair: true },
        { center: { x: 1250, y: 2600 }, reach: 200, pair: false },
      ]),
      ...stopFliers(random, "bumblebee", BUMBLEBEE_PLAN, routes),
    ],
  };
}

/** The morning sun: a little warm, a little weaker than at noon. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fff7ec", strength: 2.1, from: [-0.6, 0.8, 1] }],
  around: { color: "#f2f4fb", strength: 0.88 },
};

/** The form "trails": the entrance of the nest in the morning sun. */
export const TRAILS_ART: SceneArt = {
  ground: { paint: paintFloor, speed: NEST_FORM_SPEED },
  plants: { paint: paintThings, speed: NEST_FORM_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: (random) => paintNearGrass(random, { groups: 10, hue: [78, 98], lengths: [220, 400] }),
  blur: (random) => paintBlurLeaves(random, hsl(84, 30, 8, 0.5)),
  haze: new Color(0.045, 0.042, 0.024),
  lights: LIGHTS,
  dust: DAY_DUST,
};
