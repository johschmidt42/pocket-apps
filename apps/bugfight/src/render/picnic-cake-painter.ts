import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FOOD_FLY_PLAN, stopFliers, type Fliers } from "./fliers.ts";
import {
  anywhere,
  castShade,
  floorSheet,
  FORM_TILE,
  paintPools,
  thingsSheet,
} from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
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
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import {
  CHOCOLATE,
  CREAM,
  missingSlice,
  paintBlueberry,
  paintCreamDrop,
  paintCurl,
  paintCurls,
  paintDarkCherry,
  paintLace,
  paintRosette,
  paintServer,
  paintSlice,
  paintSmear,
} from "./picnic-cake-things.ts";
import {
  at,
  CRUMB_ANTS,
  fallenAround,
  paintCrumbs,
  paintCutlery,
  paintFolds,
  paintGiantPlate,
  paintWeave,
  PICNIC_FORM_SPEED,
  roundShade,
  within,
  type Context,
  type Fold,
} from "./picnic-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { smoothPath, trailAlong, workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the form "cake" of the picnic: the giant cream cake, seen from above. It stands on a lace paper on a
 * cloth of dark violet damask. Its rim is a wreath of whipped cream with dark cherries. Its middle is all dark curls of
 * chocolate: there the fight is, and there the light shots show. Somebody took one slice: it lies on its side on a
 * plate. A cake server, fallen berries, drops of cream and crumbs lie around.
 * It is also the arena of the Lord of the Flies: the flight starts over the cake.
 */

const CLOTH: Tone = { hue: 250, saturation: 16, lightness: 24 };
const DAMASK: Tone = { hue: 246, saturation: 18, lightness: 35 };
const PLATE: Tone = { hue: 218, saturation: 9, lightness: 52 };
const PLATE_RING: Tone = { hue: 258, saturation: 20, lightness: 34 };
const CRUMB: Tone = { hue: 18, saturation: 32, lightness: 20 };

/** The cake: its middle and its radius. The field is 900 high: the cake is larger than it. */
const CAKE = { x: 800, y: 2440, radius: 610 };
/** The side of the cake where the slice is gone, as an angle, and how wide the gap is. */
const GAP = { turn: -0.86, wide: 0.46 };
const SLICE_AT: Point = { x: 1170, y: 1180 };
const SERVER_AT: Point = { x: 330, y: 1130 };
const SMALL_PLATE: Point = { x: 360, y: 420 };

/** Paints one flower of the damask: the pattern is woven into the cloth, only a little lighter than it. */
function traceDamask(context: Context, size: number): void {
  for (let petal = 0; petal < 8; petal++) {
    const turn = (petal / 8) * FULL;
    traceOval(context, away({ x: 0, y: 0 }, turn, size * 0.56), size * 0.34, size * 0.13, turn, 0);
  }
  traceOval(context, { x: 0, y: 0 }, size * 0.14, size * 0.14, 0, 0);
  for (let corner = 0; corner < 4; corner++) {
    const turn = Math.PI / 4 + (corner / 4) * FULL;
    const tip = away({ x: 0, y: 0 }, turn, size * 1.24);
    traceOval(context, tip, size * 0.22, size * 0.1, turn + Math.PI / 2, 0);
    traceOval(context, away({ x: 0, y: 0 }, turn, size * 1.02), size * 0.1, size * 0.1, 0, 0);
  }
}

/** The folds of the cloth: a few long soft ones that run away from the cake. */
const FOLDS: Fold[] = (
  [
    { x: -40, y: 1500, turn: 0.5, long: 760, wide: 44 },
    { x: 1640, y: 620, turn: 2.4, long: 820, wide: 48 },
    { x: 60, y: 120, turn: 0.2, long: 900, wide: 40 },
    { x: 1640, y: 1660, turn: 2.75, long: 560, wide: 38 },
  ] as const
).map(({ x, y, turn, long, wide }) => ({
  points: Array.from({ length: 12 }, (_, step) => {
    const part = step / 11;
    return away({ x, y }, turn + 0.26 * Math.sin(part * 2.8), long * part);
  }),
  ...{ wide, strength: 1 },
}));

/** The far layer: the damask cloth with its folds, and the light of a window of leaves on it. */
function paintFloor(random: () => number): Painting {
  const sheet = floorSheet(random, CLOTH, [
    { tones: [{ ...CLOTH, lightness: 16 }], count: 24, sizes: [120, 300], alpha: 0.35 },
  ]);
  const { context, tile } = sheet;
  const step = 200;
  for (let row = 0; row < tile / step; row++) {
    for (let column = 0; column <= WIDTH / step; column++) {
      const center = { x: (column + (row % 2) * 0.5) * step, y: (row + 0.5) * step };
      drawTurned(sheet, random, center, 0, 110, (own) => {
        fill(own, toneColor(DAMASK, 0, 0.62), () => {
          traceDamask(own, 74);
        });
      });
    }
  }
  paintWeave(context, random, { left: 0, top: 0, wide: WIDTH, high: tile }, 5, 0.55);
  paintFolds(sheet, FOLDS);
  paintPools(sheet, random, {
    color: (alpha) => hsl(40, 30, 84, alpha),
    strength: 0.42,
    pools: [
      { center: { x: 300, y: 760 }, radius: 380 },
      { center: { x: 1260, y: 1500 }, radius: 360 },
      { center: { x: 1380, y: 320 }, radius: 320 },
    ],
    mode: "overlay",
  });
  return { canvas: softGround(sheet, 0.5, toneColor(CLOTH, 0)), tile };
}

/** Paints the cake in its own units: the lace paper, its side, the cream, the curls, the wreath and the gap. */
function paintCake(context: Context, random: () => number): void {
  const { radius } = CAKE;
  const disc = (size: number) => () => {
    traceOval(context, { x: 0, y: 0 }, size, size, 0, 0);
  };
  paintLace(context, radius * 1.235);
  roundShade(context, radius, radius * 0.085, 0.95);
  // The side of the cake: a narrow ring of cream in the shade, with the marks of the spatula.
  fill(
    context,
    glow(context, { x: -radius * 0.4, y: -radius * 0.5 }, 0, radius * 1.7, [
      toneColor(CREAM, 2),
      toneColor(CREAM, -8),
      toneColor(CREAM, -26),
    ]),
    disc(radius),
  );
  stroke(context, hsl(234, 22, 16, 0.3), 3, () => {
    for (let mark = 0; mark < 90; mark++) {
      const turn = (mark / 90) * FULL;
      const from = away({ x: 0, y: 0 }, turn, radius * 0.955);
      const to = away({ x: 0, y: 0 }, turn + 0.02, radius * 0.995);
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    }
  });
  fill(context, toneColor(CREAM, -12), disc(radius * 0.95));
  // The dark top: a thick layer of curls in a soft shade from the wreath.
  fill(context, toneColor(CHOCOLATE, -5), disc(radius * 0.74));
  paintCurls(context, random, radius * 0.75, 1250);
  fill(
    context,
    glow(context, { x: 0, y: 0 }, 0, radius * 0.8, [
      hsl(14, 40, 4, 0.36),
      hsl(14, 40, 4, 0.3),
      hsl(14, 40, 4, 0.12),
      hsl(14, 40, 4, 0.5),
    ]),
    disc(radius * 0.79),
  );
  // The wreath of rosettes, each one with a cherry. The gap has none.
  const count = 20;
  for (let index = 0; index < count; index++) {
    const turn = GAP.turn + ((index + 0.5) / count) * FULL;
    const off = Math.abs(Math.atan2(Math.sin(turn - GAP.turn), Math.cos(turn - GAP.turn)));
    if (off < GAP.wide / 2 + 0.06) continue;
    at(context, away({ x: 0, y: 0 }, turn, radius * 0.85), 0, () => {
      paintRosette(context, random, 88);
      if (index % 2 === 0) paintDarkCherry(context, random, 37, true);
      else {
        for (const [x, y] of [
          [-13, 8],
          [16, 4],
          [2, -17],
        ] as const) {
          at(context, { x, y }, 0, () => {
            paintBlueberry(context, random, 18);
          });
        }
      }
    });
  }
  paintGap(context, random);
}

/** The gap of the missing slice: the lace paper shows deep between two dark walls, with crumbs on it. */
function paintGap(context: Context, random: () => number): void {
  const { radius } = CAKE;
  const { turn, wide } = GAP;
  const gap = missingSlice(radius * 1.02, turn, wide);
  fill(context, hsl(224, 12, 25), () => {
    traceLine(context, gap, 0, true);
  });
  within(
    context,
    () => {
      traceLine(context, gap, 0, true);
    },
    () => {
      // The wall at the side of the light throws its shade into the gap. The other wall shows its layers.
      const wall = (side: number, deep: number, tone: string) => {
        const along = turn + (side * wide) / 2;
        const tip = away({ x: 0, y: 0 }, along, radius * 1.05);
        stroke(context, tone, deep, () => {
          context.moveTo(0, 0);
          context.lineTo(tip.x, tip.y);
        });
      };
      for (const deep of [150, 110, 70]) wall(-1, deep, hsl(234, 40, 3, 0.4));
      wall(1, 64, toneColor(CHOCOLATE, -1));
      wall(1, 46, toneColor(CREAM, -18));
      wall(1, 34, toneColor(CHOCOLATE, 5));
      wall(1, 16, toneColor(CREAM, -10));
      wall(1, 6, toneColor(CHOCOLATE, 8));
      for (let crumb = 0; crumb < 34; crumb++) {
        const far = radius * between(random, 0.3, 0.98);
        const place = away({ x: 0, y: 0 }, turn + between(random, -0.2, 0.12), far);
        fill(context, toneColor(CRUMB, between(random, -6, 8)), () => {
          traceBlob(context, blob(random, place, between(random, 3, 10), 0.3, 6), 0);
        });
      }
    },
  );
}

/** The middle layer: the cake, the slice on its plate, the server, a small plate, and all that fell on the cloth. */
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
      ...fallenAround(random, SLICE_AT, 60, 300, 520),
      ...fallenAround(random, SERVER_AT, 50, 60, 360),
      ...fallenAround(random, SMALL_PLATE, 30, 220, 400),
      ...Array.from({ length: 50 }, () => anywhere(random, 40)),
    ],
    ...{ sizes: [3, 13], tone: CRUMB },
  });
  put({ x: SERVER_AT.x + 170, y: SERVER_AT.y + 60 }, -0.5, 190, (context, own) => {
    paintSmear(context, own, 120);
  });
  put(SERVER_AT, -0.5, 400, (context) => {
    paintServer(context);
  });
  put(SLICE_AT, 0, 330, (context, own) => {
    paintGiantPlate(context, 290, { tone: PLATE, ring: PLATE_RING });
    at(context, { x: -6, y: 26 }, -0.22, () => {
      paintSlice(context, own, 330);
    });
  });
  put({ x: SMALL_PLATE.x, y: SMALL_PLATE.y }, 0, 240, (context, own) => {
    paintGiantPlate(context, 205, { tone: PLATE, ring: PLATE_RING });
    at(context, { x: 30, y: 24 }, 0, () => {
      paintSmear(context, own, 74);
    });
    at(context, { x: -44, y: -38 }, 0, () => {
      paintDarkCherry(context, own, 33, true);
    });
    at(context, { x: 34, y: 60 }, 2.5, () => {
      context.scale(0.72, 0.72);
      paintCutlery(context, "fork");
    });
  });
  for (const [x, y, size] of [
    [760, 840, 26],
    [1330, 700, 21],
    [1390, 660, 25],
    [1440, 720, 22],
    [140, 1560, 24],
    [980, 250, 22],
    [1290, 3150, 24],
    [130, 2960, 22],
  ] as const) {
    put({ x, y }, 0, 40, (context, own) => {
      paintBlueberry(context, own, size);
    });
  }
  for (const [x, y] of [
    [1250, 420],
    [700, 1420],
    [1460, 1620],
    [1440, 3080],
  ] as const) {
    put({ x, y }, 0, 160, (context, own) => {
      paintDarkCherry(context, own, 38, true);
    });
  }
  for (const [x, y, size] of [
    [230, 1370, 32],
    [290, 1400, 18],
    [180, 800, 24],
    [1500, 1010, 30],
  ] as const) {
    put({ x, y }, 0, 60, (context, own) => {
      paintCreamDrop(context, own, size);
    });
  }
  for (let curl = 0; curl < 46; curl++) {
    const place = { x: random() * WIDTH, y: between(random, -60, 1660) };
    const y = (place.y + FORM_TILE) % FORM_TILE;
    put({ x: place.x, y }, random() * FULL, 60, (context, own) => {
      paintCurl(context, own, between(own, 26, 62), { hue: 18, saturation: 32, lightness: 17 });
    });
  }
  put({ x: CAKE.x, y: CAKE.y }, 0, CAKE.radius * 1.3, (context, own) => {
    paintCake(context, own);
  });
  castShade(sheet, hsl(248, 45, 4), { x: 5, y: 7 }, 0.5, 1.3);
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** Ants that found the slice, and take the crumbs of it away. */
function workersOf(): Workers {
  const paths = [
    [
      { x: 1680, y: 1640 },
      { x: 1520, y: 1560 },
      { x: 1430, y: 1440 },
      { x: 1330, y: 1390 },
      { x: 1250, y: 1300 },
    ],
    [
      { x: -80, y: 700 },
      { x: 60, y: 760 },
      { x: 170, y: 660 },
      { x: 260, y: 560 },
      { x: 330, y: 480 },
    ],
  ];
  const trails = paths.map((path) => trailAlong(smoothPath(path, 14), CRUMB_ANTS));
  return workersOn(FORM_TILE, trails, 8311);
}

/** House flies on the cream of the cake, on the slice and on the small plate: the court of the Lord of the Flies. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(8317);
  const wreath = (from: number) =>
    Array.from({ length: 5 }, (_, index) =>
      away(CAKE, from + index * 0.34, CAKE.radius * between(random, 0.8, 0.9)),
    );
  const routes: Point[][] = [
    wreath(0.1),
    wreath(2.2),
    wreath(3.9),
    [
      { x: 1130, y: 1200 },
      { x: 1270, y: 1110 },
      { x: 1040, y: 1290 },
      { x: 1310, y: 1330 },
    ],
    [
      { x: 330, y: 390 },
      { x: 420, y: 470 },
      { x: 620, y: 900 },
    ],
  ];
  return {
    ...{ speed: PICNIC_FORM_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.12 },
    fliers: stopFliers(random, "house-fly", FOOD_FLY_PLAN, routes),
  };
}

/** The near layer: the fringe of a parasol over the table, at the two edges, dark and out of focus. */
function paintNear(random: () => number): Painting {
  const tile = 3000;
  const sheet = createSheet(512, 1024, tile);
  paintParasol(sheet, random);
  return { canvas: soften(sheet, 2), tile };
}

/** Paints the lobes of the edge of a parasol with their tassels, some at the left and some at the right. */
function paintParasol(sheet: Sheet, random: () => number): void {
  const { context, tile } = sheet;
  for (const { side, y } of [
    { side: -1, y: 620 },
    { side: 1, y: 2080 },
  ]) {
    for (let lobe = 0; lobe < 5; lobe++) {
      const edge = side < 0 ? -30 : WIDTH + 30;
      const bend = 74 * Math.sin(((lobe + 0.5) / 5) * Math.PI);
      const center = { x: edge - side * (bend - 34), y: y + (lobe - 2) * 150 };
      for (const shift of wrapShifts(center.y, 130, tile)) {
        fill(context, lobe % 2 === 0 ? hsl(248, 22, 12) : hsl(240, 14, 24), () => {
          traceOval(context, center, 74, 84, 0, shift);
          context.rect(
            Math.min(edge, center.x),
            center.y - 84 + shift,
            Math.abs(center.x - edge),
            168,
          );
        });
        stroke(context, hsl(240, 12, 34), 7, () => {
          const tip = { x: center.x - side * 74, y: center.y + shift };
          context.moveTo(tip.x, tip.y);
          context.lineTo(tip.x - side * between(random, 26, 40), tip.y + between(random, 4, 16));
        });
      }
    }
  }
}

/** The nearest layer: a soft bright veil of the sky through the cloth of the parasol. */
function paintBlur(random: () => number): Painting {
  const tile = 4000;
  const sheet = createSheet(256, 512, tile);
  for (let index = 0; index < 5; index++) {
    const center = { x: index % 2 === 0 ? 60 : WIDTH - 60, y: ((index + random()) * tile) / 5 };
    const size = between(random, 340, 520);
    for (const shift of wrapShifts(center.y, size, tile)) {
      const veil = [hsl(244, 24, 60, 0.07), hsl(244, 24, 60, 0.03), hsl(244, 24, 60, 0)];
      fill(sheet.context, glow(sheet.context, center, shift, size, veil), () => {
        traceOval(sheet.context, center, size, size, 0, shift);
      });
    }
  }
  return { canvas: soften(sheet, 3), tile };
}

/** The light under the parasol: a little cooler and softer than the sun. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#fbf6ff", strength: 2.0, from: [-0.6, 0.8, 1] },
    { color: "#ffe9d2", strength: 0.3, from: [0.9, 0.2, 0.5] },
  ],
  around: { color: "#ebe6ff", strength: 0.9 },
};

/** The form "cake": the giant cream cake. */
export const CAKE_ART: SceneArt = {
  ground: { paint: paintFloor, speed: PICNIC_FORM_SPEED },
  plants: { paint: paintThings, speed: PICNIC_FORM_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: paintNear,
  blur: paintBlur,
  haze: new Color(0.052, 0.05, 0.084),
  lights: LIGHTS,
  dust: 0.16,
  arena: CAKE.y - 40,
};
