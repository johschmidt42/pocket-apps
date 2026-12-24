import { Color } from "three";
import {
  AUTUMN_FORM_SPEED,
  autumnShade,
  driftOf,
  layLeaves,
  leafStamps,
  paintAutumnAir,
  paintAutumnLeaf,
  settle,
  sideness,
} from "./autumn-form-kit.ts";
import { waveAt, type Wave } from "./forest-form-shapes.ts";
import { floorSheet, FORM_TILE, paintStrokes, scatter, thingsSheet } from "./forest-kit.ts";
import { type Context, type Random } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
  glow,
  soften,
  softGround,
  traceBlade,
  traceOval,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blade,
  hsl,
  tileDistance,
  toneColor,
  wrapShifts,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import { paintAutumnPuddle } from "./autumn-puddle.ts";
import type { SceneArt, SceneWater } from "./scene-art.ts";
import { paintStraw } from "./sunflower-form-kit.ts";
import { leanAt, pressedAt } from "./sunflower-form-shapes.ts";
import { cloudPattern, streakPattern } from "./water-patterns.ts";

/**
 * The painter of the form "meadow" of the autumn garden: a mown meadow in the storm. The short grass lies in stripes, one
 * pale and one dark, as the mower went up and down. The wind runs over it in waves, the shade of torn clouds races over it,
 * and wet leaves fly past. Molehills and rows of old hay lie on it. It is the open and gray green form of the chapter.
 */

const GRASS: Tone[] = [
  { hue: 112, saturation: 18, lightness: 12 },
  { hue: 102, saturation: 19, lightness: 17 },
  { hue: 92, saturation: 20, lightness: 22 },
  { hue: 82, saturation: 21, lightness: 28 },
  { hue: 74, saturation: 20, lightness: 34 },
];
const FLOOR: Tone = { hue: 94, saturation: 19, lightness: 20 };
const HAY: Tone[] = [
  { hue: 48, saturation: 20, lightness: 25 },
  { hue: 50, saturation: 22, lightness: 32 },
  { hue: 54, saturation: 20, lightness: 39 },
];
/** No red leaves: on this green, they show too strongly. */
const LEAVES: Tone[] = [
  { hue: 24, saturation: 40, lightness: 25 },
  { hue: 30, saturation: 40, lightness: 28 },
  { hue: 34, saturation: 32, lightness: 23 },
  { hue: 52, saturation: 28, lightness: 27 },
];
const EARTH: Tone = { hue: 24, saturation: 24, lightness: 16 };
const WATER: Tone = { hue: 90, saturation: 6, lightness: 27 };

/** The width of one stripe of the mower. */
const STRIPE = WIDTH / 6;
const BEND: Wave[] = [{ turns: 1, reach: 46, phase: 0.6 }];
/** 1 in the middle of a pale stripe, -1 in the middle of a dark one. */
const stripeAt = (x: number, y: number) => {
  const wave = Math.sin((Math.PI * (x - waveAt(y, FORM_TILE, BEND))) / STRIPE);
  return Math.sign(wave) * Math.min(Math.abs(wave) * 3.4, 1);
};

const HILLS: Spot[] = [
  { center: { x: 350, y: 380 }, radius: 74 },
  { center: { x: 470, y: 560 }, radius: 56 },
  { center: { x: 1290, y: 960 }, radius: 80 },
  { center: { x: 1390, y: 1190 }, radius: 60 },
  { center: { x: 210, y: 1560 }, radius: 66 },
  { center: { x: 1120, y: 2060 }, radius: 54 },
  { center: { x: 1330, y: 2230 }, radius: 78 },
  { center: { x: 300, y: 2690 }, radius: 82 },
];
const PUDDLES: Spot[] = [
  { center: { x: 1080, y: 420 }, radius: 105 },
  { center: { x: 560, y: 1220 }, radius: 130 },
  { center: { x: 820, y: 2480 }, radius: 100 },
];
const fromHills = (x: number, y: number) =>
  Math.min(
    ...[...HILLS, ...PUDDLES].map(
      ({ center, radius }) => tileDistance({ x, y }, center, FORM_TILE) - radius,
    ),
  );

/** The far layer: the grass in the stripes of the mower and in the waves of the wind. */
function paintFloor(random: Random): Painting {
  const sheet = floorSheet(
    random,
    FLOOR,
    [{ tones: GRASS.slice(0, 4), count: 50, sizes: [90, 240], alpha: 0.3 }],
    ({ context, tile }) => {
      const step = 12.5;
      for (let y = 0; y < tile; y += step) {
        for (let x = 0; x < WIDTH; x += step) {
          const light = 0.62 * stripeAt(x, y) + 0.95 * (pressedAt({ x, y }, tile) - 0.4);
          context.fillStyle =
            light > 0 ? hsl(74, 24, 38, light * 0.34) : hsl(120, 30, 4, -light * 0.42);
          context.fillRect(x, y, step + 0.5, step + 0.5);
        }
      }
    },
  );
  const { tile } = sheet;
  paintStrokes(sheet, GRASS, 0.72, 17000, () => {
    const center = { x: random() * WIDTH, y: random() * tile };
    const press = pressedAt(center, tile);
    return {
      center,
      ...{ length: between(random, 13, 24) + 16 * press, width: between(random, 2, 3.8) },
      angle: leanAt(center, tile) + between(random, -0.35, 0.35),
      light:
        0.42 +
        0.13 * stripeAt(center.x, center.y) +
        0.42 * (press - 0.35) +
        between(random, -0.28, 0.3),
    };
  });
  for (const { center, radius } of PUDDLES) {
    drawTurned(sheet, random, center, 0, radius * 1.7, (context, own) => {
      paintAutumnPuddle(context, own, radius, WATER);
    });
  }
  return { canvas: softGround(sheet, 0.5, toneColor(FLOOR, 0)), tile };
}

/** Paints a molehill around (0, 0): a round heap of fresh crumbs, light at its top left. */
function paintMolehill(context: Context, random: Random, radius: number): void {
  fill(
    context,
    glow(context, { x: radius * 0.24, y: radius * 0.32 }, 0, radius * 1.35, [
      autumnShade(0.6),
      autumnShade(0.5),
      autumnShade(0),
    ]),
    () => {
      traceOval(context, { x: radius * 0.24, y: radius * 0.32 }, radius * 1.35, radius * 1.3, 0, 0);
    },
  );
  const crumbs = Math.round(radius * 5);
  for (let crumb = 0; crumb < crumbs; crumb++) {
    // From the foot to the top: the crumbs of the top lie over the others.
    const out = 1.12 * (1 - crumb / crumbs) ** 0.62;
    const angle = random() * FULL;
    const at = away(
      { x: -radius * 0.05 * (1 - out), y: -radius * 0.07 * (1 - out) },
      angle,
      radius * out,
    );
    const lit = -(Math.cos(angle) * 0.6 + Math.sin(angle) * 0.8) * Math.min(out * 1.3, 1);
    const size = between(random, 3.4, 9.5);
    fill(context, toneColor(EARTH, lit * 9 + between(random, -5, 4)), () => {
      traceOval(context, at, size, size * 0.76, random() * 3, 0);
    });
    fill(context, toneColor(EARTH, lit * 9 + 9, 0.5), () => {
      traceOval(
        context,
        { x: at.x - size * 0.25, y: at.y - size * 0.3 },
        size * 0.42,
        size * 0.3,
        0.4,
        0,
      );
    });
  }
}

/** The middle layer: rows of old hay, molehills and wet leaves that stick to the grass. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { tile } = sheet;
  // The mower left the hay at the edges of the stripes, in torn rows.
  const hay = driftOf(random, tile, 30000, ({ x, y }) => {
    const near = Math.abs(Math.sin((Math.PI * (x - waveAt(y, tile, BEND))) / STRIPE));
    const torn =
      Math.sin(y * 0.0137 + Math.floor(x / STRIPE) * 2.1) + 0.6 * Math.sin(y * 0.041 + x * 0.003);
    return near < 0.17 && torn > 0.35 ? 0.9 : near < 0.4 && torn > 0.2 ? 0.05 : 0.002;
  });
  paintStraw(sheet, random, hay, [22, 58], HAY, () => Math.PI / 2 + between(random, -0.75, 0.75));
  for (const { center, radius } of HILLS) {
    drawTurned(sheet, random, center, 0, radius * 1.7, (context, own) => {
      paintMolehill(context, own, radius);
    });
  }
  const leaves = leafStamps(
    sheet,
    random,
    { kinds: ["maple", "oak", "heart", "long"], tones: LEAVES, sizes: [24, 42] },
    30,
  );
  layLeaves(
    sheet,
    random,
    leaves,
    driftOf(random, tile, 190, ({ x, y }) =>
      fromHills(x, y) < 24 ? 0.05 : 0.22 + 0.5 * sideness(x, 500),
    ),
  );
  scatter(sheet, random, {
    ...{ count: 30, apart: 130, reach: 60, turned: false },
    where: (own) => ({ x: own() * WIDTH, y: own() * tile }),
    free: ({ x, y }) => fromHills(x, y) > 40,
    paint: (context, own) => {
      paintSeedStalk(context, own);
    },
  });
  settle(sheet, null, { by: 8, alpha: 0.5 });
  return { canvas: sheet.canvas, tile };
}

/** Some stalks that the mower missed: they bend far down with the wind, with a dry ear at the tip. */
function paintSeedStalk(context: Context, random: Random): void {
  const count = 3 + Math.floor(random() * 4);
  for (let stalk = 0; stalk < count; stalk++) {
    const angle = Math.PI / 2 + between(random, -0.45, 0.45);
    const long = between(random, 34, 56);
    const shape = blade(
      { x: between(random, -7, 7), y: 0 },
      angle,
      long,
      4,
      2.4,
      between(random, -8, 8),
    );
    fill(context, toneColor(GRASS[3] ?? FLOOR, between(random, -5, 6)), () => {
      traceBlade(context, shape, 0);
    });
    fill(context, toneColor(HAY[1] ?? FLOOR, between(random, -4, 3)), () => {
      traceOval(context, away(shape.tip, angle, 4), 10, 3.2, angle, 0);
    });
  }
}

/** The near layer: long grass at both edges of the meadow, bent by the wind, dark and out of focus. */
function paintNear(random: Random): Painting {
  const sheet = createSheet(512, 1024, FORM_TILE);
  const { context, tile } = sheet;
  for (let group = 0; group < 14; group++) {
    const right = group % 2 === 1;
    const y = ((group + random()) * tile) / 14;
    for (let one = 0; one < 9; one++) {
      const angle = Math.PI / 2 + (right ? 1 : -1) * between(random, -0.25, 0.65);
      const shape = blade(
        { x: right ? WIDTH + 24 : -24, y: y + between(random, -30, 30) },
        angle,
        between(random, 160, 320),
        15,
        10,
        between(random, -26, 26),
      );
      fill(context, hsl(between(random, 60, 104), 22, between(random, 8, 13)), () => {
        for (const shift of wrapShifts(y, 380, tile)) traceBlade(context, shape, shift);
      });
    }
  }
  return { canvas: soften(sheet, 1.5), tile };
}

/** A leaf in the wind, in a square from -0.5 to 0.5. */
function paintFlyingLeaf(kind: "maple" | "oak" | "long", tone: Tone) {
  return (context: Context, random: Random) => {
    context.scale(0.01, 0.01);
    paintAutumnLeaf(context, random, kind, 40, tone);
  };
}

/** The storm: waves in the grass, the shade of clouds, streaks of rain dust, and leaves that fly past. */
const STORM: SceneWater = {
  plants: { x: 3, y: 3, length: 480, seconds: 1.7 },
  films: [
    {
      ...{ pattern: cloudPattern, join: "both", size: { x: 1900, y: 1300 }, flow: 1 },
      drifts: [
        { x: 60, y: -170 },
        { x: 20, y: -120 },
      ],
      ...{ color: "#070b06", strength: 0.5, from: 0.12, to: 0.5, mode: "cover", over: "plants" },
    },
    {
      ...{ pattern: streakPattern, join: "one", size: { x: 1200, y: 1500 }, flow: 1 },
      drifts: [
        { x: 16, y: -560 },
        { x: 0, y: 0 },
      ],
      ...{ color: "#98a08c", strength: 0.07, from: 0.1, to: 1, mode: "cover", over: "near" },
    },
  ],
  drifters: {
    paints: [
      paintFlyingLeaf("maple", { hue: 20, saturation: 46, lightness: 25 }),
      paintFlyingLeaf("long", { hue: 32, saturation: 40, lightness: 27 }),
      paintFlyingLeaf("oak", { hue: 26, saturation: 36, lightness: 22 }),
    ],
    ...{ count: 20, sizes: [44, 78], down: 300, side: 46, swing: 40, turns: 0.4 },
  },
};

/** The gray light of a storm in autumn. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#eef0ea", strength: 1.75, from: [-0.6, 0.8, 1] }],
  around: { color: "#dfe6e0", strength: 1.1 },
};

/** The form "meadow": the mown meadow in the storm. */
export const MEADOW_ART: SceneArt = {
  ground: { paint: paintFloor, speed: AUTUMN_FORM_SPEED },
  plants: { paint: paintThings, speed: AUTUMN_FORM_SPEED },
  workers: null,
  // No insect flies in this wind.
  fliers: null,
  near: paintNear,
  blur: (random) =>
    paintAutumnAir(random, {
      shafts: null,
      clouds: {
        count: 9,
        color: { hue: 100, saturation: 8, lightness: 60 },
        strength: 0.05,
        edge: WIDTH / 2,
      },
      leaves: {
        kinds: ["maple", "oak"],
        count: 5,
        color: hsl(30, 30, 6, 0.5),
        small: hsl(24, 40, 15, 0.45),
      },
    }),
  haze: new Color(0.024, 0.03, 0.026),
  lights: LIGHTS,
  dust: 0.16,
  water: STORM,
};
