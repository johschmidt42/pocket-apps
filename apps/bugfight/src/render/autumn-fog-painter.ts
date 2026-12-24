import { Color } from "three";
import {
  AUTUMN_FORM_SPEED,
  autumnShade,
  driftOf,
  layLeaves,
  leafStamps,
  paintAutumnAir,
  paintAutumnTwigs,
  paintAutumnWeb,
  settle,
  sideness,
} from "./autumn-form-kit.ts";
import { paintCabbage, paintFeather, paintStake } from "./autumn-garden-things.ts";
import { waveAt, type Wave } from "./forest-form-shapes.ts";
import { floorSheet, FORM_TILE, paintStrokes, scatter, thingsSheet } from "./forest-kit.ts";
import { type Random } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import { drawTurned, FULL, softGround, WIDTH, type Painting } from "./paint-canvas.ts";
import {
  between,
  hsl,
  tileDistance,
  toneColor,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import type { SceneArt, SceneWater } from "./scene-art.ts";
import { paintStraw } from "./sunflower-form-kit.ts";
import { cloudPattern } from "./water-patterns.ts";

/**
 * The painter of the form "fog" of the autumn garden: the arena of the crow, the second mini boss of chapter 9. A bare bed
 * in the gray morning: raked earth in long low ridges, the last heads of cabbage at the sides, stakes, and the webs of the
 * spiders with dew. Thin banks of fog drift over it. It is the gray form of the chapter. The crow is black: the earth is a
 * middle gray brown, and the middle is empty.
 */

/** The flight stops here: the bed has no large thing in the middle at any place. */
const ARENA = FORM_TILE / 2;

const EARTH: Tone[] = [
  { hue: 28, saturation: 10, lightness: 17 },
  { hue: 32, saturation: 10, lightness: 22 },
  { hue: 36, saturation: 9, lightness: 27 },
  { hue: 44, saturation: 8, lightness: 33 },
];
const FLOOR: Tone = { hue: 34, saturation: 10, lightness: 24 };
const CABBAGE: Tone = { hue: 118, saturation: 8, lightness: 24 };
const DRY: Tone[] = [
  { hue: 40, saturation: 14, lightness: 29 },
  { hue: 42, saturation: 14, lightness: 36 },
];
const LEAVES: Tone[] = [
  { hue: 26, saturation: 22, lightness: 25 },
  { hue: 34, saturation: 18, lightness: 28 },
  { hue: 20, saturation: 24, lightness: 22 },
];
const RIDGES: Wave[] = [
  { turns: 1, reach: 26, phase: 0.2 },
  { turns: 3, reach: 8, phase: 1.4 },
];
const RIDGE = 118;

const HEADS: Spot[] = [
  { center: { x: 150, y: 240 }, radius: 128 },
  { center: { x: 175, y: 560 }, radius: 112 },
  { center: { x: 1440, y: 420 }, radius: 134 },
  { center: { x: 1465, y: 960 }, radius: 118 },
  { center: { x: 120, y: 1160 }, radius: 136 },
  { center: { x: 1450, y: 1690 }, radius: 126 },
  { center: { x: 150, y: 1880 }, radius: 118 },
  { center: { x: 165, y: 2200 }, radius: 132 },
  { center: { x: 1430, y: 2330 }, radius: 122 },
  { center: { x: 1470, y: 2650 }, radius: 136 },
  { center: { x: 140, y: 2820 }, radius: 124 },
];
/** The stakes, and the webs between them and the heads. */
const STAKES: Point[] = [
  { x: 330, y: 830 },
  { x: 90, y: 760 },
  { x: 1290, y: 700 },
  { x: 1530, y: 720 },
  { x: 1310, y: 1340 },
  { x: 1540, y: 1310 },
  { x: 300, y: 1540 },
  { x: 60, y: 1500 },
  { x: 1280, y: 2010 },
  { x: 1520, y: 2030 },
  { x: 320, y: 2510 },
  { x: 80, y: 2530 },
  { x: 1300, y: 3000 },
  { x: 1530, y: 2980 },
];
const WEBS: Spot[] = [
  { center: { x: 210, y: 795 }, radius: 128 },
  { center: { x: 1410, y: 708 }, radius: 132 },
  { center: { x: 1425, y: 1325 }, radius: 122 },
  { center: { x: 180, y: 1520 }, radius: 130 },
  { center: { x: 1400, y: 2020 }, radius: 128 },
  { center: { x: 200, y: 2520 }, radius: 126 },
  { center: { x: 1415, y: 2990 }, radius: 122 },
  { center: { x: 290, y: 330 }, radius: 84 },
  { center: { x: 1330, y: 2440 }, radius: 86 },
];
const fromHeads = (place: Point) =>
  Math.min(...HEADS.map(({ center, radius }) => tileDistance(place, center, FORM_TILE) - radius));

/** The far layer: raked earth in long soft ridges, damp, with small stones and stubble. */
function paintFloor(random: Random): Painting {
  const sheet = floorSheet(
    random,
    FLOOR,
    [{ tones: EARTH.slice(0, 3), count: 60, sizes: [90, 260], alpha: 0.4 }],
    ({ context, tile }) => {
      const step = 12.5;
      for (let y = 0; y < tile; y += step) {
        for (let x = 0; x < WIDTH; x += step) {
          // The rain broke some of the ridges: there they are low.
          const high = 0.55 + 0.45 * Math.sin(x * 0.0061 + 2 * Math.sin((FULL * 2 * y) / tile));
          const light = Math.sin((FULL * (x - waveAt(y, tile, RIDGES))) / RIDGE) * high;
          context.fillStyle = light > 0 ? hsl(44, 9, 44, light * 0.24) : autumnShade(-light * 0.32);
          context.fillRect(x, y, step + 0.5, step + 0.5);
        }
      }
    },
  );
  const { tile } = sheet;
  paintStrokes(sheet, EARTH, 0.62, 10500, () => ({
    center: { x: random() * WIDTH, y: random() * tile },
    ...{
      length: between(random, 5, 17),
      width: between(random, 4, 10),
      angle: Math.PI / 2 + between(random, -0.7, 0.7),
    },
    light: random() ** 1.15,
  }));
  return { canvas: softGround(sheet, 0.6, toneColor(FLOOR, 0)), tile };
}

/** The middle layer: heads of cabbage, stakes with webs, dry stubble, a few gray leaves and the feathers of a crow. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { tile } = sheet;
  paintStraw(
    sheet,
    random,
    driftOf(random, tile, 520, ({ x }) => 0.18 + 0.8 * sideness(x, 640)),
    [16, 54],
    DRY,
    () => random() * FULL,
  );
  const leaves = leafStamps(
    sheet,
    random,
    { kinds: ["maple", "oak", "heart", "long"], tones: LEAVES, sizes: [26, 44] },
    24,
  );
  layLeaves(
    sheet,
    random,
    leaves,
    driftOf(random, tile, 230, (place) =>
      fromHeads(place) < 0 ? 0 : 0.06 + 0.8 * sideness(place.x, 480),
    ),
  );
  for (const { center, radius } of HEADS) {
    drawTurned(sheet, random, center, 0, radius * 1.6, (context, own) => {
      paintCabbage(context, own, radius, CABBAGE);
    });
  }
  scatter(sheet, random, {
    ...{ count: 13, apart: 330, reach: 70, turned: false, free: (place) => fromHeads(place) > 60 },
    where: (own) => ({ x: between(own, 260, WIDTH - 260), y: own() * tile }),
    paint: (context, own) => {
      paintFeather(context, own, between(own, 62, 104));
    },
  });
  settle(sheet, null, { by: 8, alpha: 0.4, soft: 2.4 });
  for (const stake of STAKES) {
    drawTurned(sheet, random, stake, 0, 130, (context, own) => {
      paintStake(context, own, 19);
    });
  }
  for (const { center, radius } of WEBS) {
    drawTurned(sheet, random, center, 0, radius * 1.3, (context, own) => {
      paintAutumnWeb(context, own, radius, 0.6);
    });
  }
  return { canvas: sheet.canvas, tile };
}

/** The fog: low banks on the earth, and larger thin ones over the things. Both are weak: each enemy shows through them. */
const FOG: SceneWater = {
  films: [
    {
      ...{ pattern: cloudPattern, join: "both", size: { x: 1500, y: 640 }, flow: 0.8 },
      drifts: [
        { x: 30, y: 0 },
        { x: 14, y: 5 },
      ],
      ...{ color: "#7d827d", strength: 0.28, from: 0.12, to: 0.7, mode: "cover", over: "plants" },
    },
    {
      ...{ pattern: cloudPattern, join: "both", size: { x: 2400, y: 900 }, flow: 1.1 },
      drifts: [
        { x: 48, y: 4 },
        { x: 24, y: -6 },
      ],
      ...{ color: "#8b908a", strength: 0.2, from: 0.2, to: 0.75, mode: "cover", over: "near" },
    },
  ],
};

/** The light of a gray morning: from all sides, nearly with no sun. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#eef0ec", strength: 1.6, from: [-0.5, 0.7, 1.1] }],
  around: { color: "#e2e6e2", strength: 1.22 },
};

/** The form "fog": the bare bed in the gray morning. */
export const FOG_ART: SceneArt = {
  ground: { paint: paintFloor, speed: AUTUMN_FORM_SPEED },
  plants: { paint: paintThings, speed: AUTUMN_FORM_SPEED },
  // An arena has no small life: it would walk on while the flight stands.
  workers: null,
  fliers: null,
  near: (random) =>
    paintAutumnTwigs(random, {
      ...{ count: 7, lengths: [250, 400], bark: { hue: 34, saturation: 7, lightness: 19 } },
      shade: hsl(30, 14, 12),
      leaves: {
        kinds: ["maple"],
        sizes: [48, 70],
        each: 1,
        tones: [{ hue: 28, saturation: 14, lightness: 20 }],
      },
    }),
  blur: (random) =>
    paintAutumnAir(random, {
      shafts: null,
      clouds: {
        count: 12,
        color: { hue: 80, saturation: 4, lightness: 62 },
        strength: 0.085,
        edge: 420,
      },
      leaves: null,
    }),
  haze: new Color(0.06, 0.063, 0.06),
  lights: LIGHTS,
  dust: 0.1,
  water: FOG,
  arena: ARENA,
};
