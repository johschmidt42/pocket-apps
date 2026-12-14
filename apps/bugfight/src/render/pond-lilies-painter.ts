import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { butterflies, type Fliers } from "./fliers.ts";
import { castShade, floorSheet, FORM_TILE, thingsSheet } from "./forest-kit.ts";
import { DAY_LIGHTS } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
  glow,
  soften,
  softGround,
  stroke,
  traceLeaf,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import {
  away,
  between,
  hsl,
  leaf,
  pick,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import {
  BED_SPEED,
  paintFar,
  paintGravel,
  paintNearby,
  shoreOf,
  SURFACE_SPEED,
} from "./pond-form-kit.ts";
import {
  paintLilyBud,
  paintLilyPad,
  paintWaterLily,
  paintWaterPearl,
  type LilyLook,
  type PadLook,
} from "./pond-plants.ts";
import { lilyPad } from "./pond-shapes.ts";
import { DAY_DUST, type SceneArt } from "./scene-art.ts";
import { netPattern } from "./water-patterns.ts";

/**
 * The painter of the form "lilies" of the pond: the water lilies at noon, seen from above. Pads as large as islands lie on
 * deep turquoise water, with open white and pale violet flowers. The sun throws a dancing net of light on the ground, and
 * a large dull fish glides by deep in the water now and then. The middle is open: it is also the arena of the dragonfly.
 */

const WATER: Tone = { hue: 186, saturation: 48, lightness: 23 };
const PADS: PadLook[] = [
  {
    tone: { hue: 128, saturation: 38, lightness: 30 },
    rim: { hue: 350, saturation: 30, lightness: 24 },
    gloss: 1,
  },
  {
    tone: { hue: 138, saturation: 36, lightness: 27 },
    rim: { hue: 140, saturation: 36, lightness: 18 },
    gloss: 1,
  },
  {
    tone: { hue: 118, saturation: 36, lightness: 33 },
    rim: { hue: 20, saturation: 34, lightness: 25 },
    gloss: 0.8,
  },
  {
    tone: { hue: 148, saturation: 34, lightness: 25 },
    rim: { hue: 352, saturation: 28, lightness: 22 },
    gloss: 1.1,
  },
];
const WHITE: LilyLook = {
  outer: { hue: 210, saturation: 14, lightness: 74 },
  inner: { hue: 200, saturation: 16, lightness: 78 },
  heart: { hue: 54, saturation: 32, lightness: 40 },
};
const VIOLET: LilyLook = {
  outer: { hue: 258, saturation: 30, lightness: 62 },
  inner: { hue: 262, saturation: 32, lightness: 72 },
  heart: { hue: 52, saturation: 30, lightness: 38 },
};
const PEARL: Tone = { hue: 176, saturation: 34, lightness: 44 };

/** The pads: their middle, their radius and which look. The largest are at the sides; none is in the arena. */
const ISLANDS: [x: number, y: number, radius: number, look: number][] = [
  [130, 250, 210, 0],
  [360, 90, 110, 2],
  [350, 420, 86, 1],
  [1500, 190, 190, 3],
  [1290, 60, 92, 0],
  [1330, 330, 74, 2],
  [60, 760, 170, 1],
  [1540, 700, 205, 2],
  [1350, 860, 84, 1],
  [230, 1040, 128, 3],
  [1480, 1130, 150, 0],
  [80, 1330, 165, 2],
  [1570, 1480, 170, 1],
  [110, 1790, 178, 0],
  [1520, 1880, 168, 3],
  [300, 2030, 104, 1],
  [150, 2290, 190, 3],
  [410, 2330, 96, 0],
  [1460, 2200, 206, 0],
  [1230, 2370, 98, 1],
  [610, 2560, 78, 2],
  [130, 2680, 160, 1],
  [1530, 2640, 170, 2],
  [1120, 2760, 108, 3],
  [330, 2930, 132, 2],
  [1500, 3000, 158, 1],
  [760, 3080, 84, 0],
];
/** The flowers: their middle, their radius, and whether they are violet. */
const FLOWERS: [x: number, y: number, radius: number, violet: boolean][] = [
  [290, 250, 84, false],
  [1370, 200, 74, true],
  [1420, 770, 82, false],
  [170, 900, 72, true],
  [1400, 1290, 66, false],
  [250, 1880, 78, true],
  [1330, 2260, 88, false],
  [300, 2420, 70, false],
  [1010, 2680, 74, true],
  [1390, 2890, 80, false],
  [220, 3030, 72, true],
];
/** The middle of the arena on the ground (see `arena` in `scene-art.ts`): open water in the tile. */
const ARENA = 1560;

/** The far layer: the deep water with large soft stones, stalks of the pads, and a lighter place in the middle. */
function paintBed(random: () => number): Painting {
  const sheet = floorSheet(random, WATER, [
    {
      tones: [
        { hue: 192, saturation: 52, lightness: 17 },
        { hue: 182, saturation: 46, lightness: 27 },
        { hue: 172, saturation: 40, lightness: 25 },
      ],
      ...{ count: 90, sizes: [120, 300], alpha: 0.42 },
    },
    {
      tones: [{ hue: 196, saturation: 56, lightness: 12 }],
      ...{ count: 60, sizes: [110, 220], alpha: 0.4, where: shoreOf(380, 1) },
    },
  ]);
  // Large round stones deep down, out of focus, all in the color of the water.
  const stones = createSheet(512, 1024, FORM_TILE);
  paintGravel(stones, random, {
    ...{
      count: 230,
      sizes: [14, 74],
      where: (own) => ({ x: own() * WIDTH, y: own() * FORM_TILE }),
    },
    tones: [
      { hue: 188, saturation: 40, lightness: 21 },
      { hue: 178, saturation: 34, lightness: 26 },
      { hue: 194, saturation: 42, lightness: 17 },
    ],
    shade: hsl(196, 60, 6, 0.5),
  });
  sheet.context.globalAlpha = 0.72;
  sheet.context.drawImage(soften(stones, 1.5), 0, 0, WIDTH, FORM_TILE);
  sheet.context.globalAlpha = 1;
  // The stalks of the pads go down into the dark: each bends to the side away from the light.
  const stalks = createSheet(512, 1024, FORM_TILE);
  for (const [x, y, radius] of ISLANDS) {
    const tip = away({ x, y }, between(random, 0.3, 1.3), radius * between(random, 1.3, 1.9));
    const side = between(random, -70, 70);
    for (const shift of wrapShifts(y, radius * 2.2, FORM_TILE)) {
      for (const [color, width] of [
        [hsl(190, 50, 8, 0.5), 13],
        [hsl(150, 34, 25, 0.5), 7],
      ] as const) {
        stroke(stalks.context, color, width, () => {
          stalks.context.moveTo(x, y + shift);
          stalks.context.quadraticCurveTo(
            (x + tip.x) / 2 + side,
            (y + tip.y) / 2 + shift,
            tip.x,
            tip.y + shift,
          );
        });
      }
    }
  }
  sheet.context.drawImage(soften(stalks, 1.4), 0, 0, WIDTH, FORM_TILE);
  // The shades of the pads on the ground: far away from them, as the water is deep.
  const shade = createSheet(256, 512, FORM_TILE);
  fill(shade.context, hsl(196, 70, 4, 0.75), () => {
    for (const [x, y, radius] of ISLANDS) {
      const center = { x: x + 46, y: y + 64 };
      for (const shift of wrapShifts(center.y, radius, FORM_TILE)) {
        traceOval(shade.context, center, radius, radius, 0, shift);
      }
    }
  });
  sheet.context.globalAlpha = 0.6;
  sheet.context.drawImage(soften(shade, 3), 0, 0, WIDTH, FORM_TILE);
  sheet.context.globalAlpha = 1;
  const middle = { x: WIDTH / 2, y: ARENA };
  fill(
    sheet.context,
    glow(sheet.context, middle, 0, 620, [
      hsl(180, 46, 40, 0.3),
      hsl(182, 46, 34, 0.16),
      hsl(184, 46, 30, 0),
    ]),
    () => {
      traceOval(sheet.context, middle, 620, 620, 0, 0);
    },
  );
  return { canvas: softGround(sheet, 0.9, hsl(186, 46, 20)), tile: FORM_TILE };
}

/** The middle layer: the pads, the flowers and the buds, with drops of water on the pads. */
function paintPads(random: () => number): Painting {
  const sheet = thingsSheet();
  // The small pads lie under the large ones.
  const islands = [...ISLANDS].sort((one, other) => one[2] - other[2]);
  for (const [x, y, radius, nth] of islands) {
    const look = PADS[nth];
    if (look === undefined) continue;
    // The cut points to the open water, a little to the side.
    const notch = (x < WIDTH / 2 ? 0 : Math.PI) + between(random, -1.3, 1.3);
    drawTurned(sheet, random, { x, y }, 0, radius * 1.25, (context, own) => {
      fill(context, hsl(192, 60, 4, 0.34), () => {
        traceOval(
          context,
          { x: radius * 0.05, y: radius * 0.07 },
          radius * 1.03,
          radius * 1.03,
          0,
          0,
        );
      });
      paintLilyPad(context, own, radius, notch, look);
      const drops = Math.floor(between(own, 1, 2 + radius / 50));
      for (let drop = 0; drop < drops; drop++) {
        const at = away(
          { x: 0, y: 0 },
          notch + between(own, 0.5, 5.7),
          radius * between(own, 0.25, 0.8),
        );
        paintWaterPearl(context, at, between(own, 4, 5 + radius * 0.05), PEARL);
      }
    });
  }
  for (const [x, y, radius, violet] of FLOWERS) {
    drawTurned(sheet, random, { x, y }, 0, radius * 1.4, (context, own) => {
      for (const [grow, alpha] of [
        [1.06, 0.2],
        [0.86, 0.3],
      ] as const) {
        fill(context, hsl(192, 60, 4, alpha), () => {
          const below = { x: radius * 0.16, y: radius * 0.22 };
          traceOval(context, below, radius * grow, radius * grow, 0, 0);
        });
      }
      paintWaterLily(context, own, radius, violet ? VIOLET : WHITE);
    });
  }
  for (const place of buds()) {
    drawTurned(sheet, random, place, 0, 60, (context, own) => {
      const look = own() < 0.5 ? WHITE : VIOLET;
      paintLilyBud(context, between(own, 56, 76), own() * FULL, look, {
        hue: 130,
        saturation: 32,
        lightness: 27,
      });
    });
  }
  castShade(sheet, hsl(194, 60, 4), { x: 12, y: 17 }, 0.5, 1.6);
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** The places of the buds: each next to a pad. */
function buds(): Point[] {
  return [
    { x: 480, y: 230 },
    { x: 1250, y: 420 },
    { x: 330, y: 820 },
    { x: 1330, y: 1010 },
    { x: 420, y: 2110 },
    { x: 1260, y: 2030 },
    { x: 520, y: 2740 },
    { x: 1290, y: 3120 },
  ];
}

/** Butterflies between the flowers, far from the arena. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(9311);
  return {
    ...{ speed: SURFACE_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.1 },
    fliers: butterflies(random, "cabbage-white", [
      { center: { x: 280, y: 300 }, reach: 170, pair: true },
      { center: { x: 1330, y: 2300 }, reach: 170, pair: false },
      { center: { x: 240, y: 2960 }, reach: 150, pair: true },
    ]),
  };
}

/** The near layer: pads that stand up over the water at the two edges, dark and out of focus. */
function paintStanding(random: () => number): Painting {
  return paintNearby(
    3400,
    { shade: hsl(194, 60, 4), by: { x: 34, y: 46 }, alpha: 0.45, soft: 1.5 },
    (sheet) => {
      for (let index = 0; index < 7; index++) {
        const right = index % 2 === 0;
        const radius = between(random, 120, 180);
        const at = {
          x: right ? WIDTH + radius * 0.5 : -radius * 0.5,
          y: ((index + between(random, 0.2, 0.8)) * sheet.tile) / 7,
        };
        drawTurned(sheet, random, at, 0, radius * 1.1, (context, own) => {
          paintLilyPad(context, own, radius, right ? Math.PI * 0.8 : 0.5, {
            tone: { hue: 142, saturation: 38, lightness: 17 },
            ...{ rim: { hue: 150, saturation: 38, lightness: 11 }, gloss: 0.5 },
          });
        });
      }
    },
  );
}

/** The nearest layer: two kinds of large shapes far out of focus: pads and the leaves of an iris. */
function paintBlur(random: () => number): Painting {
  return paintFar(4000, 4, (sheet) => {
    for (let index = 0; index < 6; index++) {
      const right = index % 2 === 1;
      const y = ((index + between(random, 0.25, 0.75)) * sheet.tile) / 6;
      const color = hsl(176, 50, 7, 0.6);
      if (index % 3 === 0) {
        const outline = lilyPad(
          random,
          { x: right ? WIDTH + 130 : -130, y },
          300,
          right ? Math.PI : 0,
          30,
        );
        fill(sheet.context, color, () => {
          for (const shift of wrapShifts(y, 300, sheet.tile))
            traceLine(sheet.context, outline, shift, true);
        });
      } else {
        const base = { x: right ? WIDTH + 200 : -200, y };
        const turn = (right ? Math.PI : 0) + between(random, -0.5, 0.5);
        const shape = leaf(base, turn, 560, 150, between(random, -60, 60));
        fill(sheet.context, color, () => {
          for (const shift of wrapShifts(y, 560, sheet.tile))
            traceLeaf(sheet.context, shape, shift);
        });
      }
    }
  });
}

/** A carp deep in the water, from above: a broad dull body, wide fins and a soft tail, with pale spots on its back. */
function paintCarp(context: CanvasRenderingContext2D): void {
  const dark = hsl(194, 40, 9);
  fill(context, hsl(190, 34, 13, 0.75), () => {
    for (const side of [-1, 1]) {
      traceLeaf(context, leaf({ x: 0.2, y: side * 0.06 }, Math.PI - side * 0.9, 0.2, 0.1, 0), 0);
      traceLeaf(context, leaf({ x: -0.1, y: side * 0.05 }, Math.PI - side * 0.7, 0.12, 0.06, 0), 0);
      traceLeaf(
        context,
        leaf({ x: -0.28, y: 0 }, Math.PI - side * 0.3, 0.21, 0.09, side * 0.02),
        0,
      );
    }
  });
  fill(context, dark, () => {
    traceLeaf(context, leaf({ x: 0.45, y: 0 }, Math.PI, 0.8, 0.22, 0), 0);
  });
  fill(context, hsl(28, 26, 34, 0.75), () => {
    traceOval(context, { x: 0.16, y: 0.02 }, 0.1, 0.055, 0.3, 0);
    traceOval(context, { x: -0.06, y: -0.015 }, 0.075, 0.04, -0.2, 0);
    traceOval(context, { x: 0.36, y: 0 }, 0.05, 0.045, 0, 0);
  });
  stroke(context, hsl(186, 30, 30, 0.6), 0.012, () => {
    traceLine(
      context,
      [
        { x: 0.3, y: 0 },
        { x: -0.26, y: 0 },
      ],
      0,
    );
  });
}

/** The form "lilies": the water lilies at noon, and the arena of the dragonfly. */
export const LILIES_ART: SceneArt = {
  ground: { paint: paintBed, speed: BED_SPEED },
  plants: { paint: paintPads, speed: SURFACE_SPEED },
  workers: null,
  fliers: fliersOf,
  near: paintStanding,
  blur: paintBlur,
  haze: new Color(0.01, 0.065, 0.08),
  lights: { ...DAY_LIGHTS, around: { color: "#effcff", strength: 0.88 } },
  dust: DAY_DUST,
  arena: ARENA,
  water: {
    ground: { x: 7, y: 5, length: 420, seconds: 5 },
    plants: { x: 2.5, y: 2, length: 900, seconds: 6.5 },
    films: [
      {
        ...{ pattern: netPattern, join: "least", size: { x: 980, y: 900 }, flow: 1 },
        drifts: [
          { x: 26, y: 12 },
          { x: -20, y: -17 },
        ],
        ...{ color: "#8fe8e0", strength: 0.36, from: 0.08, to: 0.8, mode: "light", over: "ground" },
      },
    ],
    fish: {
      ...{ paint: paintCarp, length: 330, slim: 0.46, schools: 2, each: 1, speed: 62 },
      opacity: 0.62,
    },
  },
};
