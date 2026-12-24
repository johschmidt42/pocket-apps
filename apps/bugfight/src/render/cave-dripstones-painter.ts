import { Color } from "three";
import { noiseField, smoothBetween, wallDepth, wallInset, type Walls } from "./cave-form-shapes.ts";
import {
  CAVE_FORM_SPEED,
  darkShapes,
  groundNoise,
  groundThings,
  layPools,
  ORIGIN,
  paintBoulder,
  paintDripstone,
  paintNearRock,
  reliefSheet,
  shade,
  type Dripstone,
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
  glow,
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
  hsl,
  tileDistance,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintGravel } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { netPattern } from "./water-patterns.ts";
import { loneSpiders, workersOn } from "./workers.ts";

/**
 * The painter of the form "dripstones" of the cave: the water made all of it. The pale wet stone lies in terraces, and
 * each terrace holds its water behind a low rim. Dripstones stand in groups on it, seen straight from above: round, with
 * the rings of their growth and a cup of water on their top. Drops fall from the roof, and each one makes a small ring.
 */

const TILE = FORM_TILE;
const WALLS: Walls = {
  inset: 120,
  left: [
    { turns: 3, reach: 40, phase: 1.4 },
    { turns: 7, reach: 20, phase: 0.2 },
  ],
  right: [
    { turns: 3, reach: 44, phase: 4.1 },
    { turns: 8, reach: 18, phase: 2.7 },
  ],
};

/** The wet sinter: a pale stone of old lime, a little green. */
const SINTER: Tone[] = [
  { hue: 180, saturation: 12, lightness: 9 },
  { hue: 74, saturation: 8, lightness: 25 },
  { hue: 48, saturation: 14, lightness: 38 },
  { hue: 52, saturation: 16, lightness: 56 },
];
/** The still water behind the rims: a deep dull green. */
const WATER: Tone[] = [
  { hue: 178, saturation: 26, lightness: 8 },
  { hue: 170, saturation: 20, lightness: 19 },
  { hue: 160, saturation: 16, lightness: 32 },
  { hue: 150, saturation: 14, lightness: 46 },
];
const DRIPSTONE: Dripstone = {
  tone: { hue: 46, saturation: 14, lightness: 35 },
  water: { hue: 150, saturation: 12, lightness: 15 },
};
const OCHRE: Dripstone = {
  tone: { hue: 40, saturation: 17, lightness: 31 },
  water: { hue: 150, saturation: 12, lightness: 14 },
};
const STONE: Tone = { hue: 60, saturation: 8, lightness: 30 };
const PEARLS: Tone[] = [
  { hue: 50, saturation: 12, lightness: 40 },
  { hue: 40, saturation: 14, lightness: 33 },
  { hue: 80, saturation: 6, lightness: 36 },
];

/** The terraces between the lowest and the highest place of the ground. */
const TERRACES = 5;

/** The far layer: the terraces of sinter with their rims and their still water. */
function paintFloor(random: Random): Painting {
  const depth = wallDepth(WALLS, TILE);
  const { wide, rough, fine } = groundNoise(random);
  // Broad and soft: the edges of the terraces then run in long bows.
  const bowl = noiseField(random, 3, 5, 2);
  // The way up over the terraces: its whole part is the terrace, the rest is the way from its rim to the next one.
  const climb = (x: number, y: number) =>
    TERRACES * (1.7 * bowl(x / WIDTH, y / TILE) + 0.3 * rough(x, y)) +
    1.4 * smoothBetween(-240, 40, depth(x, y));
  const terrace = (x: number, y: number) => {
    const up = climb(x, y);
    const part = up - Math.floor(up);
    // The rim: a low, narrow wall at the edge where the water runs over, then the step down.
    const rim = smoothBetween(0, 0.12, part) * smoothBetween(0.28, 0.12, part);
    return { step: Math.floor(up), part, rim };
  };
  const sheet = reliefSheet({
    height: (x, y) => {
      const { step, part, rim } = terrace(x, y);
      const rock = smoothBetween(-10, 90, depth(x, y));
      return (
        15 * (step + smoothBetween(0, 0.16, part)) +
        5 * rim +
        (7 + 60 * rock) * rough(x, y) +
        3 * fine(x, y)
      );
    },
    material: (x, y) => {
      const { part } = terrace(x, y);
      // Not each terrace holds water: the wide ones do.
      const wet = 0.85 * smoothBetween(0.42, 0.56, wide(x, y));
      return (
        wet *
        smoothBetween(0.13, 0.24, part) *
        smoothBetween(0.8, 0.5, part) *
        smoothBetween(30, -20, depth(x, y))
      );
    },
    ramps: [SINTER, WATER],
    flat: 0.44,
    steep: 1.35,
    light: (x, y) => 0.42 * (wide(x + 500, y) - 0.5) - 0.32 * smoothBetween(-30, 150, depth(x, y)),
  });
  paintGravel(sheet, random, {
    count: 700,
    sizes: [2, 7],
    tones: PEARLS,
    where: (own) => ({ x: own() * WIDTH, y: own() * TILE }),
    shade: shade(0.3),
  });
  layPools(
    sheet,
    [
      {
        at: { x: 560, y: 700 },
        radius: 560,
        tone: { hue: 150, saturation: 16, lightness: 74 },
        strength: 0.16,
      },
      {
        at: { x: 1080, y: 1900 },
        radius: 520,
        tone: { hue: 160, saturation: 16, lightness: 74 },
        strength: 0.14,
      },
      {
        at: { x: 640, y: 2900 },
        radius: 480,
        tone: { hue: 150, saturation: 16, lightness: 74 },
        strength: 0.13,
      },
    ],
    "source-over",
  );
  return { canvas: softGround(sheet, 0.6, hsl(60, 8, 26)), tile: TILE };
}

/** Paints a pool with a rim of its own around (0, 0): a wavy ring of pale stone, deep green water and its soft light. */
function paintRimPool(context: Context, random: Random, size: number): void {
  const shape = blob(random, ORIGIN, size, 0.16, 13, between(random, 0.68, 0.92), random() * FULL);
  const trace = (grow: number, by: number) => () => {
    traceBlob(
      context,
      shape.map(({ x, y }) => ({ x: x * grow + by * 0.7, y: y * grow + by })),
      0,
    );
  };
  const { tone } = DRIPSTONE;
  fill(context, shade(0.22), trace(1.24, size * 0.09));
  fill(context, toneColor(tone, -9), trace(1.17, size * 0.025));
  fill(context, toneColor(tone, 2), trace(1.13, 0));
  fill(context, toneColor(tone, -2), trace(1.07, size * 0.012));
  // The inner side of the rim: dark at the side of the light.
  fill(context, toneColor(tone, -20), trace(1.02, 0));
  fill(
    context,
    glow(context, { x: size * 0.25, y: size * 0.3 }, 0, size * 1.25, [
      hsl(162, 17, 33),
      hsl(170, 21, 22),
      hsl(180, 26, 11),
    ]),
    trace(0.98, size * 0.014),
  );
  context.save();
  context.beginPath();
  trace(0.96, size * 0.014)();
  context.clip();
  fill(
    context,
    glow(context, { x: -size * 0.3, y: -size * 0.3 }, 0, size * 0.62, [
      hsl(160, 16, 76, 0.24),
      hsl(160, 16, 76, 0),
    ]),
    () => {
      traceOval(context, { x: -size * 0.3, y: -size * 0.3 }, size * 0.6, size * 0.34, -0.5, 0);
    },
  );
  // Cave pearls on its ground.
  for (const [lift, by, part] of [
    [-10, 1.4, 1.1],
    [6, 0, 1],
    [18, -1, 0.4],
  ] as const) {
    fill(context, toneColor({ hue: 90, saturation: 12, lightness: 30 }, lift, 0.8), () => {
      for (let pearl = 0; pearl < 9; pearl++) {
        const turn = pearl * 2.4 + size;
        const far = size * 0.13 * Math.sqrt(pearl + 1);
        traceOval(
          context,
          { x: size * 0.2 + Math.cos(turn) * far + by, y: size * 0.24 + Math.sin(turn) * far + by },
          size * 0.05 * part,
          size * 0.05 * part,
          0,
          0,
        );
      }
    });
  }
  context.restore();
  stroke(context, hsl(150, 12, 80, 0.3), 1.6, () => {
    context.arc(0, 0, size * 0.98, Math.PI * 1.1, Math.PI * 1.5);
  });
}

/** The middle layer: groups of dripstones, large ones at the sides and small stumps in the middle, and rimmed pools. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const pools: { at: Point; size: number }[] = [];
  for (const [x, y, size] of [
    [470, 330, 96],
    [1130, 900, 118],
    [400, 1500, 88],
    [900, 2020, 74],
    [1210, 2330, 92],
    [520, 2720, 112],
  ] as const) {
    pools.push({ at: { x, y }, size });
  }
  for (const { at, size } of pools) {
    drawTurned(sheet, random, at, 0, size * 1.5, (context, own) => {
      paintRimPool(context, own, size);
    });
  }
  scatter(sheet, random, {
    count: 26,
    apart: 70,
    where: (own) => ({
      x: own() < 0.5 ? between(own, 110, 420) : WIDTH - between(own, 110, 420),
      y: own() * TILE,
    }),
    reach: 60,
    turned: false,
    paint: (context, own) => {
      paintBoulder(context, own, between(own, 9, 26), STONE, 0.5);
    },
  });
  const stones: { at: Point; size: number }[] = [];
  const free = (at: Point, size: number) =>
    pools.every((pool) => tileDistance(pool.at, at, TILE) > pool.size * 1.1 + size) &&
    stones.every((stone) => tileDistance(stone.at, at, TILE) > (stone.size + size) * 0.84);
  // The groups at the walls: one large dripstone, and smaller ones that lean on it.
  for (let group = 0; group < 26; group++) {
    const right = group % 2 === 1;
    const y = ((group + between(random, 0.1, 0.9)) / 26) * TILE;
    const far = wallInset(WALLS, y, TILE, right) + between(random, -30, 130);
    const heart = { x: right ? WIDTH - far : far, y };
    for (let tries = 0, found = 0; tries < 30 && found < 7; tries++) {
      const size = found === 0 ? between(random, 56, 96) : between(random, 14, 44);
      const at = {
        x: heart.x + (found === 0 ? 0 : between(random, -130, 130)),
        y: (heart.y + (found === 0 ? 0 : between(random, -110, 110)) + TILE) % TILE,
      };
      if (!free(at, size)) continue;
      stones.push({ at, size });
      found += 1;
    }
  }
  // Small stumps in the middle of the way.
  for (let tries = 0, found = 0; tries < 200 && found < 20; tries++) {
    const at = { x: between(random, 420, WIDTH - 420), y: random() * TILE };
    const size = between(random, 12, 34);
    if (!free(at, size + 24)) continue;
    stones.push({ at, size });
    found += 1;
  }
  stones.sort((one, two) => one.size - two.size);
  stones.forEach(({ at, size }, index) => {
    drawTurned(sheet, random, at, 0, size * 1.5, (context, own) => {
      paintDripstone(context, own, size, index % 4 === 0 ? OCHRE : DRIPSTONE);
    });
  });
  return groundThings(sheet, 12, 0.5);
}

/** The near layer: wet pale rock with a soft light on its lumps. */
function paintNear(random: Random): Painting {
  return paintNearRock(random, {
    tile: 3400,
    tone: { hue: 60, saturation: 9, lightness: 17 },
    inset: 44,
    bend: 30,
    lumps: [24, 50],
    light: 0.55,
    more: (sheet, own, edge) => {
      const { context, tile } = sheet;
      // Drops that hang on the edge of the rock, each with a small light.
      for (let index = 0; index < 34; index++) {
        const right = index % 2 === 1;
        const at = edge(((index + own()) / 34) * tile, right);
        const size = between(own, 3, 6);
        fill(context, hsl(170, 20, 30, 0.8), () => {
          traceOval(context, at, size, size, 0, 0);
        });
        fill(context, hsl(160, 14, 78, 0.7), () => {
          traceOval(
            context,
            { x: at.x - size * 0.3, y: at.y - size * 0.3 },
            size * 0.36,
            size * 0.36,
            0,
            0,
          );
        });
      }
    },
  });
}

/** The light of the last daylight that comes around the bend: pale and cool, and the wet stone gives it back. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#f0f6ec", strength: 1.98, from: [-0.55, 0.8, 1] }],
  around: { color: "#dcebe2", strength: 0.96 },
};

/** The form "dripstones": pale wet stone in terraces. */
export const DRIPSTONES_ART: SceneArt = {
  ground: { paint: paintFloor, speed: CAVE_FORM_SPEED },
  plants: { paint: paintThings, speed: CAVE_FORM_SPEED },
  workers: () => {
    const random = cosmeticRandom(8201);
    const ground = { tile: TILE, count: 9, left: 260, right: WIDTH - 260, keepFree: [] };
    return workersOn(TILE, loneSpiders(random, ground), 8202);
  },
  fliers: null,
  near: paintNear,
  blur: (random) =>
    paintAir(random, {
      shafts: null,
      clouds: {
        count: 9,
        color: { hue: 150, saturation: 12, lightness: 78 },
        strength: 0.07,
        edge: 420,
      },
      more: darkShapes(8, { hue: 70, saturation: 10, lightness: 6 }, 0.55),
    }),
  haze: new Color(0.018, 0.026, 0.022),
  lights: LIGHTS,
  dust: 0.08,
  water: {
    films: [
      {
        ...{ pattern: netPattern, join: "least", size: { x: 620, y: 620 }, flow: 1 },
        drifts: [
          { x: 9, y: 5 },
          { x: -7, y: 6 },
        ],
        ...{ color: "#a9c9b8", strength: 0.1, from: 0.12, to: 0.5, mode: "light", over: "ground" },
      },
    ],
    marks: { kind: "rain", count: 26, seconds: 1.5, size: 22, color: "#b4d2c4", strength: 0.34 },
  },
};
