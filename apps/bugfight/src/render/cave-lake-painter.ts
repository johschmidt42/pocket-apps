import { Color } from "three";
import { smoothBetween, wallDepth, wallInset, type Walls } from "./cave-form-shapes.ts";
import {
  CAVE_FORM_SPEED,
  darkShapes,
  groundNoise,
  groundThings,
  layPools,
  ORIGIN,
  paintBoulder,
  paintDripstone,
  paintNearRock,
  reliefOver,
  reliefSheet,
  shade,
  type Dripstone,
  type Random,
} from "./cave-form-kit.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FORM_TILE, scatter, thingsSheet, type Context } from "./forest-kit.ts";
import { paintAir } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  FULL,
  glow,
  softGround,
  stroke,
  traceBlob,
  traceOval,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import {
  between,
  blob,
  hsl,
  tileDistance,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintGravel } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { cloudPattern, netPattern } from "./water-patterns.ts";
import { loneWalkers, SHRIMP_LOOK, workersOn } from "./workers.ts";

/**
 * The painter of the form "lake" of the cave: black still water under the rock. It lies between two pale banks of old
 * stone. Near the banks, the ground shows through the water, green and faint, then it goes down into the black. Blind white
 * fish glide under the surface, small shrimps dart over the ground, thin skins of lime float on the water, and a faint light
 * lies on it as on a mirror.
 */

const TILE = FORM_TILE;
/** The banks: they come in and go back in wide bays. */
const BANKS: Walls = {
  inset: 235,
  left: [
    { turns: 2, reach: 92, phase: 0.9 },
    { turns: 5, reach: 36, phase: 2.6 },
    { turns: 11, reach: 9, phase: 0.4 },
  ],
  right: [
    { turns: 2, reach: 92, phase: 3.4 },
    { turns: 4, reach: 40, phase: 5.5 },
    { turns: 13, reach: 8, phase: 2 },
  ],
};

/** The ground under the water, from the black deep to the pale stone near the bank. */
const BED: Tone[] = [
  { hue: 192, saturation: 40, lightness: 3 },
  { hue: 186, saturation: 36, lightness: 8 },
  { hue: 176, saturation: 28, lightness: 17 },
  { hue: 164, saturation: 22, lightness: 30 },
];
const BANK: Tone[] = [
  { hue: 190, saturation: 14, lightness: 9 },
  { hue: 110, saturation: 5, lightness: 25 },
  { hue: 66, saturation: 8, lightness: 39 },
  { hue: 60, saturation: 11, lightness: 54 },
];
const STONE: Tone = { hue: 90, saturation: 6, lightness: 33 };
const PEBBLES: Tone[] = [
  { hue: 80, saturation: 7, lightness: 36 },
  { hue: 160, saturation: 6, lightness: 28 },
  { hue: 50, saturation: 10, lightness: 42 },
];
const DRIPSTONE: Dripstone = {
  tone: { hue: 70, saturation: 9, lightness: 33 },
  water: { hue: 160, saturation: 14, lightness: 13 },
};
const LIME: Tone = { hue: 150, saturation: 8, lightness: 50 };

/** The far layer: the ground of the lake. It is clear near the banks and black in the middle. */
function paintBed(random: Random): Painting {
  const depth = wallDepth(BANKS, TILE);
  const { wide, rough, fine } = groundNoise(random);
  const sheet = reliefSheet({
    height: (x, y) =>
      90 * rough(x, y) +
      60 * wide(x, y) +
      5 * fine(x, y) +
      90 * smoothBetween(-300, 0, depth(x, y)),
    ramps: [BED],
    flat: 0.34,
    steep: 0.8,
    light: (x, y) => {
      const far = -depth(x, y) + 90 * (rough(x, y) - 0.5);
      return 0.42 * smoothBetween(190, 0, far) - 0.3 * smoothBetween(60, 330, far);
    },
  });
  // The mirror: long soft streaks of a pale light on the still water.
  layPools(
    sheet,
    [
      {
        at: { x: 690, y: 520 },
        radius: 420,
        tone: { hue: 174, saturation: 18, lightness: 66 },
        strength: 0.15,
        squash: 0.3,
        angle: 1.2,
      },
      {
        at: { x: 930, y: 1480 },
        radius: 480,
        tone: { hue: 174, saturation: 18, lightness: 66 },
        strength: 0.13,
        squash: 0.26,
        angle: 1.35,
      },
      {
        at: { x: 720, y: 2520 },
        radius: 460,
        tone: { hue: 174, saturation: 18, lightness: 66 },
        strength: 0.15,
        squash: 0.28,
        angle: 1.25,
      },
    ],
    "source-over",
  );
  return { canvas: softGround(sheet, 1, hsl(190, 38, 5)), tile: TILE };
}

/** Paints a thin skin of lime that floats around (0, 0): a pale broken plate, with smaller pieces beside it. */
function paintLimeSkin(context: Context, random: Random, size: number): void {
  for (let piece = 0; piece < 5; piece++) {
    const at =
      piece === 0
        ? ORIGIN
        : { x: between(random, -1.3, 1.3) * size, y: between(random, -1.1, 1.1) * size };
    const far = piece === 0 ? size : size * between(random, 0.14, 0.4);
    const shape = blob(random, at, far, 0.26, 8, between(random, 0.6, 0.95), random() * FULL);
    fill(context, shade(0.34), () => {
      traceBlob(
        context,
        shape.map(({ x, y }) => ({ x: x + 3, y: y + 4.5 })),
        0,
      );
    });
    fill(
      context,
      glow(context, { x: at.x - far * 0.4, y: at.y - far * 0.5 }, 0, far * 1.8, [
        toneColor(LIME, 4, 0.66),
        toneColor(LIME, -8, 0.58),
        toneColor(LIME, -20, 0.52),
      ]),
      () => {
        traceBlob(context, shape, 0);
      },
    );
    context.save();
    context.beginPath();
    traceBlob(context, shape, 0);
    context.clip();
    stroke(context, toneColor(LIME, -30, 0.3), 1, () => {
      for (let crack = 0; crack < 4; crack++) {
        context.moveTo(at.x + between(random, -1, 1) * far, at.y - far);
        context.lineTo(at.x + between(random, -0.4, 0.4) * far, at.y);
        context.lineTo(at.x + between(random, -1, 1) * far, at.y + far);
      }
    });
    context.restore();
  }
}

/** The middle layer: the pale banks with their wet edge, stones, dripstones that stand in the water, and skins of lime. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { context } = sheet;
  const depth = wallDepth(BANKS, TILE);
  const { wide, rough, fine } = groundNoise(random);
  const shore = (x: number, y: number) => depth(x, y) + 34 * (rough(x, y) - 0.5);
  reliefOver(sheet, {
    height: (x, y) =>
      // Low steps, as the lake was higher once.
      70 * smoothBetween(0, 26, shore(x, y)) +
      24 * smoothBetween(70, 116, shore(x, y) + 130 * (wide(x, y) - 0.4)) +
      24 * smoothBetween(140, 180, shore(x, y) + 170 * (wide(x + 300, y) - 0.4)) +
      50 * rough(x, y) +
      6 * fine(x, y),
    ramps: [BANK],
    flat: 0.47,
    steep: 1.2,
    light: (x, y) => {
      const into = shore(x, y);
      // Wet and dark at the water, then pale, then dark to the edge of the field.
      return -0.3 * smoothBetween(34, 0, into) - 0.4 * smoothBetween(120, 310, into);
    },
    cover: (x, y) => smoothBetween(-3, 4, shore(x, y)),
  });
  paintGravel(sheet, random, {
    count: 1500,
    sizes: [2, 8],
    tones: PEBBLES,
    where: (own) => {
      const y = own() * TILE;
      const right = own() < 0.5;
      const far = wallInset(BANKS, y, TILE, right) - 14 - 210 * own() ** 1.5;
      return { x: right ? WIDTH - far : far, y };
    },
    shade: shade(0.34),
  });
  scatter(sheet, random, {
    count: 44,
    apart: 60,
    where: (own) => {
      const y = own() * TILE;
      const right = own() < 0.5;
      const far = wallInset(BANKS, y, TILE, right) - 150 * own() + 10;
      return { x: right ? WIDTH - far : far, y };
    },
    reach: 70,
    turned: false,
    paint: (inner, own) => {
      paintBoulder(inner, own, between(own, 10, 40), STONE, 0.5);
    },
  });
  const stones: { at: Point; size: number }[] = [];
  for (let tries = 0; tries < 300 && stones.length < 34; tries++) {
    const y = random() * TILE;
    const right = random() < 0.5;
    const far = wallInset(BANKS, y, TILE, right) + between(random, -150, 190);
    const at = { x: right ? WIDTH - far : far, y };
    const size = between(random, 16, 62);
    if (stones.some((one) => tileDistance(one.at, at, TILE) < (one.size + size) * 1.05)) continue;
    stones.push({ at, size });
  }
  for (const { at, size } of stones) {
    drawTurned(sheet, random, at, 0, size * 1.9, (inner, own) => {
      // The still water around its foot: a thin pale ring, where the water climbs the stone.
      stroke(inner, hsl(168, 14, 72, 0.16), 2, () => {
        traceOval(inner, ORIGIN, size * 1.16, size * 1.14, 0, 0);
      });
      paintDripstone(inner, own, size, DRIPSTONE);
    });
  }
  scatter(sheet, random, {
    count: 22,
    apart: 150,
    where: (own) => ({ x: between(own, 390, WIDTH - 390), y: own() * TILE }),
    free: (at) => stones.every((one) => tileDistance(one.at, at, TILE) > one.size + 80),
    reach: 90,
    turned: false,
    paint: (inner, own) => {
      paintLimeSkin(inner, own, between(own, 18, 46));
    },
  });
  context.globalCompositeOperation = "source-over";
  return groundThings(sheet, 11, 0.6);
}

/** The near layer: black rock that hangs low over the banks. */
function paintNear(random: Random): Painting {
  return paintNearRock(random, {
    tile: 3600,
    tone: { hue: 192, saturation: 14, lightness: 10 },
    inset: 40,
    bend: 32,
    lumps: [26, 56],
    light: 0.3,
  });
}

/**
 * A blind fish of the cave from above, in a picture from -0.5 to 0.5, its head at the right: pale, with thin side fins and
 * no eyes.
 */
export function paintBlindFish(context: Context): void {
  const tone: Tone = { hue: 40, saturation: 10, lightness: 66 };
  fill(context, toneColor(tone, -16, 0.5), () => {
    for (const side of [-1, 1]) {
      context.moveTo(0.18, side * 0.05);
      context.quadraticCurveTo(0.06, side * 0.2, -0.06, side * 0.17);
      context.quadraticCurveTo(0.02, side * 0.1, 0.06, side * 0.05);
    }
    context.moveTo(-0.3, 0);
    context.quadraticCurveTo(-0.42, 0.09, -0.49, 0.08);
    context.quadraticCurveTo(-0.43, 0, -0.49, -0.08);
    context.quadraticCurveTo(-0.42, -0.09, -0.3, 0);
  });
  fill(
    context,
    glow(context, { x: 0.1, y: -0.03 }, 0, 0.5, [
      toneColor(tone, 6),
      toneColor(tone, -4),
      toneColor(tone, -26),
    ]),
    () => {
      context.moveTo(0.44, 0);
      context.bezierCurveTo(0.4, 0.09, 0.2, 0.105, 0.05, 0.08);
      context.bezierCurveTo(-0.1, 0.055, -0.25, 0.022, -0.36, 0.008);
      context.lineTo(-0.36, -0.008);
      context.bezierCurveTo(-0.25, -0.022, -0.1, -0.055, 0.05, -0.08);
      context.bezierCurveTo(0.2, -0.105, 0.4, -0.09, 0.44, 0);
    },
  );
  // The line of its back, and the places where its eyes were.
  stroke(context, toneColor(tone, -20, 0.6), 0.012, () => {
    context.moveTo(0.26, 0);
    context.lineTo(-0.3, 0);
  });
  fill(context, toneColor(tone, -14, 0.7), () => {
    for (const side of [-1, 1]) traceOval(context, { x: 0.33, y: side * 0.052 }, 0.02, 0.012, 0, 0);
  });
}

/** Cool light that comes from the pale banks and from the water. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#eaf6f2", strength: 1.9, from: [-0.6, 0.8, 1] },
    { color: "#a2d2c6", strength: 0.35, from: [0.2, -1, -0.3] },
  ],
  around: { color: "#d2e6e2", strength: 0.84 },
};

/** The form "lake": black water between pale banks. */
export const LAKE_ART: SceneArt = {
  ground: { paint: paintBed, speed: CAVE_FORM_SPEED },
  plants: { paint: paintThings, speed: CAVE_FORM_SPEED },
  workers: () => {
    const random = cosmeticRandom(8801);
    const ground = { tile: TILE, count: 30, left: 420, right: WIDTH - 420, keepFree: [] };
    return workersOn(TILE, loneWalkers(random, ground, SHRIMP_LOOK), 8802);
  },
  fliers: null,
  near: paintNear,
  blur: (random) =>
    paintAir(random, {
      shafts: null,
      // No mist: over a ground this dark, its soft edge shows as rings.
      clouds: {
        count: 0,
        color: { hue: 172, saturation: 14, lightness: 66 },
        strength: 0.055,
        edge: 520,
      },
      more: darkShapes(8, { hue: 196, saturation: 30, lightness: 4 }, 0.55),
    }),
  haze: new Color(0.007, 0.017, 0.019),
  lights: LIGHTS,
  dust: 0.06,
  water: {
    ground: { x: 2.4, y: 1.4, length: 300, seconds: 7 },
    films: [
      {
        ...{ pattern: cloudPattern, join: "both", size: { x: 1500, y: 760 }, flow: 1 },
        drifts: [
          { x: 16, y: 5 },
          { x: -9, y: 7 },
        ],
        ...{ color: "#6f9a90", strength: 0.16, from: 0.24, to: 0.7, mode: "light", over: "ground" },
      },
      {
        ...{ pattern: netPattern, join: "least", size: { x: 900, y: 760 }, flow: 1 },
        drifts: [
          { x: 7, y: 4 },
          { x: -6, y: 5 },
        ],
        ...{
          color: "#9cc6b8",
          strength: 0.07,
          from: 0.12,
          to: 0.55,
          mode: "light",
          over: "ground",
        },
      },
    ],
    marks: { kind: "rain", count: 7, seconds: 3.4, size: 62, color: "#9ec4b8", strength: 0.3 },
    fish: {
      ...{ paint: paintBlindFish, length: 74, slim: 0.46, schools: 4, each: 3 },
      ...{ speed: 34, opacity: 0.62 },
    },
  },
};
