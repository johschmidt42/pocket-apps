import { Color } from "three";
import { oakOnGround, paintFallenLeaf } from "./autumn-painter.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { branch, placesApart, waveAt, winding } from "./forest-form-shapes.ts";
import {
  anywhere,
  floorSheet,
  FORM_TILE,
  onTile,
  paintEdgeTwigs,
  paintMossOnWood,
  paintPools,
  paintShafts,
  paintStrokes,
  paintWood,
  scatter,
  thingsSheet,
  wash,
  type Context,
} from "./forest-kit.ts";
import { growOakTwig } from "./forest-oak-painter.ts";
import { FLOOR_SPEED } from "./forest-painter.ts";
import type { SceneLights } from "./lights.ts";
import {
  fill,
  FULL,
  glow,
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
  hsl,
  pick,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "sapstump" of the forest: the ground around the cut oak, where the stag beetle lives. The
 * oak fell long ago: the dark earth is full of pale sawdust in drifts, chips of wood, and plates of bark. Dark amber sap
 * stands in small puddles. The stump itself is an own picture (`sap-stump-painter.ts`): it comes with this ground in
 * the arrival of the fight, and then it covers most of it.
 */

const EARTH: Tone[] = [
  { hue: 10, saturation: 26, lightness: 7 },
  { hue: 12, saturation: 26, lightness: 10 },
  { hue: 14, saturation: 26, lightness: 14 },
  { hue: 18, saturation: 26, lightness: 19 },
];
const FLOOR: Tone = { hue: 12, saturation: 26, lightness: 10 };
/** Sawdust and fresh wood: pale, but dull. */
const DUST: Tone[] = [
  { hue: 24, saturation: 24, lightness: 24 },
  { hue: 26, saturation: 26, lightness: 31 },
  { hue: 28, saturation: 26, lightness: 38 },
];
const CHIP: Tone = { hue: 27, saturation: 27, lightness: 39 };
const BARK: Tone = { hue: 20, saturation: 18, lightness: 21 };
const MOSS: Tone[] = [
  { hue: 84, saturation: 26, lightness: 17 },
  { hue: 74, saturation: 26, lightness: 20 },
];
const SAP: Tone = { hue: 20, saturation: 74, lightness: 18 };
const LEAVES: Tone[] = [
  { hue: 14, saturation: 40, lightness: 20 },
  { hue: 20, saturation: 36, lightness: 22 },
  { hue: 18, saturation: 28, lightness: 16 },
];
const SHADE = (alpha: number) => hsl(12, 40, 2, alpha);
const ROOT_SEED = 9733;

/** How much sawdust lies at a place, from 0 to 1: it lies in long drifts across the floor. */
function dustAt(place: Point): number {
  const drift = waveAt(place.y, FORM_TILE, [
    { turns: 4, reach: 0.5, phase: place.x / 310 },
    { turns: 7, reach: 0.35, phase: 2 - place.x / 190 },
  ]);
  return Math.max(drift, 0);
}

/** The far layer: dark earth, and the pale sawdust in drifts. */
function paintFloor(random: () => number): Painting {
  const sheet = floorSheet(random, FLOOR, [
    { tones: EARTH.slice(0, 2), count: 50, sizes: [90, 230], alpha: 0.5 },
    { tones: EARTH.slice(2), count: 36, sizes: [60, 170], alpha: 0.4 },
  ]);
  paintStrokes(sheet, EARTH, 0.7, 5000, () => ({
    center: anywhere(random),
    length: between(random, 8, 26),
    width: between(random, 3, 8),
    angle: random() * FULL,
    light: random(),
  }));
  paintStrokes(sheet, DUST, 0.75, 17000, () => {
    const center = anywhere(random);
    const dust = dustAt(center);
    if (random() > 0.08 + dust) return null;
    return {
      center,
      length: between(random, 4, 14),
      width: between(random, 2.5, 5.5),
      angle: random() * FULL,
      light: random() * 0.6 + dust * 0.5,
    };
  });
  paintPools(sheet, random, {
    color: (alpha) => hsl(14, 74, 58, alpha),
    strength: 0.5,
    pools: Array.from({ length: 7 }, (_, index) => ({
      center: { x: between(random, 250, WIDTH - 250), y: ((index + random()) * FORM_TILE) / 7 },
      radius: between(random, 190, 330),
    })),
    mode: "overlay",
  });
  return { canvas: softGround(sheet, 0.6, toneColor(FLOOR, 0)), tile: FORM_TILE };
}

/** Paints a puddle of sap on the ground: a dark, thick, clear drop with one soft gleam. */
function paintPuddle(context: Context, random: () => number): void {
  const size = between(random, 44, 92);
  const turn = random() * FULL;
  const shape = blob(random, { x: 0, y: 0 }, size, 0.42, 15, between(random, 0.55, 0.8), turn);
  const trace = (by: number) => () => {
    traceBlob(
      context,
      shape.map((point) => ({ x: point.x + by, y: point.y + by * 1.3 })),
      0,
    );
  };
  fill(context, SHADE(0.5), trace(5));
  fill(
    context,
    glow(context, { x: size * 0.3, y: size * 0.3 }, 0, size * 1.2, [
      toneColor(SAP, 4),
      toneColor(SAP, -2),
      toneColor(SAP, -10),
    ]),
    trace(0),
  );
  stroke(context, hsl(14, 70, 6, 0.7), 3, trace(0));
  stroke(context, hsl(24, 36, 72, 0.22), size * 0.1, () => {
    context.arc(0, 0, size * 0.48, 1.05 * Math.PI, 1.45 * Math.PI);
  });
}

/** Paints a group of chips of wood that the saw threw out: pale, flat pieces with torn ends. */
function paintChips(context: Context, random: () => number): void {
  const count = 4 + Math.floor(random() * 6);
  for (let chip = 0; chip < count; chip++) {
    const at = away({ x: 0, y: 0 }, random() * FULL, 70 * Math.sqrt(random()));
    const size = between(random, 9, 24);
    const turn = random() * FULL;
    const shape = blob(random, at, size, 0.3, 6, between(random, 0.3, 0.5), turn);
    const trace = (by: number) => () => {
      traceLine(
        context,
        shape.map((point) => ({ x: point.x + by, y: point.y + by * 1.3 })),
        0,
        true,
      );
    };
    const lift = between(random, -9, 3);
    fill(context, SHADE(0.55), trace(3));
    fill(context, toneColor(CHIP, lift), trace(0));
    context.save();
    context.beginPath();
    trace(0)();
    context.clip();
    stroke(context, toneColor(CHIP, lift - 11, 0.6), 1.2, () => {
      for (let grain = -2; grain <= 2; grain++) {
        const side = away(at, turn + Math.PI / 2, grain * size * 0.17);
        const from = away(side, turn, -size);
        const to = away(side, turn, size);
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
      }
    });
    context.restore();
  }
}

/** Paints a plate of bark that fell from the trunk: its rough outer side, with deep furrows along it. */
function paintPlate(context: Context, random: () => number): void {
  const long = between(random, 46, 86);
  const wide = long * between(random, 0.4, 0.6);
  // Its long edges are broken and its ends are torn: it is never a rectangle.
  const side = (sign: number) =>
    Array.from({ length: 11 }, (_, index) => {
      const part = index / 10;
      const round = Math.min(Math.sin(Math.PI * (0.06 + 0.88 * part)) ** 0.5, 0.95);
      return {
        x: -long + 2 * long * part + between(random, -7, 7),
        y: sign * wide * round * between(random, 0.7, 1.12),
      };
    });
  const outline = [...side(-1), ...side(1).reverse()];
  fill(context, SHADE(0.6), () => {
    traceLine(
      context,
      outline.map((point) => ({ x: point.x + 5, y: point.y + 7 })),
      0,
      true,
    );
  });
  fill(context, toneColor(BARK, 0), () => {
    traceLine(context, outline, 0, true);
  });
  context.save();
  context.beginPath();
  traceLine(context, outline, 0, true);
  context.clip();
  for (let ridge = 0; ridge < 6; ridge++) {
    const y = wide * (-0.8 + ridge * 0.32);
    const line = Array.from({ length: 7 }, (_, index) => ({
      x: -long * 1.05 + (long * 2.1 * index) / 6,
      y: y + between(random, -7, 7),
    }));
    stroke(context, toneColor(BARK, -13, 0.85), between(random, 3, 5), () => {
      traceLine(context, line, 0);
    });
    stroke(context, toneColor(BARK, 11, 0.45), 1.6, () => {
      traceLine(
        context,
        line.map((point) => ({ x: point.x, y: point.y + 4 })),
        0,
      );
    });
  }
  context.restore();
}

/** The middle layer: some dying roots at the sides, plates of bark, chips, leaves, and puddles of sap. */
function paintThings(random: () => number): Painting {
  const sheet = thingsSheet();
  const rooted = cosmeticRandom(ROOT_SEED);
  for (let index = 0; index < 8; index++) {
    const right = index % 2 === 1;
    const start = {
      x: right ? WIDTH + 70 : -70,
      y: ((index + rooted()) * FORM_TILE) / 8,
    };
    const angle = (right ? Math.PI : 0) + between(rooted, -0.8, 0.8);
    const points = winding(rooted, start, angle, between(rooted, 380, 640), 5, 0.5);
    const one = branch(rooted, points, between(rooted, 60, 110), 5, 0.35);
    const seed = Math.floor(rooted() * 2 ** 31);
    onTile(sheet, one.points, 90, () => {
      const own = cosmeticRandom(seed);
      paintWood(sheet.context, own, one, BARK, 7);
      paintMossOnWood(sheet.context, own, one, MOSS, 8);
    });
  }
  const leaves = { count: 70, apart: 90, where: (own: () => number) => anywhere(own, -10) };
  for (const place of placesApart(random, FORM_TILE, leaves)) {
    const leaf = oakOnGround(random, place, between(random, 60, 96));
    paintFallenLeaf(sheet, leaf, pick(random, LEAVES, FLOOR), -0.2);
  }
  const look = (count: number, apart: number, reach: number) => ({
    count,
    apart,
    reach,
    where: (own: () => number) => anywhere(own, 40),
    turned: true,
  });
  scatter(sheet, random, { ...look(16, 300, 110), paint: paintPlate });
  scatter(sheet, random, { ...look(34, 170, 110), turned: false, paint: paintChips });
  scatter(sheet, random, { ...look(11, 420, 100), turned: false, paint: paintPuddle });
  // Grains of sawdust that lie on all things.
  fill(sheet.context, toneColor(CHIP, -4, 0.5), () => {
    for (let grain = 0; grain < 900; grain++) {
      const at = anywhere(random);
      if (random() < dustAt(at) + 0.1) traceOval(sheet.context, at, 1.7, 1.3, 0, 0);
    }
  });
  wash(sheet, hsl(12, 50, 10, 0.2));
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** The lights of the arena: the last red light of the evening, strong on the figures. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#ffdcc4", strength: 2.1, from: [-0.8, 0.6, 0.9] },
    { color: "#c8c8e8", strength: 0.4, from: [0.8, -0.4, 0.8] },
  ],
  around: { color: "#efe0da", strength: 0.9 },
};

/** The form "sapstump": the ground of the arena of the stag beetle. */
export const SAPSTUMP_ART: SceneArt = {
  ground: { paint: paintFloor, speed: FLOOR_SPEED },
  plants: { paint: paintThings, speed: FLOOR_SPEED },
  workers: null,
  fliers: null,
  near: (random) =>
    paintEdgeTwigs(random, {
      tile: 3400,
      count: 5,
      lengths: [220, 320],
      grow: growOakTwig,
      shade: hsl(12, 40, 2),
    }),
  blur: (random) => paintShafts(random, { count: 2, hue: 18, saturation: 60, strength: 0.026 }),
  haze: new Color(0.03, 0.008, 0.006),
  lights: LIGHTS,
  dust: 0.25,
};
