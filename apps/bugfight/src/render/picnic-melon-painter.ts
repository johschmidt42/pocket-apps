import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FOOD_FLY_PLAN, stopFliers, type Fliers } from "./fliers.ts";
import {
  anywhere,
  atSides,
  castShade,
  FORM_TILE,
  paintPools,
  paintShafts,
  thingsSheet,
} from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawMoved,
  drawTurned,
  fill,
  FULL,
  glow,
  shadeOf,
  soften,
  softGround,
  stroke,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import { away, between, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import {
  at,
  CRUMB_ANTS,
  fallenAround,
  outlineShade,
  paintBall,
  paintBoards,
  paintCutlery,
  paintDrop,
  paintFolds,
  paintPuddle,
  paintStripes,
  paintWeave,
  PICNIC_FORM_SPEED,
  within,
  type Area,
  type ClothLook,
  type Context,
  type Fold,
} from "./picnic-form-kit.ts";
import {
  paintBigApple,
  paintCherries,
  paintCherryLeaf,
  paintCherryStone,
  paintEatenRind,
  paintHalfCherry,
  paintMelon,
  paintMelonSeed,
  paintMelonSlice,
  paintOrange,
} from "./picnic-fruit.ts";
import type { SceneArt } from "./scene-art.ts";
import { smoothPath, trailAlong, workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the form "melon" of the picnic: the fruit in the warm light of the afternoon, seen from above. Two
 * water melons, their slices and their rinds lie at the sides of a dark wooden table, with a cut orange, an apple and
 * grapes. A blue cloth lies over the table. Cherries and their stones are everywhere, and all is wet with juice.
 * The red of the melons is dull and stays at the sides. The middle of the field is dark wood and dark blue cloth.
 */

const WOOD: Tone[] = [
  { hue: 20, saturation: 30, lightness: 15 },
  { hue: 24, saturation: 28, lightness: 18 },
  { hue: 17, saturation: 30, lightness: 13 },
  { hue: 26, saturation: 26, lightness: 20 },
];
const BLUE: ClothLook = {
  base: { hue: 208, saturation: 30, lightness: 23 },
  bands: [
    { offset: 60, width: 34, tone: { hue: 200, saturation: 14, lightness: 46 }, alpha: 0.5 },
    { offset: 108, width: 7, tone: { hue: 200, saturation: 14, lightness: 46 }, alpha: 0.5 },
    { offset: 38, width: 7, tone: { hue: 200, saturation: 14, lightness: 46 }, alpha: 0.5 },
  ],
  ...{ period: 232, crossed: false },
};
const GRAPE: Tone = { hue: 250, saturation: 26, lightness: 23 };
const GREEN_GRAPE: Tone = { hue: 82, saturation: 28, lightness: 33 };
const JUICE: Tone = { hue: 10, saturation: 40, lightness: 22 };
const ORANGE_JUICE: Tone = { hue: 22, saturation: 44, lightness: 28 };

/** The blue cloth: it lies slanted over the table from the left edge to the right one. */
const CLOTH = { center: { x: 800, y: 1770 }, angle: -0.2, wide: 2100, high: 640 };

const MELON: Point = { x: 120, y: 2560 };
const SECOND_MELON: Point = { x: 1530, y: 830 };
const GRAPES: Point = { x: 1270, y: 1730 };
const ORANGE: Point = { x: 1330, y: 2390 };
const APPLE: Point = { x: 260, y: 1130 };

/** The cherries: their places and how many hang together. All are at the sides: the harlequins are round and red too. */
const CHERRIES = [
  [480, 1010, 2],
  [1150, 1010, 3],
  [330, 1900, 3],
  [390, 3000, 2],
  [1190, 3110, 2],
  [470, 90, 2],
] as const;

/** The outline of the cloth in its own units, with soft waves in its two long edges. */
function clothEdge(): Point[] {
  const { wide, high } = CLOTH;
  const row = (y: number, phase: number) =>
    Array.from({ length: 60 }, (_, step) => {
      const x = -wide / 2 + (wide * step) / 59;
      return { x, y: y + 12 * Math.sin(x / 130 + phase) + 6 * Math.sin(x / 57 + phase) };
    });
  return [...row(-high / 2, 0.4), ...row(high / 2, 2.1).reverse()];
}

/** The folds of the cloth, and the light on them. */
const FOLDS: Fold[] = (
  [
    { x: 120, y: 1740, turn: 0.3, long: 620, wide: 46 },
    { x: 560, y: 1500, turn: 0.75, long: 560, wide: 40 },
    { x: 1080, y: 1980, turn: -0.95, long: 480, wide: 44 },
    { x: 1640, y: 1520, turn: 2.6, long: 420, wide: 40 },
    { x: 240, y: 2080, turn: -0.5, long: 380, wide: 34 },
  ] as const
).map(({ x, y, turn, long, wide }) => ({
  points: Array.from({ length: 12 }, (_, step) => {
    const part = step / 11;
    return away({ x, y }, turn + 0.35 * Math.sin(part * 2.7), long * part);
  }),
  ...{ wide, strength: 1.1 },
}));

/** The far layer: the boards of the table, the blue cloth over them, wet stains, and the low warm sun. */
function paintFloor(random: () => number): Painting {
  const sheet = createSheet(1024, 2048, FORM_TILE);
  const { tile } = sheet;
  paintBoards(sheet, random, { tones: WOOD, count: 7, way: "along", grain: 1 });
  // Dark wet stains of juice in the wood.
  for (const { x, y } of [
    MELON,
    SECOND_MELON,
    ORANGE,
    APPLE,
    { x: 900, y: 520 },
    { x: 700, y: 2860 },
  ]) {
    drawTurned(sheet, random, { x, y }, random() * FULL, 460, (own) => {
      const stain = [0.62, 0.5, 0.3, 0].map((alpha) => hsl(14, 40, 4, alpha));
      fill(own, glow(own, { x: 0, y: 0 }, 0, 400, stain), () => {
        traceOval(own, { x: 0, y: 0 }, 400, 400, 0, 0);
      });
    });
  }
  const { center, angle, wide, high } = CLOTH;
  const area: Area = { left: -wide / 2, top: -high / 2 - 30, wide, high: high + 60 };
  drawTurned(sheet, random, center, angle, high, (own, dice) => {
    const edge = clothEdge();
    outlineShade(own, edge, 15, 0.9);
    within(
      own,
      () => {
        traceLine(own, edge, 0, true);
      },
      () => {
        // The stripes run along the cloth: the same stripes, turned.
        at(own, { x: 0, y: 0 }, Math.PI / 2, () => {
          const turned = { left: area.top, top: area.left, wide: area.high, high: area.wide };
          paintStripes(own, turned, BLUE);
          paintWeave(own, dice, turned, 5, 0.85);
        });
      },
    );
    stroke(own, hsl(208, 20, 60, 0.3), 3, () => {
      traceLine(own, edge.slice(0, 60), 0);
    });
  });
  paintFolds(sheet, FOLDS);
  paintPools(sheet, random, {
    color: (alpha) => hsl(30, 62, 72, alpha),
    strength: 0.62,
    pools: [
      { center: { x: 620, y: 360 }, radius: 420 },
      { center: { x: 1060, y: 1280 }, radius: 360 },
      { center: { x: 560, y: 1960 }, radius: 380 },
      { center: { x: 1080, y: 2760 }, radius: 440 },
    ],
    mode: "overlay",
  });
  return { canvas: softGround(sheet, 0.5, hsl(20, 30, 14)), tile };
}

/** Paints a bunch of giant grapes: the low ones first, the high ones along its middle on top, and its woody stem. */
function paintGrapes(context: Context, random: () => number): void {
  const grapes: { place: Point; size: number; high: number }[] = [];
  for (let tries = 0; grapes.length < 44 && tries < 3000; tries++) {
    const along = between(random, -1, 1);
    const side = between(random, -1, 1);
    const place = { x: side * 128 * (1 - 0.3 * (along + 1)), y: along * 190 };
    const size = between(random, 33, 41);
    if (grapes.some((one) => Math.hypot(one.place.x - place.x, one.place.y - place.y) < 46)) {
      continue;
    }
    grapes.push({ place, size, high: 1 - Math.abs(side) + 0.3 * random() });
  }
  const wood: Tone = { hue: 40, saturation: 22, lightness: 24 };
  for (const [wide, lift] of [
    [17, -10],
    [12, 2],
    [4, 14],
  ] as const) {
    stroke(context, toneColor(wood, lift), wide, () => {
      context.moveTo(20, -270);
      context.quadraticCurveTo(-18, -220, 0, -130);
    });
  }
  at(context, { x: 4, y: -226 }, -0.35, () => {
    paintCherryLeaf(context, 150);
  });
  for (const { place, size, high } of grapes.toSorted((one, two) => one.high - two.high)) {
    const tone = { ...GRAPE, lightness: GRAPE.lightness + between(random, -4, 3) + high * 2 };
    paintBall(context, place, size, tone, { gloss: 0.4, bloom: 0.24 });
  }
}

/** The middle layer: the fruit at the sides, the cherries and their stones, drops, seeds and a knife. */
function paintThings(random: () => number): Painting {
  const sheet = thingsSheet();
  const put = (
    center: Point,
    angle: number,
    reach: number,
    draw: (context: Context, own: () => number) => void,
  ) => {
    drawTurned(sheet, random, center, angle, reach, draw);
  };
  paintWet(sheet, random);
  put({ x: 1000, y: 360 }, 0.55, 260, (context) => {
    context.scale(1.15, 1.15);
    paintCutlery(context, "knife");
  });
  put({ x: 1330, y: 270 }, 2.72, 360, (context, own) => {
    paintMelonSlice(context, own, 360, 0.82, 0);
  });
  put({ x: 250, y: 380 }, -0.5, 360, (context, own) => {
    paintMelonSlice(context, own, 340, 0.7, 2);
  });
  put({ x: 1370, y: 1290 }, 1.2, 330, (context, own) => {
    paintEatenRind(context, own, 300, 1.35);
  });
  put({ x: 210, y: 1600 }, 2.5, 330, (context, own) => {
    paintEatenRind(context, own, 280, 1.2);
  });
  put({ x: 1390, y: 2900 }, -2.5, 360, (context, own) => {
    paintMelonSlice(context, own, 330, 0.62, 3);
  });
  put(MELON, 0, 460, (context, own) => {
    paintMelon(context, own, 340);
  });
  put(SECOND_MELON, 0, 440, (context, own) => {
    paintMelon(context, own, 310);
  });
  put(APPLE, 0, 190, (context, own) => {
    paintBigApple(context, own, 138);
  });
  put(GRAPES, 0.5, 300, paintGrapes);
  put(ORANGE, 0, 170, (context, own) => {
    paintOrange(context, own, 124);
  });
  put({ x: 1150, y: 2510 }, 0, 130, (context, own) => {
    paintOrange(context, own, 84);
  });
  for (const [x, y, count] of CHERRIES) {
    put({ x, y }, random() * FULL, 190, (context, own) => {
      paintCherries(context, own, 40, count);
    });
  }
  // Loose cherries, halves and stones: the shots of Seven lie around.
  for (let index = 0; index < 22; index++) {
    const place = index % 3 === 0 ? anywhere(random, 80) : atSides(random, 560);
    if (nearBig(place, 90)) continue;
    put(place, random() * FULL, 60, (context, own) => {
      if (index % 5 === 0) paintHalfCherry(context, own, 38);
      else paintCherryStone(context, own, between(own, 15, 19));
    });
  }
  for (let index = 0; index < 34; index++) {
    const place = anywhere(random, 60);
    if (nearBig(place, 40)) continue;
    put(place, random() * FULL, 30, (context, own) => {
      paintMelonSeed(context, between(own, 9, 12));
    });
  }
  for (const place of [
    ...fallenAround(random, GRAPES, 3, 250, 330),
    ...[
      { x: 420, y: 2250 },
      { x: 492, y: 2232 },
      { x: 455, y: 2312 },
      { x: 560, y: 2330 },
    ],
  ]) {
    put({ x: place.x, y: place.y }, 0, 60, (context) => {
      const green = place.x < 800;
      paintBall(context, { x: 0, y: 0 }, 35, green ? GREEN_GRAPE : GRAPE, {
        ...{ gloss: 0.5, bloom: 0.16 },
      });
    });
  }
  // The sun is low: the shade falls far.
  castShade(sheet, hsl(225, 50, 4), { x: 9, y: 11 }, 0.6, 1.5);
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** True if a place is on one of the large fruits: nothing lies there. */
function nearBig(place: Point, margin: number): boolean {
  return [
    { ...MELON, size: 340 },
    { ...SECOND_MELON, size: 310 },
    { ...GRAPES, size: 220 },
    { ...ORANGE, size: 124 },
    { ...APPLE, size: 138 },
    { x: 1150, y: 2510, size: 84 },
    { x: 1330, y: 270, size: 210 },
    { x: 250, y: 380, size: 200 },
    { x: 1390, y: 2900, size: 200 },
    ...CHERRIES.map(([x, y]) => ({ x, y, size: 110 })),
  ].some(({ x, y, size }) => Math.hypot(place.x - x, place.y - y) < size + margin);
}

/** Puddles and drops of juice on the table and the cloth: they run together near the fruit. */
function paintWet(sheet: Sheet, random: () => number): void {
  const drop = (place: Point, size: number, tone: Tone, alpha: number) => {
    const center = { x: place.x, y: (place.y + FORM_TILE) % FORM_TILE };
    drawTurned(sheet, random, center, 0, size * 1.5, (context, own) => {
      paintDrop(context, own, { x: 0, y: 0 }, size, tone, alpha);
    });
  };
  for (const [x, y, size, tone] of [
    [1180, 450, 74, JUICE],
    [420, 560, 62, JUICE],
    [1180, 2360, 66, ORANGE_JUICE],
    [1250, 2780, 70, JUICE],
    [480, 2420, 54, JUICE],
  ] as const) {
    drawTurned(sheet, random, { x, y }, 0, size * 1.6, (context, own) => {
      paintPuddle(context, own, size, tone);
    });
    for (const place of fallenAround(random, { x, y }, 13, size * 1.1, size * 4)) {
      drop(place, between(random, 5, 17), tone, 0.6);
    }
  }
  for (let index = 0; index < 46; index++) {
    drop(anywhere(random, 40), between(random, 4, 12), random() < 0.7 ? JUICE : ORANGE_JUICE, 0.55);
  }
}

/** Ants on their way to the sweet slices. */
function workersOf(): Workers {
  const paths = [
    [
      { x: -80, y: 640 },
      { x: 60, y: 660 },
      { x: 180, y: 590 },
      { x: 240, y: 480 },
      { x: 300, y: 400 },
    ],
    [
      { x: 1690, y: 3080 },
      { x: 1560, y: 3060 },
      { x: 1490, y: 2960 },
      { x: 1420, y: 2920 },
    ],
  ];
  const trails = paths.map((path) => trailAlong(smoothPath(path, 14), CRUMB_ANTS));
  return workersOn(FORM_TILE, trails, 8419);
}

/** House flies on the cut fruit. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(8423);
  const routes: Point[][] = [
    [
      { x: 1330, y: 2400 },
      { x: 1150, y: 2500 },
      { x: 1370, y: 2880 },
      { x: 1270, y: 2330 },
    ],
    [
      { x: 1280, y: 300 },
      { x: 1400, y: 230 },
      { x: 1180, y: 450 },
    ],
    [
      { x: 230, y: 400 },
      { x: 320, y: 330 },
      { x: 430, y: 560 },
    ],
    [
      { x: 1370, y: 1240 },
      { x: 1250, y: 1650 },
      { x: 1290, y: 1800 },
    ],
  ];
  return {
    ...{ speed: PICNIC_FORM_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.12 },
    fliers: stopFliers(random, "house-fly", FOOD_FLY_PLAN, routes),
  };
}

/** The near layer: leaves of a vine at the two edges, dark and a little out of focus. */
function paintNear(random: () => number): Painting {
  const tile = 3400;
  const sheet = createSheet(512, 1024, tile);
  for (let index = 0; index < 6; index++) {
    const right = index % 2 === 1;
    const start = {
      x: right ? WIDTH + 40 : -40,
      y: ((index + between(random, 0.3, 0.7)) * tile) / 6,
    };
    for (let one = 0; one < 3; one++) {
      const angle = (right ? Math.PI : 0) + (one - 1) * 0.6 + between(random, -0.2, 0.2);
      drawTurned(sheet, random, start, angle, 260, (context, own) => {
        paintCherryLeaf(context, between(own, 150, 220));
      });
    }
  }
  const { context } = sheet;
  context.globalCompositeOperation = "source-atop";
  context.fillStyle = hsl(150, 40, 4, 0.6);
  context.fillRect(0, 0, WIDTH, tile);
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, hsl(20, 40, 3), 256, 3), { x: 30, y: 40 }, 0.45);
  context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.4), tile };
}

/** The low sun of the afternoon: warm, from farther at the side, with cool light from the sky. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#ffe7c8", strength: 2.25, from: [-0.95, 0.6, 0.8] },
    { color: "#c8dcff", strength: 0.35, from: [0.8, -0.3, 0.7] },
  ],
  around: { color: "#f3ead9", strength: 0.85 },
};

/** The form "melon": the fruit on the dark table in the afternoon. */
export const MELON_ART: SceneArt = {
  ground: { paint: paintFloor, speed: PICNIC_FORM_SPEED },
  plants: { paint: paintThings, speed: PICNIC_FORM_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: paintNear,
  blur: (random) =>
    paintShafts(random, { count: 5, hue: 28, saturation: 56, lightness: 58, strength: 0.1 }),
  haze: new Color(0.075, 0.04, 0.018),
  lights: LIGHTS,
  dust: 0.3,
};
