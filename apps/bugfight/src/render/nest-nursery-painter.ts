import { Color } from "three";
import { paintEgg, paintLarva, paintPupa } from "./antnest-painter.ts";
import { heap } from "./antnest-shapes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { castShade, paintPools, scatter, thingsSheet } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
  paintBlurLeaves,
  paintNestHole,
  soften,
  softGround,
  traceLine,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  clearOf,
  hsl,
  toneColor,
  wrapShifts,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import { paintGrassTuft } from "./plant-brushes.ts";
import {
  inGrass,
  NEST_ANTS,
  NEST_FORM_SPEED,
  NEST_TILE,
  onSand,
  paintCracks,
  paintDryLeaf,
  paintGrassEdges,
  paintNearGrass,
  paintPit,
  paintStone,
  paintTwig,
  paintWornTrails,
  pitFloor,
  pitRim,
  sandSheet,
  SHADE,
  type Context,
  type GrassEdge,
  type Pit,
} from "./nest-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { smoothPath, trailAlong, workersOn, type Trail, type Workers } from "./workers.ts";

/**
 * The painter of the form "nursery" of the ant nest: the red pit of the pupae on the painted map of chapter 1. In the
 * warm afternoon, the ants carry their brood up out of the nest into the sun: it grows faster in the warmth. The ground
 * is red brown clay, dry and cracked into plates in some places. Shallow sunning pits hold rows and piles of cocoons,
 * and some hold eggs or larvae. Under the edge of flat, warm stones lie more cocoons. Narrow edges of dry grass stand at
 * the sides. The clay is dull: no part of it is pink, and the cream of the brood stays darker than the seeds of Seven.
 */

const TILE = NEST_TILE;

/** The red brown clay: dull, never pink. */
const CLAY: Tone = { hue: 18, saturation: 30, lightness: 29 };
const CLAY_TONES: Tone[] = [
  { hue: 20, saturation: 32, lightness: 32 },
  { hue: 16, saturation: 28, lightness: 25 },
  { hue: 24, saturation: 26, lightness: 31 },
  { hue: 14, saturation: 26, lightness: 22 },
  { hue: 28, saturation: 22, lightness: 30 },
];
const GRAINS: Tone[] = [
  { hue: 14, saturation: 26, lightness: 18 },
  { hue: 18, saturation: 28, lightness: 24 },
  { hue: 22, saturation: 28, lightness: 30 },
  { hue: 26, saturation: 26, lightness: 35 },
];
/** The plates of the dry clay: a little lighter than the clay, with dark gaps between them. */
const PLATE: Tone = { hue: 22, saturation: 28, lightness: 33 };
/** The floor of a sunning pit: fine, warm sand that the ants brought up. */
const PIT_FLOOR: Tone = { hue: 26, saturation: 30, lightness: 33 };
const PIT_WALL: Tone = { hue: 18, saturation: 30, lightness: 28 };
const CRUMB: Tone = { hue: 22, saturation: 28, lightness: 35 };
/** The warm flat stones. */
const FLAT_STONE: Tone = { hue: 22, saturation: 16, lightness: 28 };
/** The small pebbles: warm gray, so that nothing cool stands out on the red clay. */
const PEBBLE: Tone = { hue: 22, saturation: 12, lightness: 32 };
/** Dry grass of the afternoon. */
const DRY_GRASS: Tone[] = [
  { hue: 70, saturation: 26, lightness: 16 },
  { hue: 64, saturation: 28, lightness: 22 },
  { hue: 58, saturation: 28, lightness: 27 },
  { hue: 50, saturation: 26, lightness: 31 },
  { hue: 44, saturation: 22, lightness: 35 },
];
const TUFT: Tone = { hue: 60, saturation: 22, lightness: 28 };

const PLAN_SEED = 8501;
const LIFE_SEED = 8511;

/** Narrow edges of dry grass at the two sides. */
const EDGES: GrassEdge[] = [
  {
    right: false,
    reach: 130,
    waves: [
      { turns: 2, reach: 70, phase: 2.6 },
      { turns: 6, reach: 22, phase: 0.9 },
    ],
  },
  {
    right: true,
    reach: 150,
    waves: [
      { turns: 3, reach: 60, phase: 0.2 },
      { turns: 5, reach: 26, phase: 1.8 },
    ],
  },
];

/** What a sunning pit holds. */
type Brood = "pupae" | "eggs" | "larvae" | "mixed";

/** A sunning pit: its middle, its size along x and y, its turn and what it holds. */
type SunPit = { center: Point; wide: number; high: number; angle: number; brood: Brood };

const BROODS: Brood[] = ["pupae", "pupae", "eggs", "pupae", "larvae", "mixed", "pupae"];

/** The sunning pits: some large ones, apart from each other and from the grass. */
function pitsOf(): SunPit[] {
  const random = cosmeticRandom(PLAN_SEED);
  const pits: SunPit[] = [];
  for (let tries = 0; tries < 500 && pits.length < BROODS.length; tries++) {
    const center = onSand(random, EDGES, 220);
    const wide = between(random, 95, 160);
    const high = wide * between(random, 0.6, 0.85);
    const spots = pits.map((pit) => ({ center: pit.center, radius: pit.wide }));
    if (!inGrass(EDGES, center, TILE, wide + 40) && clearOf(center, wide + 230, spots, TILE)) {
      pits.push({
        center,
        wide,
        high,
        angle: between(random, -0.5, 0.5),
        brood: BROODS[pits.length] ?? "pupae",
      });
    }
  }
  return pits;
}

/** The holes of the nest, from which the ants carry the brood up. */
function holesOf(): Spot[] {
  const random = cosmeticRandom(PLAN_SEED + 1);
  const pits = pitsOf().map(({ center, wide }) => ({ center, radius: wide * 1.2 }));
  const holes: Spot[] = [];
  for (let tries = 0; tries < 500 && holes.length < 6; tries++) {
    const center = onSand(random, EDGES, 180);
    const radius = between(random, 22, 32);
    if (
      !inGrass(EDGES, center, TILE, 60) &&
      clearOf(center, radius + 60, pits, TILE) &&
      clearOf(center, radius + 300, holes, TILE)
    ) {
      holes.push({ center, radius });
    }
  }
  return holes;
}

/** The flat stones, warm in the sun: the ants lay cocoons at their edge. */
function stonesOf(): Spot[] {
  const random = cosmeticRandom(PLAN_SEED + 2);
  const keep = [
    ...pitsOf().map(({ center, wide }) => ({ center, radius: wide * 1.1 })),
    ...holesOf().map(({ center, radius }) => ({ center, radius: radius * 2 })),
  ];
  const stones: Spot[] = [];
  for (let tries = 0; tries < 400 && stones.length < 4; tries++) {
    const center = onSand(random, EDGES, 160);
    const radius = between(random, 38, 58);
    if (
      !inGrass(EDGES, center, TILE, radius) &&
      clearOf(center, radius + 30, keep, TILE) &&
      clearOf(center, radius + 400, stones, TILE)
    ) {
      stones.push({ center, radius });
    }
  }
  return stones;
}

/** The trails of the ants: from each hole to its nearest two pits or stones. */
function pathsOf(): Point[][] {
  const random = cosmeticRandom(PLAN_SEED + 3);
  const goals = [
    ...pitsOf().map(({ center, wide }) => ({ center, radius: wide * 0.55 })),
    ...stonesOf().map(({ center, radius }) => ({ center, radius: radius * 1.05 })),
  ];
  return holesOf().flatMap(({ center }) =>
    goals
      .map((goal) => ({
        goal,
        far: Math.hypot(goal.center.x - center.x, goal.center.y - center.y),
      }))
      .filter(({ far }) => far < 900)
      .sort((one, two) => one.far - two.far)
      .slice(0, 2)
      .map(({ goal }) => {
        const angle = Math.atan2(center.y - goal.center.y, center.x - goal.center.x);
        const end = away(goal.center, angle, goal.radius);
        const bend = {
          x: (center.x + end.x) / 2 + between(random, -60, 60),
          y: (center.y + end.y) / 2 + between(random, -50, 50),
        };
        return smoothPath([center, bend, end], 16);
      }),
  );
}

/**
 * The corners of one plate of dry clay: an angular piece with straight edges, as dry mud breaks. Neighbors in the grid
 * of the plates nearly touch, and the narrow gaps between them are the cracks.
 */
function plateCorners(random: () => number, at: Point, size: number): Point[] {
  const turn = random() * FULL;
  const count = 5 + Math.floor(random() * 3);
  return Array.from({ length: count }, (_, index) => {
    const angle = turn + ((index + between(random, -0.25, 0.25)) * FULL) / count;
    return away(at, angle, size * between(random, 0.85, 1.12));
  });
}

/**
 * Paints a patch of dry clay that cracked into plates: dark narrow cracks, and between them flat plates that are a little
 * lighter, with a light upper left edge where they curl up. The patch fades out at its edge. (The first plates were
 * round blobs with wide dark rims: they looked like cobbles.)
 */
function paintPlates(sheet: Sheet, random: () => number, center: Point, radius: number): void {
  const { context, tile } = sheet;
  const step = between(random, 30, 42);
  const plates: { at: Point; size: number; fade: number }[] = [];
  for (let y = -radius; y <= radius; y += step * 0.86) {
    const row = Math.round((y + radius) / (step * 0.86));
    for (let x = -radius; x <= radius; x += step) {
      const at = {
        x: center.x + x + (row % 2) * step * 0.5 + between(random, -5, 5),
        y: center.y + y + between(random, -5, 5),
      };
      const far = Math.hypot(at.x - center.x, at.y - center.y) / radius;
      if (far < 1) plates.push({ at, size: step * between(random, 0.42, 0.5), fade: 1 - far ** 2 });
    }
  }
  const shapes = plates.map((plate) => ({
    ...plate,
    shape: plateCorners(random, plate.at, plate.size * 1.2),
  }));
  for (const [color, by, part] of [
    [hsl(16, 30, 12, 0.4), 0, 1.04],
    [toneColor(PLATE, 0, 0.42), 0, 1],
    [toneColor(PLATE, 5, 0.22), -1.5, 0.8],
  ] as const) {
    for (const strong of [0.33, 0.66, 1]) {
      context.globalAlpha = strong;
      fill(context, color, () => {
        for (const { shape, at, fade } of shapes) {
          if (fade > strong || fade <= strong - 0.34) continue;
          for (const shift of wrapShifts(at.y, step, tile)) {
            traceLine(
              context,
              shape.map(({ x, y }) => ({
                x: at.x + (x - at.x) * part + by,
                y: at.y + (y - at.y) * part + by,
              })),
              shift,
              true,
            );
          }
        }
      });
    }
  }
  context.globalAlpha = 1;
}

/** The far layer: the clay, the patches of dry plates, the trails of the ants, the grass and the warm sun. */
function paintFloor(random: () => number): Painting {
  const sheet = sandSheet(
    random,
    CLAY,
    [{ tones: CLAY_TONES, count: 130, sizes: [70, 230], alpha: 0.45 }],
    { tones: GRAINS, count: 15000, alpha: 0.3 },
  );
  const pits = pitsOf().map(({ center, wide }) => ({ center, radius: wide * 1.3 }));
  for (let patch = 0; patch < 7; patch++) {
    const center = onSand(random, EDGES, 200);
    if (!clearOf(center, 80, pits, TILE)) continue;
    paintPlates(sheet, random, center, between(random, 110, 190));
  }
  paintWornTrails(sheet, pathsOf(), CLAY, 11);
  paintCracks(sheet, random, 36, (own) => onSand(own, EDGES), hsl(16, 28, 11, 0.45));
  paintGrassEdges(sheet, random, EDGES, DRY_GRASS);
  paintPools(sheet, random, {
    color: (alpha) => hsl(30, 46, 70, alpha),
    strength: 0.3,
    pools: [
      { center: { x: 820, y: 600 }, radius: 420 },
      { center: { x: 700, y: 1700 }, radius: 400 },
      { center: { x: 900, y: 2650 }, radius: 430 },
    ],
    mode: "overlay",
  });
  return { canvas: softGround(sheet, 0.7, toneColor(CLAY, 0)), tile: TILE };
}

/** The middle of the floor of a pit, in the units of the pit. */
function floorMiddle(pit: Pit): Point {
  const points = pitFloor(pit);
  const sum = points.reduce((all, { x, y }) => ({ x: all.x + x, y: all.y + y }), { x: 0, y: 0 });
  return { x: sum.x / points.length, y: sum.y / points.length };
}

/** A pile of brood: more of them near the middle, the ones at the top left of the pile a little lighter. */
function paintPile(
  context: Context,
  random: () => number,
  middle: Point,
  reach: number,
  count: number,
  paint: typeof paintPupa,
): void {
  for (const place of heap(random, middle, reach, 0.8, count)) {
    const dx = (place.x - middle.x) / reach;
    const dy = (place.y - middle.y) / reach;
    const lift = 2.5 * Math.max(1 - Math.hypot(dx, dy), 0) - 2.5 * (dx + dy) - 4;
    paint(context, random, place, 0, lift);
  }
}

/** Rows of cocoons on the floor of a pit: the ants lay them side by side. */
function paintRows(context: Context, random: () => number, middle: Point, wide: number): void {
  for (let row = -1; row <= 1; row++) {
    const count = Math.round(wide / 11);
    for (let index = 0; index < count; index++) {
      const place = {
        x: middle.x + (index - count / 2) * 10 + between(random, -2, 2),
        y: middle.y + row * 14 + between(random, -2, 2),
      };
      paintPupa(context, random, place, 0, row * -2);
    }
  }
}

/** What lies on the floor of a pit. */
function paintBrood(context: Context, random: () => number, pit: Pit, sun: SunPit): void {
  const middle = floorMiddle(pit);
  const reach = sun.wide * pit.floorPart * 0.55;
  switch (sun.brood) {
    case "pupae":
      paintRows(context, random, { x: middle.x - reach * 0.2, y: middle.y - reach * 0.35 }, reach);
      paintPile(
        context,
        random,
        { x: middle.x + reach * 0.3, y: middle.y + reach * 0.35 },
        reach * 0.55,
        70,
        paintPupa,
      );
      return;
    case "eggs":
      paintPile(context, random, middle, reach * 0.7, 160, paintEgg);
      return;
    case "larvae":
      paintPile(context, random, middle, reach * 0.65, 30, paintLarva);
      return;
    case "mixed":
      paintPile(
        context,
        random,
        { x: middle.x - reach * 0.35, y: middle.y },
        reach * 0.4,
        60,
        paintEgg,
      );
      paintPile(
        context,
        random,
        { x: middle.x + reach * 0.35, y: middle.y + reach * 0.1 },
        reach * 0.4,
        30,
        paintPupa,
      );
      return;
  }
}

/** The middle layer: the sunning pits with the brood, the holes, the warm stones and the small things of the ground. */
function paintThings(random: () => number): Painting {
  const sheet = thingsSheet();
  const pits = pitsOf();
  const holes = holesOf();
  const stones = stonesOf();
  const keep: Spot[] = [
    ...pits.map(({ center, wide }) => ({ center, radius: wide * 1.15 })),
    ...holes.map(({ center, radius }) => ({ center, radius: radius * 1.6 })),
    ...stones.map(({ center, radius }) => ({ center, radius: radius * 1.3 })),
  ];
  const free = (reach: number) => (place: Point) =>
    clearOf(place, reach, keep, TILE) && !inGrass(EDGES, place, TILE, reach * 0.5);
  for (const sun of pits) {
    const pit: Pit = {
      rim: pitRim(random, sun.wide, sun.high),
      floorPart: 0.74,
      floor: PIT_FLOOR,
      wall: PIT_WALL,
      roots: 2,
    };
    drawTurned(sheet, random, sun.center, sun.angle, sun.wide * 1.4, (context, own) => {
      paintPit(context, own, pit, (inner) => {
        paintBrood(inner, own, pit, sun);
      });
    });
  }
  for (const { center, radius } of holes) {
    drawTurned(sheet, random, center, 0, radius * 1.5, (context, own) => {
      paintNestHole(context, own, radius, CRUMB);
    });
  }
  // The warm flat stones, with cocoons along their lit edge at the bottom right, in the warmth.
  for (const { center, radius } of stones) {
    drawTurned(sheet, random, center, 0, radius * 1.6, (context, own) => {
      for (let index = 0; index < 22; index++) {
        const turn = between(own, -0.4, 1.9);
        const place = away({ x: 0, y: 0 }, turn, radius * between(own, 0.95, 1.2));
        paintPupa(context, own, place, 0, -2);
      }
      paintStone(context, own, radius, FLAT_STONE);
    });
  }
  // Cocoons and eggs that the ants put down on the way.
  scatter(sheet, random, {
    ...{ count: 30, apart: 70, reach: 16, turned: false },
    where: (own) => onSand(own, EDGES, 150),
    free: free(16),
    paint: (context, own) => {
      if (own() < 0.6) paintPupa(context, own, { x: 0, y: 0 }, 0, -3);
      else
        for (let egg = 0; egg < 5; egg++)
          paintEgg(context, own, away({ x: 0, y: 0 }, own() * FULL, 5), 0, -3);
    },
  });
  scatter(sheet, random, {
    ...{ count: 24, apart: 130, reach: 46, turned: false },
    where: (own) => onSand(own, EDGES, 60),
    free: free(40),
    paint: (context, own) => {
      paintGrassTuft(context, own, TUFT, between(own, 0.2, 0.8));
    },
  });
  scatter(sheet, random, {
    ...{ count: 60, apart: 50, reach: 14, turned: false },
    where: (own) => onSand(own, EDGES, 30),
    free: free(10),
    paint: (context, own) => {
      paintStone(context, own, between(own, 4, 10), PEBBLE);
    },
  });
  scatter(sheet, random, {
    ...{ count: 9, apart: 340, reach: 90, turned: true },
    where: (own) => onSand(own, EDGES, 80),
    free: free(50),
    paint: (context, own) => {
      paintTwig(context, own, between(own, 70, 140), between(own, 4, 6));
    },
  });
  scatter(sheet, random, {
    ...{ count: 10, apart: 300, reach: 50, turned: true },
    where: (own) => onSand(own, EDGES, 50),
    free: free(30),
    paint: (context, own) => {
      paintDryLeaf(context, own, between(own, 40, 62));
    },
  });
  castShade(sheet, SHADE, { x: 4, y: 5 }, 0.55, 1.2);
  return { canvas: sheet.canvas, tile: TILE };
}

/** The ants that carry the brood from the holes to the pits and to the warm stones. */
function workersOf(): Workers {
  const random = cosmeticRandom(LIFE_SEED);
  const trails: Trail[] = pathsOf().map((path) =>
    trailAlong(path, {
      ...NEST_ANTS,
      speed: between(random, 12, 16),
      load: "brood",
      carried: "out",
      carriers: 0.6,
      spacing: { least: 9, most: 22 },
    }),
  );
  return workersOn(TILE, trails, LIFE_SEED + 1);
}

/** The warm light of the late afternoon. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#ffe9d6", strength: 1.95, from: [-0.6, 0.8, 1] }],
  around: { color: "#f4e6dc", strength: 0.86 },
};

/** A soft warm glow at the edges of the near layer: the low sun through the grass. */
function warmEdges(sheet: Sheet): void {
  const glowSheet = createSheet(128, 256, sheet.tile);
  fill(glowSheet.context, hsl(26, 40, 30, 0.12), () => {
    glowSheet.context.rect(-20, 0, 120, sheet.tile);
  });
  sheet.context.drawImage(soften(glowSheet, 4), 0, 0, WIDTH, sheet.tile);
}

/** The form "nursery": the pit of the pupae in the warm afternoon. */
export const NURSERY_ART: SceneArt = {
  ground: { paint: paintFloor, speed: NEST_FORM_SPEED },
  plants: { paint: paintThings, speed: NEST_FORM_SPEED },
  workers: workersOf,
  fliers: null,
  near: (random) =>
    paintNearGrass(random, { groups: 10, hue: [48, 70], lengths: [200, 380] }, warmEdges),
  blur: (random) => paintBlurLeaves(random, hsl(40, 30, 8, 0.5)),
  haze: new Color(0.06, 0.03, 0.02),
  lights: LIGHTS,
  dust: 0.16,
};
