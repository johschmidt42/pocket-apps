import { Color } from "three";
import { smoothBetween, turnedBack, wallDepth, wallInset, type Walls } from "./cave-form-shapes.ts";
import {
  CAVE_FORM_SPEED,
  groundNoise,
  groundThings,
  layPools,
  ORIGIN,
  paintBoulder,
  paintNearRock,
  reliefSheet,
  TO_LIGHT,
  type Pool,
  type Random,
} from "./cave-form-kit.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { branch, winding } from "./forest-form-shapes.ts";
import { FORM_TILE, onTile, paintWood, scatter, thingsSheet, type Context } from "./forest-kit.ts";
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
  away,
  between,
  blob,
  fan,
  hsl,
  tileDistance,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintGravel } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { loneSpiders, trailAlong, workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the form "burrows" of the cave: warm sand and clay, the only warm and dry place on the way down. Trapdoor
 * spiders live in it. From above, a burrow is a round lid of sand and silk with a thin dark gap at one side, and threads
 * lie around it as rays: who steps on one wakes the spider. Some lids stand open over a black hole.
 */

const TILE = FORM_TILE;
const WALLS: Walls = {
  inset: 130,
  left: [
    { turns: 2, reach: 50, phase: 3.9 },
    { turns: 5, reach: 22, phase: 0.5 },
  ],
  right: [
    { turns: 2, reach: 50, phase: 0.8 },
    { turns: 4, reach: 24, phase: 5 },
  ],
};

const SAND: Tone[] = [
  { hue: 20, saturation: 34, lightness: 14 },
  { hue: 26, saturation: 32, lightness: 26 },
  { hue: 30, saturation: 30, lightness: 36 },
  { hue: 34, saturation: 32, lightness: 47 },
];
const CLAY: Tone[] = [
  { hue: 14, saturation: 36, lightness: 10 },
  { hue: 17, saturation: 34, lightness: 21 },
  { hue: 22, saturation: 30, lightness: 34 },
];
const GRIT: Tone[] = [
  { hue: 24, saturation: 20, lightness: 26 },
  { hue: 32, saturation: 22, lightness: 38 },
  { hue: 16, saturation: 26, lightness: 21 },
];
const STONE: Tone = { hue: 22, saturation: 16, lightness: 28 };
const LID: Tone = { hue: 27, saturation: 28, lightness: 31 };
const THREAD: Tone = { hue: 30, saturation: 12, lightness: 64 };
const ROOT: Tone = { hue: 22, saturation: 22, lightness: 22 };
const BROWN = (alpha: number) => hsl(16, 44, 5, alpha);
const WARM: Tone = { hue: 34, saturation: 42, lightness: 66 };

const POOLS: Pool[] = [
  { at: { x: 560, y: 640 }, radius: 560, tone: WARM, strength: 0.16, squash: 0.6, angle: 0.7 },
  { at: { x: 1120, y: 1780 }, radius: 600, tone: WARM, strength: 0.17, squash: 0.6, angle: 0.75 },
  { at: { x: 600, y: 2820 }, radius: 520, tone: WARM, strength: 0.15, squash: 0.62, angle: 0.7 },
];

/** The far layer: sand in soft ripples, banks of cracked clay at the two sides. */
function paintFloor(random: Random): Painting {
  const depth = wallDepth(WALLS, TILE);
  const { wide, rough, fine } = groundNoise(random);
  const turn = FULL / TILE;
  const sheet = reliefSheet({
    height: (x, y) => {
      const bank = smoothBetween(-50, 50, depth(x, y) + 90 * (rough(x, y) - 0.5));
      // The ripples run slanted over the sand, bend around the dunes, and fade out in places.
      const wave = 38 * turn * y + x * 0.018 + 13 * wide(x, y) + 2.6 * rough(x, y);
      const sharp = Math.sin(wave) + 0.28 * Math.sin(2 * wave + 0.8);
      const strong = smoothBetween(0.36, 0.6, rough(x + 700, y));
      return (
        bank * (80 + 120 * rough(x, y)) +
        100 * wide(x, y) +
        (1 - bank) * strong * 4.4 * sharp +
        3 * fine(x, y)
      );
    },
    material: (x, y) => smoothBetween(-60, 40, depth(x, y) + 90 * (rough(x, y) - 0.5)),
    ramps: [SAND, CLAY],
    flat: 0.45,
    steep: 1.5,
    light: (x, y) => 0.26 * (wide(x + 300, y) - 0.5) - 0.22 * smoothBetween(0, 170, depth(x, y)),
  });
  paintGravel(sheet, random, {
    count: 2400,
    sizes: [1.4, 5.5],
    tones: GRIT,
    where: (own) => ({ x: own() * WIDTH, y: own() * TILE }),
    shade: BROWN(0.34),
  });
  layPools(sheet, POOLS, "source-over");
  return { canvas: softGround(sheet, 0.55, hsl(26, 30, 25)), tile: TILE };
}

/** A burrow: its place, the radius of its lid, where its hinge is, and how far it stands open (0: closed, 1: wide). */
type Burrow = { at: Point; size: number; hinge: number; open: number };

/**
 * Paints a burrow around (0, 0): the threads as rays on the sand, the ring of silk and clay at the mouth, the black hole,
 * and over it the round lid. The lid turns on its hinge: from above, an open lid is a narrow oval at the side of the hole.
 */
function paintBurrow(context: Context, random: Random, burrow: Omit<Burrow, "at">): void {
  const { size, hinge, open } = burrow;
  const rays = fan(random, 11, 0.7);
  for (const [color, width, by] of [
    [BROWN(0.3), 2, 1.8],
    [toneColor(THREAD, -14, 0.5), 1.4, 0],
    [toneColor(THREAD, 8, 0.4), 0.6, -0.5],
  ] as const) {
    stroke(context, color, width, () => {
      rays.forEach((turn, index) => {
        const from = away(ORIGIN, turn, size * 0.96);
        const to = away(
          ORIGIN,
          turn + 0.05 * Math.sin(index * 2.3),
          size * (1.9 + 0.9 * Math.sin(index * 5.1) ** 2),
        );
        context.moveTo(from.x + by, from.y + by);
        context.lineTo(to.x + by, to.y + by);
      });
    });
  }
  // Each thread ends at a small stone or a crumb.
  rays.forEach((turn, index) => {
    const end = away(
      ORIGIN,
      turn + 0.05 * Math.sin(index * 2.3),
      size * (1.9 + 0.9 * Math.sin(index * 5.1) ** 2),
    );
    const crumb = between(random, 2, 4.4);
    fill(context, BROWN(0.4), () => {
      traceOval(context, { x: end.x + 1, y: end.y + 1.6 }, crumb, crumb * 0.8, 0, 0);
    });
    fill(context, toneColor(STONE, 4), () => {
      traceOval(context, end, crumb, crumb * 0.8, 0, 0);
    });
  });
  // The mouth: a low soft wall of clay and silk, and the hole.
  const mouth = blob(random, ORIGIN, size * 1.16, 0.06, 14, 0.97, random() * FULL);
  fill(
    context,
    glow(context, { x: 2, y: 3 }, 0, size * 1.6, [BROWN(0.5), BROWN(0.42), BROWN(0)]),
    () => {
      traceOval(context, { x: 2, y: 3 }, size * 1.6, size * 1.6, 0, 0);
    },
  );
  fill(
    context,
    glow(context, { x: -size * 0.6, y: -size * 0.7 }, 0, size * 2.2, [
      toneColor(LID, 13),
      toneColor(LID, 2),
      toneColor(LID, -13),
    ]),
    () => {
      traceBlob(context, mouth, 0);
    },
  );
  fill(
    context,
    glow(context, { x: size * 0.16, y: size * 0.2 }, 0, size * 1.05, [
      hsl(16, 40, 2),
      hsl(16, 40, 3),
      hsl(18, 36, 9),
    ]),
    () => {
      traceOval(context, ORIGIN, size * 0.97, size * 0.94, 0, 0);
    },
  );
  // The lid. It goes up around its hinge: its far edge comes to the hinge.
  const flat = Math.max(Math.cos(open * Math.PI * 0.5), 0.2);
  const middle = away(ORIGIN, hinge, size * (1 - flat) * 1.02);
  // A closed lid leaves a thin dark gap at the side away from its hinge.
  const gap = open === 0 ? size * 0.05 : 0;
  context.save();
  context.translate(middle.x + Math.cos(hinge) * gap, middle.y + Math.sin(hinge) * gap);
  context.rotate(hinge);
  const light = turnedBack(TO_LIGHT, hinge);
  const lid = blob(random, ORIGIN, size * 0.96, 0.035, 18, 1);
  const trace = (grow: number, dx: number, dy: number) => () => {
    traceBlob(
      context,
      lid.map(({ x, y }) => ({ x: x * flat * grow + dx, y: y * grow + dy })),
      0,
    );
  };
  for (const by of [0.05, 0.12, 0.2]) {
    const far = size * by * (1 + 2 * open);
    fill(context, BROWN(0.2), trace(1.02, -light.x * far, -light.y * far));
  }
  fill(context, toneColor(LID, -14), trace(1, 0, 0));
  fill(
    context,
    glow(context, { x: light.x * size * 0.5 * flat, y: light.y * size * 0.5 }, 0, size * 1.6, [
      toneColor(LID, 10),
      toneColor(LID, 3),
      toneColor(LID, -8),
    ]),
    trace(0.96, light.x * size * 0.03, light.y * size * 0.03),
  );
  context.save();
  context.beginPath();
  trace(0.95, 0, 0)();
  context.clip();
  context.scale(flat, 1);
  // Rings of growth: the spider makes its lid larger each year.
  stroke(context, toneColor(LID, -12, 0.4), 1.3, () => {
    for (const part of [0.42, 0.64, 0.84]) {
      traceOval(
        context,
        { x: size * 0.94 * (1 - part), y: 0 },
        size * part,
        size * part * 0.98,
        0,
        0,
      );
    }
  });
  // Sand and bits that it glued on its lid: nobody shall see it.
  for (const [lift, count] of [
    [-13, 40],
    [9, 46],
  ] as const) {
    fill(context, toneColor(LID, lift, 0.6), () => {
      for (let grain = 0; grain < count; grain++) {
        const at = away(ORIGIN, random() * FULL, size * Math.sqrt(random()));
        const far = between(random, 0.8, 2.6);
        traceOval(context, at, far, far * 0.8, random(), 0);
      }
    });
  }
  context.restore();
  stroke(context, toneColor(THREAD, 0, 0.3), 1.4, () => {
    context.ellipse(0, 0, size * 0.95 * flat, size * 0.95, 0, Math.PI * 0.9, Math.PI * 1.5);
  });
  context.restore();
}

/** The burrows: large ones at the sides, small ones of the young spiders between them. The middle has few. */
function burrowsOf(random: Random): Burrow[] {
  const burrows: Burrow[] = [];
  const spots: [number, number][] = [
    [18, 46],
    [16, 26],
  ];
  for (const [count, most] of spots) {
    const goal = burrows.length + count;
    for (let tries = 0; tries < 500 && burrows.length < goal; tries++) {
      const y = random() * TILE;
      const right = random() < 0.5;
      const far = wallInset(WALLS, y, TILE, right) + between(random, 40, most > 30 ? 330 : 520);
      const at = { x: right ? WIDTH - far : far, y };
      const size = most * between(random, 0.62, 1);
      if (burrows.some((one) => tileDistance(one.at, at, TILE) < (one.size + size) * 2.3)) continue;
      burrows.push({
        ...{ at, size, hinge: random() * FULL },
        open: burrows.length % 5 === 2 ? between(random, 0.55, 0.85) : 0,
      });
    }
  }
  return burrows;
}

/** The middle layer: dry roots, stones in the sand, and the burrows with their lids and threads. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { context } = sheet;
  for (let index = 0; index < 8; index++) {
    const right = index % 2 === 0;
    const start = { x: right ? WIDTH + 20 : -20, y: ((index + random()) / 8) * TILE };
    const heading = (right ? Math.PI : 0) + between(random, -0.5, 0.5);
    const wood = branch(
      random,
      winding(random, start, heading, between(random, 260, 420), 6, 0.6),
      between(random, 16, 30),
      3,
      0.5,
    );
    const seed = Math.floor(random() * 1e6);
    onTile(sheet, wood.points, 50, () => {
      paintWood(context, cosmeticRandom(seed), wood, ROOT, 4);
    });
  }
  const burrows = burrowsOf(random);
  scatter(sheet, random, {
    count: 52,
    apart: 60,
    where: (own) => {
      const y = own() * TILE;
      const right = own() < 0.5;
      const far = wallInset(WALLS, y, TILE, right) + between(own, -50, 260) * own();
      return { x: right ? WIDTH - far : far, y };
    },
    free: (at) => burrows.every((one) => tileDistance(one.at, at, TILE) > one.size * 1.5 + 30),
    reach: 60,
    turned: false,
    paint: (inner, own) => {
      paintBoulder(inner, own, between(own, 9, 36), { ...STONE, lightness: between(own, 23, 33) });
    },
  });
  for (const { at, ...burrow } of burrows) {
    drawTurned(sheet, random, at, 0, burrow.size * 3, (inner, own) => {
      paintBurrow(inner, own, burrow);
    });
  }
  return groundThings(sheet, 6, 0.4);
}

/** The near layer: banks of clay with fine roots that hang out of them. */
function paintNear(random: Random): Painting {
  return paintNearRock(random, {
    tile: 3400,
    tone: { hue: 18, saturation: 26, lightness: 13 },
    inset: 46,
    bend: 34,
    lumps: [26, 56],
    light: 0.3,
    more: (sheet, own, edge) => {
      const { context, tile } = sheet;
      for (let index = 0; index < 44; index++) {
        const right = index % 2 === 1;
        const start = edge(((index + own()) / 44) * tile, right);
        const way = winding(
          own,
          start,
          (right ? Math.PI : 0) + between(own, -0.8, 0.8),
          between(own, 40, 130),
          4,
          0.6,
        );
        stroke(context, hsl(22, 22, 20, 0.8), between(own, 1.6, 4), () => {
          way.forEach(({ x, y }, step) => {
            if (step === 0) context.moveTo(x, y);
            else context.lineTo(x, y);
          });
        });
      }
    },
  });
}

/** Ants carry grains over the sand, and small spiders wait near the lids. */
function burrowWalkers(): Workers {
  const random = cosmeticRandom(8601);
  const ants = [
    { x: 640, y: 200 },
    { x: 960, y: 1750 },
  ].map((start) =>
    trailAlong(winding(random, start, Math.PI / 2, 1100, 9, 0.5), {
      ...{ gap: 16, ends: "holes", speed: 15, opacity: 0.85, carriers: 0.5, load: "grain" },
      ...{ spacing: { least: 22, most: 70 }, carried: "back", walker: "ant", gait: null },
    }),
  );
  const ground = { tile: TILE, count: 9, left: 240, right: WIDTH - 240, keepFree: [] };
  return workersOn(TILE, [...ants, ...loneSpiders(random, ground)], 8602);
}

/** Warm light, as from sand that the sun reaches through a crack. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fff2dc", strength: 2.05, from: [-0.6, 0.8, 1] }],
  around: { color: "#f2e2d0", strength: 0.9 },
};

/** The form "burrows": the sand of the trapdoor spiders. */
export const BURROWS_ART: SceneArt = {
  ground: { paint: paintFloor, speed: CAVE_FORM_SPEED },
  plants: { paint: paintThings, speed: CAVE_FORM_SPEED },
  workers: burrowWalkers,
  fliers: null,
  near: paintNear,
  blur: (random) =>
    paintAir(random, {
      shafts: { count: 4, hue: 34, saturation: 40, lightness: 70, strength: 0.06 },
      clouds: {
        count: 6,
        color: { hue: 28, saturation: 26, lightness: 60 },
        strength: 0.05,
        edge: 300,
      },
    }),
  haze: new Color(0.034, 0.02, 0.011),
  lights: LIGHTS,
  dust: 0.2,
};
