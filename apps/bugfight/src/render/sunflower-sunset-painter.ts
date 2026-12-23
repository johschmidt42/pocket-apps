import { Color } from "three";
import { floorSheet, FORM_TILE, thingsSheet } from "./forest-kit.ts";
import { lightOver, ORIGIN, type Context, type Random } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  FULL,
  glow,
  softGround,
  traceOval,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import {
  away,
  between,
  fan,
  hsl,
  toneColor,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import type { SceneArt } from "./scene-art.ts";
import {
  BLOOM,
  CALM,
  FIELD_FORM_SPEED,
  finishThings,
  headIn,
  layLongShades,
  paintFieldAir,
  paintFieldLeaf,
  paintHead,
  paintNearLeaves,
  sheetOf,
  sunOf,
  TOP_LEFT,
  type HeadLook,
} from "./sunflower-form-kit.ts";

/**
 * The painter of the form "sunset" of the sunflower field: the arena of the Green Knight, the end boss of chapter 7. The
 * largest sunflower of the field turns to the last light of the evening. When the flight stops, its dark disc fills the
 * ground of the arena, and its petals stand around it at the edges. The disc is a dark violet brown with calm spirals of
 * seeds: the large green boss, the pollen and the shots stand out on it. Around the flower are other heads and leaves in
 * deep orange and violet.
 */

/** The y of the middle of the great flower in the tile: there the flight stops. */
const ARENA = FORM_TILE / 2;
export const GREAT_FLOWER: Spot = { center: { x: WIDTH / 2, y: ARENA }, radius: 1130 };

const DEEP: Tone = { hue: 330, saturation: 15, lightness: 9 };
/** The leaves far below, in the violet shade of the evening. */
const LEAVES: Tone[] = [
  { hue: 344, saturation: 13, lightness: 13 },
  { hue: 20, saturation: 16, lightness: 16 },
  { hue: 46, saturation: 20, lightness: 19 },
];
const HIGH_LEAF: Tone = { hue: 56, saturation: 24, lightness: 21 };

/** The great flower in the evening light: burnt orange petals and a dark violet brown disc. */
const GREAT: HeadLook = {
  disc: 0.485,
  rings: [
    { count: 21, reach: 1 },
    { count: 21, reach: 0.93 },
    { count: 17, reach: 0.79 },
  ],
  wide: 0.185,
  petal: { hue: 25, saturation: 60, lightness: 31 },
  base: { hue: 8, saturation: 50, lightness: 18 },
  heart: { hue: 350, saturation: 14, lightness: 21 },
  dark: { hue: 336, saturation: 15, lightness: 12 },
  seed: { hue: 350, saturation: 17, lightness: 17 },
  rim: { hue: 16, saturation: 42, lightness: 24 },
  bract: { hue: 50, saturation: 22, lightness: 18 },
  // Many more seeds than a small head has.
  seeds: 1500,
};

/** The other heads on the way to the great flower: smaller, and lower in the shade. */
const HEADS: Spot[] = [
  { center: { x: 250, y: 2960 }, radius: 250 },
  { center: { x: 1330, y: 3080 }, radius: 290 },
  { center: { x: 720, y: 3190 }, radius: 165 },
  { center: { x: 300, y: 240 }, radius: 270 },
  { center: { x: 1420, y: 330 }, radius: 230 },
  { center: { x: 860, y: 150 }, radius: 190 },
];

const SUN = {
  ...{ seed: 9801, count: 9, strength: 0.15 },
  sun: { hue: 22, saturation: 74, lightness: 60 },
};
const dusk = (alpha: number) => hsl(330, 20, 5, alpha);

/** The far layer: leaves deep below in the violet shade, with the last bands of light between the long shades. */
function paintDeep(random: Random): Painting {
  const sheet = floorSheet(random, DEEP, [
    { tones: LEAVES.slice(0, 2), count: 36, sizes: [80, 200], alpha: 0.4 },
  ]);
  const { tile } = sheet;
  // Under the great flower, nothing shows: only the leaves at its corners are painted.
  const hidden = ({ x, y }: Point) =>
    Math.hypot(x - GREAT_FLOWER.center.x, y - ARENA) < GREAT_FLOWER.radius * 0.72;
  [46, 40, 34].forEach((count, storey) => {
    const tone = LEAVES[storey] ?? DEEP;
    for (let index = 0; index < count; index++) {
      const at = { x: between(random, -40, WIDTH + 40), y: ((index + random()) * tile) / count };
      if (hidden(at)) continue;
      const length = between(random, 130, 230);
      drawTurned(sheet, random, at, 0, length * 1.3, (own, dice) => {
        paintFieldLeaf(own, dice, ORIGIN, dice() * FULL, length, tone, TOP_LEFT, storey > 0);
      });
    }
  });
  lightOver(sheet, sunOf(SUN));
  const ground = { canvas: softGround(sheet, 1.1, toneColor(DEEP, 0)), tile };
  layLongShades(sheetOf(ground), {
    ...{ seed: 9807, places: HEADS, angle: 0.72 },
    ...{ length: [600, 900], color: dusk, alpha: 0.5 },
  });
  return ground;
}

/** The evening light on the great disc: warm at the side of the sun, deep violet at the other side. */
function paintEvening(context: Context, radius: number): void {
  const sun = { x: -radius * 0.5, y: -radius * 0.42 };
  fill(
    context,
    glow(context, sun, 0, radius * 1.5, [
      hsl(18, 60, 48, 0.17),
      hsl(14, 50, 34, 0.08),
      dusk(0.1),
      dusk(0.36),
    ]),
    () => {
      traceOval(context, ORIGIN, radius, radius, 0, 0);
    },
  );
}

/** The middle layer: the other heads, and the great flower of the arena on its crown of leaves. */
function paintFlowers(random: Random): Painting {
  const sheet = thingsSheet();
  const evening = headIn(BLOOM, -13, -5);
  for (const { center, radius } of HEADS) {
    drawTurned(sheet, random, center, 0, radius * 1.6, (own, dice) => {
      for (const angle of fan(dice, 6, 0.6)) {
        paintFieldLeaf(
          own,
          dice,
          away(ORIGIN, angle, radius * 0.5),
          angle,
          radius * 0.8,
          HIGH_LEAF,
        );
      }
      paintHead(own, dice, radius, evening);
    });
  }
  const { center, radius } = GREAT_FLOWER;
  drawTurned(sheet, random, center, 0, radius * 1.1, (own, dice) => {
    for (const angle of fan(dice, 13, 0.5)) {
      const foot = away(ORIGIN, angle, radius * 0.72);
      paintFieldLeaf(own, dice, foot, angle, radius * 0.4, HIGH_LEAF);
    }
    paintHead(own, dice, radius, GREAT, CALM);
    paintEvening(own, radius * GREAT.disc);
  });
  finishThings(sheet, sunOf({ ...SUN, strength: 0.09 }), { by: 24, alpha: 0.6, soft: 3 });
  return { canvas: sheet.canvas, tile: sheet.tile };
}

/** The last light of the evening: deep and warm, with a violet light from the sky. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#ffdcb8", strength: 2.2, from: [-0.9, 0.6, 0.85] }],
  around: { color: "#e6d2dc", strength: 0.86 },
};

/** The form "sunset": the arena of the Green Knight on the largest flower of the field. */
export const SUNSET_ART: SceneArt = {
  ground: { paint: paintDeep, speed: FIELD_FORM_SPEED },
  plants: { paint: paintFlowers, speed: FIELD_FORM_SPEED },
  workers: null,
  fliers: null,
  near: (random) =>
    paintNearLeaves(random, {
      groups: 4,
      tones: [
        { hue: 350, saturation: 14, lightness: 7 },
        { hue: 30, saturation: 20, lightness: 8 },
      ],
      lengths: [150, 220],
    }),
  blur: (random) =>
    paintFieldAir(random, {
      // A shaft would end as an orange stain in the middle of the arena.
      shafts: null,
      clouds: {
        count: 6,
        color: { hue: 12, saturation: 40, lightness: 46 },
        strength: 0.04,
        edge: 320,
      },
      leaves: { count: 3, color: hsl(340, 20, 4, 0.5) },
    }),
  haze: new Color(0.05, 0.014, 0.018),
  lights: LIGHTS,
  dust: 0.18,
  arena: ARENA,
};
