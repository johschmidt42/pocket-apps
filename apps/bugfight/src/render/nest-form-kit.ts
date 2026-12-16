import { waveAt, type Wave } from "./forest-form-shapes.ts";
import { FORM_TILE, floorSheet, paintStrokes, type Clouds } from "./forest-kit.ts";
import {
  createSheet,
  drawMoved,
  fill,
  FULL,
  glow,
  paintLump,
  shadeOf,
  soften,
  stroke,
  traceBlade,
  traceBlob,
  traceLeaf,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blade,
  blob,
  hsl,
  leaf,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import { smoothPath, type TrailLook } from "./workers.ts";

/**
 * The tools that the forms of the ant nest share (`nest-forms.ts`): the places of chapter 1 around the nest, in the sun,
 * as the painted map of the chapter shows them. Sandy earth with the worn trails of the ants, grass at the edges, dug
 * pits with crumbly walls, stones, twigs, needles and dry leaves. The insects are small: a stone is a boulder, and a
 * blade of grass is a long green band. All is seen from above, with the light from the top left. The floor, the pools of
 * light and the scatter of things come from `forest-kit.ts`.
 * Nothing is pink (the enemy shots) and nothing is golden (the pollen). The sand stays darker than the flying ant
 * (#b04a2b, 43 % lightness) and much duller: the red and brown enemies show on it.
 */

export type Context = CanvasRenderingContext2D;
type Random = () => number;

/** The speed of the floor of each form, and of all things that lie on it, in field units per second. */
export const NEST_FORM_SPEED = 30;

/** The tile of the floor of each form, in field units. */
export const NEST_TILE = FORM_TILE;

/** The dry, warm sand of the ground around the nest: the base of most forms. */
export const SAND: Tone = { hue: 33, saturation: 32, lightness: 36 };

/** The clouds of color in the sand: lighter dry patches, darker damp ones, and some gray. */
export const SAND_TONES: Tone[] = [
  { hue: 35, saturation: 34, lightness: 40 },
  { hue: 30, saturation: 30, lightness: 31 },
  { hue: 38, saturation: 28, lightness: 38 },
  { hue: 28, saturation: 26, lightness: 28 },
  { hue: 40, saturation: 18, lightness: 34 },
];

/** The strokes of the grains of sand, from dark to light. */
export const GRAIN_TONES: Tone[] = [
  { hue: 26, saturation: 26, lightness: 23 },
  { hue: 30, saturation: 28, lightness: 30 },
  { hue: 34, saturation: 30, lightness: 37 },
  { hue: 37, saturation: 30, lightness: 42 },
  { hue: 40, saturation: 26, lightness: 46 },
];

/** The fresh grass at the edges, from its dark base to its light tips. */
/**
 * The green of the clover in the grass of the nest. The clover of the picnic (`paintClover`) is bright and blue green
 * beside the darker, yellow green grass here: it seemed to glow. This green is near the hue of the grass, and darker.
 */
export const NEST_CLOVER: Tone = { hue: 110, saturation: 30, lightness: 26 };

export const GRASS_TONES: Tone[] = [
  { hue: 100, saturation: 36, lightness: 16 },
  { hue: 94, saturation: 38, lightness: 21 },
  { hue: 88, saturation: 40, lightness: 26 },
  { hue: 80, saturation: 38, lightness: 31 },
  { hue: 72, saturation: 34, lightness: 36 },
];

/** The stones: gray with a little warmth, and some cool blue gray, as on the map. */
export const STONE_TONES: Tone[] = [
  { hue: 30, saturation: 6, lightness: 46 },
  { hue: 212, saturation: 7, lightness: 44 },
  { hue: 26, saturation: 10, lightness: 39 },
  { hue: 200, saturation: 5, lightness: 52 },
];

/** Dry leaves: brown, ochre and a dull red brown. */
export const LEAF_TONES: Tone[] = [
  { hue: 28, saturation: 40, lightness: 30 },
  { hue: 34, saturation: 36, lightness: 36 },
  { hue: 20, saturation: 36, lightness: 26 },
  { hue: 44, saturation: 26, lightness: 38 },
];

/** Twigs and needles: dry gray brown bark. */
export const TWIG: Tone = { hue: 24, saturation: 24, lightness: 24 };
export const NEEDLE: Tone = { hue: 26, saturation: 34, lightness: 30 };

/** The color of all shade on the sand: a very dark warm brown. */
export const SHADE = hsl(26, 40, 5);

/** The middle of a thing that a painter draws in its own units. */
const ORIGIN: Point = { x: 0, y: 0 };

/** How the workers of an ant trail of the nest walk: out of their hole, to the far end, and back. */
export const NEST_ANTS: TrailLook = {
  ends: "turn",
  gap: 7,
  speed: 15,
  size: 1.1,
  opacity: 1,
  spacing: { least: 10, most: 26 },
  carriers: 0.35,
  load: "grain",
  carried: "back",
  walker: "ant",
  gait: null,
};

/** Draws a thing with its middle at `center`, turned by `angle`: its painter works in the units of the thing. */
export function at(context: Context, center: Point, angle: number, draw: () => void): void {
  context.save();
  context.translate(center.x, center.y);
  context.rotate(angle);
  draw();
  context.restore();
}

/** Clips all that `draw` paints to the outline that `trace` adds to the path. */
export function within(context: Context, trace: () => void, draw: () => void): void {
  context.save();
  context.beginPath();
  trace();
  context.clip();
  draw();
  context.restore();
}

/**
 * The sheet of a sandy floor: the color `base`, soft clouds of color, what `more` adds under the blur, and then many
 * fine strokes of the grains of sand. Most forms start with it.
 */
export function sandSheet(
  random: Random,
  base: Tone,
  clouds: Clouds[],
  grains: { tones: Tone[]; count: number; alpha: number },
  more?: (under: Sheet) => void,
): Sheet {
  const sheet = floorSheet(random, base, clouds, more);
  paintStrokes(sheet, grains.tones, grains.alpha, grains.count, () => ({
    center: { x: random() * WIDTH, y: random() * sheet.tile },
    length: between(random, 4, 12),
    width: between(random, 2.4, 5),
    angle: random() * FULL,
    light: random(),
  }));
  return sheet;
}

/** Small cracks of dry earth: thin dark lines that fork. `where` gives the place of a crack. */
export function paintCracks(
  sheet: Sheet,
  random: Random,
  count: number,
  where: (random: Random) => Point,
  color: string,
): void {
  const { context, tile } = sheet;
  for (let index = 0; index < count; index++) {
    const start = where(random);
    const points = [start];
    let angle = random() * FULL;
    for (let step = 0; step < 6; step++) {
      angle += between(random, -0.7, 0.7);
      points.push(away(points[points.length - 1] ?? start, angle, between(random, 8, 22)));
    }
    const fork = points[2] ?? start;
    const branch = [fork, away(fork, angle + 1.2, between(random, 10, 24))];
    stroke(context, color, between(random, 1, 1.8), () => {
      for (const shift of wrapShifts(start.y, 150, tile)) {
        traceLine(context, points, shift);
        traceLine(context, branch, shift);
      }
    });
  }
}

/**
 * Paints the worn trails of the ants on a floor: on each path, the sand is packed by many feet. A soft lighter band with
 * a thin darker groove at its two sides, as the trails on the painted map. `width` is the width of the band.
 */
export function paintWornTrails(sheet: Sheet, paths: Point[][], tone: Tone, width: number): void {
  const { context, tile } = sheet;
  const soft = createSheet(512, 1024, tile);
  for (const path of paths) {
    const ys = path.map(({ y }) => y);
    const middle = (Math.min(...ys) + Math.max(...ys)) / 2;
    const reach = (Math.max(...ys) - Math.min(...ys)) / 2 + width * 2;
    for (const shift of wrapShifts(middle, reach, tile)) {
      stroke(soft.context, toneColor(tone, -9, 0.5), width * 1.35, () => {
        traceLine(soft.context, path, shift);
      });
      stroke(soft.context, toneColor(tone, 6, 0.75), width, () => {
        traceLine(soft.context, path, shift);
      });
      stroke(soft.context, toneColor(tone, 9, 0.5), width * 0.4, () => {
        traceLine(soft.context, path, shift);
      });
    }
  }
  context.globalAlpha = 0.55;
  context.drawImage(soften(soft, 1.2), 0, 0, WIDTH, tile);
  context.globalAlpha = 1;
}

/** One edge of grass: which side, and how far its foot comes into the field at a height (it fits at the seam). */
export type GrassEdge = { right: boolean; reach: number; waves: Wave[] };

/** The x of the foot of the grass at the height `y`: where the grass ends and the sand starts. */
export function grassFoot(edge: GrassEdge, y: number, tile: number): number {
  const inset = Math.max(edge.reach + waveAt(y, tile, edge.waves), 0);
  return edge.right ? WIDTH - inset : inset;
}

/** True if a place is in the grass of one of the edges, with `margin` more. */
export function inGrass(edges: GrassEdge[], place: Point, tile: number, margin = 0): boolean {
  return edges.some((edge) => {
    const foot = grassFoot(edge, place.y, tile);
    return edge.right ? place.x > foot - margin : place.x < foot + margin;
  });
}

/**
 * Paints the grass at the edges of a floor, as the painted map has it: a carpet of short blades seen from above, with a
 * ragged foot. Single blades reach out of it over the sand, and the sand under the foot is a little darker. The light
 * of the blades comes from the top left.
 */
export function paintGrassEdges(
  sheet: Sheet,
  random: Random,
  edges: GrassEdge[],
  tones: Tone[] = GRASS_TONES,
): void {
  const { context, tile } = sheet;
  const step = 8;
  for (const edge of edges) {
    // The dark damp foot of the grass, soft.
    const under = createSheet(256, 512, tile);
    fill(under.context, hsl(30, 30, 8, 0.4), () => {
      under.context.moveTo(edge.right ? WIDTH + 40 : -40, -40);
      for (let y = -40; y <= tile + 40; y += step) {
        const foot = grassFoot(edge, y, tile);
        under.context.lineTo(foot + (edge.right ? -26 : 26), y);
      }
      under.context.lineTo(edge.right ? WIDTH + 40 : -40, tile + 40);
      under.context.closePath();
    });
    context.drawImage(soften(under, 4), 0, 0, WIDTH, tile);
    // The carpet: the base color, then many blades.
    const base = tones[1] ?? GRASS_TONES[1] ?? SAND;
    fill(context, toneColor(base, 0), () => {
      context.moveTo(edge.right ? WIDTH + 40 : -40, -40);
      for (let y = -40; y <= tile + 40; y += step) {
        const foot = grassFoot(edge, y, tile) + between(random, -4, 4);
        context.lineTo(foot, y);
      }
      context.lineTo(edge.right ? WIDTH + 40 : -40, tile + 40);
      context.closePath();
    });
  }
  const groups = tones.map((): ReturnType<typeof blade>[] => []);
  const placed = tile * edges.reduce((sum, edge) => sum + edge.reach, 0) * 0.014;
  for (let index = 0; index < placed; index++) {
    const edge = edges[Math.floor(random() * edges.length)];
    if (edge === undefined) continue;
    const y = random() * tile;
    const foot = grassFoot(edge, y, tile);
    // Most blades in the carpet, some at its ragged foot, out over the sand.
    const into = (random() ** 0.7 * (edge.reach + 60) - 34) * (edge.right ? 1 : -1);
    const x = foot + into;
    const length = between(random, 14, 36);
    const angle = (edge.right ? Math.PI : 0) + between(random, -1.6, 1.6);
    const light = Math.min(
      Math.max(random() * 0.8 + (into * (edge.right ? -1 : 1)) / 400, 0),
      0.99,
    );
    groups[Math.floor(light * tones.length)]?.push(
      blade({ x, y }, angle, length, between(random, 2.2, 4.2), 3, between(random, -5, 5)),
    );
  }
  // A canvas is slow with many shapes in one path: each path has at most 300 blades.
  groups.forEach((blades, index) => {
    const tone = tones[index] ?? SAND;
    for (let from = 0; from < blades.length; from += 300) {
      fill(context, toneColor(tone, 0, 0.9), () => {
        for (const one of blades.slice(from, from + 300)) {
          for (const shift of wrapShifts(one.left.y, 50, tile)) traceBlade(context, one, shift);
        }
      });
    }
  });
}

/** A random place on the sand: not in the grass, and at least `inset` from the two sides. */
export function onSand(random: Random, edges: GrassEdge[], inset = 40): Point {
  for (let tries = 0; tries < 30; tries++) {
    const place = { x: between(random, inset, WIDTH - inset), y: random() * NEST_TILE };
    if (!inGrass(edges, place, NEST_TILE, 20)) return place;
  }
  return { x: WIDTH / 2, y: random() * NEST_TILE };
}

/** A random place in the grass of the edges. */
export function onGrass(random: Random, edges: GrassEdge[]): Point {
  const edge = edges[Math.floor(random() * edges.length)];
  const y = random() * NEST_TILE;
  if (edge === undefined) return { x: 40, y };
  const foot = grassFoot(edge, y, NEST_TILE);
  const into = random() * Math.max(edge.reach - 30, 10);
  return { x: edge.right ? foot + into : foot - into, y };
}

/** Paints a stone from above, at (0, 0): a lump with volume, and fine pits. `size` is its radius. */
export function paintStone(context: Context, random: Random, size: number, tone?: Tone): void {
  const own = tone ?? pick(random, STONE_TONES, SAND);
  const shape = blob(random, ORIGIN, size, 0.16, 10, between(random, 0.62, 0.95), random() * FULL);
  paintLump(context, shape, size, own, 0.7);
  if (size < 14) return;
  within(
    context,
    () => {
      traceBlob(context, shape, 0);
    },
    () => {
      for (const [lift, by] of [
        [-12, 0],
        [12, -1],
      ] as const) {
        fill(context, toneColor(own, lift, 0.35), () => {
          for (let pit = 0; pit < size * 1.4; pit++) {
            const place = away(ORIGIN, random() * FULL, size * Math.sqrt(random()));
            traceOval(context, { x: place.x + by, y: place.y + by }, 1.4, 1, 0, 0);
          }
        });
      }
    },
  );
}

/** Paints a twig from above, along x at (0, 0): a thin bent stick of dry bark with a side twig, lit at its top left. */
export function paintTwig(context: Context, random: Random, length: number, width: number): void {
  const points = smoothPath(
    [
      { x: -length / 2, y: 0 },
      { x: 0, y: between(random, -length * 0.07, length * 0.07) },
      { x: length / 2, y: between(random, -length * 0.05, length * 0.05) },
    ],
    8,
  );
  const sides = Array.from({ length: length > 90 ? 2 : 1 }, () => {
    const from = points[Math.floor(points.length * between(random, 0.25, 0.75))] ?? ORIGIN;
    const turn = (random() < 0.5 ? -1 : 1) * between(random, 0.5, 1.1);
    return [from, away(from, turn, between(random, 0.15, 0.3) * length)];
  });
  for (const [color, grow, by] of [
    [hsl(26, 30, 5, 0.45), 1.5, width * 0.6],
    [toneColor(TWIG, -4), 1, 0],
    [toneColor(TWIG, 12, 0.75), 0.4, -width * 0.18],
  ] as const) {
    stroke(context, color, width * grow, () => {
      const moved = (list: Point[]) => list.map(({ x, y }) => ({ x: x + by, y: y + by }));
      traceLine(context, moved(points), 0);
      for (const side of sides) traceLine(context, moved(side), 0);
    });
  }
}

/** Paints some pine needles from above at (0, 0): thin, straight, in pairs from a small dark sheath. */
export function paintNeedles(context: Context, random: Random, length: number): void {
  const pairs = 1 + Math.floor(random() * 3);
  for (let pair = 0; pair < pairs; pair++) {
    const foot = { x: between(random, -length * 0.3, length * 0.3), y: between(random, -12, 12) };
    const angle = random() * FULL;
    const spread = between(random, 0.08, 0.3);
    const tone = { ...NEEDLE, lightness: NEEDLE.lightness + between(random, -6, 8) };
    for (const side of [-1, 1]) {
      const tip = away(foot, angle + side * spread, length * between(random, 0.8, 1));
      stroke(context, hsl(26, 30, 5, 0.4), 2.6, () => {
        context.moveTo(foot.x + 1.5, foot.y + 2);
        context.lineTo(tip.x + 1.5, tip.y + 2);
      });
      stroke(context, toneColor(tone, 0), 1.7, () => {
        context.moveTo(foot.x, foot.y);
        context.lineTo(tip.x, tip.y);
      });
      stroke(context, toneColor(tone, 12, 0.6), 0.6, () => {
        context.moveTo(foot.x - 0.4, foot.y - 0.4);
        context.lineTo(tip.x - 0.4, tip.y - 0.4);
      });
    }
    fill(context, toneColor(TWIG, -8), () => {
      traceOval(context, foot, 2.4, 1.8, angle, 0);
    });
  }
}

/** Paints a dry leaf from above, along x at (0, 0): brown or ochre, with its midrib and a lit rim, a little curled. */
export function paintDryLeaf(context: Context, random: Random, length: number): void {
  const tone = pick(random, LEAF_TONES, SAND);
  const shape = leaf(
    { x: -length / 2, y: 0 },
    0,
    length,
    length * between(random, 0.3, 0.42),
    between(random, -length * 0.12, length * 0.12),
  );
  fill(context, hsl(26, 30, 5, 0.35), () => {
    traceLeaf(
      context,
      {
        base: { x: shape.base.x + 3, y: shape.base.y + 4 },
        outerNear: { x: shape.outerNear.x + 3, y: shape.outerNear.y + 4 },
        outerFar: { x: shape.outerFar.x + 3, y: shape.outerFar.y + 4 },
        tip: { x: shape.tip.x + 3, y: shape.tip.y + 4 },
        innerFar: { x: shape.innerFar.x + 3, y: shape.innerFar.y + 4 },
        innerNear: { x: shape.innerNear.x + 3, y: shape.innerNear.y + 4 },
      },
      0,
    );
  });
  fill(context, toneColor(tone, 0), () => {
    traceLeaf(context, shape, 0);
  });
  // The curled half is darker.
  fill(context, toneColor(tone, -8, 0.5), () => {
    context.moveTo(shape.base.x, shape.base.y);
    context.quadraticCurveTo(shape.innerFar.x, shape.innerFar.y, shape.tip.x, shape.tip.y);
    context.quadraticCurveTo(0, 0, shape.base.x, shape.base.y);
  });
  stroke(context, toneColor(tone, -11, 0.8), Math.max(length * 0.025, 1), () => {
    context.moveTo(-length / 2 - length * 0.1, 0);
    context.quadraticCurveTo(0, shape.tip.y * 0.3, shape.tip.x, shape.tip.y);
  });
  stroke(context, toneColor(tone, -9, 0.4), Math.max(length * 0.012, 0.7), () => {
    for (let vein = 1; vein < 5; vein++) {
      const from = { x: -length / 2 + (length * vein) / 5.5, y: 0 };
      for (const side of [-1, 1]) {
        context.moveTo(from.x, from.y);
        context.lineTo(from.x + length * 0.12, side * length * 0.13);
      }
    }
  });
  stroke(context, toneColor(tone, 12, 0.45), Math.max(length * 0.02, 1), () => {
    traceLeaf(context, shape, 0);
  });
}

/**
 * Paints a pit that the ants dug, at (0, 0), as the pits of the painted map: a hollow in the sand with steep crumbly
 * walls. Its floor (`floor`) is lower than the ground. Its wall at the top left is in the shade (the rim throws its
 * shade into the pit), and its wall at the bottom right gets the light. Dug-out crumbs lie around its rim, and thin
 * roots hang out of its walls. `inside` paints what lies on its floor; it is clipped to the floor.
 */
export type Pit = {
  /** The outline of the rim, around (0, 0). */
  rim: Point[];
  /** The part of the size of the rim that its floor has (0.6 to 0.85): the rest is the wall. */
  floorPart: number;
  floor: Tone;
  wall: Tone;
  /** How many roots hang out of the wall. */
  roots: number;
};

/** The outline of the floor of a pit: the rim, smaller, and a little to the bottom right (the wall at the top left is the deeper one in the picture). */
export function pitFloor(pit: Pit): Point[] {
  const shift = (1 - pit.floorPart) * 0.35;
  const xs = pit.rim.map(({ x }) => Math.abs(x));
  const size = Math.max(...xs);
  return pit.rim.map(({ x, y }) => ({
    x: x * pit.floorPart + size * shift,
    y: y * pit.floorPart + size * shift * 1.2,
  }));
}

/** Paints the pit, and then what lies on its floor. */
export function paintPit(
  context: Context,
  random: Random,
  pit: Pit,
  inside: (context: Context) => void,
): void {
  const { rim, wall, floor } = pit;
  const xs = rim.map(({ x }) => Math.abs(x));
  const ys = rim.map(({ y }) => Math.abs(y));
  const size = Math.max(...xs, ...ys);
  const ground = pitFloor(pit);
  const trace = (points: Point[]) => () => {
    traceBlob(context, points, 0);
  };
  // The dug-out crumbs around the rim, under it.
  paintCrumbRing(context, random, rim, size * 0.16, wall);
  // The wall: lit at the bottom right, in shade at the top left.
  fill(
    context,
    glow(context, { x: size * 0.55, y: size * 0.6 }, 0, size * 1.9, [
      toneColor(wall, 6),
      toneColor(wall, -2),
      toneColor(wall, -14),
      toneColor(wall, -20),
    ]),
    trace(rim),
  );
  within(context, trace(rim), () => {
    // Layers in the wall: faint bands that follow the rim.
    for (let band = 1; band < 5; band++) {
      const part = 1 - ((1 - pit.floorPart) * band) / 5;
      const line = rim.map(({ x, y }, index) => {
        const target = ground[index] ?? ORIGIN;
        const mix = (1 - part) / (1 - pit.floorPart);
        return { x: x + (target.x - x) * mix * 0.9, y: y + (target.y - y) * mix * 0.9 };
      });
      stroke(context, toneColor(wall, band % 2 === 0 ? 7 : -9, 0.28), size * 0.018, () => {
        traceBlob(context, line, 0);
      });
    }
    // Small lumps in the wall, each with its light and its shade.
    for (let lump = 0; lump < size * 0.5; lump++) {
      const index = Math.floor(random() * rim.length);
      const outer = rim[index] ?? ORIGIN;
      const inner = ground[index] ?? ORIGIN;
      const mix = between(random, 0.1, 0.85);
      const place = {
        x: outer.x + (inner.x - outer.x) * mix,
        y: outer.y + (inner.y - outer.y) * mix,
      };
      const radius = between(random, size * 0.012, size * 0.03);
      fill(context, toneColor(wall, -14, 0.5), () => {
        traceOval(
          context,
          { x: place.x + radius * 0.4, y: place.y + radius * 0.5 },
          radius,
          radius * 0.8,
          0,
          0,
        );
      });
      fill(context, toneColor(wall, 8, 0.6), () => {
        traceOval(
          context,
          { x: place.x - radius * 0.3, y: place.y - radius * 0.35 },
          radius * 0.7,
          radius * 0.55,
          0,
          0,
        );
      });
    }
    // The shade of the rim at the top left falls into the pit.
    fill(
      context,
      glow(context, { x: -size * 0.75, y: -size * 0.8 }, 0, size * 1.5, [
        hsl(24, 40, 4, 0.55),
        hsl(24, 40, 4, 0.25),
        hsl(24, 40, 4, 0),
      ]),
      trace(rim),
    );
  });
  // The floor of the pit, soft at its foot.
  fill(context, toneColor(floor, -6), trace(ground));
  within(context, trace(ground), () => {
    fill(
      context,
      glow(context, { x: size * 0.2, y: size * 0.25 }, 0, size * 1.1, [
        toneColor(floor, 4),
        toneColor(floor, 0),
        toneColor(floor, -8),
      ]),
      trace(ground),
    );
    inside(context);
    // The foot of the wall at the top left is dark: the wall throws its shade on the floor.
    fill(
      context,
      glow(context, { x: -size * 0.7, y: -size * 0.75 }, 0, size * 1.3, [
        hsl(24, 40, 4, 0.5),
        hsl(24, 40, 4, 0.2),
        hsl(24, 40, 4, 0),
      ]),
      trace(ground),
    );
  });
  // The lit lip of the rim at the bottom right, and roots that hang out of the walls.
  stroke(context, toneColor(wall, 16, 0.45), size * 0.02, () => {
    // Start the rim at a dark point: then the lit points are one arc, and the line does not jump across the pit.
    const isLit = ({ x, y }: Point) => x + y > size * 0.3;
    const from = Math.max(
      0,
      rim.findIndex((point) => !isLit(point)),
    );
    traceLine(context, [...rim.slice(from), ...rim.slice(0, from)].filter(isLit), 0);
  });
  for (let index = 0; index < pit.roots; index++) {
    const from = rim[Math.floor(random() * rim.length)] ?? ORIGIN;
    const inward = Math.atan2(-from.y, -from.x) + between(random, -0.5, 0.5);
    const points = smoothPath(
      [
        from,
        away(from, inward, size * between(random, 0.06, 0.12)),
        away(from, inward + between(random, -0.6, 0.6), size * between(random, 0.12, 0.22)),
      ],
      6,
    );
    for (const [color, wide, by] of [
      [hsl(24, 30, 4, 0.4), 3.2, 1.6],
      [hsl(28, 24, 22), 2, 0],
      [hsl(32, 22, 34, 0.6), 0.8, -0.5],
    ] as const) {
      stroke(context, color, wide, () => {
        traceLine(
          context,
          points.map(({ x, y }) => ({ x: x + by, y: y + by })),
          0,
        );
      });
    }
  }
}

/**
 * A loose ring of crumbs of dug-out earth around an outline: denser at the outline, thinner out on the ground. Each
 * crumb is a small lump with its light and its shade.
 */
export function paintCrumbRing(
  context: Context,
  random: Random,
  outline: Point[],
  reach: number,
  tone: Tone,
): void {
  type Crumb = { at: Point; size: number; lift: number };
  const crumbs: Crumb[] = Array.from({ length: Math.round(outline.length * reach * 0.5) }, () => {
    const index = Math.floor(random() * outline.length);
    const on = outline[index] ?? ORIGIN;
    const out = Math.atan2(on.y, on.x);
    const far = reach * random() ** 1.6;
    return {
      at: away(on, out + between(random, -0.4, 0.4), far),
      size: between(random, 1.2, 3.2),
      lift: between(random, -8, 10),
    };
  });
  fill(context, hsl(24, 30, 4, 0.45), () => {
    for (const { at: place, size } of crumbs) {
      traceOval(
        context,
        { x: place.x + size * 0.5, y: place.y + size * 0.6 },
        size,
        size * 0.85,
        0,
        0,
      );
    }
  });
  for (const lift of [-8, 0, 8]) {
    fill(context, toneColor(tone, lift + 4), () => {
      for (const crumb of crumbs) {
        if (Math.abs(crumb.lift - lift) <= 4)
          traceOval(context, crumb.at, crumb.size, crumb.size * 0.85, 0, 0);
      }
    });
  }
}

/** The outline of a pit: a soft uneven round, `wide` across and `high` along the flight. */
export function pitRim(random: Random, wide: number, high: number, angle = 0): Point[] {
  return blob(random, ORIGIN, wide, 0.1, 22, high / wide, angle);
}

/** The places of the spots of a list in the tile: their middles and their radii, for `clearOf`. */
export function spotsOf(list: { center: Point; radius: number }[]): Spot[] {
  return list.map(({ center, radius }) => ({ center, radius }));
}

/** How the near layer of a form looks: tall blades of grass that lean in from the edges, and what `more` adds. */
export type NearGrass = { groups: number; hue: [number, number]; lengths: [number, number] };

/**
 * The near layer: tall blades of grass that lean into the picture from the left and the right edge, a little out of
 * focus. They are dark: they are near the camera, in the shade of each other.
 */
export function paintNearGrass(
  random: Random,
  look: NearGrass,
  more?: (sheet: Sheet) => void,
): Painting {
  const tile = 3200;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  for (let group = 0; group < look.groups; group++) {
    const right = group % 2 === 1;
    const base = {
      x: right ? WIDTH + between(random, 10, 70) : -between(random, 10, 70),
      y: ((group + between(random, 0.2, 0.8)) * tile) / look.groups,
    };
    const toward = right ? Math.PI : 0;
    const count = Math.floor(between(random, 4, 8));
    const blades = Array.from({ length: count }, () => {
      const length = between(random, ...look.lengths);
      return blade(
        base,
        toward + between(random, -1, 1),
        length,
        between(random, 16, 26),
        between(random, 10, 16),
        between(random, -0.14, 0.14) * length,
      );
    });
    const hue = between(random, ...look.hue);
    const colors = [hsl(hue, 30, 9), hsl(hue, 28, 14), hsl(hue - 6, 28, 19)];
    for (const shift of wrapShifts(base.y, look.lengths[1] + 40, tile)) {
      fill(context, glow(context, base, shift, look.lengths[1], colors), () => {
        for (const one of blades) traceBlade(context, one, shift);
      });
    }
  }
  more?.(sheet);
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, SHADE, 256, 3), { x: 18, y: 24 }, 0.45);
  context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.4), tile };
}

/** `count` places around `center`, most of them near it, at most `reach` away. */
export function around(random: Random, center: Point, count: number, reach: number): Point[] {
  return Array.from({ length: count }, () =>
    away(center, random() * FULL, reach * random() ** 1.5),
  );
}
