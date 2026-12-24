import { Color } from "three";
import { smoothBetween, wallDepth, type Walls } from "./cave-form-shapes.ts";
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
import { FORM_TILE, scatter, thingsSheet } from "./forest-kit.ts";
import { paintAir } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  fill,
  glow,
  softGround,
  stroke,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  FULL,
  hsl,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintGravel } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { cloudPattern } from "./water-patterns.ts";
import { loneSpiders, workersOn } from "./workers.ts";

/**
 * The painter of the form "glowthreads" of the cave: it is nearly dark, and hundreds of small green lights hang there as
 * stars. Each is a glowworm at the roof. Below it hang its threads with small drops of glue, which catch a little of its
 * light. The wet ground and the round stones give the light back in soft pools. The lights breathe: a slow dark cloud goes
 * over them. They are small and dull: a shot and an enemy are always brighter.
 */

const TILE = FORM_TILE;
const WALLS: Walls = {
  inset: 130,
  left: [
    { turns: 2, reach: 40, phase: 0.5 },
    { turns: 5, reach: 26, phase: 4.2 },
  ],
  right: [
    { turns: 2, reach: 40, phase: 3.6 },
    { turns: 6, reach: 22, phase: 1.9 },
  ],
};

const ROCK: Tone[] = [
  { hue: 190, saturation: 34, lightness: 3 },
  { hue: 186, saturation: 26, lightness: 9 },
  { hue: 178, saturation: 20, lightness: 17 },
  { hue: 170, saturation: 20, lightness: 30 },
];
const STONE: Tone = { hue: 184, saturation: 18, lightness: 15 };
/** The light of the glowworms: a green teal, never the bright blue of the sky. */
const GLOW: Tone = { hue: 162, saturation: 46, lightness: 52 };
const PALE: Tone = { hue: 150, saturation: 34, lightness: 74 };

/** A colony of glowworms: where it is, how far it reaches, and how many lights it has. */
type Colony = { at: Point; reach: number; count: number };

const COLONIES: Colony[] = [
  { at: { x: 300, y: 260 }, reach: 260, count: 75 },
  { at: { x: 1290, y: 620 }, reach: 290, count: 88 },
  { at: { x: 720, y: 980 }, reach: 230, count: 37 },
  { at: { x: 260, y: 1330 }, reach: 280, count: 85 },
  { at: { x: 1330, y: 1690 }, reach: 260, count: 75 },
  { at: { x: 860, y: 2060 }, reach: 230, count: 34 },
  { at: { x: 330, y: 2360 }, reach: 290, count: 88 },
  { at: { x: 1240, y: 2700 }, reach: 280, count: 82 },
  { at: { x: 640, y: 3020 }, reach: 210, count: 34 },
];

/** The far layer: wet black rock with the soft light of the colonies on it. */
function paintFloor(random: Random): Painting {
  const depth = wallDepth(WALLS, TILE);
  const { wide, rough, fine } = groundNoise(random);
  const sheet = reliefSheet({
    height: (x, y) => {
      const rock = smoothBetween(-30, 90, depth(x, y) + 70 * (rough(x, y) - 0.5));
      return rock * 110 + 90 * rough(x, y) + 50 * wide(x, y) + 5 * fine(x, y);
    },
    ramps: [ROCK],
    flat: 0.36,
    steep: 1.4,
    light: (x, y) => 0.3 * (wide(x, y) - 0.5) - 0.14 * smoothBetween(0, 160, depth(x, y)),
  });
  paintGravel(sheet, random, {
    count: 900,
    sizes: [2, 7],
    tones: [STONE, { hue: 178, saturation: 14, lightness: 19 }],
    where: (own) => ({ x: own() * WIDTH, y: own() * TILE }),
    shade: shade(0.4),
  });
  const pools = COLONIES.map(({ at, reach, count }): Pool => ({
    ...{ at, radius: reach * 1.5, tone: GLOW, strength: 0.1 + count * 0.0019 },
  }));
  layPools(sheet, pools, "screen");
  return { canvas: softGround(sheet, 0.6, hsl(186, 26, 7)), tile: TILE };
}

/** One light with its soft glow. `bright` is from 0 to 1. */
function paintLight(sheet: Sheet, at: Point, size: number, bright: number): void {
  const { context, tile } = sheet;
  for (const shift of wrapShifts(at.y, size * 5, tile)) {
    fill(
      context,
      glow(context, at, shift, size * 4.6, [
        toneColor(GLOW, 4, 0.42 * bright),
        toneColor(GLOW, 0, 0.13 * bright),
        toneColor(GLOW, 0, 0),
      ]),
      () => {
        traceOval(context, at, size * 4.6, size * 4.6, 0, shift);
      },
    );
    fill(context, toneColor(PALE, -10, 0.4 + 0.45 * bright), () => {
      traceOval(context, at, size, size, 0, shift);
    });
  }
}

/**
 * The threads of a glowworm: some thin lines from its light down to the ground. From above, a thread that hangs down
 * points to the middle of the picture, and it fades out. Small drops sit on it.
 */
function paintThreads(
  sheet: Sheet,
  random: Random,
  from: Point,
  long: number,
  alpha: number,
): void {
  const { context, tile } = sheet;
  const heading = from.x < WIDTH / 2 ? 0 : Math.PI;
  for (let thread = 0; thread < 3; thread++) {
    const to = away(from, heading + between(random, -0.4, 0.4), long * between(random, 0.5, 1));
    const drops = Array.from({ length: 6 }, (_, index) => {
      const part = (index + between(random, 0.4, 1)) / 6.6;
      return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part, part };
    });
    for (const shift of wrapShifts(from.y, long, tile)) {
      const fade = context.createLinearGradient(from.x, from.y + shift, to.x, to.y + shift);
      fade.addColorStop(0, toneColor(GLOW, 8, alpha));
      fade.addColorStop(1, toneColor(GLOW, 8, 0));
      stroke(context, fade, 0.9, () => {
        context.moveTo(from.x, from.y + shift);
        context.lineTo(to.x, to.y + shift);
      });
      for (const { x, y, part } of drops) {
        fill(context, toneColor(PALE, 0, alpha * 1.5 * (1 - part)), () => {
          traceOval(context, { x, y }, 1.7 - part * 0.7, 1.7 - part * 0.7, 0, shift);
        });
      }
    }
  }
}

/** The middle layer: round wet stones, and the lights of the glowworms that sit low, with their threads. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  scatter(sheet, random, {
    count: 54,
    apart: 74,
    where: (own) => ({
      x: own() < 0.5 ? between(own, 90, 500) : WIDTH - between(own, 90, 500),
      y: own() * TILE,
    }),
    reach: 90,
    turned: false,
    paint: (inner, own) => {
      paintBoulder(inner, own, between(own, 14, 58), STONE, 0.5);
    },
  });
  scatter(sheet, random, {
    count: 16,
    apart: 110,
    where: (own) => ({ x: between(own, 500, WIDTH - 500), y: own() * TILE }),
    reach: 30,
    turned: false,
    paint: (inner, own) => {
      paintBoulder(inner, own, between(own, 8, 18), STONE, 0.4);
    },
  });
  const picture = groundThings(sheet, 9, 0.6);
  for (const { at, reach, count } of COLONIES) {
    for (let index = 0; index < count; index++) {
      const place = away(at, random() * FULL, reach * random() ** 0.7);
      const spot = { x: place.x, y: (place.y + TILE) % TILE };
      const bright = 0.35 + 0.65 * random() ** 1.6;
      if (index % 3 === 0) paintThreads(sheet, random, spot, between(random, 40, 90), 0.2 * bright);
      paintLight(sheet, spot, between(random, 1.6, 3), bright);
    }
  }
  return picture;
}

/** The near layer: the dark roof at the two edges, full of lights, with long threads that hang to the middle. */
function paintNear(random: Random): Painting {
  return paintNearRock(random, {
    tile: 3500,
    tone: { hue: 188, saturation: 26, lightness: 7 },
    inset: 70,
    bend: 40,
    lumps: [26, 58],
    light: 0.25,
    soft: 1,
    more: (sheet, own, edge) => {
      for (let index = 0; index < 86; index++) {
        const right = index % 2 === 1;
        const at = edge(((index + own()) / 86) * sheet.tile, right);
        const spot = { x: at.x + (right ? 1 : -1) * between(own, -14, 64), y: at.y };
        const bright = 0.45 + 0.55 * own();
        if (index % 3 !== 0) paintThreads(sheet, own, spot, between(own, 90, 190), 0.3 * bright);
        paintLight(sheet, spot, between(own, 2.6, 4.2), bright);
      }
    },
  });
}

/** A little green light from all sides, and a cool main light: each figure shows well in the dark. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#e2f6ee", strength: 1.85, from: [-0.5, 0.7, 1] },
    { color: "#8fd8bc", strength: 0.3, from: [0.6, -0.8, 0.2] },
  ],
  around: { color: "#c6e4da", strength: 0.86 },
};

/** The form "glowthreads": the stars under the earth. */
export const GLOWTHREADS_ART: SceneArt = {
  ground: { paint: paintFloor, speed: CAVE_FORM_SPEED },
  plants: { paint: paintThings, speed: CAVE_FORM_SPEED },
  workers: () => {
    const random = cosmeticRandom(8501);
    const ground = { tile: TILE, count: 7, left: 300, right: WIDTH - 300, keepFree: [] };
    return workersOn(TILE, loneSpiders(random, ground), 8502);
  },
  fliers: null,
  near: paintNear,
  blur: (random) =>
    paintAir(random, {
      shafts: null,
      // No mist: over a ground this dark, its soft edge shows as rings.
      clouds: {
        count: 0,
        color: { hue: 170, saturation: 30, lightness: 40 },
        strength: 0.07,
        edge: 300,
      },
    }),
  haze: new Color(0.004, 0.013, 0.013),
  lights: LIGHTS,
  dust: 0.05,
  sparks: { count: 18, color: "#58b893", strength: 0.5, flight: "wander" },
  water: {
    // A slow dark cloud goes over the lights: they get weaker and stronger, as if they breathe.
    films: [
      {
        ...{ pattern: cloudPattern, join: "both", size: { x: 900, y: 700 }, flow: 1 },
        drifts: [
          { x: 34, y: 12 },
          { x: -21, y: 17 },
        ],
        ...{ color: "#02100f", strength: 0.72, from: 0.16, to: 0.6, mode: "cover", over: "plants" },
      },
    ],
  },
};
