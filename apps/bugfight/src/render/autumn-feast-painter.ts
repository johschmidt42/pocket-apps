import { Color } from "three";
import {
  HONEY_CAP,
  paintBananaSkin,
  paintCob,
  paintEggshell,
  paintPeel,
} from "./autumn-compost-things.ts";
import {
  AUTUMN_FORM_SPEED,
  driftOf,
  layLeaves,
  leafStamps,
  paintAutumnAir,
  paintAutumnTwigs,
  settle,
  sideness,
  tuftPlaces,
} from "./autumn-form-kit.ts";
import { paintFallenFruit } from "./autumn-fruit-things.ts";
import {
  GREEN_PUMPKIN,
  paintCarvedPumpkin,
  paintPumpkin,
  PUMPKIN,
} from "./autumn-pumpkin-things.ts";
import { paintLog } from "./autumn-wood-things.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FOOD_FLY_PLAN, stopFliers, type Fliers } from "./fliers.ts";
import { paintCap } from "./forest-caps.ts";
import { floorSheet, FORM_TILE, paintStrokes, scatter, thingsSheet } from "./forest-kit.ts";
import { type Context, type Random } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  FULL,
  glow,
  softGround,
  traceOval,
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
  wrapShifts,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import type { SceneArt, SceneWater } from "./scene-art.ts";
import { fieldAnts } from "./sunflower-form-kit.ts";
import { cloudPattern } from "./water-patterns.ts";

/**
 * The painter of the form "feast" of the autumn garden: the compost heap at dusk. Between its two old boards lie the peels,
 * the shells, the cobs and the old fruit of the whole autumn. A carved pumpkin lies on its back and looks up to the sky: a
 * dim light still glows in it. Mushrooms grow out of the edges, and the warm heap steams.
 */

const MULL: Tone[] = [
  { hue: 18, saturation: 26, lightness: 6 },
  { hue: 20, saturation: 26, lightness: 9 },
  { hue: 24, saturation: 25, lightness: 13 },
  { hue: 28, saturation: 24, lightness: 18 },
  { hue: 60, saturation: 16, lightness: 17 },
];
const FLOOR: Tone = { hue: 22, saturation: 26, lightness: 10 };
const BOARD = { tone: { hue: 28, saturation: 14, lightness: 22 }, rough: 0.5, bands: false };
const PEELS: Tone[] = [
  { hue: 22, saturation: 34, lightness: 21 },
  { hue: 30, saturation: 28, lightness: 25 },
  { hue: 72, saturation: 22, lightness: 23 },
  { hue: 26, saturation: 36, lightness: 23 },
];
const LEAVES: Tone[] = [
  { hue: 20, saturation: 36, lightness: 20 },
  { hue: 28, saturation: 34, lightness: 21 },
  { hue: 62, saturation: 20, lightness: 21 },
  { hue: 12, saturation: 34, lightness: 17 },
];

const FACE: Spot & { turn: number } = { center: { x: 330, y: 1010 }, radius: 196, turn: -0.22 };
const SECOND: Spot & { turn: number } = { center: { x: 1300, y: 2560 }, radius: 158, turn: 0.3 };
const OLD_PUMPKINS: Spot[] = [
  { center: { x: 1330, y: 520 }, radius: 128 },
  { center: { x: 300, y: 2050 }, radius: 112 },
];
const LARGE = [FACE, SECOND, ...OLD_PUMPKINS];
const fromLarge = (place: Point) =>
  Math.min(...LARGE.map(({ center, radius }) => tileDistance(place, center, FORM_TILE) - radius));

/** The far layer: dark warm mull with crumbs, half old leaves, and the glow of the carved pumpkins on it. */
function paintFloor(random: Random): Painting {
  const sheet = floorSheet(random, FLOOR, [
    { tones: MULL, count: 110, sizes: [50, 190], alpha: 0.5 },
    {
      tones: [{ hue: 28, saturation: 10, lightness: 24 }],
      count: 14,
      sizes: [60, 130],
      alpha: 0.22,
    },
  ]);
  const { context, tile } = sheet;
  const old = leafStamps(
    sheet,
    random,
    {
      kinds: ["maple", "oak", "heart", "long"],
      tones: LEAVES.map((tone) => ({
        ...tone,
        lightness: tone.lightness - 7,
        saturation: tone.saturation - 10,
      })),
      sizes: [28, 50],
    },
    26,
  );
  layLeaves(
    sheet,
    random,
    old,
    driftOf(random, tile, 620, () => 0.7),
  );
  paintStrokes(sheet, MULL, 0.7, 8500, () => ({
    center: { x: random() * WIDTH, y: random() * tile },
    ...{ length: between(random, 5, 20), width: between(random, 3, 9), angle: random() * FULL },
    light: random() ** 1.3,
  }));
  context.globalCompositeOperation = "lighter";
  for (const { center, radius } of [FACE, SECOND]) {
    for (const shift of wrapShifts(center.y, radius * 2.6, tile)) {
      fill(
        context,
        glow(context, center, shift, radius * 2.6, [
          hsl(20, 80, 30, 0.34),
          hsl(18, 78, 26, 0.13),
          hsl(16, 76, 20, 0),
        ]),
        () => {
          traceOval(context, center, radius * 2.6, radius * 2.6, 0, shift);
        },
      );
    }
  }
  context.globalCompositeOperation = "source-over";
  return { canvas: softGround(sheet, 0.6, toneColor(FLOOR, 0)), tile };
}

/** The two old boards that hold the heap: they lie along the flight at the edges of the field. */
function paintBoards(
  context: Context,
  random: Random,
  right: boolean,
  y: number,
  length: number,
): void {
  context.save();
  context.translate(right ? WIDTH - 44 : 44, y);
  context.rotate(Math.PI / 2 + between(random, -0.02, 0.02));
  paintLog(context, random, length, 44, BOARD);
  context.restore();
}

/** Something from the kitchen, at random. */
function paintWaste(context: Context, random: Random): void {
  const kind = random();
  if (kind < 0.42)
    paintPeel(context, random, between(random, 120, 210), pick(random, PEELS, FLOOR));
  else if (kind < 0.62) paintEggshell(context, random, between(random, 20, 31));
  else if (kind < 0.7) paintBananaSkin(context, random, between(random, 74, 100));
  else if (kind < 0.8) paintCob(context, random, between(random, 110, 150));
  else if (kind < 0.9)
    paintFallenFruit(context, random, "apple", between(random, 34, 46), "rotten");
  else paintFallenFruit(context, random, "pear", between(random, 34, 44), "rotten");
}

/** The middle layer: the waste, the pumpkins, the boards and the mushrooms. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { context, tile } = sheet;
  const leaves = leafStamps(
    sheet,
    random,
    { kinds: ["maple", "oak", "heart", "long"], tones: LEAVES, sizes: [32, 56] },
    32,
  );
  layLeaves(
    sheet,
    random,
    leaves,
    driftOf(random, tile, 420, ({ x }) => 0.16 + 0.7 * sideness(x, 560)),
  );
  scatter(sheet, random, {
    ...{ count: 74, apart: 118, reach: 190, turned: false, free: (place) => fromLarge(place) > 40 },
    where: (own) => {
      const inset = 100 + 660 * own() ** 1.25;
      return { x: own() < 0.5 ? inset : WIDTH - inset, y: own() * tile };
    },
    paint: paintWaste,
  });
  for (const right of [false, true]) {
    for (let board = 0; board < 4; board++) {
      const y = (board + 0.5) * (tile / 4);
      const seed = cosmeticRandom(9981 + board * 2 + (right ? 1 : 0));
      paintBoards(context, seed, right, y, tile / 4 - 14);
    }
  }
  OLD_PUMPKINS.forEach(({ center, radius }, index) => {
    const tone =
      index === 0
        ? { ...PUMPKIN, hue: 20, saturation: 34, lightness: 22 }
        : { ...GREEN_PUMPKIN, lightness: 20 };
    drawTurned(sheet, random, center, 0, radius * 1.5, (own, dice) => {
      paintPumpkin(own, dice, radius, tone);
    });
  });
  for (const { center, radius, turn } of [FACE, SECOND]) {
    drawTurned(sheet, random, center, 0, radius * 1.5, (own, dice) => {
      paintCarvedPumpkin(own, dice, radius, turn);
    });
  }
  // Tufts of mushrooms beside the boards and beside the pumpkins.
  scatter(sheet, random, {
    ...{ count: 13, apart: 210, reach: 130, turned: false, free: (place) => fromLarge(place) > 50 },
    where: (own) => ({
      x: own() < 0.5 ? between(own, 110, 250) : WIDTH - between(own, 110, 250),
      y: own() * tile,
    }),
    paint: (own, dice) => {
      const caps = tuftPlaces(dice, 6 + Math.floor(dice() * 7), between(dice, 44, 70));
      for (const { at, size } of caps) {
        own.save();
        own.translate(at.x, at.y);
        paintCap(own, dice, HONEY_CAP, size * 27, 7);
        own.restore();
      }
    },
  });
  layLeaves(
    sheet,
    random,
    leaves,
    driftOf(random, tile, 90, (place) => (fromLarge(place) < 0 ? 0.04 : sideness(place.x, 480))),
  );
  settle(sheet, null, { by: 10, alpha: 0.6 });
  return { canvas: sheet.canvas, tile };
}

/** Flies that go from one old fruit to the next. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(9991);
  const routes = Array.from({ length: 6 }, (_, index) => {
    const home = { x: index % 2 === 0 ? 420 : WIDTH - 420, y: ((index + 0.5) * FORM_TILE) / 6 };
    return Array.from({ length: 5 }, () => away(home, random() * FULL, between(random, 60, 240)));
  });
  return {
    ...{ speed: AUTUMN_FORM_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.12 },
    fliers: stopFliers(random, "house-fly", FOOD_FLY_PLAN, routes),
  };
}

/** Two lines of ants that carry the feast home. */
const workersOf = () =>
  fieldAnts(
    [
      [
        { x: 170, y: 1330 },
        { x: 420, y: 1420 },
        { x: 640, y: 1640 },
        { x: 560, y: 1900 },
        { x: 320, y: 1880 },
      ],
      [
        { x: 1440, y: 2900 },
        { x: 1180, y: 2960 },
        { x: 960, y: 2800 },
        { x: 1010, y: 2560 },
      ],
    ],
    9995,
    0.8,
  );

/** The steam of the warm heap: thin gray wisps that rise and drift. */
const STEAM: SceneWater = {
  films: [
    {
      ...{ pattern: cloudPattern, join: "both", size: { x: 760, y: 900 }, flow: 1 },
      drifts: [
        { x: 16, y: 34 },
        { x: -10, y: 20 },
      ],
      ...{ color: "#6f6760", strength: 0.24, from: 0.26, to: 0.8, mode: "cover", over: "near" },
    },
  ],
};

/** The dusk: a cool gray sky, and a low warm rest of the day from the right. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#ece2dc", strength: 1.8, from: [-0.6, 0.8, 1] },
    { color: "#e08a50", strength: 0.7, from: [1, -0.3, -0.3] },
  ],
  around: { color: "#cfc6cc", strength: 0.78 },
};

/** The form "feast": the compost heap at dusk. */
export const FEAST_ART: SceneArt = {
  ground: { paint: paintFloor, speed: AUTUMN_FORM_SPEED },
  plants: { paint: paintThings, speed: AUTUMN_FORM_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: (random) =>
    paintAutumnTwigs(random, {
      ...{ count: 6, lengths: [240, 360], bark: { hue: 20, saturation: 14, lightness: 8 } },
      leaves: {
        kinds: ["maple", "heart"],
        sizes: [62, 90],
        each: 2,
        tones: [
          { hue: 14, saturation: 30, lightness: 9 },
          { hue: 30, saturation: 26, lightness: 9 },
        ],
      },
    }),
  blur: (random) =>
    paintAutumnAir(random, {
      shafts: null,
      clouds: {
        count: 8,
        color: { hue: 16, saturation: 20, lightness: 44 },
        strength: 0.04,
        edge: 420,
      },
      leaves: {
        kinds: ["maple", "oak"],
        count: 6,
        color: hsl(14, 40, 4, 0.62),
        small: hsl(18, 44, 13, 0.5),
      },
    }),
  haze: new Color(0.017, 0.011, 0.012),
  lights: LIGHTS,
  dust: 0.16,
  water: STEAM,
};
