import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { paintCap, paintFallenCap, type CapLook } from "./forest-caps.ts";
import { fairyRing, lumpLight, type Lump } from "./forest-form-shapes.ts";
import {
  anywhere,
  atSides,
  floorSheet,
  FORM_TILE,
  paintEdgeTwigs,
  paintMist,
  paintPools,
  paintShafts,
  paintStrokes,
  scatter,
  thingsSheet,
  type Context,
} from "./forest-kit.ts";
import { FLOOR_SPEED } from "./forest-painter.ts";
import { FOREST_FERN, SORREL } from "./forest-shapes.ts";
import { gnatColumn } from "./fliers.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  FULL,
  glow,
  softGround,
  stroke,
  traceLine,
  traceOval,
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
import { paintFern, paintWoodSorrel } from "./plant-brushes.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "glade" of the forest: a damp glade full of mushrooms, seen from above. Deep green moss covers
 * the floor in soft cushions. On it stand mushrooms of many kinds and sizes: large parasols with scales, gray
 * funnels, small pale bonnets in fairy rings, blue green caps and some dull red ones with pale flakes. The light is
 * cool, and mist lies between them. Nothing is pink and nothing is golden.
 */

const MOSS: Tone[] = [
  { hue: 152, saturation: 34, lightness: 9 },
  { hue: 146, saturation: 34, lightness: 14 },
  { hue: 136, saturation: 34, lightness: 20 },
  { hue: 124, saturation: 34, lightness: 27 },
  { hue: 108, saturation: 34, lightness: 35 },
];
const FLOOR: Tone = { hue: 144, saturation: 34, lightness: 13 };

/** A parasol: a broad gray brown cap with rings of scales. */
const PARASOL: CapLook = {
  cap: { hue: 32, saturation: 20, lightness: 42 },
  middle: { hue: 24, saturation: 30, lightness: 21 },
  rim: { hue: 34, saturation: 18, lightness: 38 },
  skin: "scales",
};
/** A gray funnel with a wavy rim. */
const FUNNEL: CapLook = {
  cap: { hue: 190, saturation: 10, lightness: 40 },
  middle: { hue: 190, saturation: 14, lightness: 24 },
  rim: { hue: 186, saturation: 10, lightness: 46 },
  skin: "funnel",
};
/** A brown cap, smooth and damp. */
const BROWN: CapLook = {
  cap: { hue: 24, saturation: 36, lightness: 29 },
  middle: { hue: 18, saturation: 42, lightness: 17 },
  rim: { hue: 34, saturation: 26, lightness: 42 },
  skin: "smooth",
};
/** A blue green cap. */
const VERDIGRIS: CapLook = {
  cap: { hue: 176, saturation: 30, lightness: 34 },
  middle: { hue: 180, saturation: 34, lightness: 27 },
  rim: { hue: 168, saturation: 22, lightness: 42 },
  skin: "smooth",
};
/** A small pale bonnet with fine stripes. */
const BONNET: CapLook = {
  cap: { hue: 46, saturation: 14, lightness: 55 },
  middle: { hue: 30, saturation: 30, lightness: 30 },
  rim: { hue: 60, saturation: 10, lightness: 50 },
  skin: "stripes",
};
/** A fly agaric: a dull, dark red that goes to orange brown, never to pink. Its flakes are small and gray. */
const AGARIC: CapLook = {
  cap: { hue: 9, saturation: 50, lightness: 27 },
  middle: { hue: 6, saturation: 50, lightness: 22 },
  rim: { hue: 16, saturation: 46, lightness: 30 },
  skin: "flakes",
};

const RING_SEED = 9407;
const GNAT_SEED = 9421;

/** The fairy rings of the glade: their middles, their radii and their number of caps. */
const RINGS: { center: Point; radius: number; count: number }[] = [
  { center: { x: 760, y: 2480 }, radius: 205, count: 19 },
  { center: { x: 1120, y: 1560 }, radius: 150, count: 15 },
  { center: { x: 560, y: 620 }, radius: 235, count: 22 },
];

/** True if a place is on no fairy ring and not in one, at least `margin` away. */
function offRings(place: Point, margin: number): boolean {
  return RINGS.every(({ center, radius }) =>
    [-FORM_TILE, 0, FORM_TILE].every(
      (shift) => Math.hypot(place.x - center.x, place.y - center.y - shift) > radius + margin,
    ),
  );
}

/** The far layer: a thick carpet of deep green moss in soft lumps, darker between them, and cool pools of light. */
function paintFloor(random: () => number): Painting {
  const lumps: Lump[] = Array.from({ length: 170 }, () => ({
    center: anywhere(random, -40),
    radius: between(random, 60, 190),
  }));
  const sheet = floorSheet(random, FLOOR, [
    { tones: MOSS.slice(0, 2), count: 50, sizes: [90, 230], alpha: 0.5 },
    { tones: MOSS.slice(2, 4), count: 30, sizes: [70, 180], alpha: 0.35 },
  ]);
  const tips = (count: number, sizes: [number, number], alpha: number) => {
    paintStrokes(sheet, MOSS, alpha, count, () => {
      const center = anywhere(random);
      return {
        center,
        length: between(random, ...sizes),
        width: between(random, sizes[0] * 0.6, sizes[1] * 0.6),
        angle: random() * FULL,
        light: lumpLight(center, lumps, FORM_TILE) + between(random, -0.16, 0.16),
      };
    });
  };
  // Broad dabs for the lumps, then the many fine tips of the moss.
  tips(5200, [22, 44], 0.34);
  tips(16000, [5, 10], 0.8);
  // In a fairy ring, the moss is darker and richer.
  for (const { center, radius } of RINGS) {
    for (const shift of wrapShifts(center.y, radius * 1.2, FORM_TILE)) {
      fill(
        sheet.context,
        glow(sheet.context, center, shift, radius * 1.15, [
          hsl(160, 40, 4, 0.12),
          hsl(160, 40, 4, 0.2),
          hsl(160, 40, 4, 0.36),
          hsl(160, 40, 4, 0),
        ]),
        () => {
          traceOval(sheet.context, center, radius * 1.15, radius * 1.15, 0, shift);
        },
      );
    }
  }
  paintPools(sheet, random, {
    color: (alpha) => hsl(168, 40, 66, alpha),
    strength: 0.3,
    pools: Array.from({ length: 9 }, (_, index) => ({
      center: { x: between(random, 250, WIDTH - 250), y: ((index + random()) * FORM_TILE) / 9 },
      radius: between(random, 170, 320),
    })),
    mode: "overlay",
  });
  return { canvas: softGround(sheet, 0.6, toneColor(FLOOR, 0)), tile: FORM_TILE };
}

/** A group of mushrooms of one kind: the low ones first, the highest one over them. */
function paintGroup(
  context: Context,
  random: () => number,
  look: CapLook,
  largest: number,
  count: number,
): void {
  // The small ones stand at one side of the largest one.
  const lean = random() * FULL;
  const caps = Array.from({ length: count }, (_, index) => {
    const size = index === 0 ? 1 : between(random, 0.25, 0.7);
    const at =
      index === 0
        ? { x: 0, y: 0 }
        : away({ x: 0, y: 0 }, lean + between(random, -1.3, 1.3), largest * between(random, 1, 2));
    return { at, radius: largest * size };
  }).sort((one, other) => one.radius - other.radius);
  for (const { at, radius } of caps) {
    context.save();
    context.translate(at.x, at.y);
    paintCap(context, random, look, radius, radius * 0.5 + 4);
    context.restore();
  }
}

/** Small drops of dew on the moss: each a clear bead with a light spot. */
function paintDew(context: Context, random: () => number): void {
  for (let drop = 0; drop < 6; drop++) {
    const at = away({ x: 0, y: 0 }, random() * FULL, 36 * Math.sqrt(random()));
    const size = between(random, 1.6, 3.4);
    fill(context, hsl(170, 40, 4, 0.4), () => {
      traceOval(context, { x: at.x + 1, y: at.y + 1.4 }, size, size, 0, 0);
    });
    fill(context, hsl(168, 24, 48, 0.55), () => {
      traceOval(context, at, size, size, 0, 0);
    });
    fill(context, hsl(170, 20, 88, 0.85), () => {
      traceOval(
        context,
        { x: at.x - size * 0.35, y: at.y - size * 0.35 },
        size * 0.35,
        size * 0.3,
        0,
        0,
      );
    });
  }
}

/** The middle layer: the fairy rings, the groups of mushrooms, ferns at the sides, wood sorrel and dew. */
function paintThings(random: () => number): Painting {
  const sheet = thingsSheet();
  const free = (margin: number) => (place: Point) => offRings(place, margin);
  scatter(sheet, random, {
    count: 11,
    apart: 260,
    where: (own) => atSides(own, 340),
    free: free(60),
    reach: 190,
    turned: true,
    paint: (context, own) => {
      paintFern(
        context,
        own,
        { ...FOREST_FERN, hue: 138, lightness: 23 },
        0.3,
        between(own, 1.9, 2.9),
      );
    },
  });
  scatter(sheet, random, {
    count: 22,
    apart: 130,
    where: (own) => anywhere(own, 30),
    free: free(-20),
    reach: 60,
    turned: true,
    paint: (context, own) => {
      paintWoodSorrel(context, own, { ...SORREL, hue: 126, lightness: 28 }, 0.3);
    },
  });
  scatter(sheet, random, {
    count: 60,
    apart: 60,
    where: (own) => anywhere(own, 30),
    reach: 46,
    turned: false,
    paint: paintDew,
  });
  // The small bonnets in their rings.
  const rings = cosmeticRandom(RING_SEED);
  for (const { center, radius, count } of RINGS) {
    for (const cap of fairyRing(rings, center, radius, count).toSorted(
      (one, two) => one.size - two.size,
    )) {
      const size = cap.size * 31;
      const y = (cap.center.y + FORM_TILE) % FORM_TILE;
      drawTurned(sheet, rings, { x: cap.center.x, y }, 0, size * 2.4, (context, own) => {
        paintCap(context, own, BONNET, size, size * 0.8 + 4);
      });
    }
  }
  // The other kinds in groups. The largest ones stand at the sides.
  const kinds: {
    look: CapLook;
    count: number;
    sizes: [number, number];
    most: number;
    sides: boolean;
  }[] = [
    { look: PARASOL, count: 6, sizes: [66, 100], most: 3, sides: true },
    { look: FUNNEL, count: 8, sizes: [38, 68], most: 4, sides: false },
    { look: BROWN, count: 12, sizes: [26, 50], most: 5, sides: false },
    { look: VERDIGRIS, count: 9, sizes: [17, 32], most: 7, sides: false },
    { look: AGARIC, count: 5, sizes: [32, 50], most: 3, sides: true },
  ];
  const taken: Point[] = [];
  for (const { look, count, sizes, most, sides } of kinds) {
    const places = scatter(sheet, random, {
      count,
      apart: 300,
      where: (own) => (sides ? atSides(own, 420) : anywhere(own, 70)),
      free: (place) =>
        offRings(place, look === PARASOL ? 110 : 70) &&
        taken.every((other) => Math.hypot(other.x - place.x, other.y - place.y) > 150),
      reach: sizes[1] * 2.6,
      turned: false,
      paint: (context, own) => {
        paintGroup(context, own, look, between(own, ...sizes), 1 + Math.floor(own() * most));
      },
    });
    taken.push(...places);
  }
  scatter(sheet, random, {
    count: 5,
    apart: 420,
    where: (own) => anywhere(own, 200),
    free: (place) =>
      offRings(place, 60) &&
      taken.every((other) => Math.hypot(other.x - place.x, other.y - place.y) > 110),
    reach: 80,
    turned: false,
    paint: (context, own) => {
      paintFallenCap(context, own, pick(own, [BROWN, PARASOL], BROWN), between(own, 22, 34));
    },
  });
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** A frond of a fern that reaches in from an edge, dark and near: leaflets in pairs that get smaller to its tip. */
function growFrond(
  sheet: Sheet,
  random: () => number,
  start: Point,
  angle: number,
  length: number,
): void {
  const { context, tile } = sheet;
  const bend = between(random, -0.5, 0.5);
  const steps = 18;
  const stem: Point[] = [start];
  let heading = angle;
  for (let step = 0; step < steps; step++) {
    heading += bend / steps;
    stem.push(away(stem.at(-1) ?? start, heading, length / steps));
  }
  for (const shift of wrapShifts(start.y, length + 60, tile)) {
    fill(context, hsl(150, 34, 9), () => {
      stem.slice(1).forEach((point, index) => {
        const size = length * 0.26 * (1 - index / steps) + 8;
        for (const side of [-1, 1]) {
          const turn = angle + (bend * index) / steps + side * 1.1;
          const middle = away(point, turn, size * 0.5);
          traceOval(context, middle, size * 0.5, size * 0.14, turn, shift);
        }
      });
    });
    stroke(context, hsl(142, 30, 15), 4, () => {
      traceLine(context, stem, shift);
    });
  }
}

/** The lights of the glade: a cool daylight through the mist. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#eaf6f2", strength: 2, from: [-0.6, 0.8, 1] }],
  around: { color: "#e2eeea", strength: 0.9 },
};

/** The form "glade": the damp glade of the mushrooms. */
export const GLADE_ART: SceneArt = {
  ground: { paint: paintFloor, speed: FLOOR_SPEED },
  plants: { paint: paintThings, speed: FLOOR_SPEED },
  workers: null,
  fliers: () => {
    const random = cosmeticRandom(GNAT_SEED);
    return {
      speed: FLOOR_SPEED,
      tile: FORM_TILE,
      light: { kind: "sun" },
      lift: 0.12,
      fliers: [
        ...gnatColumn(random, { x: 330, y: 2080 }, 14),
        ...gnatColumn(random, { x: WIDTH - 340, y: 2760 }, 12),
      ],
    };
  },
  near: (random) =>
    paintEdgeTwigs(random, {
      tile: 2800,
      count: 8,
      lengths: [230, 380],
      grow: growFrond,
      shade: hsl(160, 40, 3),
    }),
  blur: (random) =>
    paintShafts(random, { count: 2, hue: 168, saturation: 26, strength: 0.06 }, (sheet) => {
      paintMist(sheet, random, 14, hsl(166, 20, 70, 0.04));
    }),
  haze: new Color(0.01, 0.032, 0.022),
  lights: LIGHTS,
  dust: 0.22,
};
