import { Color } from "three";
import { smoothBetween, wallDepth, wallInset, type Walls } from "./cave-form-shapes.ts";
import {
  CAVE_FORM_SPEED,
  groundNoise,
  groundThings,
  layPools,
  paintBoulder,
  paintNearRock,
  reliefSheet,
  shade,
  type Pool,
  type Random,
} from "./cave-form-kit.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { butterflies, gnatColumn, type Fliers } from "./fliers.ts";
import { branch, winding } from "./forest-form-shapes.ts";
import {
  FORM_TILE,
  onTile,
  paintMossOnWood,
  paintWood,
  scatter,
  thingsSheet,
} from "./forest-kit.ts";
import { paintAir } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  FULL,
  softGround,
  stroke,
  traceLeaf,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import {
  away,
  between,
  hsl,
  leaf,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintFern, paintGrassTuft, paintMossCushion } from "./plant-brushes.ts";
import { paintFallenLeaf, paintGravel } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { loneSpiders, trailAlong, workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the form "mouth" of the cave: the entrance, in broad daylight. The ground is trodden earth with grit.
 * Grass and ferns grow at its sides, the roots of an old tree come over the rock, and the wind blows dry leaves in. The
 * sun falls in large pools through the leaves outside. It is the last green place of the chapter.
 */

const TILE = FORM_TILE;
const WALLS: Walls = {
  inset: 150,
  left: [
    { turns: 2, reach: 52, phase: 0.4 },
    { turns: 5, reach: 24, phase: 2.2 },
    { turns: 13, reach: 9, phase: 1 },
  ],
  right: [
    { turns: 2, reach: 48, phase: 3.1 },
    { turns: 5, reach: 26, phase: 0.7 },
    { turns: 11, reach: 9, phase: 4 },
  ],
};

const EARTH: Tone[] = [
  { hue: 26, saturation: 24, lightness: 14 },
  { hue: 31, saturation: 22, lightness: 29 },
  { hue: 37, saturation: 21, lightness: 44 },
];
const ROCK: Tone[] = [
  { hue: 170, saturation: 9, lightness: 9 },
  { hue: 120, saturation: 7, lightness: 27 },
  { hue: 70, saturation: 9, lightness: 42 },
];
const MOSSY: Tone[] = [
  { hue: 100, saturation: 26, lightness: 12 },
  { hue: 88, saturation: 26, lightness: 25 },
  { hue: 76, saturation: 28, lightness: 38 },
];
const PEBBLES: Tone[] = [
  { hue: 34, saturation: 12, lightness: 27 },
  { hue: 60, saturation: 6, lightness: 31 },
  { hue: 24, saturation: 16, lightness: 22 },
];
const STONE: Tone = { hue: 90, saturation: 6, lightness: 30 };
const MOSS: Tone[] = [
  { hue: 92, saturation: 30, lightness: 23 },
  { hue: 104, saturation: 26, lightness: 19 },
];
const GRASS: Tone = { hue: 88, saturation: 30, lightness: 26 };
const FERN: Tone = { hue: 100, saturation: 30, lightness: 25 };
const WOOD: Tone = { hue: 26, saturation: 18, lightness: 25 };
const DRY: Tone[] = [
  { hue: 26, saturation: 38, lightness: 28 },
  { hue: 18, saturation: 36, lightness: 23 },
  { hue: 32, saturation: 34, lightness: 34 },
  { hue: 14, saturation: 30, lightness: 19 },
];
const SUN: Tone = { hue: 62, saturation: 34, lightness: 72 };

/** The pools of sun on the ground: the flight goes through one after the other. */
const POOLS: Pool[] = [
  { at: { x: 620, y: 420 }, radius: 520, tone: SUN, strength: 0.34, squash: 0.62, angle: 0.7 },
  { at: { x: 1120, y: 1240 }, radius: 440, tone: SUN, strength: 0.3, squash: 0.6, angle: 0.8 },
  { at: { x: 480, y: 1960 }, radius: 480, tone: SUN, strength: 0.33, squash: 0.66, angle: 0.75 },
  { at: { x: 1060, y: 2760 }, radius: 540, tone: SUN, strength: 0.32, squash: 0.6, angle: 0.7 },
];

/** How far out of the rock a place is: a place on the ground near a wall. */
function atWall(random: Random, reach: number): Point {
  const y = random() * TILE;
  const right = random() < 0.5;
  const far = wallInset(WALLS, y, TILE, right) + reach * random() ** 1.6 - 20;
  return { x: right ? WIDTH - far : far, y };
}

/** The far layer: the earth with its grit, the rock at the sides, and moss where both meet. */
function paintFloor(random: Random): Painting {
  const depth = wallDepth(WALLS, TILE);
  const { wide, rough, fine } = groundNoise(random);
  /** How green a place is: the moss creeps over the earth with a torn, soft edge. */
  const greenAt = (x: number, y: number) =>
    smoothBetween(
      0.46,
      0.7,
      wide(x, y) + 0.2 * smoothBetween(330, 0, -depth(x, y)) + 0.3 * (fine(x, y) - 0.5),
    );
  const sheet = reliefSheet({
    height: (x, y) => {
      const rock = smoothBetween(-26, 70, depth(x, y) + 60 * (rough(x, y) - 0.5));
      return (
        rock * (90 + 130 * rough(x, y)) + (1 - rock) * 46 * wide(x, y) + (5 + 9 * rock) * fine(x, y)
      );
    },
    material: (x, y) => {
      const rock = smoothBetween(-10, 46, depth(x, y) + 60 * (rough(x, y) - 0.5));
      return (1 - rock) * (1 + greenAt(x, y));
    },
    ramps: [ROCK, EARTH, MOSSY],
    flat: 0.46,
    steep: 1.5,
    light: (x, y) => 0.5 * (rough(x, y) - 0.5) - 0.24 * smoothBetween(20, 190, depth(x, y)),
  });
  paintGravel(sheet, random, {
    count: 2600,
    sizes: [2, 8],
    tones: PEBBLES,
    where: (own) => ({ x: own() * WIDTH, y: own() * TILE }),
    shade: shade(0.34),
  });
  // Short grass on the green: a carpet of small blades, each with its own light.
  for (const lift of [-5, 2, 9]) {
    stroke(sheet.context, toneColor(GRASS, lift, 0.5), 1.8, () => {
      for (let blade = 0; blade < 5200; blade++) {
        const at = { x: random() * WIDTH, y: between(random, 0.004, 0.996) * TILE };
        if (depth(at.x, at.y) > 10 || random() > greenAt(at.x, at.y)) continue;
        const end = away(at, random() * FULL, between(random, 5, 13));
        sheet.context.moveTo(at.x, at.y);
        sheet.context.lineTo(end.x, end.y);
      }
    });
  }
  layPools(sheet, POOLS, "soft-light");
  layPools(
    sheet,
    POOLS.map((pool) => ({ ...pool, strength: pool.strength * 0.5 })),
    "source-over",
  );
  return {
    canvas: softGround(sheet, 0.6, toneColor({ hue: 30, saturation: 20, lightness: 24 }, 0)),
    tile: TILE,
  };
}

/** The middle layer: roots over the ground, stones, moss, grass, ferns, and heaps of dry leaves at the walls. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { context } = sheet;
  for (let index = 0; index < 9; index++) {
    const right = index % 2 === 1;
    const y = ((index + random()) * TILE) / 9;
    const start = { x: right ? WIDTH + 20 : -20, y };
    const heading = (right ? Math.PI : 0) + between(random, -0.45, 0.45);
    const long = between(random, 300, 520);
    const wood = branch(
      random,
      winding(random, start, heading, long, 6, 0.5),
      between(random, 34, 54),
      5,
      0.6,
    );
    const seed = Math.floor(random() * 1e6);
    onTile(sheet, wood.points, 60, () => {
      const own = cosmeticRandom(seed);
      paintWood(context, own, wood, WOOD, 6);
      paintMossOnWood(context, own, wood, MOSS, 5);
    });
    // A thinner root that forks off.
    const fork = wood.points[Math.floor(wood.points.length * 0.4)];
    if (fork === undefined) continue;
    const thin = branch(
      random,
      winding(
        random,
        fork,
        heading + between(random, 0.4, 0.8) * (random() < 0.5 ? -1 : 1),
        long * 0.55,
        4,
        0.5,
      ),
      17,
      3,
      0.5,
    );
    onTile(sheet, thin.points, 40, () => {
      paintWood(context, cosmeticRandom(seed + 1), thin, WOOD, 3);
    });
  }
  scatter(sheet, random, {
    count: 46,
    apart: 60,
    where: (own) => atWall(own, 240),
    reach: 70,
    turned: false,
    paint: (inner, own) => {
      paintBoulder(inner, own, between(own, 14, 46), { ...STONE, lightness: between(own, 24, 34) });
    },
  });
  scatter(sheet, random, {
    count: 44,
    apart: 44,
    where: (own) => atWall(own, 150),
    reach: 60,
    turned: false,
    paint: (inner, own) => {
      paintMossCushion(inner, own, between(own, 16, 38), 0.6, MOSS);
    },
  });
  scatter(sheet, random, {
    count: 74,
    apart: 40,
    where: (own) =>
      own() < 0.86 ? atWall(own, 210) : { x: between(own, 380, WIDTH - 380), y: own() * TILE },
    reach: 60,
    turned: false,
    paint: (inner, own) => {
      paintGrassTuft(inner, own, GRASS, 0.7);
    },
  });
  scatter(sheet, random, {
    count: 24,
    apart: 120,
    where: (own) => atWall(own, 130),
    reach: 130,
    turned: false,
    paint: (inner, own) => {
      paintFern(inner, own, FERN, 0.8, between(own, 1.4, 2.2));
    },
  });
  // The wind blows the dry leaves to the walls: they lie in drifts there, and single ones lie in the middle.
  const leafOn = (at: Point) => {
    const size = between(random, 26, 48);
    drawTurned(sheet, random, at, random() * FULL, size, (inner, own) => {
      paintFallenLeaf(inner, own, size, pick(own, DRY, WOOD), own() < 0.3);
    });
  };
  for (let drift = 0; drift < 15; drift++) {
    const heart = atWall(random, 90);
    for (let index = 0; index < 11; index++) {
      const at = away(heart, random() * FULL, 74 * Math.sqrt(random()));
      leafOn({ x: at.x, y: (at.y + TILE) % TILE });
    }
  }
  for (let index = 0; index < 34; index++)
    leafOn({ x: between(random, 260, WIDTH - 260), y: random() * TILE });
  layPools(
    sheet,
    POOLS.map((pool) => ({ ...pool, strength: pool.strength * 0.7 })),
    "source-atop",
  );
  return groundThings(sheet, 9, 0.55);
}

/** The near layer: the lip of the rock at the two sides, with ivy and grass that hang down from outside. */
function paintNear(random: Random): Painting {
  return paintNearRock(random, {
    tile: 3400,
    tone: { hue: 130, saturation: 9, lightness: 15 },
    inset: 52,
    bend: 34,
    lumps: [26, 54],
    light: 0.3,
    more: (sheet, own, edge) => {
      const { context, tile } = sheet;
      for (let strand = 0; strand < 20; strand++) {
        const right = strand % 2 === 1;
        const start = edge(((strand + own()) / 20) * tile, right);
        const way = winding(
          own,
          start,
          (right ? Math.PI : 0) + between(own, -0.9, 0.9),
          between(own, 90, 190),
          5,
          0.6,
        );
        for (const shift of wrapShifts(start.y, 220, tile)) {
          stroke(context, hsl(60, 18, 13), 4, () => {
            way.forEach((point, index) => {
              if (index === 0) context.moveTo(point.x, point.y + shift);
              else context.lineTo(point.x, point.y + shift);
            });
          });
          way.slice(1).forEach((point, index) => {
            for (const side of [-1, 1]) {
              const shape = leaf(point, side * 1.1 + index, 34, 24, 3 * side);
              fill(context, hsl(98 + 8 * side, 26, 17 + 3 * (index % 3)), () => {
                traceLeaf(context, shape, shift);
              });
            }
          });
        }
      }
    },
  });
}

/** Butterflies at the sides, and gnats that dance in the pools of sun. */
function mouthFliers(): Fliers {
  const random = cosmeticRandom(8101);
  return {
    speed: CAVE_FORM_SPEED,
    tile: TILE,
    light: { kind: "sun" },
    lift: 0.3,
    fliers: [
      ...butterflies(random, "speckled-wood", [
        { center: { x: 420, y: 500 }, reach: 150, pair: false },
        { center: { x: 1200, y: 1500 }, reach: 140, pair: true },
        { center: { x: 400, y: 2500 }, reach: 150, pair: false },
      ]),
      ...POOLS.flatMap(({ at }) => gnatColumn(random, { x: at.x < 800 ? 330 : 1280, y: at.y }, 8)),
    ],
  };
}

/** A line of ants that goes along each wall, and some spiders: the first ones of the cave. */
function mouthWalkers(): Workers {
  const random = cosmeticRandom(8102);
  const lines = [
    [300, 260, 380, 330, 420],
    [1290, 1340, 1210, 1260, 1190],
  ].map((places, index) =>
    trailAlong(winding(random, { x: places[0] ?? 300, y: 300 + index * 1500 }, 1.57, 760, 7, 0.4), {
      gap: 16,
      ends: "holes",
      speed: 15,
      opacity: 0.9,
      spacing: { least: 20, most: 60 },
      carriers: 0.35,
      load: "grain",
      carried: "back",
      walker: "ant",
      gait: null,
    }),
  );
  const spiders = loneSpiders(random, {
    tile: TILE,
    count: 6,
    left: 300,
    right: WIDTH - 300,
    keepFree: [],
  });
  return workersOn(TILE, [...lines, ...spiders], 8103);
}

/** Daylight that comes in from outside: warm and strong from the top left. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fffaea", strength: 2.1, from: [-0.6, 0.8, 1] }],
  around: { color: "#eaf2e4", strength: 0.9 },
};

/** A dry leaf in the wind, around the origin. */
function driftLeaf(
  context: CanvasRenderingContext2D,
  random: Random,
  tone: Tone,
  narrow: boolean,
): void {
  paintFallenLeaf(context, random, 0.86, tone, narrow);
}

/** The form "mouth": the entrance of the cave in the daylight. */
export const MOUTH_ART: SceneArt = {
  ground: { paint: paintFloor, speed: CAVE_FORM_SPEED },
  plants: { paint: paintThings, speed: CAVE_FORM_SPEED },
  workers: mouthWalkers,
  fliers: mouthFliers,
  near: paintNear,
  blur: (random) =>
    paintAir(random, {
      shafts: { count: 7, hue: 64, saturation: 36, lightness: 78, strength: 0.09 },
      clouds: {
        count: 4,
        color: { hue: 70, saturation: 20, lightness: 80 },
        strength: 0.05,
        edge: 200,
      },
    }),
  haze: new Color(0.03, 0.032, 0.018),
  lights: LIGHTS,
  dust: 0.2,
  water: {
    drifters: {
      paints: [
        (context, random) => {
          driftLeaf(context, random, { hue: 26, saturation: 36, lightness: 32 }, false);
        },
        (context, random) => {
          driftLeaf(context, random, { hue: 16, saturation: 34, lightness: 26 }, false);
        },
        (context, random) => {
          driftLeaf(context, random, { hue: 34, saturation: 32, lightness: 36 }, true);
        },
      ],
      count: 9,
      sizes: [24, 40],
      down: 46,
      side: 34,
      swing: 26,
      turns: 0.12,
    },
  },
};
