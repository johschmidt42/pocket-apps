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
  GRAY_SILK,
  groundNoise,
  groundThings,
  layPools,
  paintBoulder,
  paintFunnel,
  paintNearRock,
  paintSilk,
  putCocoon,
  reliefSheet,
  shade,
  type Prey,
  type Random,
} from "./cave-form-kit.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FORM_TILE, onTile, scatter, thingsSheet } from "./forest-kit.ts";
import { paintAir } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import { drawTurned, FULL, softGround, stroke, WIDTH, type Painting } from "./paint-canvas.ts";
import {
  away,
  between,
  hsl,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintGravel } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { loneSpiders, workersOn } from "./workers.ts";

/**
 * The painter of the form "silk" of the cave: galleries where spiders worked for a hundred years. Gray sheets of silk hang
 * from wall to wall like old curtains, one behind the other, and great funnel webs open in the walls. Wrapped prey lies in
 * them. The dark rock shows through the holes. All silk moves a little in the breath of the cave.
 */

const TILE = FORM_TILE;
const WALLS: Walls = {
  inset: 160,
  left: [
    { turns: 2, reach: 44, phase: 5 },
    { turns: 5, reach: 22, phase: 1.1 },
  ],
  right: [
    { turns: 2, reach: 44, phase: 1.6 },
    { turns: 4, reach: 24, phase: 3.9 },
  ],
};

const ROCK: Tone[] = [
  { hue: 214, saturation: 18, lightness: 5 },
  { hue: 208, saturation: 12, lightness: 14 },
  { hue: 202, saturation: 9, lightness: 24 },
  { hue: 198, saturation: 8, lightness: 36 },
];
/** Rock under old, dusty silk: gray and soft. */
const DUSTY: Tone[] = [
  { hue: 210, saturation: 8, lightness: 13 },
  { hue: 206, saturation: 6, lightness: 26 },
  { hue: 204, saturation: 6, lightness: 40 },
];
const STONE: Tone = { hue: 206, saturation: 8, lightness: 23 };
const COCOON: Tone = { hue: 208, saturation: 6, lightness: 42 };
const PREYS: Prey[] = ["hidden", "legs", "wings", "hidden", "legs", "scales"];

/** The far layer: dark rock, with a gray skin of old silk near the walls. */
function paintFloor(random: Random): Painting {
  const depth = wallDepth(WALLS, TILE);
  const { wide, rough, fine } = groundNoise(random);
  const sheet = reliefSheet({
    height: (x, y) => {
      const rock = smoothBetween(-40, 80, depth(x, y) + 80 * (rough(x, y) - 0.5));
      // The silk fills the holes of the rock: where it lies, the ground is softer.
      const silk = smoothBetween(0.48, 0.6, wide(x, y));
      return rock * 100 + 64 * rough(x, y) + 40 * wide(x, y) + 7 * (1 - silk) * fine(x, y);
    },
    material: (x, y) =>
      smoothBetween(0.5, 0.62, wide(x, y) + 0.2 * smoothBetween(-200, 60, depth(x, y))),
    ramps: [ROCK, DUSTY],
    flat: 0.4,
    steep: 1.35,
    light: (x, y) => 0.3 * (rough(x, y) - 0.5) - 0.24 * smoothBetween(0, 170, depth(x, y)),
  });
  paintGravel(sheet, random, {
    count: 1300,
    sizes: [2, 7],
    tones: [
      STONE,
      { hue: 200, saturation: 6, lightness: 28 },
      { hue: 214, saturation: 10, lightness: 18 },
    ],
    where: (own) => ({ x: own() * WIDTH, y: own() * TILE }),
    shade: shade(0.36),
  });
  layPools(
    sheet,
    [
      {
        at: { x: 700, y: 800 },
        radius: 620,
        tone: { hue: 200, saturation: 14, lightness: 70 },
        strength: 0.13,
      },
      {
        at: { x: 940, y: 2400 },
        radius: 640,
        tone: { hue: 200, saturation: 14, lightness: 70 },
        strength: 0.13,
      },
    ],
    "source-over",
  );
  return { canvas: softGround(sheet, 0.6, hsl(208, 10, 14)), tile: TILE };
}

/** A sheet of the gallery: its middle, its reach to the sides and along the flight, its anchors and how dense it is. */
type Cloth = { at: Point; reach: Point; anchors: number; strength: number };

/** The large sheets hang at the walls and reach far in. The thin ones hang over the middle: the fight shows through. */
function clothsOf(random: Random): Cloth[] {
  const cloths: Cloth[] = [];
  for (let index = 0; index < 5; index++) {
    cloths.push({
      at: { x: between(random, 640, 960), y: ((index + between(random, 0.3, 0.7)) / 5) * TILE },
      reach: { x: between(random, 420, 560), y: between(random, 130, 210) },
      anchors: 11,
      strength: 0.13,
    });
  }
  for (let index = 0; index < 18; index++) {
    const right = index % 2 === 1;
    const inset = between(random, 60, 300);
    cloths.push({
      at: {
        x: right ? WIDTH - inset : inset,
        y: ((index + between(random, 0.1, 0.9)) / 18) * TILE,
      },
      reach: { x: between(random, 200, 320), y: between(random, 150, 240) },
      anchors: 9 + Math.floor(random() * 4),
      strength: between(random, 0.3, 0.46),
    });
  }
  return cloths;
}

/** The middle layer: stones, the sheets of silk one over the other, the funnels in the walls, and the wrapped prey. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { context } = sheet;
  scatter(sheet, random, {
    count: 34,
    apart: 70,
    where: (own) => ({
      x: own() < 0.5 ? between(own, 160, 520) : WIDTH - between(own, 160, 520),
      y: own() * TILE,
    }),
    reach: 60,
    turned: false,
    paint: (inner, own) => {
      paintBoulder(inner, own, between(own, 10, 36), STONE);
    },
  });
  for (const { at, reach, anchors, strength } of clothsOf(random)) {
    const corners = anchorsAround(random, at, reach, anchors);
    const seed = Math.floor(random() * 1e6);
    onTile(sheet, corners, 90, () => {
      paintSilk(context, cosmeticRandom(seed), corners, {
        ...{ tone: GRAY_SILK, strength, sag: 0.09 },
        threads: strength > 0.2 ? 90 : 46,
      });
    });
  }
  for (let index = 0; index < 9; index++) {
    const right = index % 2 === 1;
    const y = ((index + between(random, 0.25, 0.75)) / 9) * TILE;
    const far = wallInset(WALLS, y, TILE, right) + between(random, -20, 40);
    const at = { x: right ? WIDTH - far : far, y };
    const size = between(random, 150, 220);
    drawTurned(sheet, random, at, 0, size * 1.3, (inner, own) => {
      paintFunnel(inner, own, size, (right ? Math.PI : 0) + between(own, -0.4, 0.4), {
        ...{ tone: GRAY_SILK, strength: 0.56 },
      });
    });
    // What the spider left at its door.
    const prey = PREYS[index % PREYS.length] ?? "hidden";
    const place = away(at, (right ? Math.PI : 0) + between(random, -0.7, 0.7), size * 0.72);
    putCocoon(sheet, random, { x: place.x, y: (place.y + TILE) % TILE }, between(random, 46, 76), {
      ...{ tone: COCOON, prey, angle: random() * FULL },
    });
  }
  for (let index = 0; index < 15; index++) {
    const inset = between(random, 230, 620);
    const at = { x: index % 2 === 0 ? inset : WIDTH - inset, y: ((index + random()) / 15) * TILE };
    putCocoon(sheet, random, at, between(random, 26, 52), {
      ...{ tone: COCOON, prey: PREYS[index % PREYS.length] ?? "hidden", angle: random() * FULL },
    });
  }
  // Long single threads from wall to wall.
  for (let index = 0; index < 16; index++) {
    const y = ((index + random()) / 16) * TILE;
    const slant = between(random, -190, 190);
    for (const shift of wrapShifts(y, 220, TILE)) {
      stroke(context, toneColor(GRAY_SILK, 4, 0.2), between(random, 0.8, 1.5), () => {
        context.moveTo(80, y + shift);
        context.quadraticCurveTo(
          WIDTH / 2,
          y + slant * 0.5 + 34 + shift,
          WIDTH - 80,
          y + slant + shift,
        );
      });
    }
  }
  return groundThings(sheet, 8, 0.4);
}

/** The near layer: rock at the edges, and curtains of silk that hang in from the two sides, out of focus. */
function paintNear(random: Random): Painting {
  return paintNearRock(random, {
    tile: 3600,
    tone: { hue: 210, saturation: 12, lightness: 10 },
    inset: 34,
    bend: 26,
    lumps: [22, 46],
    light: 0.2,
    soft: 1.6,
    more: (sheet, own, edge) => {
      const { context, tile } = sheet;
      for (let index = 0; index < 12; index++) {
        const right = index % 2 === 1;
        const y = ((index + own()) / 12) * tile;
        const away1 = right ? -1 : 1;
        const long = between(own, 150, 260);
        const one = edge(y, right);
        const two = edge((y + long) % tile, right);
        const corners = [
          { x: one.x - away1 * 30, y },
          { x: one.x + away1 * between(own, 90, 170), y: y + long * between(own, 0.2, 0.5) },
          { x: two.x + away1 * between(own, 30, 90), y: y + long * 0.8 },
          { x: two.x - away1 * 30, y: y + long },
        ];
        const seed = Math.floor(own() * 1e6);
        onTile(sheet, corners, 80, () => {
          paintSilk(context, cosmeticRandom(seed), corners, {
            ...{ tone: { ...GRAY_SILK, lightness: 46 }, strength: 0.34, threads: 40, sag: 0.3 },
          });
        });
      }
    },
  });
}

/** A flat cold light: the silk scatters it. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#eaf2f6", strength: 1.85, from: [-0.5, 0.8, 1] }],
  around: { color: "#dce6ea", strength: 1 },
};

/** The form "silk": the galleries full of gray silk. */
export const SILK_ART: SceneArt = {
  ground: { paint: paintFloor, speed: CAVE_FORM_SPEED },
  plants: { paint: paintThings, speed: CAVE_FORM_SPEED },
  workers: () => {
    const random = cosmeticRandom(8401);
    const ground = { tile: TILE, count: 22, left: 190, right: WIDTH - 190, keepFree: [] };
    return workersOn(TILE, loneSpiders(random, ground), 8402);
  },
  fliers: null,
  near: paintNear,
  blur: (random) =>
    paintAir(random, {
      shafts: { count: 3, hue: 200, saturation: 14, lightness: 76, strength: 0.035 },
      clouds: {
        count: 9,
        color: { hue: 206, saturation: 8, lightness: 66 },
        strength: 0.08,
        edge: 240,
      },
    }),
  haze: new Color(0.014, 0.018, 0.023),
  lights: LIGHTS,
  dust: 0.14,
  // The breath of the cave: the curtains near the camera and the sheets swing slowly.
  water: {
    plants: { x: 2.4, y: 1.4, length: 420, seconds: 5.5 },
    near: { x: 7, y: 4, length: 620, seconds: 6.5 },
  },
};
