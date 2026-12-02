import { away, between, FULL, type Point, type Tone } from "./paint-shapes.ts";
import { smoothPath, trailAlong, wrap, type Trail } from "./workers.ts";

/**
 * The math of the painted picnic only: the plan of the meadow (four blankets with lawn between them), the outlines and
 * the patterns of the blankets, the places of the things, a bunch of grapes, the trails of the ants and the colors.
 * It has no canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 */

/** The ground and the things on it repeat after this length: four blankets and four strips of lawn. */
export const PICNIC_TILE = 4800;

/** One stripe of the pattern of a blanket: it repeats after the period of the pattern. */
export type Band = { offset: number; width: number; tone: Tone; alpha: number };

/**
 * The pattern of a blanket: a base color, stripes along the blanket, and the hem. `crossed`: the stripes also go
 * across the blanket (checks). `fringe`: the two short ends have a fringe.
 */
export type Plaid = {
  base: Tone;
  bands: Band[];
  period: number;
  crossed: boolean;
  hem: Tone;
  fringe: boolean;
};

/**
 * The patterns of the four blankets. They are darker than the figures and not red: Seven is red, many enemies are
 * red brown, the enemy shots are hot pink and the pollen is golden. Thus no blanket is red and white, and each base
 * color is gray and dull. The four blankets have four colors: blue and cream checks, a gray brown wool with dark
 * stripes, cream with broad sage stripes, and large slate blue checks.
 */
export const GINGHAM: Plaid = {
  base: { hue: 40, saturation: 16, lightness: 40 },
  bands: [{ offset: 0, width: 40, tone: { hue: 216, saturation: 34, lightness: 24 }, alpha: 0.45 }],
  period: 80,
  crossed: true,
  hem: { hue: 218, saturation: 32, lightness: 17 },
  fringe: false,
};

export const TARTAN: Plaid = {
  base: { hue: 30, saturation: 12, lightness: 31 },
  bands: [
    { offset: 0, width: 64, tone: { hue: 222, saturation: 24, lightness: 18 }, alpha: 0.6 },
    { offset: 92, width: 5, tone: { hue: 40, saturation: 18, lightness: 58 }, alpha: 0.35 },
    { offset: 118, width: 24, tone: { hue: 188, saturation: 24, lightness: 24 }, alpha: 0.45 },
  ],
  period: 176,
  crossed: true,
  hem: { hue: 26, saturation: 14, lightness: 20 },
  fringe: true,
};

export const STRIPES: Plaid = {
  base: { hue: 40, saturation: 14, lightness: 40 },
  bands: [
    { offset: 0, width: 72, tone: { hue: 140, saturation: 16, lightness: 27 }, alpha: 0.75 },
    { offset: 90, width: 6, tone: { hue: 220, saturation: 28, lightness: 18 }, alpha: 0.6 },
  ],
  period: 160,
  crossed: false,
  hem: { hue: 140, saturation: 16, lightness: 20 },
  fringe: true,
};

export const BUFFALO: Plaid = {
  base: { hue: 208, saturation: 14, lightness: 36 },
  bands: [{ offset: 0, width: 90, tone: { hue: 212, saturation: 24, lightness: 20 }, alpha: 0.55 }],
  period: 180,
  crossed: true,
  hem: { hue: 212, saturation: 24, lightness: 16 },
  fringe: false,
};

/** A blanket on the lawn: its middle in the tile, its turn, its size and its pattern. */
export type Blanket = {
  center: Point;
  angle: number;
  /** The width from its left edge to its right edge, and the length from its top end to its bottom end. */
  across: number;
  along: number;
  plaid: Plaid;
  /** Makes the waves of its edges and its folds its own. */
  phase: number;
};

/**
 * The four blankets of the tile, each of its own size, turn and color. No blanket people have is endless: each
 * blanket has four edges, and lawn lies between them. Each blanket stays inside the tile: the seam of the tile is on
 * the lawn.
 */
export const BLANKETS: Blanket[] = [
  { center: { x: 820, y: 650 }, angle: 0.07, across: 1060, along: 880, plaid: GINGHAM, phase: 0.4 },
  { center: { x: 700, y: 1905 }, angle: -0.11, across: 980, along: 820, plaid: TARTAN, phase: 2.2 },
  {
    center: { x: 880, y: 3120 },
    angle: 0.05,
    across: 1000,
    along: 860,
    plaid: STRIPES,
    phase: 1.1,
  },
  { center: { x: 760, y: 4262 }, angle: -0.06, across: 940, along: 760, plaid: BUFFALO, phase: 3 },
];

/** The colors of the lawn around the blankets: the green of the garden, a little darker. */
export const LAWN_TONES: Tone[] = [
  { hue: 104, saturation: 34, lightness: 20 },
  { hue: 112, saturation: 30, lightness: 17 },
  { hue: 96, saturation: 30, lightness: 23 },
];

/** The colors of the food and of the things on the blankets. None is pink and none is golden, and all are dull. */
export const FOOD_TONES = {
  plate: { hue: 210, saturation: 8, lightness: 64 },
  bread: { hue: 32, saturation: 40, lightness: 52 },
  crumb: { hue: 32, saturation: 34, lightness: 48 },
  crust: { hue: 26, saturation: 42, lightness: 36 },
  lettuce: { hue: 96, saturation: 40, lightness: 36 },
  cheese: { hue: 42, saturation: 36, lightness: 60 },
  salami: { hue: 356, saturation: 34, lightness: 30 },
  cucumber: { hue: 104, saturation: 30, lightness: 30 },
  chocolate: { hue: 18, saturation: 34, lightness: 22 },
  cream: { hue: 36, saturation: 26, lightness: 74 },
  cheesecake: { hue: 40, saturation: 32, lightness: 64 },
  pastry: { hue: 30, saturation: 38, lightness: 44 },
  blueberry: { hue: 232, saturation: 26, lightness: 22 },
  sponge: { hue: 38, saturation: 34, lightness: 56 },
  grape: { hue: 266, saturation: 20, lightness: 30 },
  apple: { hue: 76, saturation: 28, lightness: 34 },
  appleRed: { hue: 358, saturation: 36, lightness: 30 },
  appleYellow: { hue: 52, saturation: 36, lightness: 46 },
  flesh: { hue: 44, saturation: 28, lightness: 64 },
  juice: { hue: 30, saturation: 36, lightness: 40 },
  napkin: { hue: 40, saturation: 10, lightness: 56 },
  metal: { hue: 210, saturation: 6, lightness: 54 },
  wood: { hue: 26, saturation: 26, lightness: 26 },
  wicker: { hue: 32, saturation: 36, lightness: 36 },
  pasta: { hue: 42, saturation: 34, lightness: 56 },
  carrot: { hue: 24, saturation: 44, lightness: 42 },
  box: { hue: 200, saturation: 8, lightness: 70 },
  beer: { hue: 28, saturation: 50, lightness: 20 },
  label: { hue: 40, saturation: 16, lightness: 56 },
  crate: { hue: 150, saturation: 26, lightness: 20 },
} satisfies Record<string, Tone>;

/** The colors of the paper cups: each cup has one of them. */
export const CUP_TONES: Tone[] = [
  { hue: 186, saturation: 16, lightness: 42 },
  { hue: 214, saturation: 22, lightness: 44 },
  { hue: 130, saturation: 16, lightness: 40 },
  { hue: 210, saturation: 6, lightness: 58 },
  { hue: 262, saturation: 16, lightness: 44 },
];

/** The colors of the lids of the food boxes: each box has one of them. */
export const LID_TONES: Tone[] = [
  { hue: 186, saturation: 24, lightness: 38 },
  { hue: 214, saturation: 28, lightness: 40 },
  { hue: 130, saturation: 20, lightness: 36 },
  { hue: 262, saturation: 16, lightness: 42 },
];

/** A place in the coordinates of a blanket (x across it, y along it, from its middle) as a place in the tile. */
export function toTile(blanket: Blanket, local: Point): Point {
  const cos = Math.cos(blanket.angle);
  const sin = Math.sin(blanket.angle);
  return {
    x: blanket.center.x + local.x * cos - local.y * sin,
    y: blanket.center.y + local.x * sin + local.y * cos,
  };
}

/** A place in the tile as a place in the coordinates of a blanket. */
export function toBlanket(blanket: Blanket, point: Point): Point {
  const cos = Math.cos(blanket.angle);
  const sin = Math.sin(blanket.angle);
  const dx = point.x - blanket.center.x;
  const dy = point.y - blanket.center.y;
  return { x: dx * cos + dy * sin, y: -dx * sin + dy * cos };
}

/** True if the place in the tile is on the blanket, or nearer to it than `margin` (a negative margin: well inside). */
export function onBlanket(blanket: Blanket, point: Point, margin = 0): boolean {
  const local = toBlanket(blanket, point);
  return (
    Math.abs(local.x) <= blanket.across / 2 + margin &&
    Math.abs(local.y) <= blanket.along / 2 + margin
  );
}

/** The highest and the lowest y in the tile that the blanket reaches. */
export function blanketSpan(blanket: Blanket): { top: number; bottom: number } {
  const half =
    (Math.abs(Math.sin(blanket.angle)) * blanket.across +
      Math.abs(Math.cos(blanket.angle)) * blanket.along) /
    2;
  return { top: blanket.center.y - half, bottom: blanket.center.y + half };
}

/** How far an edge of a blanket waves out (+) or in (-), at the part `part` (0 to 1) of the edge. 0 at the corners. */
function edgeWave(part: number, length: number, phase: number): number {
  const turn = (part * length) / 160;
  return (
    Math.sin(Math.PI * part) * (6 * Math.sin(turn + phase) + 2.5 * Math.sin(2.7 * turn + 2 * phase))
  );
}

/**
 * The outline of a blanket in its own coordinates: around its four edges, with small waves as cloth on grass, and
 * sharp corners. The points are about 16 field units apart.
 */
export function blanketOutline(blanket: Blanket): Point[] {
  const { across, along, phase } = blanket;
  const halfX = across / 2;
  const halfY = along / 2;
  const sides = [
    { from: { x: -halfX, y: -halfY }, to: { x: halfX, y: -halfY }, out: { x: 0, y: -1 } },
    { from: { x: halfX, y: -halfY }, to: { x: halfX, y: halfY }, out: { x: 1, y: 0 } },
    { from: { x: halfX, y: halfY }, to: { x: -halfX, y: halfY }, out: { x: 0, y: 1 } },
    { from: { x: -halfX, y: halfY }, to: { x: -halfX, y: -halfY }, out: { x: -1, y: 0 } },
  ];
  const points: Point[] = [];
  sides.forEach(({ from, to, out }, index) => {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.max(Math.round(length / 16), 1);
    for (let step = 0; step < steps; step++) {
      const part = step / steps;
      const wave = edgeWave(part, length, phase + index * 1.3);
      points.push({
        x: from.x + (to.x - from.x) * part + out.x * wave,
        y: from.y + (to.y - from.y) * part + out.y * wave,
      });
    }
  });
  return points;
}

/** The tops of the stripes of a pattern, in the coordinates of a blanket, from before `from` to after `to`. */
export function bandStarts(plaid: Plaid, band: Band, from: number, to: number): number[] {
  const first = Math.floor((from - band.offset - band.width) / plaid.period) + 1;
  const starts: number[] = [];
  for (let start = first * plaid.period + band.offset; start < to; start += plaid.period) {
    starts.push(start);
  }
  return starts;
}

/**
 * The light of the folds of a blanket at the place `y` along it, from -1 (in the shade of a fold) to 1 (on the top of
 * a fold). The folds are long and soft.
 */
export function foldLight(y: number, phase: number): number {
  const turn = y / 160;
  return 0.65 * Math.sin(turn + phase) + 0.35 * Math.sin(2.3 * turn + 1.7 * phase);
}

/** The kinds of things of the picnic. */
export type ThingKind =
  | "basket"
  | "crate"
  | "sandwich"
  | "cake"
  | "grapes"
  | "box"
  | "cup"
  | "bottle"
  | "napkin"
  | "apple"
  | "cutlery"
  | "caps"
  | "core";

/** How far each kind of thing reaches from its middle, in field units. */
export const THING_REACH: Record<ThingKind, number> = {
  basket: 160,
  crate: 100,
  sandwich: 64,
  cake: 58,
  grapes: 62,
  box: 100,
  cup: 88,
  bottle: 64,
  napkin: 56,
  apple: 52,
  cutlery: 66,
  caps: 30,
  core: 18,
};

/** A thing of the picnic: its kind, its middle in the tile and its turn. */
export type Thing = { kind: ThingKind; center: Point; angle: number };

/** The kinds of food: the ants walk to them. */
export function isFood(kind: ThingKind): boolean {
  return (
    kind === "sandwich" ||
    kind === "cake" ||
    kind === "grapes" ||
    kind === "apple" ||
    kind === "box"
  );
}

/** The things on each blanket, in the order in which they get a place. */
export const BLANKET_THINGS: ThingKind[][] = [
  ["basket", "sandwich", "cake", "grapes", "cup", "sandwich", "box", "cutlery", "napkin", "bottle"],
  ["cake", "sandwich", "box", "cup", "apple", "cutlery", "bottle", "napkin"],
  ["basket", "grapes", "sandwich", "cake", "cup", "cup", "box", "bottle", "apple"],
  ["sandwich", "cake", "cutlery", "cup", "napkin", "bottle", "apple"],
];

/** The things that fell on the lawn, or that the wind took there. */
export const LAWN_THINGS: ThingKind[] = [
  "crate",
  "core",
  "napkin",
  "caps",
  "core",
  "bottle",
  "caps",
  "apple",
];

/** The free room between two things, in field units. */
const ROOM = 36;

/** The distance between two places in the tile. The tile repeats: the distance over the seam counts too. */
function apart(one: Point, two: Point, tile: number): number {
  const dy = wrap(two.y - one.y + tile / 2, tile) - tile / 2;
  return Math.hypot(two.x - one.x, dy);
}

/**
 * The things of the picnic: on each blanket, its things at random places all over it, and some things on the lawn.
 * No thing touches another one, and each thing on a blanket stays on it, away from its hem.
 * A thing that finds no free place after many tries is left out.
 */
export function placeThings(random: () => number, tile: number): Thing[] {
  const things: Thing[] = [];
  const free = (kind: ThingKind, center: Point) =>
    things.every(
      (other) =>
        apart(other.center, center, tile) > THING_REACH[other.kind] + THING_REACH[kind] + ROOM,
    );
  BLANKETS.forEach((blanket, index) => {
    for (const kind of BLANKET_THINGS[index] ?? []) {
      const reach = THING_REACH[kind] + 40;
      for (let tries = 0; tries < 300; tries++) {
        const local = {
          x: between(random, -blanket.across / 2 + reach, blanket.across / 2 - reach),
          y: between(random, -blanket.along / 2 + reach, blanket.along / 2 - reach),
        };
        const center = toTile(blanket, local);
        if (free(kind, center)) {
          things.push({ kind, center, angle: random() * FULL });
          break;
        }
      }
    }
  });
  for (const kind of LAWN_THINGS) {
    const reach = THING_REACH[kind];
    for (let tries = 0; tries < 300; tries++) {
      const center = { x: between(random, 160, 1440), y: random() * tile };
      const lawn = BLANKETS.every(
        (blanket) =>
          !onBlanket(blanket, center, reach + 30) &&
          !onBlanket(blanket, { x: center.x, y: center.y + tile }, reach + 30) &&
          !onBlanket(blanket, { x: center.x, y: center.y - tile }, reach + 30),
      );
      if (lawn && free(kind, center)) {
        things.push({ kind, center, angle: random() * FULL });
        break;
      }
    }
  }
  return things;
}

/** A small round piece (a grape, a crumb): its middle and its radius. */
export type Dot = { center: Point; radius: number };

/**
 * A bunch of grapes from above: `count` grapes around `center`, a long bunch in the direction `angle`. The stem is at
 * the wide end, in the direction `angle + PI`. The grapes are packed close: each one may hide a third of its
 * neighbor. The list starts with the low grapes at the outside of the bunch and ends with the high grapes along its
 * middle: a painter that paints them in this order paints the high grapes over the low ones. A bunch that is full
 * stops early: it can have fewer grapes.
 */
export function grapeBunch(
  random: () => number,
  center: Point,
  angle: number,
  count: number,
): Dot[] {
  const grapes: { dot: Dot; height: number }[] = [];
  let tries = 0;
  while (grapes.length < count && tries < count * 60) {
    tries += 1;
    // -1 at the stem, 1 at the tip.
    const along = between(random, -1, 1);
    // The bunch is wide at the stem and narrow at its tip.
    const wide = 24 * (1 - 0.32 * (along + 1));
    const side = between(random, -1, 1);
    const place = away(away(center, angle, along * 38), angle + Math.PI / 2, side * wide);
    const radius = between(random, 6.5, 8) * (1 - 0.12 * (along + 1));
    const fits = grapes.every(
      ({ dot }) =>
        Math.hypot(dot.center.x - place.x, dot.center.y - place.y) > (dot.radius + radius) * 0.72,
    );
    if (fits) grapes.push({ dot: { center: place, radius }, height: 1 - Math.abs(side) });
  }
  return grapes.toSorted((one, two) => one.height - two.height).map(({ dot }) => dot);
}

/**
 * The crumbs around a piece of food: `count` small pieces in a ring from `near` to `far` around `center`, with their
 * sizes.
 */
export function crumbsAround(
  random: () => number,
  center: Point,
  near: number,
  far: number,
  count: number,
): Dot[] {
  return Array.from({ length: count }, () => ({
    center: away(center, random() * FULL, between(random, near, far)),
    radius: between(random, 1.5, 3.5),
  }));
}

/**
 * The holes of three ant nests in the lawn, in three of the four strips of lawn between the blankets. The ants of each
 * nest come out of the hole and walk to food on the two blankets next to it.
 */
export const NEST_HOLES: Point[] = [
  { x: 430, y: 1282 },
  { x: 420, y: 3714 },
  { x: 1180, y: 4790 },
];

/**
 * The trails of the ants of the picnic. From each hole, one trail goes up to the nearest food on the blanket above
 * it, and one goes down to the nearest food on the blanket below it. The ants walk out with nothing, and they carry
 * crumbs back to the hole. The points can be out of the tile: the floor repeats.
 */
export function picnicTrails(random: () => number, things: Thing[], tile: number): Trail[] {
  const trails: Trail[] = [];
  const foods = things.filter(
    (thing) => isFood(thing.kind) && BLANKETS.some((blanket) => onBlanket(blanket, thing.center)),
  );
  for (const hole of NEST_HOLES) {
    for (const direction of [-1, 1]) {
      let best: { food: Thing; end: Point; distance: number } | null = null;
      for (const food of foods) {
        const dy = wrap(food.center.y - hole.y + tile / 2, tile) - tile / 2;
        if (Math.sign(dy) !== direction) continue;
        const end = { x: food.center.x, y: hole.y + dy };
        const distance = Math.hypot(end.x - hole.x, dy);
        if (best === null || distance < best.distance) best = { food, end, distance };
      }
      if (best === null) continue;
      const { food, end } = best;
      // The trail ends on the food, at the side that faces the hole.
      const toHole = Math.atan2(hole.y - end.y, hole.x - end.x);
      const last = away(end, toHole, THING_REACH[food.kind] * 0.3);
      const bend = between(random, -60, 60);
      const across = toHole + Math.PI / 2;
      const control = [
        hole,
        away(hole, toHole + Math.PI, 20),
        away(
          { x: hole.x + (last.x - hole.x) * 0.4, y: hole.y + (last.y - hole.y) * 0.4 },
          across,
          bend,
        ),
        away(
          { x: hole.x + (last.x - hole.x) * 0.75, y: hole.y + (last.y - hole.y) * 0.75 },
          across,
          -bend * 0.5,
        ),
        last,
      ];
      trails.push(
        trailAlong(smoothPath(control, 16), {
          gap: 7,
          ends: "turn",
          speed: between(random, 12, 16),
          opacity: 1,
          spacing: { least: 12, most: 34 },
          carriers: 0.5,
          load: "grain",
          carried: "back",
          walker: "ant",
          gait: null,
        }),
      );
    }
  }
  return trails;
}
