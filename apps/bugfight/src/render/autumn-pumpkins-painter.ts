import { Color } from "three";
import {
  AUTUMN_FORM_SPEED,
  autumnShade,
  driftOf,
  layLeaves,
  leafStamps,
  paintAutumnAir,
  paintAutumnTwigs,
  settle,
  sideness,
} from "./autumn-form-kit.ts";
import { GREEN_PUMPKIN, paintPumpkin, paintPumpkinLeaf, PUMPKIN } from "./autumn-pumpkin-things.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { gnatColumn, type Fliers } from "./fliers.ts";
import { branch, winding } from "./forest-form-shapes.ts";
import {
  floorSheet,
  FORM_TILE,
  onTile,
  paintStrokes,
  paintWood,
  scatter,
  thingsSheet,
} from "./forest-kit.ts";
import { lightOver, type Random } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  FULL,
  softGround,
  stroke,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  hsl,
  pick,
  tileDistance,
  toneColor,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import { paintAutumnPuddle } from "./autumn-puddle.ts";
import type { SceneArt } from "./scene-art.ts";
import { paintStraw, putStamp, stampFor, sunOf } from "./sunflower-form-kit.ts";
import { loneSpiders, workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the form "pumpkins" of the autumn garden: the pumpkin bed after the rain. Big dull orange pumpkins lie
 * between their round leaves at both sides, their vines creep over the wet dark earth, and pale straw keeps them dry. In
 * the middle, the earth is free, with some puddles.
 */

const EARTH: Tone[] = [
  { hue: 20, saturation: 26, lightness: 8 },
  { hue: 22, saturation: 26, lightness: 12 },
  { hue: 26, saturation: 25, lightness: 16 },
  { hue: 30, saturation: 22, lightness: 21 },
];
const FLOOR: Tone = { hue: 24, saturation: 26, lightness: 13 };
const WATER: Tone = { hue: 60, saturation: 7, lightness: 24 };
const STRAW: Tone[] = [
  { hue: 38, saturation: 30, lightness: 26 },
  { hue: 40, saturation: 32, lightness: 33 },
  { hue: 44, saturation: 28, lightness: 40 },
];
const LEAF: Tone[] = [
  { hue: 100, saturation: 22, lightness: 18 },
  { hue: 92, saturation: 24, lightness: 22 },
  { hue: 80, saturation: 25, lightness: 24 },
  { hue: 60, saturation: 26, lightness: 25 },
];
const VINE: Tone = { hue: 76, saturation: 24, lightness: 24 };
const SUN = {
  ...{ seed: 9961, count: 10, strength: 0.13 },
  sun: { hue: 34, saturation: 44, lightness: 66 },
};

/** The pumpkins: the big ones at the sides, small ones nearer to the middle. */
const PUMPKINS: (Spot & { green?: boolean })[] = [
  { center: { x: 215, y: 330 }, radius: 178 },
  { center: { x: 1435, y: 520 }, radius: 150 },
  { center: { x: 1210, y: 690 }, radius: 82, green: true },
  { center: { x: 120, y: 860 }, radius: 128 },
  { center: { x: 1480, y: 1190 }, radius: 205 },
  { center: { x: 330, y: 1300 }, radius: 96 },
  { center: { x: 140, y: 1590 }, radius: 188 },
  { center: { x: 1170, y: 1420 }, radius: 74 },
  { center: { x: 1400, y: 1800 }, radius: 124 },
  { center: { x: 420, y: 2010 }, radius: 80, green: true },
  { center: { x: 1500, y: 2260 }, radius: 172 },
  { center: { x: 170, y: 2330 }, radius: 146 },
  { center: { x: 1180, y: 2500 }, radius: 90 },
  { center: { x: 330, y: 2720 }, radius: 112 },
  { center: { x: 1430, y: 2860 }, radius: 140 },
  { center: { x: 90, y: 2990 }, radius: 100, green: true },
];
const PUDDLES: Spot[] = [
  { center: { x: 760, y: 420 }, radius: 125 },
  { center: { x: 900, y: 1170 }, radius: 95 },
  { center: { x: 690, y: 1740 }, radius: 140 },
  { center: { x: 860, y: 2330 }, radius: 90 },
  { center: { x: 720, y: 2900 }, radius: 115 },
];

/** How near a place is to the edge of the nearest pumpkin, in field units. */
function fromPumpkins(place: Point): number {
  return Math.min(
    ...PUMPKINS.map(({ center, radius }) => tileDistance(place, center, FORM_TILE) - radius),
  );
}
const fromPuddles = (place: Point) =>
  Math.min(...PUDDLES.map(({ center, radius }) => tileDistance(place, center, FORM_TILE) - radius));

/** The far layer: wet earth in clods, with the lines of the hoe, puddles, and the straw around the pumpkins. */
function paintFloor(random: Random): Painting {
  const sheet = floorSheet(random, FLOOR, [
    { tones: EARTH, count: 90, sizes: [60, 210], alpha: 0.5 },
    {
      tones: [{ hue: 34, saturation: 14, lightness: 22 }],
      count: 16,
      sizes: [90, 200],
      alpha: 0.2,
    },
  ]);
  const { tile } = sheet;
  // Clods of earth: short thick strokes, the light ones on the dark ones.
  paintStrokes(sheet, EARTH, 0.72, 9000, () => ({
    center: { x: random() * WIDTH, y: random() * tile },
    ...{
      length: between(random, 6, 22),
      width: between(random, 5, 13),
      angle: between(random, -0.5, 0.5),
    },
    light: random() ** 1.5,
  }));
  for (const { center, radius } of PUDDLES) {
    drawTurned(sheet, random, center, 0, radius * 1.7, (context, own) => {
      paintAutumnPuddle(context, own, radius, WATER);
    });
  }
  const places: Point[] = [];
  for (const { center, radius } of PUMPKINS) {
    for (let stalk = 0; stalk < radius * 1.1; stalk++)
      places.push(away(center, random() * FULL, radius * between(random, 0.7, 1.65)));
  }
  for (let stalk = 0; stalk < 420; stalk++)
    places.push({ x: random() * WIDTH, y: random() * tile });
  paintStraw(
    sheet,
    random,
    places.map(({ x, y }) => ({ x, y: (y + tile) % tile })),
    [30, 90],
    STRAW,
    () => random() * FULL,
  );
  lightOver(sheet, sunOf(SUN));
  return { canvas: softGround(sheet, 0.5, toneColor(FLOOR, 0)), tile };
}

/** Paints the vines: from pumpkin to pumpkin at each side, with tendrils that roll up. */
function paintVines(sheet: Sheet, random: Random): void {
  const { context } = sheet;
  for (const { center, radius } of PUMPKINS) {
    const inward = center.x < WIDTH / 2 ? 0 : Math.PI;
    for (const turn of [between(random, 0.5, 1.2), between(random, -1.3, -0.3)]) {
      const from = away(center, inward + turn, radius * 0.4);
      const vine = branch(
        random,
        winding(random, from, inward + turn, between(random, 300, 560), 5, 0.55),
        15,
        6,
        0.25,
      );
      onTile(sheet, vine.points, 80, () => {
        paintWood(context, random, vine, VINE, 1);
        for (let step = 10; step < vine.points.length - 2; step += 9) {
          const at = vine.points[step];
          if (at === undefined) continue;
          paintTendril(context, at, random() * FULL, between(random, 26, 46));
        }
      });
    }
  }
}

/** Paints a tendril from `from`: a thin thread that ends in a spiral. */
function paintTendril(
  context: CanvasRenderingContext2D,
  from: Point,
  angle: number,
  length: number,
): void {
  const middle = away(from, angle, length);
  for (const [color, wide, by] of [
    [autumnShade(0.4), 3, 3],
    [toneColor(VINE, 4), 2.4, 0],
  ] as const) {
    stroke(context, color, wide, () => {
      context.moveTo(from.x + by, from.y + by);
      for (let step = 0; step <= 30; step++) {
        const part = step / 30;
        const at = away(middle, angle + Math.PI + part * 11, length * (1 - part) ** 1.4);
        if (step > 0) context.lineTo(at.x + by, at.y + by);
      }
    });
  }
}

/** The middle layer: leaves, vines and pumpkins, and more leaves over them. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { tile } = sheet;
  const old = leafStamps(sheet, random, { kinds: ["maple", "heart"], sizes: [26, 40] }, 14);
  layLeaves(
    sheet,
    random,
    old,
    driftOf(random, tile, 90, () => 0.6),
  );
  paintVines(sheet, random);
  const leaves = Array.from({ length: 16 }, () => {
    const size = between(random, 74, 128);
    return stampFor(sheet, size * 1.25, (context) => {
      paintPumpkinLeaf(context, random, size, pick(random, LEAF, FLOOR));
    });
  });
  const lay = (count: number, reach: number, least: number) => {
    const places = scatterPlaces(
      random,
      count,
      (place) =>
        fromPumpkins(place) > least &&
        fromPuddles(place) > 60 &&
        random() < sideness(place.x, reach) ** 0.8,
    );
    for (const place of places) {
      const stamp = leaves[Math.floor(random() * leaves.length)];
      if (stamp !== undefined) putStamp(sheet, stamp, place);
    }
  };
  lay(150, 620, -30);
  for (const { center, radius, green } of PUMPKINS) {
    const tone =
      green === true
        ? GREEN_PUMPKIN
        : {
            ...PUMPKIN,
            hue: PUMPKIN.hue + between(random, -2, 3),
            lightness: PUMPKIN.lightness + between(random, -3, 2),
          };
    drawTurned(sheet, random, center, 0, radius * 1.5, (context, own) => {
      paintPumpkin(context, own, radius, tone);
    });
  }
  lay(56, 420, -12);
  scatter(sheet, random, {
    ...{ count: 26, apart: 120, reach: 40, turned: false },
    where: (own) => ({ x: own() * WIDTH, y: own() * tile }),
    free: (place) => fromPumpkins(place) > 20 && fromPuddles(place) > 30,
    paint: (context, own) => {
      paintPebble(context, own);
    },
  });
  settle(sheet, sunOf(SUN), { by: 12, alpha: 0.55 });
  return { canvas: sheet.canvas, tile };
}

/** Up to `count` places on the tile that pass a check. */
function scatterPlaces(random: Random, count: number, free: (place: Point) => boolean): Point[] {
  const places: Point[] = [];
  for (let tries = 0; tries < count * 12 && places.length < count; tries++) {
    const place = { x: between(random, -40, WIDTH + 40), y: random() * FORM_TILE };
    if (free(place)) places.push(place);
  }
  return places;
}

/** A small wet stone in the earth. */
function paintPebble(context: CanvasRenderingContext2D, random: Random): void {
  const size = between(random, 6, 15);
  for (const [grow, by, color] of [
    [1.15, 3, autumnShade(0.5)],
    [1, 0, hsl(30, 8, 24)],
    [0.6, -size * 0.2, hsl(36, 8, 34)],
  ] as const) {
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(by, by, size * grow, size * 0.78 * grow, 0.5, 0, FULL);
    context.fill();
  }
}

/** Wolf spiders on the straw. */
function workersOf(): Workers {
  const trails = loneSpiders(cosmeticRandom(9965), {
    ...{ tile: FORM_TILE, count: 7, left: 260, right: WIDTH - 260 },
    keepFree: PUDDLES,
  });
  return workersOn(FORM_TILE, trails, 9966);
}

/** Gnats dance over the puddles. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(9967);
  return {
    ...{ speed: AUTUMN_FORM_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.16 },
    fliers: PUDDLES.flatMap(({ center }) =>
      gnatColumn(random, { x: center.x + 40, y: center.y - 30 }, 9),
    ),
  };
}

/** The light after the rain: a weak warm sun under clouds. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fdf0dc", strength: 2, from: [-0.65, 0.75, 1] }],
  around: { color: "#e8e4da", strength: 0.96 },
};

/** The form "pumpkins": the bed of the big pumpkins. */
export const PUMPKINS_ART: SceneArt = {
  ground: { paint: paintFloor, speed: AUTUMN_FORM_SPEED },
  plants: { paint: paintThings, speed: AUTUMN_FORM_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: (random) =>
    paintAutumnTwigs(random, {
      ...{ count: 5, lengths: [220, 340], bark: { hue: 70, saturation: 16, lightness: 11 } },
      leaves: {
        ...{ kinds: ["heart"], sizes: [84, 120], each: 1 },
        tones: [
          { hue: 92, saturation: 24, lightness: 11 },
          { hue: 66, saturation: 26, lightness: 12 },
        ],
      },
    }),
  blur: (random) =>
    paintAutumnAir(random, {
      shafts: { count: 3, hue: 34, saturation: 50, lightness: 68, strength: 0.024 },
      clouds: {
        count: 7,
        color: { hue: 30, saturation: 24, lightness: 60 },
        strength: 0.045,
        edge: 420,
      },
      leaves: {
        kinds: ["heart"],
        count: 6,
        color: hsl(80, 30, 5, 0.6),
        small: hsl(30, 44, 16, 0.5),
      },
    }),
  haze: new Color(0.03, 0.02, 0.012),
  lights: LIGHTS,
  dust: 0.18,
};
