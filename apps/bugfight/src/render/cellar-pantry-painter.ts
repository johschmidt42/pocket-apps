import { Color } from "three";
import {
  CELLAR_SPEED,
  fillEach,
  paintAir,
  paintStone,
  putOn,
  shade,
  type Context,
  type Random,
} from "./cellar-form-kit.ts";
import {
  paintCheeseWheel,
  paintGrainSpill,
  paintOnions,
  paintOpenSack,
  paintPickleJar,
  paintTiedSack,
} from "./cellar-pantry-things.ts";
import { crack } from "./cellar-shapes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FOOD_FLY_PLAN, stopFliers, type Fliers } from "./fliers.ts";
import { castShade, FORM_TILE, onTile, thingsSheet } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  fill,
  FULL,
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
import { CRUMB_ANTS } from "./picnic-form-kit.ts";
import { paintClothJar } from "./picnic-jar-things.ts";
import { paintNearby } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { smoothPath, trailAlong, workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the form "pantry" of the cellar: the warm store of the house, seen from above. The floor is a
 * checkerboard of old tiles, cream and clay, laid in diamonds. Flour dust lies on it with the prints of a mouse, and grain
 * ran out of a sack. Sacks, wheels of cheese, jars of pickles and strings of onions stand at the sides.
 */

const CREAM: Tone[] = [
  { hue: 37, saturation: 20, lightness: 50 },
  { hue: 34, saturation: 18, lightness: 47 },
  { hue: 40, saturation: 17, lightness: 52 },
];
const CLAY: Tone[] = [
  { hue: 17, saturation: 30, lightness: 34 },
  { hue: 14, saturation: 28, lightness: 31 },
  { hue: 20, saturation: 31, lightness: 36 },
];
const FLOUR = (alpha: number) => hsl(38, 20, 86, alpha);
const SHELF: Tone = { hue: 26, saturation: 30, lightness: 17 };

/** Half the diagonal of a tile: 24 of them fit into the tile of the floor, so that the pattern has no seam. */
const HALF = FORM_TILE / 24;
/** Where the flour fell down, and how far it dusted. */
const SPILLS = [
  { x: 420, y: 560, reach: 330 },
  { x: 1130, y: 1740, reach: 380 },
  { x: 560, y: 2690, reach: 300 },
];

/** The far layer: the checkerboard of tiles with its joints, its cracks and its worn places, and the flour on it. */
function paintFloor(random: Random): Painting {
  const sheet = createSheet(1024, 2048, FORM_TILE);
  const { context, tile } = sheet;
  context.fillStyle = hsl(24, 20, 13);
  context.fillRect(0, 0, WIDTH, tile);
  for (let row = 0; row < 24; row++) {
    for (let column = -1; column <= WIDTH / HALF + 1; column++) {
      if ((row + column) % 2 !== 0) continue;
      const center = { x: column * HALF, y: row * HALF };
      paintTile(sheet, random, center, Math.abs(row % 2) === 0 ? CREAM : CLAY);
    }
  }
  paintFlour(sheet, random);
  return { canvas: softGround(sheet, 0.5, hsl(24, 20, 16)), tile };
}

/** One tile on its corner, a little crooked, some with a crack or a corner that broke off. */
function paintTile(sheet: Sheet, random: Random, center: Point, tones: Tone[]): void {
  const size = HALF - 4.5;
  const turn = between(random, -0.016, 0.016);
  const broken = random() < 0.13 ? Math.floor(random() * 4) : -1;
  const corners = Array.from({ length: 4 }, (_, corner) => (corner * Math.PI) / 2 + turn);
  const outline = corners.flatMap((angle, corner) => {
    const tip = away(center, angle, size);
    const next = away(center, angle + Math.PI / 2, size);
    const along = (part: number): Point => ({
      x: tip.x + (next.x - tip.x) * part,
      y: tip.y + (next.y - tip.y) * part,
    });
    const before = away(center, angle - Math.PI / 2, size);
    const back = (part: number): Point => ({
      x: tip.x + (before.x - tip.x) * part,
      y: tip.y + (before.y - tip.y) * part,
    });
    if (corner !== broken) return [back(0.035), along(0.035)];
    const deep = between(random, 0.16, 0.34);
    const notch = away(center, angle, size * (1 - deep * 0.75));
    return [back(deep), { x: notch.x + 5, y: notch.y - 4 }, along(deep * 0.8)];
  });
  const tone = pick(random, tones, { hue: 30, saturation: 20, lightness: 40 });
  const seed = Math.floor(random() * 2 ** 31);
  const cracked = random() < 0.16;
  onTile(sheet, outline, 10, () => {
    const { context } = sheet;
    const own = cosmeticRandom(seed);
    paintStone(context, own, outline, {
      tone,
      lift: between(own, -3, 3),
      ...{ edge: 2.4, grain: 10 },
    });
    if (!cracked) return;
    const angle = own() * FULL;
    const line = crack(own, away(center, angle, size * 0.62), angle + Math.PI, size * 1.2, 7);
    for (const [color, by] of [
      [toneColor(tone, 16, 0.5), 1.6],
      [shade(0.75), 0],
    ] as const) {
      stroke(context, color, 2, () => {
        traceLine(
          context,
          line.map(({ x, y }) => ({ x: x + by, y: y + by })),
          0,
        );
      });
    }
  });
}

/** The flour on the tiles: soft clouds, fine dust around them, and the prints of a mouse that ran through it. */
function paintFlour(sheet: Sheet, random: Random): void {
  const soft = createSheet(256, 512, sheet.tile);
  for (const { x, y, reach } of SPILLS) {
    for (let cloud = 0; cloud < 22; cloud++) {
      const place = away({ x, y }, random() * FULL, reach * 0.75 * random());
      const size = reach * between(random, 0.12, 0.4);
      const shape = blob(random, place, size, 0.35, 9, between(random, 0.5, 1), random() * 3);
      fill(soft.context, FLOUR(0.065), () => {
        for (const shift of wrapShifts(place.y, size * 1.4, sheet.tile))
          traceBlob(soft.context, shape, shift);
      });
    }
  }
  const { context, tile } = sheet;
  context.drawImage(soften(soft, 2), 0, 0, WIDTH, tile);
  for (const { x, y, reach } of SPILLS) {
    const dust = Array.from({ length: 900 }, () => ({
      at: away({ x, y }, random() * FULL, reach * 1.5 * random() ** 1.1),
      size: 0.8 + 2.6 * random() ** 3,
    }));
    for (const shift of wrapShifts(y, reach * 1.6, tile)) {
      fillEach(context, FLOUR(0.3), dust, ({ at: place, size }) => {
        traceOval(context, place, size, size * 0.8, 0, shift);
      });
    }
    paintPrints(context, random, { x, y }, reach);
  }
}

/** The way of a mouse through the flour: pairs of small paws with toes, and the thin line of its tail. */
function paintPrints(context: Context, random: Random, center: Point, reach: number): void {
  const start = away(center, 2.6 + between(random, -0.4, 0.4), reach * 0.8);
  let heading = between(random, -0.5, 0.1);
  let place = start;
  const way = Array.from({ length: 13 }, () => {
    heading += between(random, -0.3, 0.34);
    place = away(place, heading, 44);
    return { place, heading };
  });
  stroke(context, hsl(24, 22, 24, 0.4), 2, () => {
    traceLine(
      context,
      way.map(({ place: at }, index) => ({ x: at.x, y: at.y + 4 * Math.sin(index * 2) })),
      0,
    );
  });
  fill(context, hsl(22, 24, 22, 0.55), () => {
    for (const { place: at, heading: turn } of way) {
      for (const side of [-1, 1]) {
        const paw = away(away(at, turn + Math.PI / 2, side * 11), turn, side * 7);
        traceOval(context, paw, 4.6, 3.8, turn, 0);
        for (const toe of [-0.6, 0, 0.6]) {
          traceOval(context, away(paw, turn + toe, 8), 1.9, 1.5, turn, 0);
        }
      }
    }
  });
}

/** The middle layer: the sacks, the cheese, the jars and the onions at the sides, and the grain that ran out. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const put = putOn(sheet, random);
  for (const [x, y, count, reach, angle] of [
    [1180, 560, 420, 330, 2.6],
    [430, 1640, 300, 290, 0.4],
    [1150, 2890, 330, 300, 3.5],
    [800, 2200, 70, 400, 0],
  ] as const) {
    paintGrainSpill(sheet, random, { x, y }, { count, reach, flat: 0.45, angle });
  }
  for (const [x, y, long, turn] of [
    [1420, 1130, 380, 1.45],
    [150, 2130, 420, 1.72],
  ] as const) {
    put({ x, y }, turn, long * 0.7, (context, own) => {
      paintOnions(context, own, long);
    });
  }
  castShade(sheet, shade(1), { x: 7, y: 10 }, 0.55, 1.3);
  for (const [x, y, size, what] of [
    [1410, 470, 168, "grain"],
    [210, 560, 174, "flour"],
    [1430, 1760, 180, "flour"],
    [1395, 2960, 160, "grain"],
    [190, 3010, 150, "beans"],
  ] as const) {
    put({ x, y }, 0, size * 1.7, (context, own) => {
      paintOpenSack(context, own, size, what);
    });
  }
  for (const [x, y, size] of [
    [150, 240, 148],
    [1490, 180, 132],
    [120, 1560, 156],
    [1500, 2560, 150],
  ] as const) {
    put({ x, y }, random() * FULL, size * 1.6, (context, own) => {
      paintTiedSack(context, own, size);
    });
  }
  const rinds: Tone[] = [
    { hue: 28, saturation: 36, lightness: 39 },
    { hue: 10, saturation: 42, lightness: 27 },
    { hue: 36, saturation: 20, lightness: 55 },
  ];
  for (const [x, y, size, rind, cut] of [
    [200, 1010, 150, 0, 0.17],
    [1430, 2180, 162, 2, 0.12],
    [1500, 1440, 118, 1, 0],
    [410, 2890, 96, 1, 0],
  ] as const) {
    put({ x, y }, 0, size * 1.5, (context, own) => {
      const tone = rinds[rind] ?? { hue: 28, saturation: 36, lightness: 39 };
      paintCheeseWheel(context, own, size, tone, cut);
    });
  }
  for (const [x, y, size, what] of [
    [1440, 820, 112, "gherkins"],
    [120, 1260, 94, "onions"],
    [235, 2500, 118, "gherkins"],
    [105, 2690, 86, "beets"],
    [1270, 2360, 82, "beets"],
  ] as const) {
    put({ x, y }, 0, size * 1.7, (context, own) => {
      paintPickleJar(context, own, size, what);
    });
  }
  put({ x: 1330, y: 1990 }, 0.4, 200, (context, own) => {
    paintClothJar(context, own, 92, {
      base: { hue: 38, saturation: 14, lightness: 58 },
      bands: [
        { offset: 0, width: 13, tone: { hue: 8, saturation: 44, lightness: 33 }, alpha: 0.7 },
      ],
      ...{ period: 27, crossed: true },
    });
  });
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** The near layer: the wooden shelves along the two walls, with pots, jars and bowls on their boards. */
function paintNear(random: Random): Painting {
  const tile = 3200;
  return paintNearby(tile, { shade: shade(1), by: { x: 30, y: 44 }, alpha: 0.5 }, (sheet) => {
    for (const right of [false, true]) {
      for (const top of right ? [260, 1900] : [980, 2560]) {
        paintShelf(sheet, random, right, top + between(random, -60, 60));
      }
    }
  });
}

function paintShelf(sheet: Sheet, random: Random, right: boolean, top: number): void {
  const { context } = sheet;
  const [deep, long] = [108, 720];
  const left = right ? WIDTH - deep + 10 : -10;
  const pots = Array.from({ length: 9 }, (_, index) => ({
    x: left + deep * between(random, 0.36, 0.6),
    y: top + 46 + index * 78,
    size: between(random, 24, 34),
    kind: Math.floor(random() * 3),
  }));
  for (const shift of wrapShifts(top + long / 2, long / 2 + 10, sheet.tile)) {
    context.save();
    context.translate(0, shift);
    context.fillStyle = toneColor(SHELF, 0);
    context.fillRect(left, top, deep, long);
    stroke(context, toneColor(SHELF, -6, 0.8), 3, () => {
      for (const part of [0.2, 0.45, 0.72]) {
        context.moveTo(left + deep * part, top);
        context.lineTo(left + deep * part, top + long);
      }
    });
    stroke(context, toneColor(SHELF, 16), 5, () => {
      const edge = right ? left + 3 : left + deep - 3;
      context.moveTo(edge, top);
      context.lineTo(edge, top + long);
    });
    for (const { x, y, size, kind } of pots) {
      const tone: Tone =
        kind === 0
          ? { hue: 16, saturation: 32, lightness: 26 }
          : kind === 1
            ? { hue: 200, saturation: 14, lightness: 30 }
            : { hue: 36, saturation: 14, lightness: 38 };
      for (const [color, part, by] of [
        [shade(0.6), 1.06, 6],
        [toneColor(tone, 0), 1, 0],
        [toneColor(tone, kind === 2 ? 8 : -13), 0.78, 0],
        [toneColor(tone, kind === 2 ? -10 : -6), 0.5, 1],
      ] as const) {
        fill(context, color, () => {
          traceOval(context, { x: x + by, y: y + by }, size * part, size * part, 0, 0);
        });
      }
    }
    context.restore();
  }
}

/** Ants that carry the grain away, in two thin lines from the walls. */
function workersOf(): Workers {
  const paths = [
    [
      { x: 1690, y: 660 },
      { x: 1500, y: 700 },
      { x: 1330, y: 640 },
      { x: 1180, y: 580 },
      { x: 1040, y: 600 },
    ],
    [
      { x: -80, y: 1760 },
      { x: 130, y: 1790 },
      { x: 300, y: 1700 },
      { x: 460, y: 1650 },
    ],
  ];
  const trails = paths.map((path) => trailAlong(smoothPath(path, 14), CRUMB_ANTS));
  return workersOn(FORM_TILE, trails, 9311);
}

/** Some house flies on the cheese and on the sacks. */
function fliersOf(): Fliers {
  const routes: Point[][] = [
    [
      { x: 180, y: 980 },
      { x: 330, y: 1080 },
      { x: 130, y: 1240 },
    ],
    [
      { x: 1430, y: 2140 },
      { x: 1290, y: 2350 },
      { x: 1480, y: 2240 },
    ],
  ];
  return {
    ...{ speed: CELLAR_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.1 },
    fliers: stopFliers(cosmeticRandom(9312), "house-fly", FOOD_FLY_PLAN, routes),
  };
}

/** The warm light of the pantry: a little weaker than the day, and soft from all sides. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#fff2dc", strength: 1.88, from: [-0.6, 0.8, 1] },
    { color: "#ffc98c", strength: 0.45, from: [0.5, -0.4, 0.6] },
  ],
  around: { color: "#f2e4d2", strength: 0.85 },
};

/** The form "pantry": the checkerboard of tiles with the stores of the house. */
export const PANTRY_ART: SceneArt = {
  ground: { paint: paintFloor, speed: CELLAR_SPEED },
  plants: { paint: paintThings, speed: CELLAR_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: paintNear,
  blur: (random) =>
    paintAir(
      random,
      { count: 3, hue: 34, saturation: 30, strength: 0.05, lightness: 66 },
      { count: 2, reach: [180, 240], alpha: 0.1, hue: 34 },
    ),
  haze: new Color(0.046, 0.03, 0.018),
  lights: LIGHTS,
  // Flour in the air.
  dust: 0.22,
};
