import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { gnatColumn, type Fliers } from "./fliers.ts";
import { castShade, floorSheet, FORM_TILE, paintStrokes, thingsSheet, wash } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  soften,
  softGround,
  traceBlob,
  traceLeaf,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  leaf,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { BED_SPEED, paintFar, paintNearby, SURFACE_SPEED } from "./pond-form-kit.ts";
import { paintLotusLeaf, paintReeds, paintWaterPearl } from "./pond-plants.ts";
import type { SceneArt } from "./scene-art.ts";
import { wavePattern } from "./water-patterns.ts";

/**
 * The painter of the form "dusk" of the pond: the evening, seen from above. The calm water shows the sky: long bands of
 * dull copper and of violet, with slate blue between them. The reeds are black shapes before it, with their long dark
 * mirror images. Round leaves of the lotus lie on the water with pearls on them, and fireflies blink far off.
 * Copper and violet together look pink where they mix: thus a band of slate lies between them, always.
 */

const SLATE: Tone = { hue: 228, saturation: 20, lightness: 21 };
const COPPER: Tone[] = [
  { hue: 19, saturation: 50, lightness: 38 },
  { hue: 23, saturation: 50, lightness: 45 },
  { hue: 15, saturation: 44, lightness: 27 },
];
const VIOLET: Tone[] = [
  { hue: 260, saturation: 28, lightness: 33 },
  { hue: 253, saturation: 28, lightness: 39 },
  { hue: 266, saturation: 24, lightness: 22 },
];
const LOTUS: Tone = { hue: 166, saturation: 22, lightness: 21 };
const SHINE: Tone = { hue: 20, saturation: 38, lightness: 44 };
const PEARL: Tone = { hue: 226, saturation: 24, lightness: 44 };

/** The bands of the sky in a tile: where their middle is, how high they are, and their colors. */
const BANDS: { y: number; high: number; tones: Tone[] }[] = Array.from(
  { length: 8 },
  (_, band) => ({
    y: 170 + band * 400,
    high: band % 2 === 0 ? 135 : 150,
    tones: band % 2 === 0 ? COPPER : VIOLET,
  }),
);

/** The heads of the cattails: black shapes, as the reeds. */
const HEAD: Tone = { hue: 250, saturation: 16, lightness: 8 };

/** The far layer: the sky in the water, in long bands across the field with uneven edges. */
function paintSkyWater(random: () => number): Painting {
  const sheet = floorSheet(
    random,
    SLATE,
    [
      {
        tones: [
          { hue: 226, saturation: 22, lightness: 16 },
          { hue: 232, saturation: 20, lightness: 26 },
        ],
        ...{ count: 70, sizes: [110, 260], alpha: 0.4 },
      },
    ],
    (under) => {
      for (const { y, high, tones } of BANDS) {
        for (let index = 0; index < 84; index++) {
          // Far from the middle of the band, the pieces are thin: its edge frays into ripples.
          const off = random() + random() - 1;
          const at = { x: between(random, -100, WIDTH + 100), y: y + off * high * 1.12 };
          const wide = between(random, 120, 400);
          const flat = between(random, 0.1, 0.2) * (1.15 - Math.abs(off));
          const tone = tones[index % tones.length] ?? SLATE;
          const shape = blob(random, at, wide, 0.25, 10, flat, 0);
          fill(under.context, toneColor(tone, 0, 0.34), () => {
            for (const shift of wrapShifts(at.y, wide, FORM_TILE))
              traceBlob(under.context, shape, shift);
          });
        }
      }
    },
  );
  // Fine ripples: short flat strokes, light and dark.
  paintStrokes(
    sheet,
    [
      { hue: 232, saturation: 26, lightness: 9 },
      { hue: 228, saturation: 22, lightness: 34 },
      { hue: 224, saturation: 20, lightness: 50 },
    ],
    0.12,
    1900,
    () => ({
      center: { x: random() * WIDTH, y: random() * FORM_TILE },
      ...{ length: between(random, 40, 190), width: between(random, 1.6, 4.6) },
      ...{ angle: between(random, -0.03, 0.03), light: random() },
    }),
  );
  // The mirror images of the reeds: long dark shapes from the two sides.
  const mirror = createSheet(512, 1024, FORM_TILE);
  for (let index = 0; index < 18; index++) {
    const right = index % 2 === 1;
    const foot = {
      x: right ? WIDTH - between(random, 0, 120) : between(random, 0, 120),
      y: ((index + random()) * FORM_TILE) / 18,
    };
    for (const shift of wrapShifts(foot.y, 400, FORM_TILE)) {
      paintReeds(
        mirror.context,
        random,
        foot,
        right ? Math.PI : 0,
        0.5,
        {
          tone: { hue: 236, saturation: 30, lightness: 8 },
          tip: { hue: 236, saturation: 28, lightness: 11 },
          ...{ blades: 9, cattails: 2, head: HEAD, length: [210, 400], width: 15 },
        },
        shift,
      );
    }
  }
  sheet.context.globalAlpha = 0.55;
  sheet.context.drawImage(soften(mirror, 2.2), 0, 0, WIDTH, FORM_TILE);
  sheet.context.globalAlpha = 1;
  return { canvas: softGround(sheet, 0.9, hsl(228, 20, 19)), tile: FORM_TILE };
}

/** The leaves of the lotus: their middle and their radius. */
const LEAVES: [x: number, y: number, radius: number][] = [
  [170, 330, 178],
  [400, 480, 92],
  [1450, 120, 150],
  [1260, 250, 72],
  [1500, 860, 196],
  [1290, 720, 84],
  [110, 1060, 150],
  [330, 1180, 80],
  [1430, 1500, 168],
  [1210, 1620, 70],
  [200, 1800, 190],
  [430, 1680, 76],
  [1530, 2190, 160],
  [1340, 2330, 96],
  [130, 2470, 156],
  [350, 2610, 108],
  [1440, 2880, 184],
  [1220, 3000, 78],
  [260, 3060, 88],
];

/** The middle layer: the leaves of the lotus with pearls of water on them. */
function paintLotus(random: () => number): Painting {
  const sheet = thingsSheet();
  for (const [x, y, radius] of LEAVES) {
    drawTurned(sheet, random, { x, y }, 0, radius * 1.2, (context, own) => {
      paintLotusLeaf(context, own, radius, { ...LOTUS, lightness: between(own, 18, 23) }, SHINE);
      paintWaterPearl(
        context,
        { x: between(own, -0.1, 0.1) * radius, y: radius * 0.06 },
        radius * between(own, 0.08, 0.13),
        PEARL,
      );
      for (let drop = 0; drop < 3; drop++) {
        const at = away({ x: 0, y: 0 }, own() * 6.3, radius * between(own, 0.3, 0.8));
        paintWaterPearl(context, at, between(own, 3, 7), PEARL);
      }
    });
  }
  castShade(sheet, hsl(236, 50, 4), { x: 9, y: 13 }, 0.5, 1.6);
  wash(sheet, hsl(236, 40, 12, 0.18));
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** The near layer: the reeds and cattails at the two sides, black before the sky in the water. */
function paintBlackReeds(random: () => number): Painting {
  return paintNearby(
    3400,
    { shade: hsl(236, 50, 4), by: { x: 18, y: 26 }, alpha: 0.2, soft: 0.9 },
    (sheet) => {
      const count = 18;
      for (let index = 0; index < count; index++) {
        const right = index % 2 === 1;
        const foot = {
          x: right ? WIDTH + between(random, -10, 60) : -between(random, -10, 60),
          y: ((index + between(random, 0.1, 0.9)) * sheet.tile) / count,
        };
        for (const shift of wrapShifts(foot.y, 420, sheet.tile)) {
          paintReeds(
            sheet.context,
            random,
            foot,
            right ? Math.PI : 0,
            1.05,
            {
              tone: { hue: 236, saturation: 26, lightness: 6 },
              tip: { hue: 240, saturation: 18, lightness: 11 },
              ...{ blades: 13, cattails: 2, head: HEAD, length: [180, 400], width: 15 },
            },
            shift,
          );
        }
      }
    },
  );
}

/** The nearest layer: black leaves far out of focus. */
function paintBlur(random: () => number): Painting {
  return paintFar(4000, 3.6, (sheet) => {
    for (let index = 0; index < 6; index++) {
      const right = index % 2 === 0;
      const base = { x: right ? WIDTH + 170 : -170, y: ((index + random()) * sheet.tile) / 6 };
      const turn = (right ? Math.PI : 0) + between(random, -0.6, 0.6);
      const shape = leaf(
        base,
        turn,
        between(random, 400, 560),
        between(random, 70, 130),
        between(random, -50, 50),
      );
      fill(sheet.context, hsl(238, 44, 4, 0.75), () => {
        for (const shift of wrapShifts(base.y, 580, sheet.tile))
          traceLeaf(sheet.context, shape, shift);
      });
    }
  });
}

/** Gnats that dance over the water in the last light. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(9401);
  const columns: Point[] = [
    { x: 380, y: 760 },
    { x: 1190, y: 1260 },
    { x: 420, y: 2160 },
    { x: 1180, y: 2740 },
  ];
  return {
    ...{ speed: SURFACE_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.1 },
    fliers: columns.flatMap((center) => gnatColumn(random, center, 12)),
  };
}

/** The last sun is low and copper, from the left; the sky gives a violet light from all sides. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#ffe6d2", strength: 1.75, from: [-0.6, 0.8, 1] },
    { color: "#ff9a5c", strength: 0.7, from: [-1, -0.2, -0.3] },
  ],
  around: { color: "#d2ccff", strength: 0.85 },
};

/** The form "dusk": the evening sky in the water. */
export const DUSK_ART: SceneArt = {
  ground: { paint: paintSkyWater, speed: BED_SPEED },
  plants: { paint: paintLotus, speed: SURFACE_SPEED },
  workers: null,
  fliers: fliersOf,
  near: paintBlackReeds,
  blur: paintBlur,
  haze: new Color(0.022, 0.022, 0.06),
  lights: LIGHTS,
  dust: 0.08,
  sparks: { count: 20, color: "#8f9a4c", strength: 0.5, flight: "wander" },
  water: {
    ground: { x: 10, y: 3, length: 210, seconds: 4.2 },
    plants: { x: 2, y: 1.5, length: 900, seconds: 7 },
    near: { x: 5, y: 2, length: 800, seconds: 6 },
    films: [
      {
        ...{ pattern: wavePattern, join: "least", size: { x: 1900, y: 420 }, flow: 1 },
        drifts: [
          { x: 9, y: -13 },
          { x: -7, y: -20 },
        ],
        ...{ color: "#7e86a8", strength: 0.16, from: 0.1, to: 0.9, mode: "light", over: "ground" },
      },
    ],
  },
};
