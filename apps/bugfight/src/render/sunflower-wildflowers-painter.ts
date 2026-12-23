import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { BUMBLEBEE_PLAN, butterflies, flowerRoute, stopFliers, type Fliers } from "./fliers.ts";
import { waveAt, type Wave } from "./forest-form-shapes.ts";
import { floorSheet, FORM_TILE, paintStrokes, scatter, thingsSheet } from "./forest-kit.ts";
import { lightOver, ORIGIN, type Context, type Random } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import { paintNearGrass } from "./nest-form-kit.ts";
import {
  drawTurned,
  fill,
  FULL,
  glow,
  paintNestHole,
  softGround,
  stroke,
  traceBlob,
  traceLine,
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
  lightAt,
  pick,
  toneColor,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import { paintClover, paintDaisy } from "./picnic-flowers.ts";
import { paintGrassTuft } from "./plant-brushes.ts";
import { DAY_DUST, type SceneArt } from "./scene-art.ts";
import {
  BLOOM,
  facing,
  fieldAnts,
  FIELD_FORM_SPEED,
  finishThings,
  headIn,
  paintFieldAir,
  paintPlant,
  shade,
  sunOf,
  TOP_LEFT,
} from "./sunflower-form-kit.ts";
import { straightRows } from "./sunflower-form-shapes.ts";
import { smoothPath } from "./workers.ts";

/**
 * The painter of the form "wildflowers" of the sunflower field: the strip of wild flowers beside the field at noon.
 * Poppies in a dull red, cornflowers in a dull violet blue and camomile grow in drifts at the two sides. In the middle, the
 * grass is short, with clover and a few flowers: the way of the flight. At the right edge stands the field with its first
 * sunflowers.
 */

const GRASS: Tone[] = [
  { hue: 112, saturation: 30, lightness: 14 },
  { hue: 104, saturation: 31, lightness: 19 },
  { hue: 96, saturation: 32, lightness: 24 },
  { hue: 88, saturation: 32, lightness: 30 },
  { hue: 78, saturation: 30, lightness: 36 },
];
const LAWN: Tone = { hue: 98, saturation: 31, lightness: 22 };
const TUFT: Tone = { hue: 92, saturation: 28, lightness: 28 };
const CLOVER: Tone = { hue: 116, saturation: 26, lightness: 24 };
const CRUMBS: Tone = { hue: 30, saturation: 22, lightness: 30 };
const LEAF: Tone = { hue: 102, saturation: 30, lightness: 24 };

/** The poppies: a dull brick red. A light red or a pink looks like an enemy shot. */
const POPPIES: Tone[] = [
  { hue: 8, saturation: 50, lightness: 28 },
  { hue: 11, saturation: 49, lightness: 30 },
  { hue: 4, saturation: 46, lightness: 25 },
];
/** The cornflowers: a dull violet blue, never a bright blue. */
const CORNFLOWERS: Tone[] = [
  { hue: 246, saturation: 26, lightness: 40 },
  { hue: 254, saturation: 24, lightness: 36 },
  { hue: 238, saturation: 24, lightness: 43 },
];

const SUN = {
  ...{ seed: 9501, count: 10, strength: 0.09 },
  sun: { hue: 60, saturation: 50, lightness: 76 },
};
const FLOWER_SEED = 9503;

const LEFT_WAVES: Wave[] = [
  { turns: 1, reach: 80, phase: 1.2 },
  { turns: 3, reach: 46, phase: 0.3 },
];
const RIGHT_WAVES: Wave[] = [
  { turns: 2, reach: 70, phase: 2.6 },
  { turns: 3, reach: 34, phase: 4 },
];
/** The edges of the high flowers at the left and at the right, at the height `y`. */
const leftAt = (y: number) => 430 + waveAt(y, FORM_TILE, LEFT_WAVES);
const rightAt = (y: number) => WIDTH - 420 + waveAt(y, FORM_TILE, RIGHT_WAVES);

/** The first sunflowers of the field, at the right edge. */
function sunflowersOf(): Spot[] {
  return straightRows(cosmeticRandom(9507), [1546], 400, FORM_TILE, [94, 116]);
}

/** The kinds of the flowers of the strip. */
type Flower = Spot & { kind: "poppy" | "cornflower" | "camomile"; turn: number };

/**
 * The flowers: each kind grows in drifts at the two sides, and only a few stand in the middle. The painter and the
 * bumblebees need the same flowers.
 */
function flowersOf(): Flower[] {
  const random = cosmeticRandom(FLOWER_SEED);
  const kinds: Flower["kind"][] = ["poppy", "cornflower", "camomile"];
  const flowers: Flower[] = [];
  const add = (kind: Flower["kind"], at: Point) => {
    const radius =
      kind === "poppy"
        ? between(random, 34, 54)
        : kind === "cornflower"
          ? between(random, 22, 31)
          : between(random, 17, 25);
    const y = (at.y + FORM_TILE) % FORM_TILE;
    const free = flowers.every(
      (other) =>
        Math.hypot(other.center.x - at.x, other.center.y - y) > (other.radius + radius) * 0.86,
    );
    // The heads of the sunflowers stand above the wild flowers.
    const under =
      at.x > 1400 &&
      sunflowersOf().some(
        ({ center, radius: wide }) => Math.hypot(center.x - at.x, center.y - y) < wide + radius,
      );
    if (free && !under)
      flowers.push({ kind, center: { x: at.x, y }, radius, turn: random() * FULL });
  };
  const drifts = 26;
  for (let drift = 0; drift < drifts; drift++) {
    const y = ((drift + random()) * FORM_TILE) / drifts;
    const left = drift % 2 === 0;
    const middle = {
      x: left ? between(random, 40, leftAt(y) - 60) : between(random, rightAt(y) + 50, 1500),
      y,
    };
    const kind = kinds[Math.floor(drift / 2) % 3] ?? "poppy";
    const count = kind === "poppy" ? 13 : 17;
    for (let one = 0; one < count; one++) {
      // One of six is a flower of another kind: a drift has no hard edge.
      const own = random() < 0.17 ? pick(random, kinds, kind) : kind;
      add(own, away(middle, random() * FULL, 165 * Math.sqrt(random())));
    }
  }
  for (let one = 0; one < 15; one++) {
    add(one % 3 === 0 ? "poppy" : "cornflower", {
      x: between(random, 560, 1060),
      y: random() * FORM_TILE,
    });
  }
  return flowers;
}

/** The trail of the ants through the short grass. */
const TRAIL: Point[] = smoothPath(
  [
    { x: 690, y: 2620 },
    { x: 760, y: 2430 },
    { x: 700, y: 2230 },
    { x: 790, y: 2030 },
  ],
  34,
);

/** The far layer: the meadow, high and dark at the sides, short and lighter in the middle. */
function paintFloor(random: Random): Painting {
  const sheet = floorSheet(random, LAWN, [
    { tones: GRASS.slice(1, 4), count: 40, sizes: [90, 220], alpha: 0.4 },
    {
      ...{ tones: GRASS.slice(0, 1), count: 46, sizes: [110, 220], alpha: 0.6 },
      where: (own) => {
        const y = own() * FORM_TILE;
        const inset = between(own, 0, 380);
        return { x: own() < 0.5 ? inset : WIDTH - inset, y };
      },
    },
  ]);
  const { tile } = sheet;
  paintStrokes(sheet, GRASS, 0.78, 14500, () => {
    const center = { x: random() * WIDTH, y: random() * tile };
    const high = center.x < leftAt(center.y) || center.x > rightAt(center.y);
    const flow = Math.sin((FULL * 2 * center.y) / tile + center.x * 0.0046);
    return {
      center,
      length: high ? between(random, 26, 54) : between(random, 13, 27),
      width: between(random, 2.4, 4.6),
      angle: -1.6 + 0.8 * flow + between(random, -0.75, 0.75),
      light: 0.5 * random() + 0.42 * lightAt(center.x, center.y, tile) + (high ? -0.12 : 0.1),
    };
  });
  lightOver(sheet, sunOf(SUN));
  return { canvas: softGround(sheet, 0.6, toneColor(LAWN, 0)), tile };
}

/** Paints a poppy from above, around (0, 0): four thin crumpled petals, dark blotches and the green capsule. */
function paintPoppy(context: Context, random: Random, size: number, turn: number): void {
  const tone = pick(random, POPPIES, POPPIES[0] ?? CLOVER);
  fill(context, shade(0.34), () => {
    traceOval(context, { x: size * 0.14, y: size * 0.2 }, size * 0.98, size * 0.94, 0, 0);
  });
  [0, 2, 1, 3].forEach((petal, order) => {
    const angle = turn + (petal * Math.PI) / 2 + between(random, -0.1, 0.1);
    const middle = away(ORIGIN, angle, size * 0.45);
    const outline = blob(random, middle, size * 0.58, 0.1, 13, 1.16, angle);
    const sun = facing(angle, TOP_LEFT);
    if (order > 1) {
      fill(context, hsl(4, 50, 8, 0.36), () => {
        traceBlob(
          context,
          outline.map(({ x, y }) => ({ x: x + size * 0.05, y: y + size * 0.07 })),
          0,
        );
      });
    }
    fill(
      context,
      glow(context, ORIGIN, 0, size * 1.08, [
        toneColor(tone, -15),
        toneColor(tone, -4 + 3 * sun),
        toneColor(tone, 2 + 4 * sun),
        toneColor(tone, 6 + 4 * sun),
      ]),
      () => {
        traceBlob(context, outline, 0);
      },
    );
    // The creases of the thin petal, from its foot to its edge.
    stroke(context, toneColor(tone, -13, 0.4), Math.max(size * 0.022, 0.8), () => {
      for (let crease = -2; crease <= 2; crease++) {
        const to = away(ORIGIN, angle + crease * 0.27, size * between(random, 0.7, 0.96));
        const from = away(ORIGIN, angle + crease * 0.12, size * 0.26);
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
      }
    });
    fill(context, hsl(280, 14, 8, 0.7), () => {
      traceOval(context, away(ORIGIN, angle, size * 0.26), size * 0.15, size * 0.12, angle, 0);
    });
  });
  // The ring of dark stamens around the capsule.
  fill(context, hsl(260, 12, 11), () => {
    for (const angle of fan(random, 20, 0.5)) {
      const at = away(ORIGIN, angle, size * between(random, 0.17, 0.27));
      traceOval(context, at, size * 0.032, size * 0.024, angle, 0);
    }
  });
  fill(context, hsl(92, 18, 27), () => {
    traceOval(context, ORIGIN, size * 0.13, size * 0.13, 0, 0);
  });
  stroke(context, hsl(88, 16, 40, 0.8), size * 0.022, () => {
    for (const angle of fan(random, 8, 0)) {
      const to = away(ORIGIN, angle, size * 0.11);
      context.moveTo(0, 0);
      context.lineTo(to.x, to.y);
    }
  });
}

/** Paints a cornflower from above, around (0, 0): a ring of small funnels with teeth, and the violet florets inside. */
function paintCornflower(context: Context, random: Random, size: number): void {
  const tone = pick(random, CORNFLOWERS, CLOVER);
  fill(context, shade(0.3), () => {
    traceOval(context, { x: size * 0.12, y: size * 0.18 }, size * 0.86, size * 0.86, 0, 0);
  });
  for (const angle of fan(random, 10, 0.4)) {
    const long = size * between(random, 0.86, 1.06);
    const wide = size * 0.24;
    const at = (part: number, across: number) =>
      away(away(ORIGIN, angle, long * part), angle + Math.PI / 2, wide * across);
    const outline = [
      at(0.2, -0.16),
      at(0.62, -0.5),
      at(0.96, -1),
      at(0.8, -0.42),
      at(1.02, 0),
      at(0.8, 0.42),
      at(0.96, 1),
      at(0.62, 0.5),
      at(0.2, 0.16),
    ];
    const lift = 5 * facing(angle, TOP_LEFT) + between(random, -3, 3);
    fill(context, toneColor(tone, lift), () => {
      traceLine(context, outline, 0, true);
    });
    fill(context, toneColor(tone, lift - 13, 0.5), () => {
      traceLine(context, [at(0.2, 0), at(0.8, -0.2), at(0.8, 0.2)], 0, true);
    });
  }
  const inner: Tone = { hue: 268, saturation: 20, lightness: 24 };
  fill(context, toneColor(inner, -8), () => {
    traceOval(context, ORIGIN, size * 0.32, size * 0.32, 0, 0);
  });
  stroke(context, toneColor(inner, 9), size * 0.055, () => {
    for (const angle of fan(random, 13, 0.6)) {
      const from = away(ORIGIN, angle, size * 0.08);
      const to = away(ORIGIN, angle, size * between(random, 0.24, 0.38));
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    }
  });
}

/** Paints the thin stem and the narrow leaves of a flower: they show beside it, lower in the grass. */
function paintStem(context: Context, random: Random, size: number): void {
  const angle = between(random, 0.3, 1.9);
  const foot = away(ORIGIN, angle, size * between(random, 1.5, 2.1));
  stroke(context, toneColor(LEAF, -3), 3, () => {
    context.moveTo(0, 0);
    context.quadraticCurveTo(foot.x * 0.4 + 6, foot.y * 0.5, foot.x, foot.y);
  });
  stroke(context, toneColor(LEAF, 2, 0.8), 2.4, () => {
    for (let leaf = 0; leaf < 5; leaf++) {
      const part = between(random, 0.4, 1);
      const from = { x: foot.x * part, y: foot.y * part };
      const turn = angle + (leaf % 2 === 0 ? 1 : -1) * between(random, 0.4, 1.3);
      const over = away(from, turn, size * 0.4);
      const to = away(over, turn + between(random, -0.8, 0.8), size * between(random, 0.2, 0.5));
      context.moveTo(from.x, from.y);
      context.quadraticCurveTo(over.x, over.y, to.x, to.y);
    }
  });
}

/** The middle layer: the sunflowers at the right edge, clover and tufts in the grass, and all the wild flowers. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { tile } = sheet;
  const inMiddle = (own: Random): Point => {
    const y = own() * tile;
    return { x: between(own, leftAt(y), rightAt(y)), y };
  };
  const free = ({ x, y }: Point) => TRAIL.every((at) => Math.hypot(at.x - x, at.y - y) > 42);
  for (const hole of [TRAIL[0], TRAIL.at(-1)]) {
    if (hole === undefined) continue;
    drawTurned(sheet, random, hole, 0, 40, (own, dice) => {
      paintNestHole(own, dice, 19, CRUMBS);
    });
  }
  scatter(sheet, random, {
    ...{ count: 74, apart: 44, where: inMiddle, free, reach: 40, turned: false },
    paint: (own, dice) => {
      paintClover(own, dice, between(dice, 12, 22), CLOVER);
    },
  });
  scatter(sheet, random, {
    ...{ count: 80, apart: 60, reach: 50, turned: false },
    where: (own) => ({ x: own() * WIDTH, y: own() * tile }),
    free,
    paint: (own, dice) => {
      paintGrassTuft(own, dice, TUFT, 0.5);
    },
  });
  for (const { center, radius } of sunflowersOf()) {
    paintPlant(sheet, random, {
      ...{ center, radius, look: headIn(BLOOM, 0, 0) },
      leaves: { tone: LEAF, count: 6, length: 134 },
    });
  }
  const flowers = flowersOf();
  for (const { center, radius } of flowers) {
    drawTurned(sheet, random, center, 0, radius * 3.2, (own, dice) => {
      paintStem(own, dice, radius);
    });
  }
  for (const { center, radius, kind, turn } of flowers) {
    drawTurned(sheet, random, center, 0, radius * 1.4, (own, dice) => {
      if (kind === "poppy") paintPoppy(own, dice, radius, turn);
      else if (kind === "cornflower") paintCornflower(own, dice, radius);
      else {
        paintDaisy(own, dice, radius);
        // The seeds of Seven are pale: the camomile is a little in the shade.
        fill(own, shade(0.2), () => {
          traceOval(own, ORIGIN, radius, radius, 0, 0);
        });
      }
    });
  }
  finishThings(sheet, sunOf(SUN), { by: 13, alpha: 0.5 });
  return { canvas: sheet.canvas, tile };
}

/** Two bumblebees on the poppies and the cornflowers, and two pairs of butterflies. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(9521);
  const flowers = flowersOf().filter(({ kind }) => kind !== "camomile");
  return {
    ...{ speed: FIELD_FORM_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.12 },
    fliers: [
      ...stopFliers(random, "bumblebee", BUMBLEBEE_PLAN, [
        flowerRoute(random, flowers.slice(0, 40), { x: 240, y: 260 }, 300, FORM_TILE),
        flowerRoute(random, flowers, { x: 1330, y: 2700 }, 240, FORM_TILE),
      ]),
      ...butterflies(random, "speckled-wood", [
        { center: { x: 310, y: 2350 }, reach: 200, pair: true },
        { center: { x: 1300, y: 1480 }, reach: 190, pair: false },
      ]),
      ...butterflies(random, "red-admiral", [
        { center: { x: 1310, y: 2980 }, reach: 190, pair: false },
      ]),
    ],
  };
}

/** The high, clear light of noon. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fffdf4", strength: 2.15, from: [-0.5, 0.8, 1.1] }],
  around: { color: "#f6fbee", strength: 0.92 },
};

/** The form "wildflowers": the strip of poppies, cornflowers and camomile at noon. */
export const WILDFLOWERS_ART: SceneArt = {
  ground: { paint: paintFloor, speed: FIELD_FORM_SPEED },
  plants: { paint: paintThings, speed: FIELD_FORM_SPEED },
  workers: () => fieldAnts([TRAIL], 9511),
  fliers: fliersOf,
  near: (random) => paintNearGrass(random, { groups: 7, hue: [88, 116], lengths: [150, 270] }),
  blur: (random) =>
    paintFieldAir(random, {
      shafts: { count: 4, hue: 62, saturation: 50, lightness: 78, strength: 0.018 },
      clouds: {
        count: 4,
        color: { hue: 70, saturation: 30, lightness: 76 },
        strength: 0.018,
        edge: 300,
      },
      leaves: { count: 3, color: hsl(100, 40, 5, 0.5) },
    }),
  haze: new Color(0.018, 0.034, 0.012),
  lights: LIGHTS,
  dust: DAY_DUST,
};
