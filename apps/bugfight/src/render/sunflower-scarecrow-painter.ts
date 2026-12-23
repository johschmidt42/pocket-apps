import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { butterflies, type Fliers } from "./fliers.ts";
import { floorSheet, FORM_TILE, paintStrokes, scatter, thingsSheet } from "./forest-kit.ts";
import { lightOver, ORIGIN, type Random } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import { paintDryLeaf } from "./nest-form-kit.ts";
import {
  drawTurned,
  FULL,
  paintNestHole,
  softGround,
  stroke,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import {
  away,
  between,
  hsl,
  lightAt,
  pick,
  tileDistance,
  toneColor,
  wrapShifts,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import type { SceneArt } from "./scene-art.ts";
import {
  BLOOM,
  fieldAnts,
  FIELD_FORM_SPEED,
  finishThings,
  headIn,
  layLongShades,
  paintFallenPetals,
  paintFieldAir,
  paintNearLeaves,
  paintPlant,
  paintStraw,
  RIPE,
  sheetOf,
  sunOf,
} from "./sunflower-form-kit.ts";
import { spreadAround } from "./sunflower-form-shapes.ts";
import {
  layScarecrowShade,
  paintFeather,
  paintScarecrow,
  paintTrampled,
  SHADE_WAY,
} from "./sunflower-scarecrow-things.ts";

/**
 * The painter of the form "scarecrow" of the sunflower field: a trampled place in the field in the late afternoon. In its
 * middle stands the old scarecrow, seen from above: a large straw hat, and the arms of its cross with a torn coat. It passes
 * by with the ground. Its long shade shows the whole figure, a little spooky. Ripe and dry sunflowers stand around, stalks
 * lie broken on the ground, and the crows lost their feathers.
 */

/** The trampled earth in the low sun: a warm red brown. */
const EARTH: Tone[] = [
  { hue: 14, saturation: 30, lightness: 11 },
  { hue: 18, saturation: 31, lightness: 16 },
  { hue: 22, saturation: 32, lightness: 21 },
  { hue: 26, saturation: 33, lightness: 27 },
  { hue: 30, saturation: 34, lightness: 33 },
];
const FLOOR: Tone = { hue: 20, saturation: 32, lightness: 20 };
const STRAW: Tone[] = [
  { hue: 32, saturation: 32, lightness: 29 },
  { hue: 36, saturation: 32, lightness: 35 },
  { hue: 38, saturation: 30, lightness: 41 },
];
const CRUMBS: Tone = { hue: 24, saturation: 26, lightness: 31 };
const LEAF: Tone = { hue: 72, saturation: 26, lightness: 21 };
const PETAL: Tone = { hue: 32, saturation: 42, lightness: 31 };

/** Where the scarecrow stands, and how it leans. It enters the field some seconds after the start of the level. */
export const SCARECROW: Point = { x: 770, y: 1890 };
const LEAN = -0.16;
/** The trampled places: around the scarecrow, and a smaller one where the crows ate. */
const PLACES: Spot[] = [
  { center: { x: 900, y: 2080 }, radius: 760 },
  { center: { x: 760, y: 420 }, radius: 430 },
];
const PLANT_SEED = 9703;
const SUN = {
  ...{ seed: 9701, count: 10, strength: 0.15 },
  sun: { hue: 30, saturation: 66, lightness: 66 },
};
/** The violet brown of the long shades. */
const dusk = (alpha: number) => hsl(340, 18, 6, alpha);

/** The plants at the two sides: most of them ripe. The trampled place around the scarecrow is free. */
function plantsOf(): Spot[] {
  const random = cosmeticRandom(PLANT_SEED);
  const plants: Spot[] = [];
  for (let tries = 0; tries < 400 && plants.length < 26; tries++) {
    const inset = between(random, 10, 330);
    const center = {
      x: random() < 0.5 ? inset : WIDTH - inset,
      y: random() * FORM_TILE,
    };
    const radius = between(random, 84, 122);
    const apart = plants.every(
      (other) => tileDistance(other.center, center, FORM_TILE) > (other.radius + radius) * 1.12,
    );
    const inPlace = PLACES.some(
      (place) => tileDistance(place.center, center, FORM_TILE) < place.radius - 80,
    );
    if (apart && !inPlace) plants.push({ center, radius });
  }
  return plants;
}

const TRAIL: Point[] = Array.from({ length: 60 }, (_, step) => ({
  x: 640 + step * 6.2,
  y: 1100 + 46 * Math.sin(step * 0.07) + step * 2,
}));

/** The far layer: the trampled earth with prints of claws, and the long shades of the low sun on it. */
function paintFloor(random: Random): Painting {
  const sheet = floorSheet(random, FLOOR, [
    { tones: EARTH.slice(0, 4), count: 56, sizes: [80, 230], alpha: 0.42 },
    {
      ...{
        tones: [{ hue: 30, saturation: 34, lightness: 34 }],
        count: 22,
        sizes: [120, 260],
        alpha: 0.24,
      },
      where: (own) => {
        const place = pick(own, PLACES, { center: ORIGIN, radius: 0 });
        return away(place.center, own() * FULL, place.radius * 0.7 * Math.sqrt(own()));
      },
    },
  ]);
  const { context, tile } = sheet;
  paintStrokes(sheet, EARTH, 0.62, 5600, () => {
    const center = { x: random() * WIDTH, y: random() * tile };
    const place = PLACES.find((one) => tileDistance(one.center, center, tile) < one.radius);
    // In a trampled place, the strokes go around its middle. Else they follow the rows of the field.
    const turn =
      place === undefined
        ? Math.PI / 2
        : Math.atan2(center.y - place.center.y, center.x - place.center.x) + Math.PI / 2;
    return {
      center,
      length: between(random, 14, 42),
      width: between(random, 4, 9),
      angle: turn + between(random, -0.5, 0.5),
      light: 0.55 * random() + 0.45 * lightAt(center.x, center.y, tile),
    };
  });
  // The prints of the crows: three long toes and a short one behind, in short rows.
  stroke(context, hsl(14, 40, 5, 0.62), 5, () => {
    for (let row = 0; row < 11; row++) {
      let at = { x: between(random, 380, WIDTH - 380), y: random() * tile };
      const way = random() * FULL;
      for (let step = 0; step < 6; step++) {
        at = away(at, way + (step % 2 === 0 ? 0.5 : -0.5), 46);
        for (const [turn, long] of [
          [-0.5, 25],
          [0, 30],
          [0.5, 25],
          [Math.PI, 15],
        ] as const) {
          const toe = away(at, way + turn, long);
          for (const shift of wrapShifts(at.y, 40, tile)) {
            context.moveTo(at.x, at.y + shift);
            context.lineTo(toe.x, toe.y + shift);
          }
        }
      }
    }
  });
  lightOver(sheet, sunOf(SUN));
  const ground = { canvas: softGround(sheet, 0.6, toneColor(FLOOR, 0)), tile };
  const soft = sheetOf(ground);
  layLongShades(soft, {
    ...{ seed: 9707, places: plantsOf().filter(({ center }) => center.x < WIDTH / 2) },
    ...{ angle: SHADE_WAY - 0.1, length: [520, 820], color: dusk, alpha: 0.42 },
  });
  layScarecrowShade(soft, random, SCARECROW, LEAN);
  return ground;
}

/** The middle layer: broken stalks, straw, feathers, the plants at the sides, and the scarecrow. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { tile } = sheet;
  for (const hole of [TRAIL[0], TRAIL.at(-1)]) {
    if (hole === undefined) continue;
    drawTurned(sheet, random, hole, 0, 40, (own, dice) => {
      paintNestHole(own, dice, 19, CRUMBS);
    });
  }
  const onTrail = ({ x, y }: Point, more: number) =>
    TRAIL.some((at) => Math.hypot(at.x - x, at.y - y) < more);
  // The stalks lie around the middle of a trampled place, as if something big turned there.
  for (const { center, radius } of PLACES) {
    const count = Math.round(radius / 26);
    for (const at of spreadAround(center, count, radius * 0.42, radius * 0.96)) {
      const y = (at.y + tile) % tile;
      if (onTrail({ x: at.x, y }, 150)) continue;
      const turn = Math.atan2(at.y - center.y, at.x - center.x);
      const angle = turn + Math.PI / 2 + between(random, -0.5, 0.5);
      drawTurned(sheet, random, { x: at.x, y }, angle, 230, (own, dice) => {
        paintTrampled(own, dice, between(dice, 120, 200));
      });
    }
  }
  const straws = Array.from({ length: 760 }, () => {
    const near = random() < 0.62;
    const at = near
      ? away(SCARECROW, random() * FULL, 90 + 520 * random())
      : { x: random() * WIDTH, y: random() * tile };
    return { x: at.x, y: (at.y + tile) % tile };
  });
  paintStraw(sheet, random, straws, [16, 46], STRAW, () => random() * FULL);
  const anywhere = (own: Random): Point => ({ x: between(own, 300, WIDTH - 300), y: own() * tile });
  scatter(sheet, random, {
    ...{ count: 18, apart: 120, where: anywhere, reach: 60, turned: true },
    free: (at) => !onTrail(at, 50),
    paint: (own, dice) => {
      paintDryLeaf(own, dice, between(dice, 40, 80));
    },
  });
  scatter(sheet, random, {
    ...{ count: 14, apart: 170, where: anywhere, reach: 90, turned: false },
    paint: (own, dice) => {
      paintFallenPetals(own, dice, 4, 60, PETAL);
    },
  });
  // The feathers of the crows.
  scatter(sheet, random, {
    ...{ count: 13, apart: 210, where: anywhere, reach: 130, turned: true },
    free: (at) => !onTrail(at, 90) && Math.hypot(at.x - SCARECROW.x, at.y - SCARECROW.y) > 250,
    paint: (own, dice) => {
      paintFeather(own, dice, between(dice, 70, 118));
    },
  });
  plantsOf().forEach(({ center, radius }, index) => {
    const ripe = index % 3 !== 1;
    paintPlant(sheet, random, {
      ...{ center, radius, look: ripe ? headIn(RIPE, -4, 0) : headIn(BLOOM, -7, -3) },
      leaves: { tone: LEAF, count: ripe ? 4 : 5, length: 126 },
    });
  });
  drawTurned(sheet, random, SCARECROW, LEAN, 640, paintScarecrow);
  finishThings(sheet, sunOf(SUN), { by: 14, alpha: 0.5 });
  return { canvas: sheet.canvas, tile };
}

/** One dark butterfly at the side: the evening comes. */
function fliersOf(): Fliers {
  return {
    ...{ speed: FIELD_FORM_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.12 },
    fliers: butterflies(cosmeticRandom(9721), "speckled-wood", [
      { center: { x: 330, y: 2760 }, reach: 180, pair: true },
      { center: { x: 1270, y: 900 }, reach: 180, pair: false },
    ]),
  };
}

/** The low, orange light of the late afternoon. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#ffe6c4", strength: 2.2, from: [-0.8, 0.7, 0.9] }],
  around: { color: "#f0dcd0", strength: 0.86 },
};

/** The form "scarecrow": the trampled place with the old scarecrow in the first long shades. */
export const SCARECROW_ART: SceneArt = {
  ground: { paint: paintFloor, speed: FIELD_FORM_SPEED },
  plants: { paint: paintThings, speed: FIELD_FORM_SPEED },
  workers: () => fieldAnts([TRAIL], 9711),
  fliers: fliersOf,
  near: (random) =>
    paintNearLeaves(random, {
      groups: 5,
      tones: [
        { hue: 52, saturation: 24, lightness: 9 },
        { hue: 30, saturation: 26, lightness: 10 },
      ],
      lengths: [160, 240],
    }),
  blur: (random) =>
    paintFieldAir(random, {
      shafts: { count: 6, hue: 28, saturation: 70, lightness: 62, strength: 0.028 },
      clouds: {
        count: 6,
        color: { hue: 24, saturation: 44, lightness: 56 },
        strength: 0.04,
        edge: 360,
      },
      leaves: { count: 3, color: hsl(20, 40, 4, 0.55) },
    }),
  haze: new Color(0.052, 0.02, 0.012),
  lights: LIGHTS,
  dust: 0.22,
};
