import { FIELD } from "../sim/field.ts";
import { away, between, FULL, type Point, type Tone } from "./paint-shapes.ts";
import { evenLoop, smoothPath, wrap, type Trail } from "./workers.ts";

/**
 * The math of the painted cave only: the pools of daylight on the floor, the foot of the rock walls, the webs of the
 * spiders, and the colors. It has no canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 */

/** The floor and the things on it repeat after this length: four pools of light with dark parts between them. */
export const CAVE_TILE = 3200;

/**
 * The colors of the rock and the gravel: cool gray with a little green, and one warm gray. They are dark and dull:
 * many enemies are brown or black, and they must stand out in the dark parts too.
 */
export const STONE_TONES: Tone[] = [
  { hue: 172, saturation: 8, lightness: 18 },
  { hue: 160, saturation: 9, lightness: 21 },
  { hue: 190, saturation: 8, lightness: 15 },
  { hue: 40, saturation: 7, lightness: 20 },
];

/** The moss that grows where the daylight falls. */
export const MOSS_TONES: Tone[] = [
  { hue: 100, saturation: 26, lightness: 20 },
  { hue: 112, saturation: 24, lightness: 16 },
  { hue: 88, saturation: 28, lightness: 23 },
];

/** The dry leaves that the wind blew in through the gaps. */
export const LEAF_TONES: Tone[] = [
  { hue: 30, saturation: 30, lightness: 26 },
  { hue: 22, saturation: 26, lightness: 21 },
  { hue: 38, saturation: 24, lightness: 30 },
];

/**
 * The colors of the work of the spiders: the silk (always with a low opacity), and the prey that is wrapped in silk.
 * Neither is cream white like the seeds of Seven.
 */
export const SILK: Tone = { hue: 200, saturation: 10, lightness: 72 };
export const PREY: Tone = { hue: 205, saturation: 6, lightness: 50 };

/** The daylight on the floor: a cool, pale green, as light that comes through leaves. Always with a low opacity. */
export const DAYLIGHT: Tone = { hue: 84, saturation: 28, lightness: 64 };

/** The water of a puddle: dark blue gray. */
export const WATER: Tone = { hue: 196, saturation: 18, lightness: 13 };

/**
 * The caps of the small mushrooms that grow in the dark at the walls: dull brown and pale gray brown, never golden and
 * never cream white.
 */
export const MUSHROOM_TONES: Tone[] = [
  { hue: 28, saturation: 18, lightness: 30 },
  { hue: 34, saturation: 12, lightness: 40 },
  { hue: 20, saturation: 16, lightness: 24 },
];

/** The young ferns that grow toward the light in the pools of daylight. */
export const FERN: Tone = { hue: 104, saturation: 24, lightness: 24 };

/** The remains of the prey: the dark wing cases of a beetle, and the shell of a snail. */
export const WING_CASE: Tone = { hue: 200, saturation: 14, lightness: 12 };
export const SHELL: Tone = { hue: 30, saturation: 24, lightness: 32 };

/**
 * A pool of daylight on the floor, under a gap in the roof of the cave: an oval, a little long in the direction of
 * the light (from the top left).
 */
export type Opening = { center: Point; radius: number; puddle: boolean };

/**
 * The four pools of daylight of the tile, each of its own size. Between them, the cave is dark. The flight goes from
 * light to dark and to light again.
 */
export const OPENINGS: Opening[] = [
  { center: { x: 640, y: 420 }, radius: 320, puddle: true },
  { center: { x: 1030, y: 1230 }, radius: 170, puddle: false },
  { center: { x: 560, y: 2000 }, radius: 270, puddle: true },
  { center: { x: 980, y: 2800 }, radius: 200, puddle: false },
];

/** The distance in y between two places in the tile, over the seam if that is shorter. */
function apartY(from: number, to: number, tile: number): number {
  return wrap(to - from + tile / 2, tile) - tile / 2;
}

/**
 * How much daylight falls on a place of the floor, from 0 (dark) to 1 (the middle of a pool of light). The light is
 * soft at the edge of each pool. The tile repeats: a pool near the seam lights the other edge too.
 */
export function lightAt(point: Point, tile: number): number {
  let light = 0;
  for (const { center, radius } of OPENINGS) {
    // The pool is a little long along the light, from the top left to the bottom right.
    const dx = point.x - center.x;
    const dy = apartY(center.y, point.y, tile);
    const along = (dx + dy) / Math.SQRT2;
    const across = (dy - dx) / Math.SQRT2;
    const distance = Math.hypot(along / 1.25, across) / radius;
    const part = Math.min(Math.max(1 - distance, 0), 1);
    light = Math.max(light, part * part * (3 - 2 * part));
  }
  return light;
}

/**
 * The distance of the foot of a rock wall from the edge of the field at the height `y`. The wall comes in and goes
 * back in large bends, and it has smaller bumps. The waves repeat exactly after `tile`: the wall has no seam.
 */
export function wallFoot(y: number, right: boolean, tile: number, phase: number): number {
  const turn = (FULL * y) / tile;
  const shift = right ? 1.9 : 0;
  return (
    230 +
    60 * Math.sin(2 * turn + phase + shift) +
    28 * Math.sin(5 * turn + 2 * phase + shift) +
    10 * Math.sin(13 * turn + 3 * phase + shift)
  );
}

/** The two phases of the waves of the walls: each wall bends in its own way. */
export type WallPhase = { left: number; right: number };

/** The place of the foot of a wall at the height `y`, as x in the field (from 0 at its left edge). */
export function footX(y: number, right: boolean, tile: number, phase: WallPhase): number {
  const inset = wallFoot(y, right, tile, right ? phase.right : phase.left);
  return right ? FIELD.width - inset : inset;
}

/**
 * A web of a spider: its hub, its size, and its turn.
 * - "sheet": a flat, untidy sheet of silk on the gravel between stones, a tangle of threads with no order.
 * - "funnel": it spreads out from a crack at the foot of a wall. Its hub is the dark mouth of the tube where the
 *   spider waits.
 * - "orb": a round web with spokes and rings, across a corner of the rock near the camera.
 */
export type Web = { hub: Point; radius: number; angle: number; kind: "sheet" | "funnel" | "orb" };

/**
 * The threads of a web, as lines, and the outline of its silk. `anchors` are the places where a sheet web is tied to
 * the gravel (small stones); the other webs have none.
 */
export type WebThreads = { lines: Point[][]; outline: Point[]; anchors: Point[] };

/**
 * The threads of a web. An orb web has spokes from the hub and rings that go from spoke to spoke in straight lines,
 * each with its own small waves. A funnel web has spokes and open rings in a fan of 140 degrees in the direction of its
 * angle. A sheet web has an untidy outline, short bent threads in it, and a guy line from its edge to an anchor outside
 * it at each corner of its outline.
 */
export function webThreads(random: () => number, web: Web): WebThreads {
  if (web.kind === "sheet") {
    const outline = Array.from({ length: 9 }, (_, index) =>
      away(web.hub, web.angle + (index / 9) * FULL, web.radius * between(random, 0.32, 0.8)),
    );
    // The guy lines: from each corner of the sheet out to its anchor.
    const anchors = outline.map((corner) => ({
      x: web.hub.x + (corner.x - web.hub.x) * 1.22,
      y: web.hub.y + (corner.y - web.hub.y) * 1.22,
    }));
    const lines = outline.map((corner, index) => [corner, anchors[index] ?? corner]);
    // Short threads in the sheet, each with a bend in its middle.
    for (let thread = 0; thread < 24; thread++) {
      const from = away(web.hub, random() * FULL, web.radius * 0.6 * Math.sqrt(random()));
      const angle = random() * FULL;
      const length = web.radius * between(random, 0.15, 0.35);
      const to = away(from, angle, length);
      const middle = away(
        away(from, angle, length / 2),
        angle + Math.PI / 2,
        between(random, -4, 4),
      );
      lines.push([from, middle, to]);
    }
    return { lines, outline, anchors };
  }
  const funnel = web.kind === "funnel";
  const count = funnel ? 9 : 12;
  const open = funnel ? (140 / 180) * Math.PI : FULL;
  const angles = Array.from({ length: count }, (_, index) => {
    const part = funnel ? index / (count - 1) : index / count;
    return web.angle - (funnel ? open / 2 : 0) + part * open + between(random, -0.08, 0.08);
  });
  const ends = angles.map((angle) => away(web.hub, angle, web.radius * between(random, 0.8, 1)));
  const lines = ends.map((end) => [web.hub, end]);
  const ringCount = funnel ? 5 : 6;
  for (let ring = 1; ring <= ringCount; ring++) {
    const part = ring / (ringCount + 0.4);
    const points = ends.map((end) => {
      const scale = part * between(random, 0.9, 1.08);
      return {
        x: web.hub.x + (end.x - web.hub.x) * scale,
        y: web.hub.y + (end.y - web.hub.y) * scale,
      };
    });
    // An orb web closes its rings. A funnel web does not.
    lines.push(funnel ? points : [...points, ...points.slice(0, 1)]);
  }
  return { lines, outline: funnel ? [web.hub, ...ends] : ends, anchors: [] };
}

/**
 * The webs of the cave: funnel webs at the foot of the two walls that open to the middle, and sheet webs on the
 * floor, most of them nearer to the walls than to the middle. The middle of the field stays calm for the fight.
 */
export function caveWebs(random: () => number, tile: number, phase: WallPhase): Web[] {
  const webs: Web[] = [];
  for (const right of [false, true]) {
    for (let index = 0; index < 5; index++) {
      const y = ((index + between(random, 0.15, 0.85)) * tile) / 5;
      // The hub is a little inside the wall: the mouth of the tube is in a crack at its foot.
      webs.push({
        hub: { x: footX(y, right, tile, phase) + (right ? 6 : -6), y },
        radius: between(random, 70, 110),
        angle: (right ? Math.PI : 0) + between(random, -0.3, 0.3),
        kind: "funnel",
      });
    }
  }
  for (let index = 0; index < 8; index++) {
    const right = index % 2 === 1;
    const inset = between(random, 300, 560);
    webs.push({
      hub: {
        x: right ? FIELD.width - inset : inset,
        y: ((index + between(random, 0.1, 0.9)) * tile) / 8,
      },
      radius: between(random, 45, 80),
      angle: random() * FULL,
      kind: "sheet",
    });
  }
  return webs;
}

/**
 * The colors of a small spider: a gray brown that is lighter than the floor (else it does not show on the dark gravel),
 * and the dull light on its top. Not red and not black.
 */
export const SPIDER_TONE: Tone = { hue: 26, saturation: 20, lightness: 27 };
export const SPIDER_SHINE: Tone = { hue: 32, saturation: 18, lightness: 50 };

/**
 * A closed way that a spider wanders on: a soft loop through `corners` random places around `center`, each between
 * 0.4 and 1 times `reach` from it. The points are about 1 field unit apart.
 */
export function wanderLoop(
  random: () => number,
  center: Point,
  reach: number,
  corners: number,
): Point[] {
  const start = random() * FULL;
  const places = Array.from({ length: corners }, (_, index) =>
    away(
      center,
      start + ((index + between(random, -0.3, 0.3)) / corners) * FULL,
      reach * between(random, 0.4, 1),
    ),
  );
  return evenLoop(smoothPath([...places, ...places.slice(0, 1)], 12), 1);
}

/**
 * The small spiders of the cave. Each one walks alone, on its own loop: most of them near the walls, some over the
 * open floor. They run in short dashes and stand still between them, as spiders do.
 */
export function caveSpiders(random: () => number, tile: number, phase: WallPhase): Trail[] {
  return Array.from({ length: 14 }, (_, index) => {
    const y = ((index + random()) * tile) / 14;
    const open = index % 3 === 2;
    const right = random() < 0.5;
    const inset = between(random, 60, 220);
    const foot = footX(y, right, tile, phase);
    const center = open
      ? { x: between(random, 460, FIELD.width - 460), y }
      : { x: right ? foot - inset : foot + inset, y };
    const loop = wanderLoop(random, center, between(random, 50, 140), 7);
    return {
      loop,
      holes: [],
      drop: 0,
      load: null,
      carried: "out",
      carriers: 0,
      speed: between(random, 45, 80),
      opacity: 1,
      // One spider on the loop: the next one would be a whole loop away.
      spacing: { least: loop.length - 1, most: loop.length },
      walker: "spider",
      gait: { run: between(random, 0.25, 0.8), pause: between(random, 1.2, 4.5) },
    };
  });
}
