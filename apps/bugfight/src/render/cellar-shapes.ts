import { away, between, FULL, type Point, type Tone } from "./paint-shapes.ts";

/**
 * The math of the painted vaulted cellar only: the stone slabs of the floor, the cracks, the pieces of coal, the
 * outline of a sack, the pool of light of the lamp, the threads of an old web, and the colors of the stone. It has no
 * canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 */

/**
 * The colors of the stone slabs: a cool blue gray, dark and dull. The spider mother is a gray brown (about 30, 15 %,
 * 42 %): the stone is bluer and much darker than she is, so that she stays easy to see on the floor. The enemy shots
 * are hot pink and the pollen is golden: no stone has these colors.
 */
export const STONE_TONES: Tone[] = [
  { hue: 212, saturation: 10, lightness: 23 },
  { hue: 216, saturation: 12, lightness: 20 },
  { hue: 206, saturation: 9, lightness: 25 },
  { hue: 222, saturation: 10, lightness: 18 },
  { hue: 200, saturation: 8, lightness: 22 },
  { hue: 228, saturation: 9, lightness: 21 },
];

/** One stone slab of the floor, before it has its outline: the box between the middles of its joints. */
export type Slab = { left: number; top: number; right: number; bottom: number };

/**
 * The stone slabs of a floor in rows, as a mason lays them: each row has its own height, and the slabs of a row have
 * different widths, so that the joints of two rows do not meet. The rows fill the tile exactly from 0 to `tile`: the
 * floor has no seam. The slabs of a row reach from before the left edge (x = 0) to after the right edge (`width`).
 */
export function slabFloor(random: () => number, width: number, tile: number, rows: number): Slab[] {
  const heights = Array.from({ length: rows }, () => between(random, 0.65, 1.35));
  const sum = heights.reduce((total, height) => total + height, 0);
  const slabs: Slab[] = [];
  let top = 0;
  heights.forEach((height, row) => {
    // The last row ends exactly at the tile: no sum of numbers with a rounding error.
    const bottom = row === rows - 1 ? tile : top + (height / sum) * tile;
    let left = -between(random, 20, 240);
    while (left < width) {
      const right = left + between(random, 120, 340);
      slabs.push({ left, top, right, bottom });
      left = right;
    }
    top = bottom;
  });
  return slabs;
}

/**
 * The outline of a slab: its box made smaller by half of the `joint` at each side, with `perEdge` points on each
 * edge. Each point moves a little at random (at most `wobble` in each direction), so that the edges are old and
 * uneven. With a `wobble` smaller than half of the `joint`, two slabs never touch: the joint stays open.
 */
export function slabOutline(
  random: () => number,
  slab: Slab,
  joint: number,
  wobble: number,
  perEdge: number,
): Point[] {
  const inset = joint / 2;
  const left = slab.left + inset;
  const right = slab.right - inset;
  const top = slab.top + inset;
  const bottom = slab.bottom - inset;
  const corners = [
    { x: left, y: top },
    { x: right, y: top },
    { x: right, y: bottom },
    { x: left, y: bottom },
  ];
  return corners.flatMap((corner, index) => {
    const next = corners[(index + 1) % corners.length] ?? corner;
    return Array.from({ length: perEdge }, (_, step) => {
      const part = step / perEdge;
      return {
        x: corner.x + (next.x - corner.x) * part + between(random, -wobble, wobble),
        y: corner.y + (next.y - corner.y) * part + between(random, -wobble, wobble),
      };
    });
  });
}

/**
 * A crack in a stone: a line that starts at `start` and goes about in the direction `angle`, in sharp turns to the
 * left and to the right. Returns `steps + 1` points with the same distance between them.
 */
export function crack(
  random: () => number,
  start: Point,
  angle: number,
  length: number,
  steps: number,
): Point[] {
  const points = [start];
  let place = start;
  for (let step = 0; step < steps; step++) {
    const side = step % 2 === 0 ? 1 : -1;
    place = away(place, angle + side * between(random, 0.25, 0.7), length / steps);
    points.push(place);
  }
  return points;
}

/**
 * A piece of coal from above: a flat shape with 5 to 7 sharp corners around `center`. No corner is farther from the
 * center than `size`, and none is nearer than half of it.
 */
export function coalPiece(random: () => number, center: Point, size: number): Point[] {
  const count = Math.floor(between(random, 5, 8));
  const start = random() * FULL;
  return Array.from({ length: count }, (_, index) =>
    away(
      center,
      start + (FULL * (index + between(random, -0.25, 0.25))) / count,
      size * between(random, 0.5, 1),
    ),
  );
}

/**
 * The outline of a full sack from above: a soft box with round corners, a little fuller in the middle of each side.
 * `length` and `breadth` are its two sizes, `angle` is the direction of its length. `bumps` (from 0 to 1) makes the
 * edge uneven, as the potatoes in the sack push the cloth. The outline has `corners` points.
 */
export function sackOutline(
  random: () => number,
  center: Point,
  length: number,
  breadth: number,
  angle: number,
  bumps: number,
  corners: number,
): Point[] {
  const along = { x: Math.cos(angle), y: Math.sin(angle) };
  const side = { x: -along.y, y: along.x };
  return Array.from({ length: corners }, (_, index) => {
    const around = (FULL * index) / corners;
    const cos = Math.cos(around);
    const sin = Math.sin(around);
    // A shape between a box and an oval: the corners are round, the sides are nearly straight.
    const forward = Math.sign(cos) * Math.abs(cos) ** 0.6 * (length / 2);
    const sideways = Math.sign(sin) * Math.abs(sin) ** 0.6 * (breadth / 2);
    const bump = 1 - bumps * random();
    return {
      x: center.x + (along.x * forward + side.x * sideways) * bump,
      y: center.y + (along.y * forward + side.y * sideways) * bump,
    };
  });
}

/** The pool of light of a lamp on the floor: its middle and its radius. */
export type Lamp = { center: Point; reach: number };

/**
 * How much light of the lamp a place gets, from 1 under the lamp to 0 at the edge of the pool and outside. The light
 * falls softly: it is a dim pool, not a spot. The layer repeats after `tile` units: the pool also shows at the other
 * edge of the tile.
 */
export function lampLight(place: Point, lamp: Lamp, tile: number): number {
  const down = Math.abs(place.y - lamp.center.y) % tile;
  const distance = Math.hypot(place.x - lamp.center.x, Math.min(down, tile - down));
  const part = Math.max(1 - distance / lamp.reach, 0);
  return part * part * (3 - 2 * part);
}

/**
 * The threads of an old web in a corner, for the blurred layer only: `spokes` straight threads that go out from
 * `corner` between the angles `from` and `to`, and `rings` threads across them that sag to the corner. The painter
 * blurs them much: a sharp web would look like the real webs of the orb weavers, which catch the stones of Seven.
 * Returns the lines: first the spokes, then the rings.
 */
export function cornerWeb(
  corner: Point,
  from: number,
  to: number,
  radius: number,
  spokes: number,
  rings: number,
): Point[][] {
  const angles = Array.from(
    { length: spokes },
    (_, index) => from + ((to - from) * index) / (spokes - 1),
  );
  const lines = angles.map((angle) => [corner, away(corner, angle, radius)]);
  for (let ring = 1; ring <= rings; ring++) {
    const far = (radius * ring) / (rings + 1);
    const line: Point[] = [];
    angles.forEach((angle, index) => {
      line.push(away(corner, angle, far));
      const next = angles[index + 1];
      // Between two spokes, the thread sags to the corner.
      if (next !== undefined) line.push(away(corner, (angle + next) / 2, far * 0.86));
    });
    lines.push(line);
  }
  return lines;
}
