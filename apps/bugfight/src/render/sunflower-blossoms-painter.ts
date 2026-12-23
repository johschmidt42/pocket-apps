import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { BUMBLEBEE_PLAN, butterflies, flowerRoute, stopFliers, type Fliers } from "./fliers.ts";
import { castShade, floorSheet, FORM_TILE } from "./forest-kit.ts";
import { lightOver, ORIGIN, type Random } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  soften,
  softGround,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import { away, between, fan, hsl, pick, toneColor, type Spot, type Tone } from "./paint-shapes.ts";
import type { SceneArt } from "./scene-art.ts";
import {
  BLOOM,
  headIn,
  paintFieldAir,
  paintFieldLeaf,
  paintHead,
  paintNearLeaves,
  shade,
  sunOf,
  TOP_LEFT,
  type HeadLook,
} from "./sunflower-form-kit.ts";

/**
 * The painter of the form "blossoms" of the sunflower field: we fly low over the very large open flowers. Each head is an
 * island: a brown disc with the spirals of its seeds and a crown of dull golden petals. Large leaves lie deep below, blue
 * green in the shade. The largest heads stand at the two sides, by turns; between them are lower heads and leaves far
 * down, so that the middle stays calm.
 */

/** The speed of the leaves deep below and of the heads near the camera. */
const DEEP_SPEED = 24;
export const BLOSSOM_SPEED = 44;

const DEEP: Tone = { hue: 146, saturation: 28, lightness: 9 };
/** The leaves far below: blue green, in the shade of the flowers. */
const LEAVES: Tone[] = [
  { hue: 152, saturation: 26, lightness: 14 },
  { hue: 140, saturation: 28, lightness: 17 },
  { hue: 126, saturation: 28, lightness: 20 },
];
/** The leaves close under the heads: in the light, more yellow. */
const HIGH_LEAF: Tone = { hue: 106, saturation: 30, lightness: 24 };

/** The large heads, by turns at the left and at the right. The bumblebees land on them. */
export const GREAT_HEADS: Spot[] = [
  { center: { x: 196, y: 330 }, radius: 372 },
  { center: { x: 1424, y: 760 }, radius: 392 },
  { center: { x: 150, y: 1160 }, radius: 330 },
  { center: { x: 1500, y: 1560 }, radius: 336 },
  { center: { x: 232, y: 1980 }, radius: 398 },
  { center: { x: 1392, y: 2370 }, radius: 384 },
  { center: { x: 120, y: 2790 }, radius: 322 },
  { center: { x: 1496, y: 3130 }, radius: 318 },
];
/** The lower heads near the middle: darker and out of focus, on the layer of the leaves. */
const LOW_HEADS: Spot[] = [
  { center: { x: 760, y: 560 }, radius: 205 },
  { center: { x: 930, y: 1440 }, radius: 230 },
  { center: { x: 700, y: 2420 }, radius: 216 },
];

const LOOKS: HeadLook[] = [
  headIn(BLOOM, 0, 0),
  // A head that opened today: a wide green heart.
  { ...headIn(BLOOM, 1, 1), disc: 0.4 },
  { ...headIn(BLOOM, -5, -2), disc: 0.52 },
];

const SUN = {
  ...{ seed: 9301, count: 9, strength: 0.13 },
  sun: { hue: 42, saturation: 56, lightness: 72 },
};

/** The far layer: the leaves deep below, one over the other, and the lower heads between them. */
function paintDeep(random: Random): Painting {
  const sheet = floorSheet(random, DEEP, [
    { tones: LEAVES.slice(0, 2), count: 40, sizes: [80, 200], alpha: 0.4 },
  ]);
  const { tile } = sheet;
  // The leaves in three storeys: the lowest ones are dark and soft, the upper ones clearer.
  [70, 66, 58].forEach((count, storey) => {
    const tone = LEAVES[storey] ?? DEEP;
    for (let index = 0; index < count; index++) {
      const at = { x: between(random, -40, WIDTH + 40), y: ((index + random()) * tile) / count };
      const length = between(random, 130, 230);
      drawTurned(sheet, random, at, 0, length * 1.3, (own, dice) => {
        const color = { ...tone, lightness: tone.lightness + between(dice, -3, 3) };
        paintFieldLeaf(own, dice, ORIGIN, dice() * 7, length, color, TOP_LEFT, storey > 0);
      });
    }
  });
  const under: Painting = { canvas: soften(sheet, 1.5), tile };
  sheet.context.drawImage(under.canvas, 0, 0, WIDTH, tile);
  LOW_HEADS.forEach(({ center, radius }, index) => {
    drawTurned(sheet, random, center, 0, radius * 1.5, (own, dice) => {
      for (const angle of fan(dice, 6, 0.5)) {
        const foot = away(ORIGIN, angle, radius * 0.35);
        paintFieldLeaf(own, dice, foot, angle, radius * 0.95, LEAVES[2] ?? HIGH_LEAF);
      }
      paintHead(own, dice, radius, headIn(LOOKS[index % 2] ?? BLOOM, -3, -7));
    });
  });
  lightOver(sheet, sunOf({ ...SUN, strength: 0.07 }));
  return { canvas: softGround(sheet, 1, toneColor(DEEP, 0)), tile };
}

/** The middle layer: the great heads, each on a crown of leaves. */
function paintBlossoms(random: Random): Painting {
  const sheet = createSheet(2048, 4096, FORM_TILE);
  GREAT_HEADS.forEach(({ center, radius }, index) => {
    drawTurned(sheet, random, center, 0, radius * 1.4, (own, dice) => {
      for (const angle of fan(dice, 7, 0.6)) {
        const tone = { ...HIGH_LEAF, hue: between(dice, 98, 122) };
        paintFieldLeaf(own, dice, away(ORIGIN, angle, radius * 0.5), angle, radius * 0.72, tone);
      }
      paintHead(own, dice, radius, LOOKS[index % 3] ?? pick(dice, LOOKS, BLOOM));
    });
  });
  castShade(sheet, shade(1), { x: 30, y: 42 }, 0.58, 4);
  lightOver(sheet, sunOf({ ...SUN, seed: SUN.seed + 1 }));
  return { canvas: sheet.canvas, tile: sheet.tile };
}

/** Three bumblebees on the great heads, and a small brown butterfly over the leaves. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(9321);
  return {
    ...{ speed: BLOSSOM_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.12 },
    fliers: [
      ...stopFliers(random, "bumblebee", BUMBLEBEE_PLAN, [
        flowerRoute(random, seatsOf(random, GREAT_HEADS[4]), { x: 232, y: 1980 }, 300, FORM_TILE),
        flowerRoute(random, seatsOf(random, GREAT_HEADS[1]), { x: 1424, y: 760 }, 300, FORM_TILE),
        flowerRoute(random, seatsOf(random, GREAT_HEADS[5]), { x: 1392, y: 2370 }, 300, FORM_TILE),
      ]),
      ...butterflies(random, "speckled-wood", [
        { center: { x: 330, y: 2560 }, reach: 180, pair: false },
      ]),
    ],
  };
}

/** Five places on the disc of a great head: a bumblebee walks and hops from floret to floret. */
function seatsOf(random: Random, head: Spot | undefined): Spot[] {
  if (head === undefined) return [];
  return fan(random, 5, 0.4).map((angle) => ({
    center: away(head.center, angle, head.radius * 0.33),
    radius: 24,
  }));
}

/** Full, warm light over the flowers. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fff4dc", strength: 2.15, from: [-0.6, 0.8, 1] }],
  around: { color: "#f2ecd8", strength: 0.9 },
};

/** The form "blossoms": low over the great open flowers. */
export const BLOSSOMS_ART: SceneArt = {
  ground: { paint: paintDeep, speed: DEEP_SPEED },
  plants: { paint: paintBlossoms, speed: BLOSSOM_SPEED },
  workers: null,
  fliers: fliersOf,
  near: (random) =>
    paintNearLeaves(random, {
      groups: 3,
      tones: [{ hue: 112, saturation: 28, lightness: 10 }],
      lengths: [170, 250],
    }),
  blur: (random) =>
    paintFieldAir(random, {
      shafts: { count: 5, hue: 42, saturation: 60, lightness: 72, strength: 0.024 },
      clouds: {
        count: 5,
        color: { hue: 40, saturation: 40, lightness: 64 },
        strength: 0.035,
        edge: 300,
      },
      leaves: { count: 3, color: hsl(120, 40, 4, 0.5) },
    }),
  haze: new Color(0.03, 0.03, 0.012),
  lights: LIGHTS,
  dust: 0.2,
};
