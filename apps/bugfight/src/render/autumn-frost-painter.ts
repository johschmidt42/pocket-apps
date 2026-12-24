import { Color } from "three";
import {
  AUTUMN_FORM_SPEED,
  driftOf,
  layLeaves,
  leafStamps,
  paintAutumnAir,
  paintAutumnTwigs,
  RIME,
  settle,
  sideness,
} from "./autumn-form-kit.ts";
import { paintAutumnPuddle } from "./autumn-puddle.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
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
import { lightOver, type Context, type Random } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  FULL,
  softGround,
  stroke,
  traceBlade,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blade,
  hsl,
  tileDistance,
  toneColor,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import type { SceneArt } from "./scene-art.ts";
import { sunOf } from "./sunflower-form-kit.ts";
import { loneSpiders, workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the form "frost" of the autumn garden: the first night of hoarfrost. The moon is dull. The fallen leaves
 * lie still, each with a gray white crust along its edge, the puddles have thin ice with rings and cracks, and each blade
 * of grass is stiff. The rime is a gray green: nothing here is bright blue, and nothing is white.
 */

const FLOOR: Tone = { hue: 170, saturation: 7, lightness: 12 };
const EARTH: Tone[] = [
  { hue: 200, saturation: 7, lightness: 6 },
  { hue: 180, saturation: 7, lightness: 10 },
  { hue: 160, saturation: 6, lightness: 15 },
  { hue: 150, saturation: 6, lightness: 23 },
  { hue: 146, saturation: 7, lightness: 34 },
];
const LEAVES: Tone[] = [
  { hue: 16, saturation: 26, lightness: 18 },
  { hue: 24, saturation: 26, lightness: 20 },
  { hue: 34, saturation: 20, lightness: 20 },
  { hue: 350, saturation: 14, lightness: 16 },
  { hue: 90, saturation: 11, lightness: 19 },
];
const ICE: Tone = { hue: 158, saturation: 7, lightness: 29 };
const MOON = {
  ...{ seed: 9971, count: 9, strength: 0.13 },
  sun: { hue: 170, saturation: 16, lightness: 66 },
};

const PUDDLES: Spot[] = [
  { center: { x: 560, y: 330 }, radius: 190 },
  { center: { x: 1230, y: 860 }, radius: 230 },
  { center: { x: 420, y: 1420 }, radius: 165 },
  { center: { x: 1050, y: 1930 }, radius: 205 },
  { center: { x: 330, y: 2350 }, radius: 220 },
  { center: { x: 1180, y: 2830 }, radius: 175 },
];
const fromIce = (place: Point) =>
  Math.min(...PUDDLES.map(({ center, radius }) => tileDistance(place, center, FORM_TILE) - radius));

/** The far layer: hard dark earth with rime on its crumbs, short stiff grass, and the frozen puddles. */
function paintFloor(random: Random): Painting {
  const sheet = floorSheet(random, FLOOR, [
    { tones: EARTH.slice(0, 3), count: 70, sizes: [80, 230], alpha: 0.5 },
    { tones: [RIME], count: 26, sizes: [70, 190], alpha: 0.06 },
  ]);
  const { tile } = sheet;
  paintStrokes(sheet, EARTH, 0.62, 13000, () => {
    const center = { x: random() * WIDTH, y: random() * tile };
    const white = Math.sin(center.x * 0.006 + 1.6 * Math.sin((FULL * 2 * center.y) / tile)) * 0.16;
    return {
      center,
      ...{
        length: between(random, 6, 22),
        width: between(random, 2, 5),
        angle: between(random, -2.3, -0.8),
      },
      light: random() ** 1.7 + white,
    };
  });
  for (const { center, radius } of PUDDLES) {
    drawTurned(sheet, random, center, 0, radius * 1.7, (context, own) => {
      paintAutumnPuddle(context, own, radius, ICE, true);
    });
  }
  lightOver(sheet, sunOf(MOON));
  return { canvas: softGround(sheet, 0.5, toneColor(FLOOR, 0)), tile };
}

/** Paints a tuft of stiff grass: dark blades, each with a crust of rime on its side to the moon. */
function paintStiffTuft(context: Context, random: Random): void {
  const blades = 13 + Math.floor(random() * 9);
  for (let index = 0; index < blades; index++) {
    const angle = random() * FULL;
    const shape = blade(
      { x: 0, y: 0 },
      angle,
      between(random, 26, 62),
      5,
      3.4,
      between(random, -12, 12),
    );
    fill(context, hsl(130, 9, between(random, 12, 19)), () => {
      traceBlade(context, shape, 0);
    });
    stroke(context, toneColor(RIME, between(random, -16, 0), 0.8), 1.7, () => {
      context.moveTo(shape.left.x, shape.left.y);
      context.quadraticCurveTo(shape.outer.x, shape.outer.y, shape.tip.x, shape.tip.y);
    });
  }
}

/** Lays rime on the upper side of a twig: short needles that stand out of it. */
function paintRimedTwig(
  sheet: Sheet,
  random: Random,
  from: Point,
  angle: number,
  length: number,
): void {
  const { context } = sheet;
  const main = branch(random, winding(random, from, angle, length, 5, 0.35), 15, 5, 0.3);
  const side = branch(
    random,
    winding(random, main.points[14] ?? from, angle + 0.7, length * 0.42, 3, 0.3),
    8,
    3,
    0.2,
  );
  onTile(sheet, [...main.points, ...side.points], 60, () => {
    for (const wood of [side, main]) {
      paintWood(context, random, wood, { hue: 30, saturation: 9, lightness: 17 }, 0);
      stroke(context, toneColor(RIME, -4, 0.7), 1.6, () => {
        wood.points.forEach((point, step) => {
          const half = (wood.widths[step] ?? 6) / 2;
          for (let needle = 0; needle < 5; needle++) {
            const start = {
              x: point.x + between(random, -9, 9) - half * 0.5,
              y: point.y + between(random, -4, 4) - half * 0.7,
            };
            const end = away(start, -2.2 + between(random, -0.7, 0.7), between(random, 4, 11));
            context.moveTo(start.x, start.y);
            context.lineTo(end.x, end.y);
          }
        });
      });
    }
  });
}

/** The middle layer: the rimed leaves, thick at the sides and few in the middle, with twigs and stiff grass. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { tile } = sheet;
  const stamps = leafStamps(
    sheet,
    random,
    {
      kinds: ["maple", "oak", "heart", "long", "maple"],
      tones: LEAVES,
      sizes: [38, 66],
      frost: 0.85,
    },
    44,
  );
  layLeaves(
    sheet,
    random,
    stamps,
    driftOf(random, tile, 760, (place) =>
      fromIce(place) < -10 ? 0.03 : 0.08 + 0.92 * sideness(place.x, 560),
    ),
  );
  scatter(sheet, random, {
    ...{ count: 74, apart: 74, reach: 80, turned: false, free: (place) => fromIce(place) > 0 },
    where: (own) => ({ x: own() * WIDTH, y: own() * tile }),
    paint: (context, own) => {
      paintStiffTuft(context, own);
    },
  });
  for (const [x, y, angle, length] of [
    [120, 900, 0.3, 480],
    [1500, 1450, 2.7, 520],
    [180, 2900, -0.5, 430],
    [1450, 2350, -2.8, 440],
  ] as const) {
    paintRimedTwig(sheet, random, { x, y }, angle, length);
  }
  layLeaves(
    sheet,
    random,
    stamps,
    driftOf(random, tile, 170, (place) => (fromIce(place) < -10 ? 0.02 : sideness(place.x, 480))),
  );
  settle(sheet, sunOf(MOON), { by: 9, alpha: 0.6, color: hsl(210, 24, 3) });
  return { canvas: sheet.canvas, tile };
}

/** Only a few spiders are awake in the cold. */
function workersOf(): Workers {
  const trails = loneSpiders(cosmeticRandom(9975), {
    ...{ tile: FORM_TILE, count: 5, left: 240, right: WIDTH - 240 },
    keepFree: PUDDLES,
  });
  return workersOn(FORM_TILE, trails, 9976);
}

/** A dull moon: gray, only a little cool. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#e6eaee", strength: 1.85, from: [-0.6, 0.8, 1] },
    { color: "#aab4b4", strength: 0.5, from: [1, -0.4, -0.3] },
  ],
  around: { color: "#c8d0d2", strength: 0.8 },
};

/** The form "frost": the garden in the first night of hoarfrost. */
export const FROST_ART: SceneArt = {
  ground: { paint: paintFloor, speed: AUTUMN_FORM_SPEED },
  plants: { paint: paintThings, speed: AUTUMN_FORM_SPEED },
  workers: workersOf,
  fliers: null,
  near: (random) =>
    paintAutumnTwigs(random, {
      ...{ count: 7, lengths: [250, 390], bark: { hue: 200, saturation: 7, lightness: 9 } },
      shade: hsl(210, 24, 3),
      leaves: {
        kinds: ["maple", "oak"],
        sizes: [62, 90],
        each: 1,
        frost: 0.4,
        tones: [{ hue: 20, saturation: 16, lightness: 11 }],
      },
    }),
  blur: (random) =>
    paintAutumnAir(random, {
      shafts: { count: 4, hue: 170, saturation: 12, lightness: 72, strength: 0.01 },
      clouds: {
        count: 7,
        color: { hue: 180, saturation: 8, lightness: 50 },
        strength: 0.05,
        edge: 420,
      },
      leaves: {
        kinds: ["maple", "oak"],
        count: 6,
        color: hsl(200, 20, 4, 0.62),
        small: hsl(180, 8, 14, 0.5),
      },
    }),
  haze: new Color(0.016, 0.021, 0.022),
  lights: LIGHTS,
  dust: 0.14,
};
