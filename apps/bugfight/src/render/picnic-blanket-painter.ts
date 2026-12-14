import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FOOD_FLY_PLAN, stopFliers, type Fliers } from "./fliers.ts";
import {
  anywhere,
  castShade,
  floorSheet,
  FORM_TILE,
  paintEdgeTwigs,
  paintPools,
  paintShafts,
  paintStrokes,
  thingsSheet,
} from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  FULL,
  glow,
  softGround,
  stroke,
  traceBlade,
  traceLine,
  traceOval,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blade,
  hsl,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import {
  at,
  CRUMB_ANTS,
  fallenAround,
  outlineShade,
  paintCrumbs,
  paintCutlery,
  paintFolds,
  paintGiantPlate,
  paintStripes,
  paintWeave,
  PICNIC_FORM_SPEED,
  within,
  type Area,
  type ClothLook,
  type Context,
  type Fold,
} from "./picnic-form-kit.ts";
import { toTile, type Blanket } from "./picnic-shapes.ts";
import {
  paintBiscuit,
  paintBread,
  paintCheeseBoard,
  paintNapkin,
  paintOlive,
  paintPretzel,
  paintTeacup,
} from "./picnic-table-things.ts";
import type { SceneArt } from "./scene-art.ts";
import { smoothPath, trailAlong, workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the form "blanket" of the picnic: the blankets seen from near. The first one is a quilt of many patches
 * with stitched seams, the second one is blue cloth with a white border of stitched waves. Lawn lies between them. The
 * things of the people on them are giant: a plate, a fork and a knife, a pretzel, biscuits, bread, cheese on a board, a
 * cup of tea, napkins and crumbs. The middle of the field is calm.
 */

const GRASS: Tone[] = [
  { hue: 132, saturation: 34, lightness: 12 },
  { hue: 118, saturation: 36, lightness: 18 },
  { hue: 104, saturation: 38, lightness: 25 },
  { hue: 92, saturation: 38, lightness: 32 },
];
const LAWN: Tone = { hue: 122, saturation: 32, lightness: 14 };
const THREAD: Tone = { hue: 40, saturation: 12, lightness: 60 };

/** The length of the side of a patch of the quilt. */
const PATCH = 262;
/** The two cloths: the quilt shows its right edge, the blue cloth its left edge. The seam of the tile is on the lawn. */
const QUILT: Omit<Blanket, "plaid"> = {
  center: { x: 660, y: 860 },
  angle: 0.035,
  across: PATCH * 6,
  along: PATCH * 5,
  phase: 1.2,
};
const BLUE: Omit<Blanket, "plaid"> = {
  center: { x: 960, y: 2420 },
  angle: -0.045,
  across: 1500,
  along: 1230,
  phase: 2.4,
};
const DENIM: Tone = { hue: 216, saturation: 30, lightness: 20 };

/** The cloths of the patches: dull, and none lighter than a red figure. */
const PATCHES: ClothLook[] = [
  {
    base: { hue: 34, saturation: 16, lightness: 38 },
    bands: [
      { offset: 10, width: 14, tone: { hue: 212, saturation: 22, lightness: 28 }, alpha: 0.6 },
    ],
    ...{ period: 34, crossed: false },
  },
  { base: { hue: 208, saturation: 20, lightness: 27 }, bands: [], period: 40, crossed: false },
  {
    base: { hue: 150, saturation: 12, lightness: 33 },
    bands: [
      { offset: 0, width: 26, tone: { hue: 160, saturation: 18, lightness: 20 }, alpha: 0.5 },
    ],
    ...{ period: 52, crossed: true },
  },
  { base: { hue: 24, saturation: 18, lightness: 26 }, bands: [], period: 40, crossed: false },
  {
    base: { hue: 188, saturation: 16, lightness: 31 },
    bands: [{ offset: 4, width: 5, tone: { hue: 40, saturation: 16, lightness: 56 }, alpha: 0.5 }],
    ...{ period: 33, crossed: true },
  },
  { base: { hue: 36, saturation: 14, lightness: 42 }, bands: [], period: 40, crossed: false },
];
const LINEN: ClothLook = {
  base: { hue: 36, saturation: 14, lightness: 46 },
  bands: [
    { offset: 22, width: 20, tone: { hue: 206, saturation: 30, lightness: 28 }, alpha: 0.75 },
    { offset: 50, width: 5, tone: { hue: 206, saturation: 30, lightness: 28 }, alpha: 0.75 },
  ],
  ...{ period: 190, crossed: false },
};
const GREEN_NAPKIN: ClothLook = {
  base: { hue: 158, saturation: 18, lightness: 30 },
  bands: [{ offset: 14, width: 12, tone: { hue: 40, saturation: 14, lightness: 56 }, alpha: 0.5 }],
  ...{ period: 60, crossed: true },
};

/** Paints one patch of the quilt: its cloth, dots or a star on a plain one, and the soft pillow between its seams. */
function paintPatch(context: Context, random: () => number, area: Area, nth: number): void {
  const look = PATCHES[nth % PATCHES.length];
  if (look === undefined) return;
  const { left, top, wide } = area;
  paintStripes(context, area, look);
  const middle = { x: left + wide / 2, y: top + wide / 2 };
  if (look.bands.length === 0) {
    if (nth % 4 === 1) {
      // A star of eight diamonds in two colors.
      for (let ray = 0; ray < 8; ray++) {
        const turn = (ray * Math.PI) / 4;
        const tone: Tone =
          ray % 2 === 0
            ? { hue: 36, saturation: 16, lightness: 41 }
            : { hue: 196, saturation: 20, lightness: 33 };
        fill(context, toneColor(tone, 0), () => {
          const side = wide * 0.22;
          const points = [
            middle,
            away(middle, turn - Math.PI / 8, side),
            away(middle, turn, side * 1.9),
            away(middle, turn + Math.PI / 8, side),
          ];
          traceLine(context, points, 0, true);
        });
      }
    } else {
      fill(context, toneColor(look.base, nth % 3 === 0 ? 16 : -10, 0.7), () => {
        for (let row = 0; row < 7; row++) {
          for (let column = 0; column < 7; column++) {
            const x = left + ((column + (row % 2 === 0 ? 0.25 : 0.75)) * wide) / 7;
            traceOval(context, { x, y: top + ((row + 0.5) * wide) / 7 }, 6.5, 6.5, 0, 0);
          }
        }
      });
    }
  }
  paintWeave(context, random, area, 5, 0.85);
  // The quilt is soft: each patch is a low pillow, lit at its top left, dark at its seams.
  fill(
    context,
    glow(context, { x: middle.x - wide * 0.16, y: middle.y - wide * 0.18 }, 0, wide * 0.86, [
      hsl(214, 18, 90, 0.2),
      hsl(214, 18, 90, 0.05),
      hsl(228, 40, 4, 0.14),
      hsl(228, 40, 4, 0.5),
    ]),
    () => {
      context.rect(left, top, wide, wide);
    },
  );
}

/** Paints a row of stitches along a line: each stitch is a short thick thread with its shade. */
function paintStitches(context: Context, points: Point[], tone: Tone, size: number): void {
  context.setLineDash([size * 3.2, size * 3]);
  for (const [color, by] of [
    [hsl(228, 40, 4, 0.55), size * 0.45],
    [toneColor(tone, 0), 0],
  ] as const) {
    stroke(context, color, size, () => {
      traceLine(
        context,
        points.map(({ x, y }) => ({ x: x + by * 0.7, y: y + by })),
        0,
      );
    });
  }
  context.setLineDash([]);
}

/** Draws a cloth on the lawn in its own units: its thick shade, and what `draw` paints inside its outline. */
function paintCloth(
  sheet: Sheet,
  random: () => number,
  cloth: Omit<Blanket, "plaid">,
  draw: (context: Context, own: () => number, area: Area) => void,
): void {
  const { center, angle, across, along, phase } = cloth;
  const halfX = across / 2;
  const halfY = along / 2;
  const edge = (from: Point, to: Point) =>
    Array.from({ length: 40 }, (_, step) => {
      const part = step / 40;
      const wave = 7 * Math.sin(Math.PI * part) * Math.sin(part * 17 + phase);
      const level = from.y === to.y;
      return {
        x: from.x + (to.x - from.x) * part + (level ? 0 : wave),
        y: from.y + (to.y - from.y) * part + (level ? wave : 0),
      };
    });
  const corners = [
    { x: -halfX, y: -halfY },
    { x: halfX, y: -halfY },
    { x: halfX, y: halfY },
    { x: -halfX, y: halfY },
  ];
  const outline = corners.flatMap((corner, index) =>
    edge(corner, corners[(index + 1) % 4] ?? corner),
  );
  drawTurned(sheet, random, center, angle, along, (context, own) => {
    outlineShade(context, outline, 15, 0.85);
    within(
      context,
      () => {
        traceLine(context, outline, 0, true);
      },
      () => {
        draw(context, own, { left: -halfX, top: -halfY, wide: across, high: along });
      },
    );
    stroke(context, hsl(220, 14, 88, 0.16), 4, () => {
      traceLine(context, outline.slice(0, 41), 0);
    });
  });
}

/** The quilt: patches in rows, the stitched seams between them, and a bound edge. */
function paintQuilt(context: Context, random: () => number, area: Area): void {
  const columns = Math.round(area.wide / PATCH);
  const rows = Math.round(area.high / PATCH);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const patch = {
        ...{ left: area.left + column * PATCH, top: area.top + row * PATCH },
        ...{ wide: PATCH, high: PATCH },
      };
      paintPatch(context, random, patch, column * 5 + row * 3);
    }
  }
  const right = area.left + area.wide;
  const bottom = area.top + area.high;
  for (const by of [-9, 9]) {
    for (let column = 1; column < columns; column++) {
      const x = area.left + column * PATCH + by;
      paintStitches(
        context,
        [
          { x, y: area.top },
          { x, y: bottom },
        ],
        THREAD,
        3,
      );
    }
    for (let row = 1; row < rows; row++) {
      const y = area.top + row * PATCH + by;
      paintStitches(
        context,
        [
          { x: area.left, y },
          { x: right, y },
        ],
        THREAD,
        3,
      );
    }
  }
  stroke(context, hsl(212, 26, 15), 56, () => {
    context.rect(area.left, area.top, area.wide, area.high);
  });
  stroke(context, hsl(212, 22, 34, 0.5), 2.5, () => {
    context.rect(area.left + 25, area.top + 25, area.wide - 50, area.high - 50);
  });
}

/** The blue cloth: a plain middle, and a border of white stitched waves between two seams. */
function paintBlueCloth(context: Context, random: () => number, area: Area): void {
  paintStripes(context, area, { base: DENIM, bands: [], period: 100, crossed: false });
  paintWeave(context, random, area, 4.5, 1.1);
  const inset = (by: number) => ({
    ...{ left: area.left + by, right: area.left + area.wide - by },
    ...{ top: area.top + by, bottom: area.top + area.high - by },
  });
  const frame = (by: number): Point[] => {
    const { left, right, top, bottom } = inset(by);
    return [
      { x: left, y: top },
      { x: right, y: top },
      { x: right, y: bottom },
      { x: left, y: bottom },
      { x: left, y: top },
    ];
  };
  // The hem with two seams of thick dull copper thread.
  const copper: Tone = { hue: 24, saturation: 34, lightness: 42 };
  fill(context, hsl(218, 34, 8, 0.4), () => {
    traceLine(context, frame(0), 0, true);
    traceLine(context, frame(34).reverse(), 0, true);
  });
  for (const by of [12, 26]) paintStitches(context, frame(by), copper, 3.4);
  // The waves: three arcs over each other, in two rows, all along the border.
  const size = 60;
  const { left, right, top, bottom } = inset(62);
  const waves = (from: Point, turn: number, long: number) => {
    const count = Math.floor(long / size);
    for (let row = 0; row < 3; row++) {
      for (let index = 0; index < count - (row % 2); index++) {
        const on = away(from, turn, (index + 0.5 + (row % 2) * 0.5) * (long / count));
        const middle = away(on, turn + Math.PI / 2, row * size * 0.48 + size * 0.5);
        for (const part of [0.5, 0.35, 0.2]) {
          const arc = Array.from({ length: 13 }, (_, step) =>
            away(middle, turn + Math.PI + (Math.PI * step) / 12, size * part),
          );
          paintStitches(context, arc, { ...THREAD, hue: 212, lightness: 56 }, 2.2);
        }
      }
    }
  };
  waves({ x: left, y: top }, 0, right - left);
  waves({ x: right, y: bottom }, Math.PI, right - left);
  waves({ x: left, y: bottom - 130 }, -Math.PI / 2, bottom - top - 260);
  for (const by of [50, 176]) paintStitches(context, frame(by), { ...THREAD, hue: 212 }, 2.6);
}

/** The folds of the two cloths. */
function foldsOf(): Fold[] {
  return (
    [
      { x: -60, y: 640, turn: 0.35, long: 900, wide: 34, strength: 0.8 },
      { x: 820, y: 1480, turn: -0.75, long: 700, wide: 40, strength: 0.8 },
      { x: 500, y: 260, turn: 0.9, long: 420, wide: 26, strength: 0.6 },
      { x: 330, y: 1960, turn: 0.5, long: 800, wide: 44, strength: 1 },
      { x: 1640, y: 2180, turn: 2.5, long: 760, wide: 40, strength: 1 },
      { x: 560, y: 2960, turn: -0.95, long: 640, wide: 34, strength: 0.9 },
      { x: 1180, y: 2960, turn: -1.5, long: 420, wide: 26, strength: 0.7 },
    ] as const
  ).map(({ x, y, turn, long, wide, strength }) => ({
    points: Array.from({ length: 12 }, (_, step) => {
      const part = step / 11;
      return away({ x, y }, turn + 0.3 * Math.sin(part * 2.6), long * part);
    }),
    ...{ wide, strength },
  }));
}

/** The far layer: lawn, the two cloths on it with their folds, and the sun that falls through a tree. */
function paintFloor(random: () => number): Painting {
  const sheet = floorSheet(random, LAWN, [
    { tones: GRASS, count: 60, sizes: [50, 150], alpha: 0.4 },
  ]);
  paintStrokes(sheet, GRASS, 0.9, 6000, () => {
    const center = anywhere(random);
    return {
      center,
      length: between(random, 22, 46),
      width: between(random, 3, 5.5),
      angle: -Math.PI / 2 + between(random, -0.9, 0.9),
      light: between(random, 0, 1),
    };
  });
  paintCloth(sheet, random, QUILT, paintQuilt);
  paintCloth(sheet, random, BLUE, paintBlueCloth);
  paintFolds(sheet, foldsOf());
  paintPools(sheet, random, {
    color: (alpha) => hsl(44, 44, 80, alpha),
    strength: 0.5,
    pools: [
      { center: { x: 1080, y: 420 }, radius: 380 },
      { center: { x: 420, y: 1320 }, radius: 330 },
      { center: { x: 1180, y: 2060 }, radius: 360 },
      { center: { x: 560, y: 2740 }, radius: 340 },
    ],
    mode: "overlay",
  });
  return { canvas: softGround(sheet, 0.5, toneColor(LAWN, 0)), tile: FORM_TILE };
}

const PLATE: Tone = { hue: 208, saturation: 9, lightness: 57 };
const PLATE_RING: Tone = { hue: 212, saturation: 34, lightness: 32 };
const CRUMB: Tone = { hue: 30, saturation: 34, lightness: 42 };
const PLATE_AT: Point = { x: 1120, y: 620 };
const CHEESE_AT: Point = { x: 1250, y: 2700 };
const BREAD_AT: Point = { x: 430, y: 2230 };
const BISCUITS_AT: Point = { x: 290, y: 1240 };

/** The middle layer: the giant things on the two cloths and the crumbs around them. */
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
  paintCrumbs(sheet, random, {
    places: [
      ...fallenAround(random, PLATE_AT, 26, 230, 420),
      ...fallenAround(random, BISCUITS_AT, 40, 90, 330),
      ...fallenAround(random, BREAD_AT, 46, 150, 380),
      ...fallenAround(random, CHEESE_AT, 18, 240, 360),
      ...Array.from({ length: 34 }, () => toTile({ ...QUILT, plaid: NO_PLAID }, spread(random))),
      ...Array.from({ length: 30 }, () => toTile({ ...BLUE, plaid: NO_PLAID }, spread(random))),
    ],
    ...{ sizes: [3, 13], tone: CRUMB },
  });
  // On the quilt: the plate with its biscuit, its fork and its knife, biscuits, a pretzel and a napkin.
  put({ x: PLATE_AT.x - 300, y: PLATE_AT.y + 26 }, -1.5, 260, (context) => {
    paintCutlery(context, "fork");
  });
  put({ x: PLATE_AT.x + 288, y: PLATE_AT.y - 10 }, -1.62, 260, (context) => {
    paintCutlery(context, "knife");
  });
  put(PLATE_AT, 0, 260, (context, own) => {
    paintGiantPlate(context, 214, { tone: PLATE, ring: PLATE_RING });
    at(context, { x: 14, y: 26 }, 0.5, () => {
      paintBiscuit(context, own, 170, true);
    });
    for (const [x, y] of [
      [-74, -58],
      [-38, -92],
      [-96, -12],
    ] as const) {
      at(context, { x, y }, own() * FULL, () => {
        paintOlive(context, own, 23);
      });
    }
  });
  put({ x: 330, y: 470 }, -0.35, 260, (context, own) => {
    paintPretzel(context, own, 172);
  });
  put({ x: BISCUITS_AT.x - 60, y: BISCUITS_AT.y - 40 }, 0.3, 160, (context, own) => {
    paintBiscuit(context, own, 178, false);
  });
  put({ x: BISCUITS_AT.x + 86, y: BISCUITS_AT.y + 66 }, -0.42, 160, (context, own) => {
    paintBiscuit(context, own, 178, true);
  });
  put({ x: 1230, y: 1310 }, 0.22, 260, (context, own) => {
    paintNapkin(context, own, 330, 220, GREEN_NAPKIN);
  });
  // On the blue cloth: bread, a cup of tea with its spoon, a napkin, and cheese on its board.
  put(BREAD_AT, -0.3, 240, (context) => {
    paintBread(context, 168, true);
  });
  put({ x: 1270, y: 2100 }, 0, 260, (context) => {
    paintTeacup(context, 100, { hue: 200, saturation: 10, lightness: 54 }, PLATE_RING);
    at(context, { x: -84, y: 112 }, 0.35, () => {
      context.scale(0.62, 0.62);
      paintCutlery(context, "spoon");
    });
  });
  put({ x: 470, y: 2750 }, -0.16, 270, (context, own) => {
    paintNapkin(context, own, 250, 340, LINEN);
  });
  put(CHEESE_AT, 0, 290, (context, own) => {
    paintCheeseBoard(context, own, 222);
  });
  for (const [x, y] of [
    [960, 2860],
    [930, 2800],
    [1010, 1990],
  ] as const) {
    put({ x, y }, random() * FULL, 40, (context, own) => {
      paintOlive(context, own, 24);
    });
  }
  castShade(sheet, hsl(228, 45, 4), { x: 5, y: 7 }, 0.55, 1.3);
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

const NO_PLAID: Blanket["plaid"] = {
  ...{ base: DENIM, hem: DENIM, bands: [], period: 1, crossed: false, fringe: false },
};

/** A random place on a cloth, in its own units. */
function spread(random: () => number): Point {
  return { x: between(random, -600, 600), y: between(random, -540, 540) };
}

/** Ants that come out of the lawn between the cloths and carry crumbs of bread and biscuits away. */
function workersOf(): Workers {
  const toBiscuits = [
    { x: 60, y: 1640 },
    { x: 190, y: 1570 },
    { x: 210, y: 1470 },
    { x: 330, y: 1390 },
    { x: 370, y: 1330 },
  ];
  const toBread = [
    { x: 60, y: 1700 },
    { x: 260, y: 1800 },
    { x: 300, y: 1960 },
    { x: 400, y: 2060 },
    { x: 400, y: 2150 },
  ];
  const trails = [toBiscuits, toBread].map((path) => trailAlong(smoothPath(path, 14), CRUMB_ANTS));
  return workersOn(FORM_TILE, trails, 8219);
}

/** House flies that sit on the food and fly from one piece to the next. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(8221);
  const routes: Point[][] = [
    [
      { x: 350, y: 1290 },
      { x: 210, y: 1180 },
      { x: 430, y: 620 },
      { x: 250, y: 400 },
    ],
    [
      { x: 1210, y: 2640 },
      { x: 1290, y: 2740 },
      { x: 1390, y: 2560 },
      { x: 1010, y: 2850 },
    ],
    [
      { x: 1200, y: 660 },
      { x: 1110, y: 570 },
      { x: 1330, y: 800 },
    ],
  ];
  return {
    ...{ speed: PICNIC_FORM_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.12 },
    fliers: stopFliers(random, "house-fly", FOOD_FLY_PLAN, routes),
  };
}

/** Tall grass beside the blankets, at the two edges near the camera. */
function growGrass(sheet: Sheet, random: () => number, start: Point, angle: number, long: number) {
  for (let index = 0; index < 9; index++) {
    const base = { x: start.x, y: start.y + between(random, -60, 60) };
    const own = long * between(random, 0.5, 1);
    const shape = blade(base, angle + between(random, -0.5, 0.5), own, 12, 11, own * 0.12);
    fill(sheet.context, hsl(between(random, 112, 140), 34, between(random, 8, 15)), () => {
      for (const shift of wrapShifts(base.y, own, sheet.tile)) {
        traceBlade(sheet.context, shape, shift);
      }
    });
  }
}

/** The light of the early afternoon: the sun of the day, a little warmer. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fff8ec", strength: 2.15, from: [-0.6, 0.8, 1] }],
  around: { color: "#f4f6ff", strength: 0.9 },
};

/** The form "blanket": the two cloths of the picnic, seen from near. */
export const BLANKET_ART: SceneArt = {
  ground: { paint: paintFloor, speed: PICNIC_FORM_SPEED },
  plants: { paint: paintThings, speed: PICNIC_FORM_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: (random) =>
    paintEdgeTwigs(random, {
      ...{ tile: 3600, count: 5, lengths: [150, 280], grow: growGrass },
      shade: hsl(140, 40, 4),
    }),
  blur: (random) =>
    paintShafts(random, { count: 3, hue: 44, saturation: 40, lightness: 64, strength: 0.07 }),
  haze: new Color(0.075, 0.062, 0.058),
  lights: LIGHTS,
  dust: 0.2,
};
