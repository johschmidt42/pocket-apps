import { Color } from "three";
import { CAVE_SHAFT } from "../content/scenes.ts";
import { anchorsAround, smoothBetween, wallDepth, type Walls } from "./cave-form-shapes.ts";
import {
  CAVE_FORM_SPEED,
  GRAY_SILK,
  groundNoise,
  groundThings,
  layPools,
  paintBoulder,
  paintNearRock,
  paintSilk,
  paintSilkRope,
  putCocoon,
  reliefSheet,
  shade,
  type Random,
} from "./cave-form-kit.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FORM_TILE, onTile, scatter, thingsSheet } from "./forest-kit.ts";
import { paintAir } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  FULL,
  softGround,
  stroke,
  traceLine,
  WIDTH,
  type Painting,
  fill,
  glow,
  traceOval,
} from "./paint-canvas.ts";
import { away, between, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { paintGravel } from "./pond-form-kit.ts";
import { SCENE_SCALE, type SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "lair" of the cave: the arena of the giant spider. The ground opens into a round shaft that is as
 * wide as the field. Its rock goes down in broken rings, each darker than the one above, into the black. Daylight falls from
 * a hole far above: it lies on the rock at the lower right. Ropes of silk hold on to the rock all around the shaft and
 * reach over its edge. The web itself is a part of the fight: this painter leaves it out, and the middle stays calm.
 */

const TILE = FORM_TILE;
/** The y of the middle of the shaft in the tile: there the flight stops. */
const ARENA = TILE / 2;
/** The shaft in the tile. `CAVE_SHAFT` is on the screen: y goes up there, and the scene is a little larger than the field. */
const RADIUS = CAVE_SHAFT.radius / SCENE_SCALE;
const MIDDLE: Point = {
  x: WIDTH / 2 + CAVE_SHAFT.x / SCENE_SCALE,
  y: ARENA - CAVE_SHAFT.y / SCENE_SCALE,
};
/** The shaft in the tile, for the test that compares it with `CAVE_SHAFT`. */
export const LAIR_SHAFT = { ...MIDDLE, radius: RADIUS };

const WALLS: Walls = {
  inset: 110,
  left: [
    { turns: 2, reach: 34, phase: 1 },
    { turns: 5, reach: 20, phase: 4 },
  ],
  right: [
    { turns: 2, reach: 34, phase: 4 },
    { turns: 7, reach: 18, phase: 2 },
  ],
};

const ROCK: Tone[] = [
  { hue: 200, saturation: 30, lightness: 4 },
  { hue: 196, saturation: 14, lightness: 15 },
  { hue: 180, saturation: 8, lightness: 28 },
  { hue: 150, saturation: 8, lightness: 45 },
];
/** The rock of the shaft: colder and darker, down to black. */
const DEEP: Tone[] = [
  { hue: 210, saturation: 46, lightness: 2 },
  { hue: 204, saturation: 34, lightness: 6 },
  { hue: 196, saturation: 20, lightness: 15 },
  { hue: 180, saturation: 12, lightness: 31 },
];
const STONE: Tone = { hue: 186, saturation: 8, lightness: 26 };
const ROPE: Tone = { hue: 200, saturation: 6, lightness: 56 };
const COCOON: Tone = { hue: 200, saturation: 6, lightness: 40 };
const DAY: Tone = { hue: 120, saturation: 16, lightness: 76 };

/** How many broken rings the rock of the shaft has on the part of its way down that shows. */
const LEDGES = 6;

/** The far layer: the rock, the shaft with its rings, and the daylight that falls on its edge. */
function paintFloor(random: Random): Painting {
  const depth = wallDepth(WALLS, TILE);
  const { wide, rough, fine } = groundNoise(random);
  /** How far down the shaft a place is: 0 at its edge, 1 in its middle, less than 0 on the ground around it. */
  const down = (x: number, y: number) =>
    1 -
    Math.sqrt((x - MIDDLE.x) ** 2 + (y - MIDDLE.y) ** 2) / RADIUS +
    0.055 * (rough(x, y) - 0.5) +
    0.05 * (wide(x, y) - 0.5);
  const sheet = reliefSheet({
    height: (x, y) => {
      const into = down(x, y);
      if (into <= 0) {
        return (
          60 * smoothBetween(-60, 80, depth(x, y)) +
          80 * rough(x, y) +
          40 * wide(x, y) +
          8 * fine(x, y) -
          26 * smoothBetween(-0.05, 0, into)
        );
      }
      // The rings: flat ledges with steep steps between them, closer together toward the middle, as in a deep hole.
      // The noise starts below the edge: the edge itself has no jump.
      const way =
        LEDGES * into ** 0.75 * 1.6 +
        (3.6 * (wide(x, y) - 0.5) + 1.2 * (rough(x, y) - 0.5)) * smoothBetween(0, 0.2, into);
      const step = Math.floor(way) + smoothBetween(0, 0.45, way - Math.floor(way));
      return 80 * rough(x, y) * (1 - into) + 40 * wide(x, y) + 8 * fine(x, y) - 26 - 58 * step;
    },
    material: (x, y) => smoothBetween(-0.004, 0.02, down(x, y)),
    ramps: [ROCK, DEEP],
    flat: 0.44,
    steep: 1.25,
    light: (x, y) => {
      const into = down(x, y);
      const dark =
        into > 0 ? 0.2 * smoothBetween(0, 0.1, into) + 0.62 * smoothBetween(0.06, 0.42, into) : 0;
      return 0.2 * (rough(x + 400, y) - 0.5) - dark - 0.2 * smoothBetween(0, 150, depth(x, y));
    },
  });
  paintGravel(sheet, random, {
    count: 2600,
    sizes: [2, 8],
    tones: [
      STONE,
      { hue: 160, saturation: 7, lightness: 33 },
      { hue: 200, saturation: 12, lightness: 19 },
    ],
    where: (own) => {
      for (;;) {
        const at = { x: own() * WIDTH, y: own() * TILE };
        if (Math.hypot(at.x - MIDDLE.x, at.y - MIDDLE.y) > RADIUS * 1.04) return at;
      }
    },
    shade: shade(0.38),
  });
  // The daylight from far above falls on the lower right side of the shaft and on the rock behind it.
  const lit = away(MIDDLE, 0.62, RADIUS * 1.02);
  layPools(
    sheet,
    [
      { at: lit, radius: 430, tone: DAY, strength: 0.3, squash: 0.62, angle: 2.2 },
      {
        at: away(MIDDLE, 0.62, RADIUS * 1.1),
        radius: 230,
        tone: DAY,
        strength: 0.18,
        squash: 0.66,
        angle: 2.2,
      },
      { at: away(MIDDLE, 3.6, RADIUS * 1.12), radius: 330, tone: DAY, strength: 0.1 },
      { at: { x: 760, y: 300 }, radius: 520, tone: DAY, strength: 0.1 },
      { at: { x: 820, y: 2900 }, radius: 520, tone: DAY, strength: 0.1 },
    ],
    "source-over",
  );
  return { canvas: softGround(sheet, 0.6, hsl(200, 20, 8)), tile: TILE };
}

/** The ropes around the shaft: where they hold on to the rock, as angles, and how thick they are. */
const ROPES: [turn: number, width: number][] = [
  [0.08, 15],
  [0.34, 10],
  [0.6, 17],
  [0.92, 11],
  [1.3, 13],
  [1.78, 12],
  [2.24, 12],
  [2.5, 17],
  [2.84, 11],
  [3.12, 16],
  [3.4, 10],
  [3.68, 17],
  [4.05, 11],
  [4.5, 13],
  [4.95, 12],
  [5.36, 11],
  [5.62, 17],
  [5.94, 11],
];

/** The middle layer: stones around the shaft, and the ropes that hold on to the rock and reach over its edge. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { context } = sheet;
  const outside = (at: Point, room: number) =>
    Math.hypot(at.x - MIDDLE.x, at.y - MIDDLE.y) > RADIUS + room;
  scatter(sheet, random, {
    count: 70,
    apart: 64,
    where: (own) => ({ x: own() * WIDTH, y: own() * TILE }),
    free: (at) => outside(at, 40) && (Math.abs(at.x - WIDTH / 2) > 330 || random() < 0.2),
    reach: 80,
    turned: false,
    paint: (inner, own) => {
      paintBoulder(inner, own, between(own, 11, 48), { ...STONE, lightness: between(own, 21, 31) });
    },
  });
  // The way to the shaft: old silk and wrapped prey at the sides.
  for (let index = 0; index < 12; index++) {
    const right = index % 2 === 1;
    const inset = between(random, 80, 290);
    const y = (ARENA + 760 + ((index + random()) / 12) * (TILE - 1520)) % TILE;
    const at = { x: right ? WIDTH - inset : inset, y };
    const corners = anchorsAround(
      random,
      at,
      { x: between(random, 140, 240), y: between(random, 100, 170) },
      10,
    );
    const seed = Math.floor(random() * 1e6);
    onTile(sheet, corners, 80, () => {
      paintSilk(context, cosmeticRandom(seed), corners, {
        tone: GRAY_SILK,
        strength: 0.3,
        threads: 60,
        sag: 0.1,
      });
    });
    putCocoon(sheet, random, { x: at.x + between(random, -40, 40), y }, between(random, 70, 150), {
      ...{ tone: COCOON, prey: index % 3 === 0 ? "wings" : "legs", angle: random() * FULL },
    });
  }
  for (const [turn, width] of ROPES) {
    // On the rock, the rope lies in a patch of silk that holds it. Over the shaft, it gets faint: there her web begins.
    const foot = away(MIDDLE, turn, RADIUS + between(random, 70, 120));
    const patch = anchorsAround(random, foot, { x: 96, y: 84 }, 11);
    paintSilk(context, random, patch, { tone: ROPE, strength: 0.26, threads: 50, sag: 0.1 });
    stroke(context, toneColor(ROPE, 4, 0.4), 1.4, () => {
      for (let thread = 0; thread < 12; thread++) {
        traceLine(
          context,
          [foot, away(foot, turn + between(random, -1.2, 1.2), between(random, 40, 96))],
          0,
        );
      }
    });
    const bend = between(random, -0.05, 0.05);
    const way = [0, 1, 2, 3].map((part) =>
      away(MIDDLE, turn + bend * part * (3 - part) * 0.5, RADIUS + 90 - part * 130),
    );
    paintSilkRope(context, random, way, width, ROPE, 0.85);
  }
  // The ropes get lost in the dark toward the middle.
  context.globalCompositeOperation = "destination-out";
  fill(
    context,
    glow(
      context,
      MIDDLE,
      0,
      RADIUS * 0.98,
      [1, 1, 0.92, 0.5, 0].map((part) => shade(part)),
    ),
    () => {
      traceOval(context, MIDDLE, RADIUS * 0.98, RADIUS * 0.98, 0, 0);
    },
  );
  context.globalCompositeOperation = "source-over";
  return groundThings(sheet, 12, 0.55);
}

/** The near layer: a few edges of rock. The arena stays free. */
function paintNear(random: Random): Painting {
  return paintNearRock(random, {
    tile: 3400,
    tone: { hue: 196, saturation: 14, lightness: 9 },
    inset: 14,
    bend: 22,
    lumps: [20, 42],
    light: 0.3,
  });
}

/** Daylight from a hole far above: cool and clear, as in a well. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#f0f8f2", strength: 2.02, from: [-0.5, 0.75, 1.1] }],
  around: { color: "#d6e4e4", strength: 0.9 },
};

/** The form "lair": the shaft of the giant spider, her arena. */
export const LAIR_ART: SceneArt = {
  ground: { paint: paintFloor, speed: CAVE_FORM_SPEED },
  plants: { paint: paintThings, speed: CAVE_FORM_SPEED },
  // Nothing small dares to come here.
  workers: null,
  fliers: null,
  near: paintNear,
  blur: (random) =>
    paintAir(random, {
      shafts: null,
      // No mist: over a ground this dark, its soft edge shows as rings.
      clouds: {
        count: 0,
        color: { hue: 180, saturation: 12, lightness: 66 },
        strength: 0.045,
        edge: 220,
      },
    }),
  haze: new Color(0.01, 0.016, 0.021),
  lights: LIGHTS,
  dust: 0.12,
  arena: ARENA,
};
