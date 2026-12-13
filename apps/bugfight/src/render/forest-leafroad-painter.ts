import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { BITTEN_STEPS, bittenLeaf, cutPiece, waveAt } from "./forest-form-shapes.ts";
import {
  anywhere,
  castShade,
  floorSheet,
  FORM_TILE,
  paintEdgeTwigs,
  paintPools,
  paintShafts,
  paintStrokes,
  scatter,
  spot,
  thingsSheet,
  type Context,
} from "./forest-kit.ts";
import { FLOOR_SPEED } from "./forest-painter.ts";
import { FOREST_GRASS, FOREST_MOSS, SORREL } from "./forest-shapes.ts";
import type { SceneLights } from "./lights.ts";
import {
  fill,
  FULL,
  glow,
  paintLump,
  softGround,
  stroke,
  traceLine,
  traceOval,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  fan,
  hsl,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintGrassTuft, paintMossCushion, paintWoodSorrel } from "./plant-brushes.ts";
import type { SceneArt } from "./scene-art.ts";
import { smoothPath, trailAlong, workersOn, type Trail, type Workers } from "./workers.ts";

/**
 * The painter of the form "leafroad" of the forest: the road of the leafcutter ants. Many feet cleared and wore a broad
 * road of pale earth that winds down the field, between banks of litter. Cut pieces of leaves lie on it, and the ants
 * walk on it in two lines, with their leaves up to their mother and back down for more. At its sides stand the plants that they
 * cut: broad leaves with half-round bites. The earth is dull and the greens are darker than the green leaves that
 * fall in the fight. Nothing is pink and nothing is golden.
 */

/** The dark floor next to the road: damp litter with much green. */
const LITTER: Tone[] = [
  { hue: 60, saturation: 18, lightness: 9 },
  { hue: 80, saturation: 22, lightness: 13 },
  { hue: 92, saturation: 24, lightness: 18 },
  { hue: 40, saturation: 22, lightness: 22 },
];
const SIDE: Tone = { hue: 74, saturation: 22, lightness: 13 };
/** The worn earth of the road, from its damp ruts to its dry crumbs. */
const EARTH: Tone[] = [
  { hue: 28, saturation: 22, lightness: 27 },
  { hue: 31, saturation: 23, lightness: 33 },
  { hue: 33, saturation: 24, lightness: 38 },
  { hue: 35, saturation: 24, lightness: 44 },
];
const ROAD: Tone = { hue: 32, saturation: 23, lightness: 35 };
/** The broad leaves of the plants that the ants cut. */
const LEAVES: Tone[] = [
  { hue: 98, saturation: 34, lightness: 24 },
  { hue: 108, saturation: 30, lightness: 22 },
  { hue: 88, saturation: 34, lightness: 27 },
];
/** The cut pieces on the road: fresh, and dry ones. */
const PIECES: Tone[] = [
  { hue: 94, saturation: 34, lightness: 33 },
  { hue: 104, saturation: 30, lightness: 29 },
  { hue: 82, saturation: 34, lightness: 36 },
  { hue: 94, saturation: 34, lightness: 33 },
  { hue: 38, saturation: 30, lightness: 32 },
];
const SHADE = hsl(60, 30, 3);
const TRAIL_SEED = 9311;

/** The middle of the road at the height `y`: it winds from one side to the other. */
export function roadAt(y: number): number {
  return (
    800 +
    waveAt(y, FORM_TILE, [
      { turns: 1, reach: 190, phase: 0.6 },
      { turns: 2, reach: 120, phase: 2.4 },
      { turns: 5, reach: 22, phase: 0.2 },
    ])
  );
}

/** Half of the width of the road at the height `y`. */
export function roadHalf(y: number): number {
  return (
    205 +
    waveAt(y, FORM_TILE, [
      { turns: 2, reach: 34, phase: 1.2 },
      { turns: 7, reach: 14, phase: 0.5 },
    ])
  );
}

/** Where a place is across the road: 0 in its middle, -1 and 1 at its two edges. */
function across(place: Point): number {
  return (place.x - roadAt(place.y)) / roadHalf(place.y);
}

/** The direction of the road at the height `y`, as an angle: down the field. */
function roadAngle(y: number): number {
  return Math.atan2(16, roadAt(y + 8) - roadAt(y - 8));
}

/** The line along the road at `out` of its half width (-1 to 1), a little longer than the tile. */
function roadLine(out: number): Point[] {
  return Array.from({ length: 83 }, (_, index) => {
    const y = -40 + index * 40;
    return { x: roadAt(y) + roadHalf(y) * out, y };
  });
}

/** The small paths from the road to the plants that the ants cut now: from the road (at `y`) to its end. */
const PATHS: { y: number; end: Point }[] = [
  { y: 2780, end: { x: 300, y: 2560 } },
  { y: 2330, end: { x: 1390, y: 2160 } },
  { y: 1640, end: { x: 260, y: 1480 } },
  { y: 980, end: { x: 1380, y: 800 } },
  { y: 330, end: { x: 330, y: 190 } },
];

/** The line of a small path: it leaves the road in a soft curve. */
function pathLine({ y, end }: { y: number; end: Point }): Point[] {
  const from = { x: roadAt(y) + (end.x < roadAt(y) ? -1 : 1) * roadHalf(y) * 0.35, y };
  return smoothPath(
    [
      from,
      { x: from.x + (end.x - from.x) * 0.4, y: from.y + (end.y - from.y) * 0.2 },
      { x: from.x + (end.x - from.x) * 0.75, y: from.y + (end.y - from.y) * 0.8 },
      end,
    ],
    14,
  );
}

/** Adds the outline of the road, `grow` times as wide, to the path. */
function traceRoad(context: Context, grow: number): void {
  traceLine(context, [...roadLine(-grow), ...roadLine(grow).reverse()], 0, true);
}

/** The far layer: the dark litter at the sides, and the pale road with its worn lanes, its banks and its crumbs. */
function paintFloor(random: () => number): Painting {
  const sheet = floorSheet(
    random,
    SIDE,
    [
      { tones: LITTER.slice(0, 3), count: 60, sizes: [80, 200], alpha: 0.45 },
      { tones: FOREST_MOSS, count: 26, sizes: [60, 140], alpha: 0.4 },
    ],
    (under) => {
      const { context } = under;
      for (const { y, end } of PATHS) {
        stroke(context, toneColor(ROAD, -6, 0.75), 46, () => {
          traceLine(context, pathLine({ y, end }), 0);
        });
      }
      // The road lies a little deeper than the litter: a dark edge, then the pale earth, the lightest in its middle.
      for (const [grow, color] of [
        [1.12, hsl(50, 30, 6, 0.55)],
        [1, toneColor(ROAD, -8)],
        [0.86, toneColor(ROAD, -2)],
        [0.6, toneColor(ROAD, 2)],
      ] as const) {
        fill(context, color, () => {
          traceRoad(context, grow);
        });
      }
      for (let index = 0; index < 60; index++) {
        const y = random() * FORM_TILE;
        const at = { x: roadAt(y) + between(random, -0.85, 0.85) * roadHalf(y), y };
        spot(
          under,
          random,
          at,
          between(random, 30, 80),
          toneColor(pick(random, EARTH, ROAD), 0, 0.3),
        );
      }
    },
  );
  const { context } = sheet;
  // The litter: short dark strokes in all directions. Some lies on the edge of the road.
  paintStrokes(sheet, LITTER, 0.8, 6500, () => {
    const center = anywhere(random);
    if (Math.abs(across(center)) < between(random, 0.86, 1.12)) return null;
    return {
      center,
      length: between(random, 10, 26),
      width: between(random, 2.4, 6),
      angle: random() * FULL,
      light: random(),
    };
  });
  // The road: long strokes along its way, where the feet went.
  paintStrokes(sheet, EARTH, 0.5, 3600, () => {
    const y = random() * FORM_TILE;
    const out = between(random, -0.95, 0.95);
    return {
      center: { x: roadAt(y) + out * roadHalf(y), y },
      length: between(random, 22, 66),
      width: between(random, 2, 6),
      angle: roadAngle(y) + between(random, -0.14, 0.14),
      light: random() * 0.75 + 0.25 * (1 - Math.abs(out)),
    };
  });
  // The ragged edge: litter that lies half on the earth, thick at the edge and thin to the middle of the road.
  paintStrokes(sheet, LITTER, 0.85, 4200, () => {
    const y = random() * FORM_TILE;
    const inner = random() ** 2 * 0.24;
    const out = (random() < 0.5 ? -1 : 1) * (1.1 - inner);
    return {
      center: { x: roadAt(y) + out * roadHalf(y), y },
      length: between(random, 8, 22),
      width: between(random, 2, 4.5),
      angle: random() * FULL,
      light: random(),
    };
  });
  // The two lanes of the ants: worn smooth and a little darker.
  for (const lane of [-0.3, 0.27]) {
    for (const [width, alpha] of [
      [58, 0.16],
      [34, 0.18],
    ] as const) {
      stroke(context, toneColor(ROAD, -12, alpha), width, () => {
        traceLine(context, roadLine(lane), 0);
      });
    }
  }
  // Grains of earth on the road, each with a small shade.
  const grains = Array.from({ length: 900 }, () => {
    const y = random() * FORM_TILE;
    const out = between(random, -1.02, 1.02);
    return { at: { x: roadAt(y) + out * roadHalf(y), y }, size: between(random, 1, 2.8) };
  });
  fill(context, hsl(26, 30, 10, 0.5), () => {
    for (const { at, size } of grains)
      traceOval(context, { x: at.x + 1.2, y: at.y + 1.5 }, size, size * 0.9, 0, 0);
  });
  fill(context, toneColor(ROAD, 10, 0.85), () => {
    for (const { at, size } of grains) traceOval(context, at, size, size * 0.85, 0, 0);
  });
  return { canvas: softGround(sheet, 0.6, toneColor(SIDE, 0)), tile: FORM_TILE };
}

/** Paints one gnawed leaf: its outline with the bites, the light on its one half, its veins and its pale cut edges. */
function paintGnawedLeaf(
  context: Context,
  random: () => number,
  base: Point,
  angle: number,
  length: number,
  bites: number,
): void {
  const width = length * between(random, 0.5, 0.64);
  const outline = bittenLeaf(random, base, angle, length, width, bites);
  const tone = pick(random, LEAVES, SIDE);
  const lift = between(random, -3, 3);
  const trace = (by: Point) => () => {
    traceLine(
      context,
      outline.map((point) => ({ x: point.x + by.x, y: point.y + by.y })),
      0,
      true,
    );
  };
  fill(context, hsl(70, 30, 3, 0.4), trace({ x: 6, y: 9 }));
  const middle = away(base, angle, length * 0.5);
  fill(
    context,
    glow(context, { x: middle.x - 12, y: middle.y - 16 }, 0, length * 0.75, [
      toneColor(tone, lift + 7),
      toneColor(tone, lift),
      toneColor(tone, lift - 8),
    ]),
    trace({ x: 0, y: 0 }),
  );
  const tip = away(base, angle, length * 0.97);
  stroke(context, toneColor(tone, lift + 15, 0.75), 2.4, () => {
    context.moveTo(base.x, base.y);
    context.lineTo(tip.x, tip.y);
  });
  // The side veins stop before the bites.
  context.save();
  context.beginPath();
  trace({ x: 0, y: 0 })();
  context.clip();
  stroke(context, toneColor(tone, lift + 11, 0.45), 1.2, () => {
    for (let vein = 1; vein < 8; vein++) {
      const from = away(base, angle, (length * vein) / 8.5);
      for (const side of [-1, 1]) {
        const to = away(from, angle + side * 0.85, width * 0.6);
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
      }
    }
  });
  context.restore();
  // The edge catches the light; a fresh cut is pale.
  stroke(context, toneColor(tone, lift + 13, 0.5), 1.3, trace({ x: 0, y: 0 }));
}

/**
 * Paints a plant that the ants cut, from above: broad leaves around its middle, large ones under small ones, with
 * half-round bites in their edges. Of some leaves, only the midrib is left.
 */
function paintGnawedPlant(context: Context, random: () => number, size: number): void {
  for (const [part, count] of [
    [1, 6],
    [0.68, 5],
    [0.38, 3],
  ] as const) {
    for (const angle of fan(random, count, 0.5)) {
      const length = size * part * between(random, 0.8, 1.1);
      const base = away({ x: 0, y: 0 }, angle, size * 0.05);
      if (part === 1 && random() < 0.25) {
        const tip = away(base, angle + 0.1, length * 0.8);
        for (const [color, width, by] of [
          [hsl(70, 30, 3, 0.4), 4, 4],
          [toneColor(LEAVES[0] ?? SIDE, 8), 3.4, 0],
        ] as const) {
          stroke(context, color, width, () => {
            context.moveTo(base.x + by, base.y + by);
            context.quadraticCurveTo(
              (base.x + tip.x) / 2 + 8 + by,
              (base.y + tip.y) / 2 + by,
              tip.x + by,
              tip.y + by,
            );
          });
        }
        continue;
      }
      paintGnawedLeaf(context, random, base, angle, length, Math.floor(between(random, 1, 3.6)));
    }
  }
}

/** Paints a cut piece of a leaf that an ant lost on the road: a half moon with veins, a little curled. */
function paintPiece(context: Context, random: () => number): void {
  const size = between(random, 13, 23);
  const outline = cutPiece(random, size);
  const tone = pick(random, PIECES, ROAD);
  const lift = between(random, -3, 2);
  fill(
    context,
    glow(context, { x: -size * 0.3, y: -size * 0.4 }, 0, size * 1.7, [
      toneColor(tone, lift + 8),
      toneColor(tone, lift),
      toneColor(tone, lift - 8),
    ]),
    () => {
      traceLine(context, outline, 0, true);
    },
  );
  stroke(context, toneColor(tone, lift + 15, 0.6), 1.2, () => {
    const lean = between(random, -0.3, 0.3) * size;
    context.moveTo(0, size * 0.12);
    context.lineTo(lean, -size * 0.45);
    for (const side of [-1, 1]) {
      context.moveTo(lean * 0.4, -size * 0.1);
      context.lineTo(side * size * 0.55, -size * 0.3);
    }
  });
  stroke(context, toneColor(tone, lift + 12, 0.5), 1, () => {
    traceLine(context, outline, 0, true);
  });
}

/** A place on the road, between `least` and `most` of its half width from its middle. */
function onRoad(random: () => number, least: number, most: number): Point {
  const y = random() * FORM_TILE;
  const out = between(random, least, most) * (random() < 0.5 ? -1 : 1);
  return { x: roadAt(y) + out * roadHalf(y), y };
}

/** The middle layer: the gnawed plants at the sides, the cut pieces and some stones on the road. */
function paintThings(random: () => number): Painting {
  const low = thingsSheet();
  const beside = (margin: number) => (place: Point) => Math.abs(across(place)) > margin;
  scatter(low, random, {
    count: 26,
    apart: 130,
    where: (own) => anywhere(own, 20),
    free: beside(1.16),
    reach: 60,
    turned: true,
    paint: (context, own) => {
      paintMossCushion(context, own, between(own, 20, 42), 0.4, FOREST_MOSS);
    },
  });
  scatter(low, random, {
    count: 26,
    apart: 120,
    where: (own) => anywhere(own, 20),
    free: beside(1.12),
    reach: 60,
    turned: true,
    paint: (context, own) => {
      paintGrassTuft(context, own, FOREST_GRASS, 0.5);
    },
  });
  scatter(low, random, {
    count: 14,
    apart: 170,
    where: (own) => anywhere(own, 30),
    free: beside(1.25),
    reach: 70,
    turned: true,
    paint: (context, own) => {
      paintWoodSorrel(context, own, SORREL, 0.4);
    },
  });
  // The pieces that lie on the road: many at its edges, single ones in its middle.
  scatter(low, random, {
    count: 54,
    apart: 44,
    where: (own) => onRoad(own, 0.5, 1.12),
    reach: 30,
    turned: true,
    paint: paintPiece,
  });
  scatter(low, random, {
    count: 30,
    apart: 70,
    where: (own) => onRoad(own, 0, 0.6),
    reach: 30,
    turned: true,
    paint: paintPiece,
  });
  // Stones that the ants walk around.
  scatter(low, random, {
    count: 13,
    apart: 210,
    where: (own) => onRoad(own, 0.55, 1.05),
    reach: 30,
    turned: false,
    paint: (context, own) => {
      const size = between(own, 8, 19);
      const shape = blob(own, { x: 0, y: 0 }, size, 0.18, 9, between(own, 0.7, 0.95));
      paintLump(context, shape, size, { hue: 34, saturation: 8, lightness: 33 }, 0.5);
    },
  });
  // The plants: one at the end of each small path, and others at the sides.
  for (const { end } of PATHS) {
    scatter(low, random, {
      count: 1,
      apart: 0,
      where: () => away(end, end.x < 800 ? Math.PI : 0, 40),
      reach: 220,
      turned: true,
      paint: (context, own) => {
        paintGnawedPlant(context, own, 165);
      },
    });
  }
  scatter(low, random, {
    count: 13,
    apart: 250,
    where: (own) => anywhere(own, 30),
    free: (place) =>
      Math.abs(place.x - roadAt(place.y)) > roadHalf(place.y) + 120 &&
      PATHS.every(({ end }) => Math.hypot(end.x - place.x, end.y - place.y) > 290),
    reach: 190,
    turned: true,
    paint: (context, own) => {
      paintGnawedPlant(context, own, between(own, 95, 145));
    },
  });
  castShade(low, SHADE, { x: 4, y: 6 }, 0.55);
  const spots = cosmeticRandom(9331);
  paintPools(low, spots, {
    color: (alpha) => hsl(46, 40, 70, alpha),
    strength: 0.1,
    pools: Array.from({ length: 7 }, (_, index) => ({
      center: { x: between(spots, 200, 1400), y: ((index + spots()) * FORM_TILE) / 7 },
      radius: between(spots, 150, 260),
    })),
    mode: "source-atop",
  });
  return { canvas: low.canvas, tile: FORM_TILE };
}

/**
 * The leafcutter ants on their road: two lines. In each line, the ants with their leaves walk up the field, to their
 * mother, and the ants with no load come back down next to them. Small lines go to the plants that they cut now.
 * The road repeats with the floor: at the seam of the tile, the ants of the one lane go over to the other lane.
 */
function workersOf(): Workers {
  const look = {
    speed: 24,
    opacity: 1,
    load: "leaf",
    walker: "ant",
    gait: null,
  } as const;
  const lines: Trail[] = [-0.3, 0.27].map((lane, index) => {
    const shift = index * 900;
    const points = Array.from({ length: 65 }, (_, step) => {
      const y = FORM_TILE + shift - step * 50;
      return { x: roadAt(y) + roadHalf(y) * lane, y };
    });
    return trailAlong(smoothPath(points, 4), {
      ...look,
      gap: 26,
      ends: "turn",
      size: 1.75,
      spacing: { least: 34, most: 92 },
      carriers: 0.8,
      carried: "out",
    });
  });
  const small = PATHS.map((path) =>
    trailAlong(pathLine(path), {
      ...look,
      gap: 15,
      ends: "holes",
      size: 1.5,
      spacing: { least: 30, most: 70 },
      carriers: 0.9,
      carried: "back",
    }),
  );
  return workersOn(FORM_TILE, [...lines, ...small], TRAIL_SEED);
}

/** A twig with broad, gnawed leaves that reaches in from an edge, dark and near. */
function growGnawed(
  sheet: Sheet,
  random: () => number,
  start: Point,
  angle: number,
  length: number,
): void {
  const { context, tile } = sheet;
  const leaves = Array.from({ length: 3 }, (_, index) => {
    const base = away(start, angle, length * (0.1 + index * 0.22));
    const turn = angle + (index % 2 === 0 ? 1 : -1) * between(random, 0.2, 0.7);
    return bittenLeaf(random, base, turn, length * 0.75, length * 0.36, 3);
  });
  const light = between(random, 8, 12);
  for (const shift of wrapShifts(start.y, length * 1.5, tile)) {
    for (const outline of leaves) {
      fill(context, hsl(100, 30, light), () => {
        traceLine(context, outline, shift, true);
      });
      stroke(context, hsl(92, 30, light + 9, 0.6), 3, () => {
        const [from] = outline;
        const tip = outline[BITTEN_STEPS];
        if (from === undefined || tip === undefined) return;
        context.moveTo(from.x, from.y + shift);
        context.lineTo(tip.x, tip.y + shift);
      });
    }
  }
}

/** The lights of the road: the sun, a little weaker than at the edge of the forest. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fff4e2", strength: 2.1, from: [-0.6, 0.8, 1] }],
  around: { color: "#f3efe2", strength: 0.9 },
};

/** The form "leafroad": the road of the leafcutter ants. */
export const LEAFROAD_ART: SceneArt = {
  ground: { paint: paintFloor, speed: FLOOR_SPEED },
  plants: { paint: paintThings, speed: FLOOR_SPEED },
  workers: workersOf,
  fliers: null,
  near: (random) =>
    paintEdgeTwigs(random, {
      tile: 2800,
      count: 6,
      lengths: [240, 340],
      grow: growGnawed,
      shade: SHADE,
    }),
  blur: (random) => paintShafts(random, { count: 3, hue: 50, saturation: 52, strength: 0.07 }),
  haze: new Color(0.04, 0.034, 0.016),
  lights: LIGHTS,
  dust: 0.25,
};
