import { Color } from "three";
import {
  CELLAR_SPEED,
  fillEach,
  paintAir,
  paintCandleStump,
  paintWax,
  putOn,
  shade,
  type Random,
} from "./cellar-form-kit.ts";
import {
  paintBottleRack,
  paintCork,
  paintLyingBarrel,
  paintLyingBottle,
  paintStain,
  paintTap,
} from "./cellar-wine-things.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FOOD_FLY_PLAN, stopFliers, type Fliers } from "./fliers.ts";
import { FORM_TILE, thingsSheet } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
  soften,
  softGround,
  stroke,
  traceBlob,
  traceOval,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import { between, hsl, toneColor, wrapShifts, type Point, type Tone } from "./paint-shapes.ts";
import { paintNearby } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "wine" of the cellar: a long vault with a row of lying barrels at each side, seen from above. The
 * floor is made of small round cobbles, laid in wide bows. Old wine colored them where a tap drips. The middle is open
 * and calm: here is the fight with the deathwatch beetle too.
 */

/** The cobbles: a warm brown gray, in five tones. */
const COBBLES: Tone[] = [
  { hue: 25, saturation: 13, lightness: 39 },
  { hue: 20, saturation: 14, lightness: 35 },
  { hue: 30, saturation: 11, lightness: 43 },
  { hue: 14, saturation: 15, lightness: 33 },
  { hue: 200, saturation: 3, lightness: 40 },
];

/** The rows of the cobbles in a tile, the width of one bow, and how high it is. */
const ROWS = 80;
const ROW = FORM_TILE / ROWS;
const BOW = { wide: WIDTH / 4, high: 74 };

/** The bows of the pavement: how far a row lies lower at this place across the floor. */
function bowAt(x: number): number {
  const part = (((x / BOW.wide) % 1) + 1) % 1;
  return BOW.high * (1 - Math.sin(Math.PI * part));
}

type Cobble = { center: Point; corners: Point[] };

/** All cobbles, sorted by their tone: small round blocks in rows that follow the bows. */
function cobblesOf(random: Random): Cobble[][] {
  const groups: Cobble[][] = COBBLES.map(() => []);
  for (let row = 0; row < ROWS; row++) {
    let x = -ROW * between(random, 0.2, 1);
    while (x < WIDTH + ROW) {
      const wide = ROW * between(random, 0.9, 1.22);
      const middle = x + wide / 2;
      const center = { x: middle, y: row * ROW + bowAt(middle) + between(random, -1.6, 1.6) };
      const slope = Math.atan2(bowAt(middle + 4) - bowAt(middle - 4), 8) * 0.8;
      const turn = slope + between(random, -0.06, 0.06);
      const [along, down] = [wide / 2 - 1.6, ROW / 2 - 1.7];
      const corners = Array.from({ length: 8 }, (_, corner) => {
        const angle = ((corner + 0.5) / 8) * FULL;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        const px = Math.sign(cos) * Math.abs(cos) ** 0.45 * along * between(random, 0.95, 1.1);
        const py = Math.sign(sin) * Math.abs(sin) ** 0.45 * down * between(random, 0.95, 1.1);
        return {
          x: px * Math.cos(turn) - py * Math.sin(turn),
          y: px * Math.sin(turn) + py * Math.cos(turn),
        };
      });
      const group = random() < 0.07 ? 4 : Math.floor(random() * 4);
      groups[group]?.push({ center, corners });
      x += wide;
    }
  }
  return groups;
}

/** The far layer: the cobbles in their bows, worn bright along the middle, with the old stains of wine. */
function paintFloor(random: Random): Painting {
  const sheet = createSheet(1024, 2048, FORM_TILE);
  const { context, tile } = sheet;
  context.fillStyle = hsl(20, 18, 9);
  context.fillRect(0, 0, WIDTH, tile);
  cobblesOf(random).forEach((stones, index) => {
    const tone = COBBLES[index] ?? { hue: 24, saturation: 12, lightness: 38 };
    for (const [lift, part, by, alpha] of [
      [-12, 1, 0, 1],
      [0, 0.88, -1.6, 1],
      [6, 0.56, -4, 0.75],
      [15, 0.24, -7, 0.5],
    ] as const) {
      fillEach(context, toneColor(tone, lift, alpha), stones, ({ center, corners }) => {
        for (const shift of wrapShifts(center.y, ROW, tile)) {
          traceBlob(
            context,
            corners.map(({ x, y }) => ({
              x: center.x + x * part + by,
              y: center.y + y * part + by,
            })),
            shift,
          );
        }
      });
    }
  });
  paintPatches(sheet.context, random, tile);
  for (const [x, y, size, alpha] of [
    [560, 380, 130, 0.5],
    [1060, 1010, 170, 0.46],
    [470, 1840, 150, 0.46],
    [1130, 2330, 120, 0.5],
    [700, 2850, 165, 0.42],
  ] as const) {
    drawTurned(sheet, random, { x, y }, random() * FULL, size * 2, (own, draws) => {
      paintStain(own, draws, size, alpha);
    });
  }
  return { canvas: softGround(sheet, 0.5, hsl(20, 18, 14)), tile };
}

/** Large soft patches: the worn way in the middle, and the damp, dark floor at the two sides and between the bows. */
function paintPatches(context: CanvasRenderingContext2D, random: Random, tile: number): void {
  const soft = createSheet(128, 256, tile);
  for (let patch = 0; patch < 34; patch++) {
    const middle = patch % 2 === 0;
    const size = between(random, 110, 300);
    const place = {
      x: middle
        ? between(random, 500, 1100)
        : random() < 0.5
          ? random() * 420
          : WIDTH - random() * 420,
      y: random() * tile,
    };
    const color = middle ? hsl(30, 22, 66, 0.1) : hsl(14, 40, 5, 0.3);
    fill(soft.context, color, () => {
      for (const shift of wrapShifts(place.y, size, tile)) {
        traceOval(soft.context, place, size * 0.7, size, 0, shift);
      }
    });
  }
  context.drawImage(soften(soft, 5), 0, 0, WIDTH, tile);
}

/** The places along each side, from the top: where a barrel lies, or a rack with bottles. */
const PLACES = 12;
const PITCH = FORM_TILE / PLACES;

/** The middle layer: the beams, the barrels on them, the racks, and the small things on the cobbles. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { context, tile } = sheet;
  const put = putOn(sheet, random);
  // Two beams run along each wall under the barrels.
  for (const x of [40, 222, WIDTH - 40, WIDTH - 222]) {
    for (const [color, width, by] of [
      [shade(0.4), 34, 12],
      [hsl(24, 28, 14), 32, 0],
      [hsl(26, 28, 23), 18, -5],
      [hsl(28, 28, 31, 0.6), 4, -12],
    ] as const) {
      stroke(context, color, width, () => {
        context.moveTo(x + by, -40);
        context.lineTo(x + by, tile + 40);
      });
    }
  }
  for (const right of [false, true]) {
    const outside = right ? WIDTH - 62 : 62;
    for (let place = 0; place < PLACES; place++) {
      const y = (place + (right ? 0.5 : 0)) * PITCH;
      const turn = right ? Math.PI : 0;
      // A rack needs the room of one barrel.
      if (place === (right ? 3 : 8)) {
        // The necks look to the middle of the floor.
        put({ x: right ? outside + 14 : outside - 14, y }, turn, 420, (own, draws) => {
          paintBottleRack(own, draws, 300, 4);
        });
        continue;
      }
      if ((place + (right ? 2 : 0)) % 4 === 1) {
        put({ x: right ? outside - 196 : outside + 196, y }, turn, 180, (own, draws) => {
          paintTap(own, draws);
        });
      }
      const tone: Tone = {
        hue: between(random, 20, 30),
        saturation: between(random, 28, 38),
        lightness: between(random, 32, 39),
      };
      put({ x: outside + between(random, -10, 10), y }, 0, 260, (own, draws) => {
        paintLyingBarrel(own, draws, between(draws, 322, 344), 242, tone);
      });
    }
  }
  paintSmallThings(put, random);
  return { canvas: sheet.canvas, tile };
}

/** Corks, two bottles, old candles and wax: some small things, most of them near the barrels. */
function paintSmallThings(put: ReturnType<typeof putOn>, random: Random): void {
  for (let cork = 0; cork < 17; cork++) {
    const side = random() < 0.5 ? between(random, 290, 560) : between(random, 1040, 1310);
    put(
      { x: side, y: ((cork + random()) * FORM_TILE) / 17 },
      random() * FULL,
      40,
      (context, own) => {
        paintCork(context, own, between(own, 13, 17));
      },
    );
  }
  for (const [x, y, turn, hue] of [
    [380, 690, 0.7, 142],
    [1215, 2560, 2.5, 24],
    [1230, 2650, 2.1, 142],
  ] as const) {
    put({ x, y }, turn, 190, (context, own) => {
      paintLyingBottle(context, own, 210, { hue, saturation: 28, lightness: 18 }, hue === 142);
    });
  }
  for (const [x, y, size] of [
    [1290, 1240, 30],
    [330, 2260, 34],
    [372, 2318, 22],
    [1260, 190, 26],
  ] as const) {
    put({ x, y }, random() * 3, 130, (context, own) => {
      paintCandleStump(context, own, size * 0.75);
    });
  }
  put({ x: 640, y: 2080 }, 0, 80, (context, own) => {
    paintWax(context, own, 24);
  });
}

/** The near layer: the round ribs of the vault, far out of focus at the two sides, and their old iron lamps' hooks. */
function paintNear(random: Random): Painting {
  return paintNearby(3200, { shade: shade(1), by: { x: 26, y: 40 }, alpha: 0.5 }, (sheet) => {
    for (const [right, y] of [
      [false, 700],
      [true, 1500],
      [false, 2300],
      [true, 3050],
    ] as const) {
      const x = right ? WIDTH + 34 : -34;
      drawTurned(sheet, random, { x, y }, right ? Math.PI : 0, 200, (context) => {
        for (const [color, wide, high] of [
          [hsl(18, 16, 9), 112, 92],
          [hsl(20, 16, 14), 104, 82],
          [hsl(24, 16, 19), 90, 62],
        ] as const) {
          fill(context, color, () => {
            context.roundRect(-110, -high, wide + 110, high * 2, 26);
          });
        }
      });
    }
  });
}

/** Some small flies at the bowls under the taps. */
function fliersOf(): Fliers {
  const routes: Point[][] = [
    [
      { x: 300, y: 270 },
      { x: 380, y: 420 },
      { x: 290, y: 520 },
    ],
    [
      { x: 1300, y: 2010 },
      { x: 1180, y: 2140 },
      { x: 1310, y: 2230 },
    ],
  ];
  return {
    ...{ speed: CELLAR_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.1 },
    fliers: stopFliers(cosmeticRandom(9321), "house-fly", FOOD_FLY_PLAN, routes),
  };
}

/** The light of the wine cellar: low and warm, from some candles far behind. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#ffe6c8", strength: 1.95, from: [-0.6, 0.8, 1] },
    { color: "#e08a5c", strength: 0.55, from: [0.7, -0.5, 0.6] },
  ],
  around: { color: "#ecd8cc", strength: 0.8 },
};

/** The form "wine": the long vault with its barrels. */
export const WINE_ART: SceneArt = {
  ground: { paint: paintFloor, speed: CELLAR_SPEED },
  plants: { paint: paintThings, speed: CELLAR_SPEED },
  workers: null,
  fliers: fliersOf,
  near: paintNear,
  blur: (random) =>
    paintAir(
      random,
      { count: 3, hue: 24, saturation: 34, strength: 0.04, lightness: 58 },
      { count: 4, reach: [200, 300], alpha: 0.11, hue: 26 },
    ),
  haze: new Color(0.05, 0.021, 0.015),
  lights: LIGHTS,
  dust: 0.15,
};
