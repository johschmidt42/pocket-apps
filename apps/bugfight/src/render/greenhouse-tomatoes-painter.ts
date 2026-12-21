import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { BUMBLEBEE_PLAN, flowerRoute, stopFliers, type Fliers } from "./fliers.ts";
import { FORM_TILE, thingsSheet } from "./forest-kit.ts";
import {
  antsOn,
  daylightOf,
  finishThings,
  floorWithThings,
  ORIGIN,
  paintAir,
  paintCrumbs,
  paintGlassRoof,
  shade,
  softShade,
  type Context,
  type Daylight,
  type Random,
} from "./greenhouse-form-kit.ts";
import { paintFruit, paintPlank, paintTomatoLeaf, paintTomatoPlant } from "./greenhouse-painter.ts";
import {
  boardGap,
  EDGE,
  LANES,
  laneJoints,
  PATH,
  RIPE_TONES,
  tomatoLeaf,
} from "./greenhouse-shapes.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
  stroke,
  traceLine,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  hsl,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { PLANTS_SPEED, type SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "tomatoes" of the greenhouse: the tomato house in summer. A path of wet boards goes along the
 * flight between two wide beds, and in each bed grow two rows of tall tomato plants, heavy with fruits: more of them are
 * ripe than in the free play. Straw lies on the soil, a hose drips along each bed, and crates of picked tomatoes stand at
 * the edges of the path. The tops of the plants are near to the camera: they move faster than the floor, and the ants
 * walk only in the band of the path that no leaf reaches (`OPEN_BAND`).
 */

/** The floor of this form: as slow as the floor of the free play, far under the tops of the plants. */
const FLOOR_SPEED = 26;

const LIGHT: Daylight = {
  seed: 6201,
  count: 14,
  sun: { hue: 44, saturation: 34, lightness: 62 },
  strength: 0.1,
  bars: 0.2,
};

/** The two rows of plants in each bed: their distance from the wall. */
const ROWS = [180, 400];
const PLANT_SEED = 6207;

/** The plants of the two beds: the painter and the bumblebees need the same plants. */
function plantsOf(): Point[] {
  const random = cosmeticRandom(PLANT_SEED);
  return [false, true].flatMap((right) =>
    ROWS.flatMap((inside, row) =>
      laneJoints(random, FORM_TILE, row === 0 ? 400 : 290, row === 0 ? 480 : 350).map((y) => {
        const away = inside + between(random, -12, 12);
        return { x: right ? WIDTH - away : away, y: y + row * 140 };
      }),
    ),
  );
}

/** The soil of the beds, with the straw on it. */
function paintBeds(sheet: Sheet, random: Random): void {
  const { context, tile } = sheet;
  for (const right of [false, true]) {
    context.fillStyle = hsl(24, 24, 10);
    context.fillRect(right ? PATH.right : 0, 0, PATH.left, tile);
  }
  const place = (): Point => {
    const inside = between(random, 0, PATH.left);
    return { x: random() < 0.5 ? inside : WIDTH - inside, y: random() * tile };
  };
  paintCrumbs(
    sheet,
    Array.from({ length: 1000 }, place),
    [3, 7],
    { hue: 24, saturation: 24, lightness: 13 },
    random,
  );
  // Straw on the soil, thicker under the plants: pale, thin and dull, so that it does not look like gold.
  for (const [lightness, count] of [
    [22, 260],
    [30, 200],
  ] as const) {
    stroke(context, hsl(40, 16, lightness, 0.55), 2, () => {
      for (let index = 0; index < count; index++) {
        const from = place();
        const to = away(from, random() * FULL, between(random, 16, 34));
        for (const shift of wrapShifts(from.y, 34, tile)) {
          context.moveTo(from.x, from.y + shift);
          context.lineTo(to.x, to.y + shift);
        }
      }
    });
  }
}

/** The path of boards, as in the free play. */
function paintPath(sheet: Sheet, random: Random): void {
  const { context, tile } = sheet;
  context.fillStyle = hsl(160, 14, 6);
  context.fillRect(PATH.left, 0, PATH.right - PATH.left, tile);
  const inner = { left: PATH.left + EDGE, right: PATH.right - EDGE };
  const lane = (inner.right - inner.left) / LANES;
  for (let index = 0; index < LANES; index++) {
    const left = inner.left + index * lane + 3;
    const joints = laneJoints(random, tile, 420, 820);
    joints.forEach((joint, at) => {
      const next = joints[at + 1] ?? (joints[0] ?? 0) + tile;
      paintPlank(sheet, random, left, left + lane - 6, joint + 3, next - 3);
    });
  }
  for (const left of [PATH.left, PATH.right - EDGE]) {
    context.fillStyle = hsl(40, 12, 11);
    context.fillRect(left, 0, EDGE, tile);
    context.fillStyle = hsl(40, 10, 20, 0.6);
    context.fillRect(left + 2, 0, 3, tile);
  }
}

/** The far layer: the path, the beds with straw, and the things that stand on them (sharp over the soft floor). */
function paintFloor(random: Random): Painting {
  const tile = FORM_TILE;
  const sheet = createSheet(1024, 2048, tile);
  paintBeds(sheet, random);
  paintPath(sheet, random);
  const light = daylightOf(LIGHT);
  sheet.context.drawImage(light, 0, 0, WIDTH, tile);
  return floorWithThings(sheet, hsl(160, 14, 6), light, (things) => {
    paintGroundThings(things, random);
  });
}

/** The hose that drips along a bed: a dull dark tube, with wet soil at each dripper. */
function paintHose(sheet: Sheet, random: Random, x: number): void {
  const { context, tile } = sheet;
  const points = Array.from({ length: 41 }, (_, step) => ({
    x: x + 14 * Math.sin((step / 40) * FULL * 3 + x),
    y: (step / 40) * tile,
  }));
  for (const [color, width, by] of [
    [shade(0.35), 16, 4],
    [hsl(150, 10, 12), 13, 0],
    [hsl(150, 8, 24, 0.7), 4, -3],
  ] as const) {
    stroke(context, color, width, () => {
      traceLine(
        context,
        points.map((point) => ({ x: point.x + by * 0.6, y: point.y + by })),
        0,
      );
      traceLine(
        context,
        points.map((point) => ({ x: point.x + by * 0.6, y: point.y + by - tile })),
        0,
      );
    });
  }
  for (let drip = 0; drip < 12; drip++) {
    const y = ((drip + random()) * tile) / 12;
    const at = { x: x + 14 * Math.sin((y / tile) * FULL * 3 + x), y };
    drawTurned(sheet, random, at, 0, 40, (own) => {
      fill(own, shade(0.25), () => {
        own.ellipse(4, 6, 30, 22, 0.4, 0, FULL);
      });
      fill(own, hsl(150, 8, 30), () => {
        own.arc(0, 0, 4, 0, FULL);
      });
    });
  }
}

/** A wooden crate of picked tomatoes, around (0, 0): four slats around, and the fruits in it, most of them ripe. */
function paintCrate(context: Context, random: Random): void {
  const [wide, high] = [230, 170];
  softShade(context, wide * 0.52, high * 0.52, 12, 0.5);
  const wood: Tone = { hue: 34, saturation: 22, lightness: 34 };
  fill(context, hsl(30, 26, 8), () => {
    context.rect(-wide / 2, -high / 2, wide, high);
  });
  const fruits: { at: Point; radius: number; tone: Tone }[] = [];
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 6; column++) {
      fruits.push({
        at: {
          x: -wide / 2 + 26 + column * 36 + between(random, -4, 4),
          y: -high / 2 + 28 + row * 38 + between(random, -4, 4),
        },
        radius: between(random, 16, 19),
        tone:
          random() < 0.2
            ? { hue: between(random, 60, 90), saturation: 34, lightness: 30 }
            : pick(random, RIPE_TONES, { hue: 7, saturation: 70, lightness: 35 }),
      });
    }
  }
  fruits.sort((one, other) => one.at.y - other.at.y);
  for (const { at, radius, tone } of fruits) paintFruit(context, random, at, radius, tone);
  for (const [box, lift] of [
    [{ left: -wide / 2, top: -high / 2, width: wide, height: 16 }, 6],
    [{ left: -wide / 2, top: high / 2 - 16, width: wide, height: 16 }, -2],
    [{ left: -wide / 2, top: -high / 2, width: 16, height: high }, 4],
    [{ left: wide / 2 - 16, top: -high / 2, width: 16, height: high }, -4],
  ] as const) {
    fill(context, toneColor(wood, lift), () => {
      context.rect(box.left, box.top, box.width, box.height);
    });
    stroke(context, toneColor(wood, -12, 0.5), 1.2, () => {
      context.rect(box.left + 1, box.top + 1, box.width - 2, box.height - 2);
    });
  }
}

/** A tomato that fell and split on the soil. */
function paintFallen(context: Context, random: Random): void {
  softShade(context, 16, 15, 4, 0.5);
  paintFruit(
    context,
    random,
    ORIGIN,
    15,
    pick(random, RIPE_TONES, { hue: 7, saturation: 70, lightness: 35 }),
  );
  stroke(context, hsl(20, 40, 52, 0.7), 2.4, () => {
    context.moveTo(-6, 2);
    context.lineTo(2, -1);
    context.lineTo(8, 4);
  });
}

/** The things on the floor: the hoses, the crates at the edges of the path, fallen tomatoes and yellow old leaves. */
function paintGroundThings(sheet: Sheet, random: Random): void {
  for (const x of [290, WIDTH - 290]) paintHose(sheet, random, x);
  for (const [x, y, turn] of [
    [610, 700, 0.06],
    [990, 1900, -0.08],
    [620, 2840, 0.12],
  ] as const) {
    drawTurned(sheet, random, { x, y }, turn + Math.PI / 2, 160, paintCrate);
  }
  for (let index = 0; index < 9; index++) {
    const inside = between(random, 60, 470);
    drawTurned(
      sheet,
      random,
      { x: index % 2 === 0 ? inside : WIDTH - inside, y: random() * sheet.tile },
      0,
      24,
      paintFallen,
    );
  }
  // Old yellow leaves that fell on the soil.
  for (let index = 0; index < 14; index++) {
    const inside = between(random, 40, 480);
    const center = { x: index % 2 === 0 ? inside : WIDTH - inside, y: random() * sheet.tile };
    drawTurned(sheet, random, center, random() * FULL, 90, (context, own) => {
      paintTomatoLeaf(
        context,
        tomatoLeaf(own, ORIGIN, 0, between(own, 60, 90), 2, 10),
        { hue: 52, saturation: 26, lightness: 24 },
        0,
      );
    });
  }
}

/** The middle layer: the two rows of tall tomato plants in each bed, heavy with fruit. */
function paintPlants(random: Random): Painting {
  const sheet = thingsSheet();
  const plants = plantsOf();
  // The outer rows first: the inner plants lean over them to the light of the path.
  const order = [...plants].sort(
    (one, other) => Math.abs(other.x - WIDTH / 2) - Math.abs(one.x - WIDTH / 2),
  );
  for (const center of order) {
    paintTomatoPlant(sheet, random, center, center.x > WIDTH / 2 ? Math.PI : 0, 0.58, 3);
  }
  finishThings(sheet, daylightOf({ ...LIGHT, bars: 0 }), {
    by: { x: 14, y: 18 },
    alpha: 0.6,
    soft: 2.5,
  });
  return { canvas: sheet.canvas, tile: sheet.tile };
}

/** The near layer: the wet roof, and the tops of the tomato plants under it. */
function paintNear(random: Random): Painting {
  return paintGlassRoof(random, {
    mist: { hue: 160, saturation: 20, lightness: 78 },
    strength: 0.1,
    drops: 26,
    wash: 0,
    bars: { hue: 150, saturation: 12, lightness: 9 },
    under: (sheet, own) => {
      for (let index = 0; index < 16; index++) {
        const right = index % 2 === 1;
        const base = { x: right ? WIDTH + 30 : -30, y: own() * sheet.tile };
        const length = between(own, 170, 240);
        const shape = tomatoLeaf(
          own,
          base,
          (right ? Math.PI : 0) + between(own, -0.7, 0.7),
          length,
          3,
          between(own, -30, 30),
        );
        for (const shift of wrapShifts(base.y, length, sheet.tile)) {
          sheet.context.save();
          sheet.context.translate(0, shift);
          paintTomatoLeaf(
            sheet.context,
            shape,
            { hue: 134, saturation: 30, lightness: 11 },
            between(own, -2, 2),
          );
          sheet.context.restore();
        }
      }
    },
  });
}

/** The air: warm, wet steam, and large dark leaves of the tomatoes far out of focus. */
function paintSteam(random: Random): Painting {
  return paintAir(random, {
    shafts: null,
    clouds: {
      count: 10,
      color: { hue: 150, saturation: 18, lightness: 84 },
      strength: 0.07,
      edge: 260,
    },
    more: (sheet, own) => {
      for (let index = 0; index < 5; index++) {
        const right = index % 2 === 1;
        const base = {
          x: right ? WIDTH + 120 : -120,
          y: ((index + between(own, 0.2, 0.8)) * sheet.tile) / 5,
        };
        const length = between(own, 380, 520);
        const shape = tomatoLeaf(
          own,
          base,
          (right ? Math.PI : 0) + between(own, -0.5, 0.5),
          length,
          3,
          between(own, -60, 60),
        );
        for (const shift of wrapShifts(base.y, length, sheet.tile)) {
          sheet.context.save();
          sheet.context.translate(0, shift);
          paintTomatoLeaf(sheet.context, shape, { hue: 140, saturation: 30, lightness: 6 }, 0);
          sheet.context.restore();
        }
      }
    },
  });
}

/** Two bumblebees pollinate the flowers of the plants, one in each bed. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(6213);
  const plants = plantsOf().map((center) => ({ center, radius: 150 }));
  return {
    speed: PLANTS_SPEED,
    tile: FORM_TILE,
    light: { kind: "sun" },
    lift: 0.12,
    fliers: stopFliers(random, "bumblebee", BUMBLEBEE_PLAN, [
      flowerRoute(random, plants, { x: 300, y: 800 }, 480, FORM_TILE),
      flowerRoute(random, plants, { x: WIDTH - 300, y: 2300 }, 480, FORM_TILE),
    ]),
  };
}

/** The sun of a summer noon through the glass: a little warmer than in the free play. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fff4e4", strength: 1.9, from: [-0.6, 0.8, 1] }],
  around: { color: "#f0f4e2", strength: 1.1 },
};

/** The ants on the path: only in the band that no leaf reaches. */
const ANT_LINES = [
  { board: 1, from: 3000, to: 1800 },
  { board: 2, from: 1400, to: 200 },
].map(({ board, from, to }) => ({
  points: [
    { x: boardGap(board), y: from },
    { x: boardGap(board), y: to },
  ],
}));

/** The form "tomatoes": the tomato house in summer. */
export const TOMATOES_ART: SceneArt = {
  ground: { paint: paintFloor, speed: FLOOR_SPEED },
  plants: { paint: paintPlants, speed: PLANTS_SPEED },
  workers: () => antsOn(ANT_LINES, 6221),
  fliers: fliersOf,
  near: paintNear,
  blur: paintSteam,
  haze: new Color(0.02, 0.032, 0.018),
  lights: LIGHTS,
  dust: 0.12,
};
