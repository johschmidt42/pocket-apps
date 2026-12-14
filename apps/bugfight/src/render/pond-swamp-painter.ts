import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { lampMoths, type Fliers } from "./fliers.ts";
import { branch, waveAt, winding } from "./forest-form-shapes.ts";
import {
  castShade,
  floorSheet,
  FORM_TILE,
  onTile,
  paintMossOnWood,
  paintStrokes,
  paintWood,
  thingsSheet,
  wash,
  type Context,
} from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  glow,
  soften,
  softGround,
  stroke,
  traceBlob,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import {
  BED_SPEED,
  paintCarpet,
  paintFallenLeaf,
  paintFar,
  paintNearby,
  paintSky,
  shoreOf,
  SURFACE_SPEED,
} from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { cloudPattern } from "./water-patterns.ts";

/**
 * The painter of the form "swamp" of the pond: the black water at night, seen from above. Nearly black, green brown water
 * runs in open channels between carpets of duckweed. Dead branches and roots reach in from the sides, and the rotting
 * wood carries small mushrooms with a faint cold light. Bubbles of gas rise at the sides. The middle is the lightest part
 * of the picture: the dark enemies must show on it.
 */

const WATER: Tone = { hue: 108, saturation: 17, lightness: 18 };
const WEED: Tone[] = [
  { hue: 96, saturation: 26, lightness: 21 },
  { hue: 104, saturation: 24, lightness: 26 },
  { hue: 88, saturation: 26, lightness: 30 },
];
const WOOD: Tone = { hue: 34, saturation: 11, lightness: 23 };
const MOSS: Tone[] = [
  { hue: 100, saturation: 24, lightness: 21 },
  { hue: 116, saturation: 22, lightness: 25 },
];
/** The cold light of the mushrooms. */
const COLD: Tone = { hue: 160, saturation: 30, lightness: 46 };
const SHADE = (alpha: number) => hsl(130, 40, 3, alpha);

/** The dead wood: where it starts, its direction, its length, its thickness, and how many side branches it has. */
const WOODS: [x: number, y: number, angle: number, length: number, thick: number, sides: number][] =
  [
    [-70, 230, 0.42, 620, 76, 3],
    [1670, 640, 2.75, 600, 82, 3],
    [1670, 1010, 3.3, 420, 44, 2],
    [-70, 1260, -0.2, 560, 70, 3],
    [1670, 1830, 2.95, 640, 84, 4],
    [-70, 2080, 0.3, 480, 52, 2],
    [-70, 2560, -0.1, 620, 80, 3],
    [1670, 2840, 3.3, 560, 72, 3],
  ];
/** The lights of the mushrooms: their middle and how far their light reaches. The moths need the same places. */
const LAMPS: { at: Point; reach: number }[] = [
  { at: { x: 290, y: 380 }, reach: 250 },
  { at: { x: 1340, y: 790 }, reach: 260 },
  { at: { x: 240, y: 1230 }, reach: 220 },
  { at: { x: 1300, y: 1890 }, reach: 270 },
  { at: { x: 300, y: 2510 }, reach: 260 },
  { at: { x: 1390, y: 2810 }, reach: 230 },
];

/** The edge of the carpet of duckweed: how far it reaches from each side. Open bays lie in it. */
function carpetAt({ x, y }: Point): number {
  const right = x > WIDTH / 2;
  const edge =
    380 +
    waveAt(y, FORM_TILE, [
      { turns: 3, reach: 130, phase: right ? 0.6 : 3.3 },
      { turns: 8, reach: 42, phase: right ? 2.4 : 5.1 },
    ]);
  const inset = right ? WIDTH - x : x;
  // Narrow channels cut the carpet at a slant.
  const slant = (y + (right ? -0.7 : 0.7) * inset) / FORM_TILE;
  const channel = Math.abs(Math.sin(slant * Math.PI * 6 + (right ? 1 : 0)));
  const dense = Math.min(Math.max((edge - inset) / 90, 0), 1);
  return Math.max(dense * Math.min(Math.max((channel - 0.2) * 5, 0), 1), 0.012);
}

/** Lays the cold light of the mushrooms over a layer. */
function shine(sheet: Sheet, strength: number, mode: GlobalCompositeOperation): void {
  const light = createSheet(256, 512, FORM_TILE);
  for (const { at, reach } of LAMPS) {
    for (const shift of wrapShifts(at.y, reach, FORM_TILE)) {
      const colors = [0.9, 0.42, 0.14, 0].map((part) => toneColor(COLD, 0, strength * part));
      fill(light.context, glow(light.context, at, shift, reach, colors), () => {
        traceOval(light.context, at, reach, reach, 0, shift);
      });
    }
  }
  sheet.context.globalCompositeOperation = mode;
  sheet.context.drawImage(soften(light, 2), 0, 0, WIDTH, FORM_TILE);
  sheet.context.globalCompositeOperation = "source-over";
}

/** The far layer: the dark water: brown mud and slime under it, and the pale night sky in the middle. */
function paintBlackWater(random: () => number): Painting {
  const sheet = floorSheet(random, WATER, [
    {
      tones: [
        { hue: 120, saturation: 20, lightness: 15 },
        { hue: 90, saturation: 18, lightness: 19 },
        { hue: 128, saturation: 14, lightness: 21 },
      ],
      ...{ count: 100, sizes: [100, 260], alpha: 0.42 },
    },
    {
      tones: [
        { hue: 110, saturation: 24, lightness: 8 },
        { hue: 80, saturation: 20, lightness: 11 },
      ],
      ...{ count: 120, sizes: [90, 190], alpha: 0.45, where: shoreOf(430, 1) },
    },
  ]);
  paintSky(sheet, random, {
    ...{ count: 34, wide: [150, 340], flat: 0.34, color: hsl(136, 12, 46, 0.13) },
    where: (own) => ({ x: between(own, 380, WIDTH - 380), y: own() * FORM_TILE }),
  });
  // Threads of slime that hang in the water.
  paintStrokes(
    sheet,
    [
      { hue: 110, saturation: 24, lightness: 8 },
      { hue: 100, saturation: 18, lightness: 30 },
    ],
    0.16,
    700,
    () => ({
      center: { x: random() * WIDTH, y: random() * FORM_TILE },
      ...{ length: between(random, 40, 170), width: between(random, 2, 6) },
      ...{ angle: 0.5 + between(random, -0.5, 0.5), light: random() },
    }),
  );
  shine(sheet, 0.42, "source-over");
  return { canvas: softGround(sheet, 1, hsl(112, 18, 13)), tile: FORM_TILE };
}

/** A group of small mushrooms with a cold light, around the origin: pale caps that are lightest at their rim. */
function paintGlowCaps(context: Context, random: () => number, count: number, size: number): void {
  const caps = Array.from({ length: count }, (_, index) => ({
    at: away({ x: 0, y: 0 }, index * 2.4, size * 0.95 * Math.sqrt(index)),
    radius: size * between(random, 0.45, 1) * (1 - 0.03 * index),
  })).sort((one, other) => one.at.y - other.at.y);
  for (const { at, radius } of caps) {
    fill(context, hsl(160, 50, 4, 0.5), () => {
      traceOval(
        context,
        { x: at.x + radius * 0.3, y: at.y + radius * 0.4 },
        radius * 1.1,
        radius,
        0,
        0,
      );
    });
    // The cap of a bonnet: a wavy edge, fine grooves from its middle to its edge, and a dark tip.
    const colors = [
      toneColor(COLD, -12),
      toneColor(COLD, 4),
      toneColor(COLD, 0),
      toneColor(COLD, -16),
    ];
    const tip = {
      x: at.x - radius * between(random, 0, 0.2),
      y: at.y - radius * between(random, 0, 0.24),
    };
    const cap = blob(random, at, radius, 0.12, 13, between(random, 0.84, 1), random());
    fill(context, glow(context, tip, 0, radius * 1.15, colors), () => {
      traceBlob(context, cap, 0);
    });
    stroke(context, toneColor(COLD, -22, 0.55), radius * 0.07, () => {
      for (let groove = 0; groove < 13; groove++) {
        const angle = (groove / 13) * Math.PI * 2 + radius;
        traceLine(context, [away(tip, angle, radius * 0.34), away(at, angle, radius * 0.84)], 0);
      }
    });
    fill(context, toneColor(COLD, -20, 0.8), () => {
      traceOval(context, tip, radius * 0.15, radius * 0.13, 0, 0);
    });
  }
}

/** The middle layer: the carpets of duckweed, the dead wood over them, and the mushrooms on the wood. */
function paintSwamp(random: () => number): Painting {
  const sheet = thingsSheet();
  paintCarpet(sheet, random, {
    ...{ count: 17000, tones: WEED, sizes: [3.4, 8], dense: carpetAt, shade: SHADE(0.5) },
  });
  for (let index = 0; index < 22; index++) {
    drawTurned(sheet, random, shoreOf(560, 0.9)(random), random() * 6, 60, (context, own) => {
      const tone: Tone = { hue: pick(own, [30, 60, 100], 60), saturation: 14, lightness: 24 };
      paintFallenLeaf(context, own, between(own, 44, 84), tone, own() < 0.4);
    });
  }
  for (const [x, y, angle, length, thick, sides] of WOODS) {
    const main = branch(random, winding(random, { x, y }, angle, length, 5, 0.3), thick, 12, 0.7);
    const arms = Array.from({ length: sides }, (_, index) => {
      const from = main.points[Math.floor(main.points.length * (0.3 + (0.6 * index) / sides))] ?? {
        x,
        y,
      };
      const turn = angle + (index % 2 === 0 ? 1 : -1) * between(random, 0.55, 1.05);
      const way = winding(random, from, turn, length * between(random, 0.22, 0.42), 4, 0.45);
      return branch(random, way, thick * (0.42 - 0.06 * index), 3, 0.6);
    });
    onTile(sheet, main.points, 330, () => {
      for (const arm of arms) paintWood(sheet.context, random, arm, WOOD, 3);
      paintWood(sheet.context, random, main, WOOD, 8);
      paintMossOnWood(sheet.context, random, main, MOSS, 5);
    });
  }
  castShade(sheet, hsl(130, 46, 2), { x: 9, y: 13 }, 0.5, 1.6);
  wash(sheet, hsl(130, 40, 5, 0.16));
  shine(sheet, 0.3, "source-atop");
  for (const { at, reach } of LAMPS) {
    for (const [far, count, size] of [
      [0, 9, reach * 0.1],
      [0.36, 5, reach * 0.07],
      [0.5, 3, reach * 0.06],
    ] as const) {
      const place = away(at, random() * 6.3, reach * far);
      drawTurned(sheet, random, place, 0, 80, (context, own) => {
        paintGlowCaps(context, own, count, size);
      });
    }
  }
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** Moths around the cold light of the mushrooms. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(9501);
  return {
    ...{ speed: SURFACE_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.08 },
    fliers: LAMPS.flatMap(({ at }, index) => lampMoths(random, at, index % 2 === 0 ? 2 : 1)),
  };
}

/** The near layer: bare twigs of dead trees that reach over the water, black, with beards of moss. */
function paintTwigs(random: () => number): Painting {
  return paintNearby(
    3400,
    { shade: hsl(130, 50, 2), by: { x: 30, y: 42 }, alpha: 0.4, soft: 1.2 },
    (sheet) => {
      const { context } = sheet;
      for (let index = 0; index < 9; index++) {
        const right = index % 2 === 0;
        const start = {
          x: right ? WIDTH + 40 : -40,
          y: ((index + between(random, 0.15, 0.85)) * sheet.tile) / 9,
        };
        const angle = (right ? Math.PI : 0) + between(random, -0.5, 0.5);
        const twigs = [winding(random, start, angle, between(random, 260, 400), 6, 0.35)];
        for (let arm = 1; arm < 5; arm++) {
          const from = twigs[0]?.[arm] ?? start;
          const turn = angle + (arm % 2 === 0 ? 1 : -1) * between(random, 0.5, 1);
          twigs.push(winding(random, from, turn, between(random, 90, 190), 4, 0.4));
        }
        for (const shift of wrapShifts(start.y, 440, sheet.tile)) {
          twigs.forEach((twig, nth) => {
            twig.slice(1).forEach((to, step) => {
              const from = twig[step] ?? to;
              const wide = (nth === 0 ? 22 : 10) * (1 - step / twig.length);
              stroke(context, hsl(120, 24, 5), wide, () => {
                traceLine(context, [from, to], shift);
              });
              stroke(context, hsl(150, 12, 24, 0.5), wide * 0.2, () => {
                const lit = [from, to].map((point) => ({
                  x: point.x - wide * 0.25,
                  y: point.y - wide * 0.3,
                }));
                traceLine(context, lit, shift);
              });
            });
          });
          stroke(context, hsl(110, 22, 12, 0.8), 2.4, () => {
            for (const point of twigs.flat()) {
              for (const out of [-7, 0, 8]) {
                context.moveTo(point.x + out, point.y + shift);
                context.lineTo(point.x + out * 1.6, point.y + shift + 22 + Math.abs(out));
              }
            }
          });
        }
      }
    },
  );
}

/** The nearest layer: thick dark boughs far out of focus. */
function paintBlur(random: () => number): Painting {
  return paintFar(4000, 4, (sheet) => {
    for (let index = 0; index < 6; index++) {
      const right = index % 2 === 1;
      const start = { x: right ? WIDTH + 80 : -80, y: ((index + random()) * sheet.tile) / 6 };
      const way = winding(
        random,
        start,
        (right ? Math.PI : 0) + between(random, -0.5, 0.5),
        420,
        4,
        0.5,
      );
      for (const shift of wrapShifts(start.y, 460, sheet.tile)) {
        stroke(sheet.context, hsl(130, 40, 3, 0.7), between(random, 60, 100), () => {
          traceLine(sheet.context, way, shift);
        });
      }
    }
  });
}

/** The night on the black water: a pale green moon, and the cold light of the rotting wood behind the figures. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#e6f5e4", strength: 1.95, from: [-0.6, 0.8, 1] },
    { color: "#6fe0b8", strength: 0.8, from: [1, -0.3, -0.35] },
  ],
  around: { color: "#c8dccb", strength: 0.85 },
};

/** The form "swamp": the black water at night. */
export const SWAMP_ART: SceneArt = {
  ground: { paint: paintBlackWater, speed: BED_SPEED },
  plants: { paint: paintSwamp, speed: SURFACE_SPEED },
  workers: null,
  fliers: fliersOf,
  near: paintTwigs,
  blur: paintBlur,
  haze: new Color(0.008, 0.019, 0.011),
  lights: LIGHTS,
  dust: 0.08,
  water: {
    ground: { x: 5, y: 4, length: 620, seconds: 9 },
    plants: { x: 1.6, y: 1.4, length: 700, seconds: 9 },
    films: [
      {
        ...{ pattern: cloudPattern, join: "both", size: { x: 1900, y: 700 }, flow: 0.9 },
        drifts: [
          { x: 16, y: 2 },
          { x: -11, y: 5 },
        ],
        ...{ color: "#5f7a68", strength: 0.2, from: 0.24, to: 0.8, mode: "cover", over: "near" },
      },
    ],
    marks: { kind: "bubbles", count: 16, seconds: 3.2, size: 13, color: "#8fae98", strength: 0.3 },
  },
};
