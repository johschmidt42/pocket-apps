import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { BUMBLEBEE_PLAN, flowerRoute, stopFliers, type Fliers } from "./fliers.ts";
import { castShade, floorSheet, FORM_TILE, paintStrokes, scatter } from "./forest-kit.ts";
import { lightOver, ORIGIN, type Random } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import { paintDryLeaf } from "./nest-form-kit.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
  paintNestHole,
  soften,
  stroke,
  traceLine,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  heartLeaf,
  hsl,
  lightAt,
  toneColor,
  wrapShifts,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import { PLANTS_SPEED, type SceneArt } from "./scene-art.ts";
import {
  BLOOM,
  fieldAnts,
  FIELD_FORM_SPEED,
  groundWithThings,
  headIn,
  paintFallenPetals,
  paintFieldAir,
  paintNearLeaves,
  plantStamp,
  putStamp,
  paintYoung,
  RIPE,
  shade,
  sheetOf,
  sunOf,
} from "./sunflower-form-kit.ts";
import { straightRows } from "./sunflower-form-shapes.ts";
import { crack } from "./sunflower-shapes.ts";

/**
 * The painter of the form "rows" of the sunflower field: the long straight rows of the field in the warm light of the
 * forenoon. Two rows of tall sunflowers stand at each side, as if a ruler drew them, and the furrows run straight between
 * them. In the middle is a lane of dry brown earth with cracks, dry leaves and small weeds. The leaves of the tall plants
 * throw their shade on it.
 */

/** The dry earth of the lane, from the dark furrow to the ridge in the sun. */
const EARTH: Tone[] = [
  { hue: 22, saturation: 34, lightness: 11 },
  { hue: 25, saturation: 32, lightness: 16 },
  { hue: 27, saturation: 30, lightness: 21 },
  { hue: 30, saturation: 28, lightness: 26 },
  { hue: 32, saturation: 26, lightness: 32 },
];
const FLOOR: Tone = { hue: 27, saturation: 31, lightness: 20 };
const LEAF: Tone = { hue: 100, saturation: 32, lightness: 23 };
const WEED: Tone = { hue: 92, saturation: 26, lightness: 25 };
const CRUMBS: Tone = { hue: 30, saturation: 24, lightness: 29 };
const PETAL: Tone = { hue: 36, saturation: 42, lightness: 33 };

/** The distance between two furrows. They are straight: the field is young and the machine drove with a line. */
const FURROW = 130;
const ROWS = [62, 318, WIDTH - 318, WIDTH - 62];
/** The band in the middle that no leaf of the tall rows reaches: only here the ants walk. */
export const ROWS_OPEN_BAND = { left: 560, right: WIDTH - 560 };

const PLANT_SEED = 9203;
const SUN = {
  ...{ seed: 9201, count: 10, strength: 0.13 },
  sun: { hue: 40, saturation: 52, lightness: 70 },
};

/** The plants of the four rows. The painter and the bumblebees need the same heads. */
function plantsOf(): Spot[] {
  return straightRows(cosmeticRandom(PLANT_SEED), ROWS, 246, FORM_TILE, [88, 112]);
}

/** The trails of the ants, straight along two furrows. */
const TRAILS: Point[][] = [
  { x: 715, from: 2050, to: 1240 },
  { x: 975, from: 420, to: 1010 },
].map(({ x, from, to }) =>
  Array.from({ length: 60 }, (_, step) => ({
    x: x + 5 * Math.sin(step * 0.24),
    y: from + ((to - from) * step) / 59,
  })),
);

/** The shade of the leaves of the rows on the lane: soft hearts, all moved to the bottom right. */
function leafShade(sheet: Sheet, random: Random): void {
  const soft = createSheet(384, 768, sheet.tile);
  fill(soft.context, hsl(16, 50, 4, 0.42), () => {
    for (const { center, radius } of plantsOf()) {
      if (center.x > WIDTH / 2) continue;
      const middle = { x: center.x + 215, y: center.y + 150 };
      for (let leaf = 0; leaf < 6; leaf++) {
        const angle = (leaf / 6) * FULL + between(random, -0.3, 0.3);
        const long = between(random, 120, 170);
        const outline = heartLeaf(
          random,
          away(middle, angle, radius * 0.3),
          angle,
          long,
          long * 0.8,
          0,
          20,
        );
        for (const shift of wrapShifts(center.y + 150, 260, sheet.tile)) {
          traceLine(soft.context, outline, shift, true);
        }
      }
    }
  });
  sheet.context.drawImage(soften(soft, 2.6), 0, 0, WIDTH, sheet.tile);
}

/** The far layer: the straight furrows of dry earth, with the low things of the lane on them. */
function paintGround(random: Random): Painting {
  const sheet = floorSheet(
    random,
    FLOOR,
    [{ tones: EARTH.slice(1, 5), count: 60, sizes: [70, 200], alpha: 0.4 }],
    ({ context, tile }) => {
      for (let x = FURROW / 2; x < WIDTH; x += FURROW) {
        stroke(context, hsl(20, 46, 4, 0.5), 38, () => {
          context.moveTo(x, -40);
          context.lineTo(x, tile + 40);
        });
        stroke(context, hsl(34, 40, 40, 0.24), 30, () => {
          context.moveTo(x + FURROW / 2 - 12, -40);
          context.lineTo(x + FURROW / 2 - 12, tile + 40);
        });
      }
    },
  );
  const { context, tile } = sheet;
  paintStrokes(sheet, EARTH, 0.6, 5200, () => {
    const center = { x: random() * WIDTH, y: random() * tile };
    const ridge = 0.5 - 0.5 * Math.cos((FULL * (center.x - FURROW / 2)) / FURROW);
    return {
      center,
      length: between(random, 14, 40),
      width: between(random, 4, 9),
      angle: Math.PI / 2 + between(random, -0.42, 0.42),
      light: 0.42 * random() + 0.25 * lightAt(center.x, center.y, tile) + 0.33 * ridge,
    };
  });
  // Cracks in the dry ridges.
  stroke(context, hsl(18, 45, 4, 0.5), 2.6, () => {
    for (let index = 0; index < 34; index++) {
      const start = { x: (Math.floor(between(random, 4, 9)) + 1) * FURROW, y: random() * tile };
      const line = crack(random, start, random() * FULL, between(random, 50, 120), 6);
      const side = crack(random, line[3] ?? start, random() * FULL, 45, 3);
      for (const shift of wrapShifts(start.y, 170, tile)) {
        traceLine(context, line, shift);
        traceLine(context, side, shift);
      }
    }
  });
  lightOver(sheet, sunOf(SUN));
  const painting = groundWithThings(sheet, toneColor(FLOOR, 0), sunOf(SUN), (things) => {
    const lane = (own: Random): Point => ({ x: between(own, 420, WIDTH - 420), y: own() * tile });
    const holes = TRAILS.flatMap((line) => [line[0] ?? ORIGIN, line.at(-1) ?? ORIGIN]);
    const free = ({ x, y }: Point) =>
      TRAILS.flat().every((at) => Math.hypot(at.x - x, at.y - y) > 60);
    for (const hole of holes) {
      drawTurned(things, random, hole, 0, 40, (own, dice) => {
        paintNestHole(own, dice, 20, CRUMBS);
      });
    }
    scatter(things, random, {
      ...{ count: 26, apart: 90, where: lane, free, reach: 60, turned: true },
      paint: (own, dice) => {
        paintDryLeaf(own, dice, between(dice, 36, 74));
      },
    });
    scatter(things, random, {
      ...{ count: 22, apart: 120, where: lane, free, reach: 60, turned: false },
      paint: (own, dice) => {
        paintYoung(own, dice, between(dice, 22, 40), WEED);
      },
    });
    scatter(things, random, {
      ...{ count: 16, apart: 150, where: lane, reach: 100, turned: false },
      paint: (own, dice) => {
        paintFallenPetals(own, dice, 4, 70, PETAL);
      },
    });
  });
  leafShade(sheetOf(painting), random);
  return painting;
}

/** The middle layer: the four rows of tall plants. A few heads are ripe. */
function paintRows(random: Random): Painting {
  const sheet = createSheet(2048, 4096, FORM_TILE);
  const looks = [BLOOM, headIn(BLOOM, -2, -2), headIn(BLOOM, 1, 1)];
  // Twelve different plants, each one some times: two equal plants stand far apart.
  const stamps = Array.from({ length: 12 }, (_, index) =>
    plantStamp(sheet, random, {
      radius: between(random, 88, 112),
      look: index % 6 === 4 ? RIPE : (looks[index % 3] ?? BLOOM),
      leaves: {
        tone: { ...LEAF, hue: between(random, 88, 108) },
        ...{ count: 5 + (index % 2), length: 128 },
      },
    }),
  );
  plantsOf().forEach(({ center }, index) => {
    const stamp = stamps[(index * 5) % stamps.length];
    if (stamp !== undefined) putStamp(sheet, stamp, center);
  });
  castShade(sheet, shade(1), { x: 16, y: 22 }, 0.55, 2.4);
  lightOver(sheet, sunOf({ ...SUN, seed: SUN.seed + 1 }));
  return { canvas: sheet.canvas, tile: sheet.tile };
}

/** Two bumblebees: one on the heads of the rows at each side. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(9221);
  const heads = plantsOf();
  return {
    ...{ speed: PLANTS_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.12 },
    fliers: stopFliers(random, "bumblebee", BUMBLEBEE_PLAN, [
      flowerRoute(random, heads, { x: 190, y: 2500 }, 420, FORM_TILE),
      flowerRoute(random, heads, { x: WIDTH - 190, y: 1300 }, 420, FORM_TILE),
    ]),
  };
}

/** The warm light of the forenoon. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fff6e6", strength: 2.1, from: [-0.6, 0.8, 1] }],
  around: { color: "#f6efe0", strength: 0.9 },
};

/** The form "rows": the long straight rows in the forenoon. */
export const ROWS_ART: SceneArt = {
  ground: { paint: paintGround, speed: FIELD_FORM_SPEED },
  plants: { paint: paintRows, speed: PLANTS_SPEED },
  workers: () => fieldAnts(TRAILS, 9211, 0.85),
  fliers: fliersOf,
  near: (random) =>
    paintNearLeaves(random, {
      groups: 5,
      tones: [
        { hue: 96, saturation: 30, lightness: 11 },
        { hue: 84, saturation: 28, lightness: 13 },
      ],
      lengths: [160, 240],
    }),
  blur: (random) =>
    paintFieldAir(random, {
      shafts: { count: 5, hue: 40, saturation: 60, lightness: 70, strength: 0.02 },
      clouds: {
        count: 5,
        color: { hue: 34, saturation: 40, lightness: 62 },
        strength: 0.035,
        edge: 320,
      },
      leaves: { count: 4, color: hsl(60, 40, 5, 0.55) },
    }),
  haze: new Color(0.05, 0.026, 0.008),
  lights: LIGHTS,
  dust: 0.2,
};
