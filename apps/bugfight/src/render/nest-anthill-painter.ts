import { Color } from "three";
import { ANT_QUEEN } from "../content/enemies.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { gnatColumn, type Fliers } from "./fliers.ts";
import { castShade, paintPools, scatter, thingsSheet } from "./forest-kit.ts";
import { HILL_PICTURE } from "./hall-painter.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  FULL,
  glow,
  paintBlurLeaves,
  paintNestHole,
  softGround,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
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
import { paintClover } from "./picnic-flowers.ts";
import { paintGrassTuft } from "./plant-brushes.ts";
import {
  at,
  GRAIN_TONES,
  inGrass,
  NEST_ANTS,
  NEST_FORM_SPEED,
  NEST_TILE,
  onGrass,
  onSand,
  paintCrumbRing,
  paintDryLeaf,
  paintGrassEdges,
  paintNearGrass,
  paintNeedles,
  paintStone,
  paintTwig,
  paintWornTrails,
  sandSheet,
  SHADE,
  type GrassEdge,
} from "./nest-form-kit.ts";
import { DAY_DUST, SCENE_SCALE, type SceneArt } from "./scene-art.ts";
import {
  smoothPath,
  trailAlong,
  workersOn,
  type Trail,
  type TrailLook,
  type Workers,
} from "./workers.ts";

/**
 * The painter of the form "anthill": the hill of the queen, at the top of the painted map of chapter 1. A wide clearing
 * of pale sand in the low evening sun. The hill itself is the painted picture of the user (`queen-hill.webp`): the court
 * view (`court-view.ts`) lays it on this floor in the fight with the queen. This floor makes the hill a part of the
 * ground: a soft apron of the same pale sand lies under the edge of the picture, crumbs of dug-out earth lie around
 * it, and its contact shade falls to the bottom right. The worn trails of the picture go on over the floor: the main
 * road of the nest comes from far down the flight, and two side trails go to the left and to the right. Small side
 * entrances, pine needles, twigs, pebbles, dry leaves and grass at the two edges lie around. In the fight with the
 * queen, the hill is at its place of `ANT_QUEEN.hall.hill` (`arena`).
 */

const TILE = NEST_TILE;
/** The place of the hill down the tile: the middle of the field in the fight with the queen. */
const ARENA = TILE / 2;

const HILL = ANT_QUEEN.hall.hill;
/** The middle of the hill on the floor, and its radius: the scene is a little larger than the field. */
const HILL_FLOOR: Point = { x: WIDTH / 2 + HILL.x / SCENE_SCALE, y: ARENA - HILL.y / SCENE_SCALE };
const HILL_RADIUS = HILL.radius / SCENE_SCALE;
/** The hill on the floor, for the test that compares it with the place of the picture in the field. */
export const HILL_ON_FLOOR = { ...HILL_FLOOR, radius: HILL_RADIUS };

/** A point of the picture of the hill (pixels, y down) on the floor. */
function fromPicture(x: number, y: number): Point {
  const scale = HILL.radius / HILL_PICTURE.radius / SCENE_SCALE;
  const middle = HILL_PICTURE.pixels / 2;
  return { x: HILL_FLOOR.x + (x - middle) * scale, y: HILL_FLOOR.y + (y - middle) * scale };
}

/** The sand of the clearing: a little lighter and warmer than the sand of the other forms, as the sand of the hill. */
const SAND: Tone = { hue: 31, saturation: 33, lightness: 43 };
const SAND_TONES: Tone[] = [
  { hue: 28, saturation: 30, lightness: 38 },
  { hue: 33, saturation: 34, lightness: 47 },
  { hue: 26, saturation: 28, lightness: 35 },
  { hue: 36, saturation: 30, lightness: 50 },
];
/** The pale sand at the foot of the hill: the color of the edge of the picture. */
const APRON: Tone = { hue: 31, saturation: 40, lightness: 69 };
/** The pale worn trails of the picture. */
const TRAIL: Tone = { hue: 32, saturation: 38, lightness: 58 };
/** The crumbs of dug-out earth around the hill and at the side entrances. */
const CRUMB: Tone = { hue: 29, saturation: 36, lightness: 50 };
/** Short grass on the sand: a dull olive in the evening. */
const TUFT: Tone = { hue: 70, saturation: 24, lightness: 27 };

const PLAN_SEED = 8701;
const LIFE_SEED = 8721;

/** The grass at the two edges: narrow, so that the clearing is wide. */
const EDGES: GrassEdge[] = [
  {
    right: false,
    reach: 170,
    waves: [
      { turns: 2, reach: 80, phase: 1.1 },
      { turns: 6, reach: 26, phase: 0.2 },
    ],
  },
  {
    right: true,
    reach: 160,
    waves: [
      { turns: 3, reach: 70, phase: 2.6 },
      { turns: 5, reach: 30, phase: 1.4 },
    ],
  },
];

/**
 * The main road of the nest: out of the trail at the bottom of the picture, down the flight, over the seam and from
 * the top of the tile back to the hill. Its points are on the floor, a little past the two ends of the tile.
 */
function roadOf(): Point[] {
  const start = fromPicture(725, 935);
  return smoothPath(
    [
      start,
      { x: start.x + 30, y: 1700 },
      { x: 760, y: 2050 },
      { x: 700, y: 2450 },
      { x: 860, y: 2850 },
      { x: 800, y: 3260 },
    ],
    20,
  );
}

/** The road at the top of the tile: it goes on from the seam and ends at a side entrance far ahead of the hill. */
function roadAheadOf(): Point[] {
  return smoothPath(
    [
      { x: 800, y: -60 },
      { x: 720, y: 300 },
      { x: 860, y: 640 },
      { x: 780, y: 900 },
    ],
    20,
  );
}

/** The two side trails of the picture: to the right and to the left, then down to a side entrance near the grass. */
function sideTrailsOf(): Point[][] {
  const right = fromPicture(935, 735);
  const left = fromPicture(165, 840);
  return [
    smoothPath(
      [right, { x: right.x + 140, y: right.y + 60 }, { x: 1230, y: 1720 }, { x: 1260, y: 2010 }],
      18,
    ),
    smoothPath(
      [left, { x: left.x - 120, y: left.y + 90 }, { x: 400, y: 1820 }, { x: 360, y: 2120 }],
      18,
    ),
  ];
}

/** The side entrances of the nest: small craters, away from the hill and from each other. */
function entrancesOf(): Spot[] {
  const random = cosmeticRandom(PLAN_SEED);
  const fixed: Spot[] = [
    { center: { x: 1260, y: 2030 }, radius: 30 },
    { center: { x: 360, y: 2140 }, radius: 28 },
    { center: { x: 780, y: 920 }, radius: 34 },
  ];
  const entrances = [...fixed];
  const road = [...roadOf(), ...roadAheadOf()];
  for (let tries = 0; tries < 600 && entrances.length < 8; tries++) {
    const center = onSand(random, EDGES, 140);
    const radius = between(random, 20, 32);
    const free =
      !nearHill(center, radius + 260) &&
      !inGrass(EDGES, center, TILE, radius + 30) &&
      road.every((point) => Math.hypot(point.x - center.x, point.y - center.y) > radius + 90) &&
      clearOf(center, radius + 260, entrances, TILE);
    if (free) entrances.push({ center, radius });
  }
  return entrances;
}

/** True if a place is within `reach` of the middle of the hill. */
function nearHill(place: Point, reach: number): boolean {
  return Math.hypot(place.x - HILL_FLOOR.x, place.y - HILL_FLOOR.y) < reach;
}

/** The trails from the free side entrances to the nearest point of the road. */
function entranceTrailsOf(): Point[][] {
  const random = cosmeticRandom(PLAN_SEED + 1);
  const road = [...roadOf(), ...roadAheadOf()];
  return entrancesOf()
    .slice(3)
    .map(({ center }) => {
      const end = road.reduce((best, point) =>
        Math.hypot(point.x - center.x, point.y - center.y) <
        Math.hypot(best.x - center.x, best.y - center.y)
          ? point
          : best,
      );
      const bend = {
        x: (center.x + end.x) / 2 + between(random, -50, 50),
        y: (center.y + end.y) / 2 + between(random, -70, 70),
      };
      return smoothPath([center, bend, end], 16);
    });
}

/** The pools of low evening sun on the sand: one of them on the clearing in front of the hill. */
const SUN: Spot[] = [
  { center: { x: 820, y: 1700 }, radius: 520 },
  { center: { x: 560, y: 2700 }, radius: 420 },
  { center: { x: 980, y: 500 }, radius: 400 },
];

/** The apron reaches this far from the middle of the hill, in its radius. */
const APRON_REACH = 1.6;

/** The pale apron of sand under the edge of the hill, and the contact shade of the hill at its bottom right. */
function paintApron(sheet: Sheet): void {
  const { context } = sheet;
  // The wide flat foot: pale near the hill, into the sand of the clearing.
  fill(
    context,
    glow(context, HILL_FLOOR, 0, HILL_RADIUS * APRON_REACH, [
      toneColor(APRON, 0, 0.95),
      toneColor(APRON, 0, 0.95),
      toneColor(APRON, -6, 0.55),
      toneColor(APRON, -12, 0),
    ]),
    () => {
      traceOval(context, HILL_FLOOR, HILL_RADIUS * APRON_REACH, HILL_RADIUS * APRON_REACH, 0, 0);
    },
  );
  // The hill stands up: its shade falls on the apron to the bottom right, away from the evening sun.
  const shadeAt = { x: HILL_FLOOR.x + HILL_RADIUS * 0.16, y: HILL_FLOOR.y + HILL_RADIUS * 0.2 };
  fill(
    context,
    glow(context, shadeAt, 0, HILL_RADIUS * 1.18, [
      hsl(24, 40, 12, 0.5),
      hsl(24, 40, 12, 0.5),
      hsl(24, 40, 12, 0.32),
      hsl(24, 40, 12, 0),
    ]),
    () => {
      traceOval(context, shadeAt, HILL_RADIUS * 1.18, HILL_RADIUS * 1.18, 0, 0);
    },
  );
}

/** The far layer: the sand, the apron of the hill, the worn trails, the grass at the edges and the evening sun. */
function paintFloor(random: () => number): Painting {
  const sheet = sandSheet(
    random,
    SAND,
    [
      { tones: SAND_TONES, count: 120, sizes: [70, 220], alpha: 0.42 },
      { tones: [APRON], count: 26, sizes: [90, 200], alpha: 0.22 },
    ],
    { tones: GRAIN_TONES, count: 15000, alpha: 0.28 },
  );
  // Over the clouds and the grains: the edge of the picture of the hill lies on it, in the same pale sand.
  paintApron(sheet);
  paintWornTrails(sheet, [roadOf(), roadAheadOf()], TRAIL, 30);
  paintWornTrails(sheet, sideTrailsOf(), TRAIL, 18);
  paintWornTrails(sheet, entranceTrailsOf(), SAND, 11);
  paintGrassEdges(sheet, random, EDGES);
  paintPools(sheet, random, {
    color: (alpha) => hsl(32, 50, 66, alpha),
    strength: 0.32,
    pools: SUN,
    mode: "overlay",
  });
  return { canvas: softGround(sheet, 0.7, toneColor(SAND, 0)), tile: TILE };
}

/** The outline of the hill on the floor, in its own units: the crumbs lie around it. */
function hillOutline(): Point[] {
  return Array.from({ length: 64 }, (_, index) => {
    const angle = (index / 64) * FULL;
    return { x: Math.cos(angle) * HILL_RADIUS * 0.96, y: Math.sin(angle) * HILL_RADIUS * 0.96 };
  });
}

/**
 * The main road has two busy parts, each with a hole at its end in the middle of the road (the indices of its points),
 * and the road ahead ends in a hole. Without the holes, the ants went into nothing (the user).
 */
const ROAD_SPLIT = [39, 44] as const;
const ROAD_HOLE = 16;

function roadHolesOf(): Point[] {
  const road = roadOf();
  return [road[ROAD_SPLIT[0]], road[ROAD_SPLIT[1]], roadAheadOf().at(-1)].filter(
    (hole) => hole !== undefined,
  );
}

/** The middle layer: the side entrances, the crumbs around the hill, and all that lies on the sand. */
function paintThings(random: () => number): Painting {
  const sheet = thingsSheet();
  const { context } = sheet;
  const entrances = entrancesOf();
  at(context, HILL_FLOOR, 0, () => {
    paintCrumbRing(context, random, hillOutline(), 90, CRUMB);
  });
  for (const { center, radius } of entrances) {
    drawTurned(sheet, random, center, 0, radius * 1.5, (own, ownRandom) => {
      paintNestHole(own, ownRandom, radius, CRUMB);
    });
  }
  for (const center of roadHolesOf()) {
    drawTurned(sheet, random, center, 0, ROAD_HOLE * 1.5, (own, ownRandom) => {
      paintNestHole(own, ownRandom, ROAD_HOLE, CRUMB);
    });
  }
  const road = [...roadOf(), ...roadAheadOf(), ...sideTrailsOf().flat()];
  const keep: Spot[] = [
    ...entrances.map(({ center, radius }) => ({ center, radius: radius * 1.6 })),
    { center: HILL_FLOOR, radius: HILL_RADIUS * 1.08 },
  ];
  const offTrails = (reach: number) => (place: Point) =>
    clearOf(place, reach, keep, TILE) &&
    road.every((point) => Math.hypot(point.x - place.x, point.y - place.y) > reach + 22);
  const sand = (reach: number) => (place: Point) =>
    offTrails(reach)(place) && !inGrass(EDGES, place, TILE, reach * 0.5);
  // Clover at the foot of the grass.
  for (let patch = 0; patch < 10; patch++) {
    const middle = onGrass(random, EDGES);
    for (let leaf = 0; leaf < 10; leaf++) {
      const place = {
        x: middle.x + between(random, -60, 60),
        y: (middle.y + between(random, -50, 50) + TILE) % TILE,
      };
      drawTurned(sheet, random, place, 0, 40, (own, ownRandom) => {
        paintClover(own, ownRandom, between(ownRandom, 13, 20));
      });
    }
  }
  scatter(sheet, random, {
    ...{ count: 26, apart: 130, reach: 46, turned: false },
    where: (own) => onSand(own, EDGES, 60),
    free: sand(40),
    paint: (own, ownRandom) => {
      paintGrassTuft(own, ownRandom, TUFT, between(ownRandom, 0.3, 0.9));
    },
  });
  scatter(sheet, random, {
    ...{ count: 14, apart: 260, reach: 70, turned: false },
    where: (own) => onSand(own, EDGES, 60),
    free: sand(50),
    paint: (own, ownRandom) => {
      paintStone(own, ownRandom, between(ownRandom, 16, 40));
    },
  });
  // Pebbles, many near the hill: the ants carry them out of the nest.
  scatter(sheet, random, {
    ...{ count: 40, apart: 40, reach: 12, turned: false },
    where: (own) => ringAround(own, 1.1, 2.1),
    free: offTrails(8),
    paint: (own, ownRandom) => {
      paintStone(own, ownRandom, between(ownRandom, 4, 9));
    },
  });
  scatter(sheet, random, {
    ...{ count: 50, apart: 60, reach: 12, turned: false },
    where: (own) => onSand(own, EDGES, 30),
    free: offTrails(8),
    paint: (own, ownRandom) => {
      paintStone(own, ownRandom, between(ownRandom, 4, 8));
    },
  });
  // Pine needles and twigs, as on the hill in the picture: many around it, fewer out on the clearing.
  scatter(sheet, random, {
    ...{ count: 30, apart: 70, reach: 40, turned: true },
    where: (own) => ringAround(own, 1.15, 2.4),
    free: offTrails(16),
    paint: (own, ownRandom) => {
      paintNeedles(own, ownRandom, between(ownRandom, 34, 52));
    },
  });
  scatter(sheet, random, {
    ...{ count: 26, apart: 150, reach: 40, turned: true },
    where: (own) => onSand(own, EDGES, 40),
    free: sand(20),
    paint: (own, ownRandom) => {
      paintNeedles(own, ownRandom, between(ownRandom, 34, 52));
    },
  });
  scatter(sheet, random, {
    ...{ count: 6, apart: 180, reach: 80, turned: true },
    where: (own) => ringAround(own, 1.25, 2.3),
    free: offTrails(30),
    paint: (own, ownRandom) => {
      paintTwig(own, ownRandom, between(ownRandom, 60, 120), between(ownRandom, 4, 6));
    },
  });
  scatter(sheet, random, {
    ...{ count: 12, apart: 300, reach: 90, turned: true },
    where: (own) => onSand(own, EDGES, 80),
    free: sand(50),
    paint: (own, ownRandom) => {
      paintTwig(own, ownRandom, between(ownRandom, 70, 150), between(ownRandom, 4, 6));
    },
  });
  scatter(sheet, random, {
    ...{ count: 18, apart: 220, reach: 50, turned: true },
    where: (own) => onSand(own, EDGES, 50),
    free: sand(30),
    paint: (own, ownRandom) => {
      paintDryLeaf(own, ownRandom, between(ownRandom, 40, 66));
    },
  });
  castShade(sheet, SHADE, { x: 5, y: 6 }, 0.55, 1.2);
  return { canvas: sheet.canvas, tile: TILE };
}

/** A place in a ring around the hill, from `inner` to `outer` times its radius. */
function ringAround(random: () => number, inner: number, outer: number): Point {
  const angle = random() * FULL;
  const far = HILL_RADIUS * between(random, inner, outer);
  return { x: HILL_FLOOR.x + Math.cos(angle) * far, y: HILL_FLOOR.y + Math.sin(angle) * far };
}

/**
 * The ants: in both ways on the main road and on the side trails. They come out from under the edge of the hill (its
 * picture is over them, with a soft edge) and go into the side entrances. Single trails go from the side entrances to
 * the road.
 */
function workersOf(): Workers {
  const random = cosmeticRandom(LIFE_SEED);
  const busy: TrailLook = {
    ...NEST_ANTS,
    ends: "holes",
    carriers: 0.5,
    spacing: { least: 9, most: 20 },
  };
  const trails: Trail[] = [
    trailAlong(roadOf().slice(0, ROAD_SPLIT[0] + 1), { ...busy, gap: 12 }),
    trailAlong(roadOf().slice(ROAD_SPLIT[1]), { ...busy, gap: 12 }),
    trailAlong(roadAheadOf(), { ...busy, gap: 12 }),
    ...sideTrailsOf().map((path) => trailAlong(path, busy)),
    ...entranceTrailsOf().map((path) =>
      trailAlong(path, { ...NEST_ANTS, speed: between(random, 13, 18) }),
    ),
  ];
  return workersOn(TILE, trails, LIFE_SEED + 1);
}

/** Columns of gnats dance in the evening light, over the sand of the clearing and away from the hill. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(LIFE_SEED + 2);
  const places: Point[] = [
    { x: 1180, y: 2500 },
    { x: 420, y: 2900 },
    { x: 1150, y: 700 },
  ];
  return {
    ...{ speed: NEST_FORM_SPEED, tile: TILE, light: { kind: "sun" }, lift: 0.12 },
    fliers: places.flatMap((place) => gnatColumn(random, place, 12)),
  };
}

/** The low evening sun: warm, weaker than at noon, and low from the left. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#ffe2c6", strength: 1.9, from: [-0.8, 0.55, 0.8] }],
  around: { color: "#efe2da", strength: 0.84 },
};

/** The form "anthill": the clearing at the hill of the queen in the evening sun. */
export const ANTHILL_ART: SceneArt = {
  ground: { paint: paintFloor, speed: NEST_FORM_SPEED },
  plants: { paint: paintThings, speed: NEST_FORM_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: (random) => paintNearGrass(random, { groups: 10, hue: [62, 84], lengths: [200, 360] }),
  blur: (random) => paintBlurLeaves(random, hsl(40, 30, 8, 0.5)),
  haze: new Color(0.055, 0.036, 0.022),
  lights: LIGHTS,
  dust: DAY_DUST,
  arena: ARENA,
};
