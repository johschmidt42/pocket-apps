import { Color } from "three";
import { castShade, floorSheet, FORM_TILE, paintStrokes, thingsSheet, wash } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  FULL,
  softGround,
  stroke,
  traceBlob,
  traceLeaf,
  traceLine,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import { between, blob, hsl, leaf, pick, wrapShifts, type Tone } from "./paint-shapes.ts";
import {
  BED_SPEED,
  paintFallenLeaf,
  paintFar,
  paintFoam,
  paintNearby,
  paintStick,
  shoreOf,
  SURFACE_SPEED,
} from "./pond-form-kit.ts";
import { paintCattail, paintLilyPad, paintReeds } from "./pond-plants.ts";
import type { SceneArt } from "./scene-art.ts";
import { cloudPattern, wavePattern } from "./water-patterns.ts";

/**
 * The painter of the form "storm" of the pond: steel blue, rough water under a dark sky, seen from above. Rows of waves run
 * over it, the rain makes rings, and the wind tears at the cattails: all of them lean the same way. Torn leaves, broken
 * stalks and foam drive over the water.
 */

const WATER: Tone = { hue: 211, saturation: 25, lightness: 24 };
const FOAM: Tone = { hue: 206, saturation: 16, lightness: 66 };
const LEAVES: Tone[] = [
  { hue: 112, saturation: 20, lightness: 25 },
  { hue: 92, saturation: 20, lightness: 28 },
  { hue: 34, saturation: 26, lightness: 29 },
];
const REED: Tone = { hue: 138, saturation: 18, lightness: 21 };
/** The heads of the cattails, wet and dark. */
const HEAD: Tone = { hue: 22, saturation: 26, lightness: 18 };
/** The direction of the wind in the picture: from the top left to the right and a little down. */
const WIND = 0.32;

/** The far layer: dark water with the troughs and the backs of large waves across it. */
function paintBed(random: () => number): Painting {
  const sheet = floorSheet(random, WATER, [
    {
      tones: [
        { hue: 216, saturation: 30, lightness: 16 },
        { hue: 208, saturation: 24, lightness: 30 },
        { hue: 200, saturation: 22, lightness: 22 },
      ],
      ...{ count: 120, sizes: [90, 260], alpha: 0.42 },
    },
  ]);
  // The large waves: long strokes of a brush along each crest, light at the side of the sky and dark behind it.
  const rows = 34;
  for (let row = 0; row < rows; row++) {
    const y = ((row + between(random, -0.3, 0.3)) * FORM_TILE) / rows;
    const light = between(random, 0.5, 1);
    for (let piece = 0; piece < 9; piece++) {
      const x = between(random, -60, WIDTH + 60);
      const long = between(random, 180, 520);
      const at = { x, y: (y + (x - WIDTH / 2) * -0.16 + FORM_TILE) % FORM_TILE };
      for (const [by, high, color] of [
        [17, 17, hsl(218, 36, 11, 0.2 * light)],
        [0, 11, hsl(206, 26, 46, 0.15 * light)],
        [-5, 3.4, hsl(204, 24, 66, 0.2 * light)],
      ] as const) {
        const shape = blob(
          random,
          { x: at.x, y: at.y + by },
          long / 2,
          0.12,
          12,
          (high * 2) / long,
          -0.16,
        );
        fill(sheet.context, color, () => {
          for (const shift of wrapShifts(at.y, 90, FORM_TILE))
            traceBlob(sheet.context, shape, shift);
        });
      }
    }
  }
  paintStrokes(
    sheet,
    [
      { hue: 218, saturation: 32, lightness: 12 },
      { hue: 208, saturation: 24, lightness: 36 },
      { hue: 204, saturation: 22, lightness: 56 },
    ],
    0.22,
    1500,
    () => ({
      center: { x: random() * WIDTH, y: random() * FORM_TILE },
      ...{ length: between(random, 24, 92), width: between(random, 2, 6) },
      ...{ angle: -0.16 + between(random, -0.2, 0.2), light: random() ** 1.5 },
    }),
  );
  return { canvas: softGround(sheet, 0.6, hsl(212, 26, 21)), tile: FORM_TILE };
}

/** The middle layer: what the wind tore off: pads with holes, leaves, broken cattails and streaks of foam. */
function paintWreck(random: () => number): Painting {
  const sheet = thingsSheet();
  // Streaks of foam along the wind.
  for (let index = 0; index < 30; index++) {
    const at = { x: random() * WIDTH, y: random() * FORM_TILE };
    const long = between(random, 40, 130);
    drawTurned(
      sheet,
      random,
      at,
      WIND + between(random, -0.35, 0.35),
      long * 1.4,
      (context, own) => {
        const reach = { x: long, y: long * between(own, 0.14, 0.3) };
        paintFoam(
          context,
          own,
          reach,
          Math.round(long * 0.9),
          FOAM,
          long * between(own, -0.3, 0.3),
        );
      },
    );
  }
  const sides = shoreOf(440, 1.1);
  for (let index = 0; index < 15; index++) {
    const radius = between(random, 60, 128);
    drawTurned(sheet, random, sides(random), 0, radius * 1.2, (context, own) => {
      paintLilyPad(context, own, radius, own() * FULL, {
        tone: { hue: between(own, 140, 160), saturation: 22, lightness: 22 },
        ...{ rim: { hue: 350, saturation: 20, lightness: 20 }, gloss: 1.2 },
      });
      // The hail and the wind tore it: rags with the dark water in them.
      for (let tear = 0; tear < 3; tear++) {
        const shape = blob(
          own,
          { x: between(own, -0.7, 0.7) * radius, y: between(own, -0.7, 0.7) * radius },
          radius * between(own, 0.06, 0.17),
          0.5,
          7,
        );
        fill(context, hsl(214, 32, 12, 0.95), () => {
          traceBlob(context, shape, 0);
        });
      }
    });
  }
  for (let index = 0; index < 9; index++) {
    drawTurned(sheet, random, shoreOf(620, 0.9)(random), 0, 330, (context, own) => {
      const turn = own() * FULL;
      const long = between(own, 190, 300);
      const foot = { x: (-Math.cos(turn) * long) / 2, y: (-Math.sin(turn) * long) / 2 };
      paintCattail(context, foot, turn, long, between(own, 13, 18), { tone: REED, head: HEAD });
    });
  }
  for (let index = 0; index < 46; index++) {
    drawTurned(
      sheet,
      random,
      { x: random() * WIDTH, y: random() * FORM_TILE },
      random() * FULL,
      80,
      (context, own) => {
        paintFallenLeaf(context, own, between(own, 34, 78), pick(own, LEAVES, REED), own() < 0.5);
      },
    );
  }
  castShade(sheet, hsl(216, 50, 4), { x: 8, y: 11 }, 0.45, 1.4);
  wash(sheet, hsl(214, 40, 14, 0.2));
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** The near layer: cattails that the wind bends: at both sides, they lean to the right. */
function paintBent(random: () => number): Painting {
  return paintNearby(
    3400,
    { shade: hsl(216, 50, 3), by: { x: 28, y: 40 }, alpha: 0.45, soft: 1 },
    (sheet) => {
      const count = 16;
      for (let index = 0; index < count; index++) {
        const right = index % 2 === 1;
        const foot = {
          x: right ? WIDTH - between(random, 20, 170) : -between(random, -10, 90),
          y: ((index + between(random, 0.1, 0.9)) * sheet.tile) / count,
        };
        for (const shift of wrapShifts(foot.y, 440, sheet.tile)) {
          paintReeds(
            sheet.context,
            random,
            foot,
            WIND,
            0.5,
            {
              tone: { hue: 150, saturation: 20, lightness: 14 },
              tip: { hue: 138, saturation: 18, lightness: 28 },
              ...{ blades: 17, cattails: 2, head: HEAD, length: [200, 390], width: 15 },
            },
            shift,
          );
        }
      }
    },
  );
}

/** The nearest layer: leaves that the wind drives past the camera, far out of focus. */
function paintBlown(random: () => number): Painting {
  return paintFar(4000, 4, (sheet) => {
    for (let index = 0; index < 7; index++) {
      const right = index % 2 === 1;
      const base = { x: right ? WIDTH + 190 : -190, y: ((index + random()) * sheet.tile) / 7 };
      const turn = right ? Math.PI + WIND : WIND;
      const shape = leaf(base, turn, between(random, 440, 600), between(random, 110, 180), 40);
      fill(sheet.context, hsl(214, 46, 6, 0.66), () => {
        for (const shift of wrapShifts(base.y, 620, sheet.tile))
          traceLeaf(sheet.context, shape, shift);
      });
    }
  });
}

/** A rag of a torn pad. */
function paintRag(context: CanvasRenderingContext2D, random: () => number): void {
  const shape = blob(random, { x: 0, y: 0 }, 0.4, 0.5, 8, 0.6);
  fill(context, hsl(134, 22, 24), () => {
    traceBlob(context, shape, 0);
  });
  stroke(context, hsl(130, 22, 37, 0.8), 0.02, () => {
    for (const y of [-0.1, 0.02, 0.13])
      traceLine(
        context,
        [
          { x: -0.26, y },
          { x: 0.28, y: y * 1.5 },
        ],
        0,
      );
  });
}

/** Under the clouds: a cool light from the top left, and much gray light from all sides. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#d8e4f6", strength: 1.85, from: [-0.6, 0.8, 1] }],
  around: { color: "#cbd8ea", strength: 0.95 },
};

/** The form "storm": the pond in a thunderstorm. */
export const STORM_ART: SceneArt = {
  ground: { paint: paintBed, speed: BED_SPEED },
  plants: { paint: paintWreck, speed: SURFACE_SPEED },
  workers: null,
  fliers: null,
  near: paintBent,
  blur: paintBlown,
  haze: new Color(0.013, 0.027, 0.055),
  lights: LIGHTS,
  dust: 0.08,
  water: {
    ground: { x: 9, y: 13, length: 560, seconds: 2.9 },
    plants: { x: 5, y: 7, length: 620, seconds: 2.9 },
    near: { x: 20, y: 9, length: 620, seconds: 2.1 },
    films: [
      // The squalls: dark patches that run over the water.
      {
        ...{ pattern: cloudPattern, join: "both", size: { x: 1700, y: 900 }, flow: 0.6 },
        drifts: [
          { x: 210, y: -70 },
          { x: 130, y: -46 },
        ],
        ...{ color: "#0a1424", strength: 0.5, from: 0.16, to: 0.62, mode: "cover", over: "ground" },
      },
      // The crests of the waves.
      {
        ...{ pattern: wavePattern, join: "one", size: { x: 1250, y: 820 }, flow: 1 },
        drifts: [
          { x: 24, y: -74 },
          { x: 0, y: 0 },
        ],
        ...{ color: "#8fb0c8", strength: 0.2, from: 0.22, to: 1, mode: "light", over: "ground" },
      },
    ],
    marks: { kind: "rain", count: 90, seconds: 0.8, size: 21, color: "#9fb8cc", strength: 0.34 },
    drifters: {
      paints: [
        (context, random) => {
          paintFallenLeaf(context, random, 0.8, { hue: 108, saturation: 20, lightness: 27 }, false);
        },
        (context, random) => {
          paintFallenLeaf(context, random, 0.86, { hue: 92, saturation: 20, lightness: 28 }, true);
        },
        paintRag,
        (context, random) => {
          paintStick(context, random, 0.86, { hue: 30, saturation: 18, lightness: 27 });
        },
      ],
      ...{ count: 13, sizes: [44, 84], down: 46, side: 74, swing: 16, turns: 0.09 },
    },
  },
};
