import { FIELD } from "../sim/field.ts";
import { away, blade, lightAt, type Blade, type Leaf, type Point } from "./paint-shapes.ts";

/**
 * The math of the painted garden at night only: the light of the moon and of the lantern, the silver rims,
 * the ferns, the night flowers, the spider web and the stones. It has no canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 */

const FULL = 2 * Math.PI;

/** The direction from each place to the moon: the top left, as the sun of the other scenes. Its length is 1. */
export const MOON: Point = { x: -Math.SQRT1_2, y: -Math.SQRT1_2 };

/** The part of the moonlight that comes from the place in the field: the middle gets more than the edges. */
const MIDDLE_LIGHT = 0.42;
/** Below the first value, a place is in full shade. Above the second value, it is in full light. */
const MOON_LIMITS = [0.25, 0.75] as const;

/**
 * How much moonlight a place of the lawn gets, from 0 (the shade of a tree) to 1. The value changes slowly
 * from place to place and fits at the seam. The middle of the field gets more light than the edges:
 * the dark enemies are easier to see there.
 */
export function moonAt(x: number, y: number, tile: number): number {
  const fromMiddle = Math.min(Math.abs(x / FIELD.width - 0.5) * 2, 1);
  // A smooth hill: 1 in the middle of the field, 0 at its edges.
  const middle = 0.5 + 0.5 * Math.cos(Math.PI * fromMiddle);
  const raw = (1 - MIDDLE_LIGHT) * lightAt(x, y, tile) + MIDDLE_LIGHT * middle;
  // The light of the moon through the trees has clear limits: pools of light, and shade between them.
  const [low, high] = MOON_LIMITS;
  const part = Math.min(Math.max((raw - low) / (high - low), 0), 1);
  return part * part * (3 - 2 * part);
}

/** A place between two places: `part` is 0 at `from` and 1 at `to`. */
function mix(from: Point, to: Point, part: number): Point {
  return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
}

/**
 * How much the left side of a shape faces the moon, from -1 to 1. The shape grows from `base` to `tip`.
 * Its left side is the side of `left` and `outer` of a blade, and of `outerNear` and `outerFar` of a leaf.
 */
function leftToMoon(base: Point, tip: Point): number {
  const length = Math.hypot(tip.x - base.x, tip.y - base.y);
  if (length === 0) return 0;
  return (-(tip.y - base.y) * MOON.x + (tip.x - base.x) * MOON.y) / length;
}

/**
 * The silver rim of a blade: a narrow shape along the edge that faces the moon, from the base to the tip.
 * `part` is its largest width, as a part of the width of the blade (from 0 to 1). An edge that faces the moon
 * less has a narrower rim, and a blade that points at the moon or away from it has nearly none.
 * The result is a blade whose two base corners are the same point.
 */
export function bladeRim(shape: Blade, part: number): Blade {
  const facing = leftToMoon(mix(shape.left, shape.right, 0.5), shape.tip);
  const width = part * Math.abs(facing);
  const [corner, edge, other] =
    facing >= 0 ? [shape.left, shape.outer, shape.inner] : [shape.right, shape.inner, shape.outer];
  return {
    left: corner,
    outer: edge,
    tip: shape.tip,
    inner: mix(edge, other, width),
    right: corner,
  };
}

/** The silver rim of a broad leaf: a narrow shape along the edge that faces the moon. See `bladeRim`. */
export function leafRim(shape: Leaf, part: number): Leaf {
  const facing = leftToMoon(shape.base, shape.tip);
  const width = part * Math.abs(facing);
  const [near, far, otherNear, otherFar] =
    facing >= 0
      ? [shape.outerNear, shape.outerFar, shape.innerNear, shape.innerFar]
      : [shape.innerNear, shape.innerFar, shape.outerNear, shape.outerFar];
  return {
    base: shape.base,
    outerNear: near,
    outerFar: far,
    tip: shape.tip,
    innerFar: mix(far, otherFar, width),
    innerNear: mix(near, otherNear, width),
  };
}

/** A frond of a fern: the line of its middle from the base to the tip, and its small leaves (two for each pair). */
export type Fern = { spine: Point[]; pinnae: Blade[] };

/** The first and the last pair of small leaves of a frond, as parts of its length. */
const FIRST_PAIR = 0.14;
const LAST_PAIR = 0.96;

/** How long a small leaf of a frond is at the part `along` of the frond (0 to 1): 1 at about one third. */
function pinnaLength(along: number): number {
  return Math.sin(Math.PI * along ** 0.65);
}

/**
 * A frond of a fern that grows from `base` in the direction `angle`. `bend` moves its tip to the side: the frond
 * curves. It has `pairs` pairs of small leaves (2 or more). They are longest at about one third of the frond
 * (`width` units) and shortest at its tip, and they lean to the tip.
 */
export function frond(
  base: Point,
  angle: number,
  length: number,
  width: number,
  bend: number,
  pairs: number,
): Fern {
  const along = { x: Math.cos(angle), y: Math.sin(angle) };
  const side = { x: -along.y, y: along.x };
  const at = (part: number): Point => ({
    x: base.x + along.x * length * part + side.x * bend * part * part,
    y: base.y + along.y * length * part + side.y * bend * part * part,
  });
  const gap = ((LAST_PAIR - FIRST_PAIR) * length) / (pairs - 1);
  const pinnae: Blade[] = [];
  for (let pair = 0; pair < pairs; pair++) {
    const part = FIRST_PAIR + ((LAST_PAIR - FIRST_PAIR) * pair) / (pairs - 1);
    // The direction of the frond at this place: the frond curves.
    const forward = angle + Math.atan2(2 * bend * part, length);
    const lean = 1.25 - 0.35 * part;
    const own = width * pinnaLength(part);
    for (const sign of [1, -1]) {
      // A small leaf curves to the tip of the frond.
      pinnae.push(
        blade(at(part), forward + sign * lean, own, gap * 0.95, gap * 0.62, -sign * own * 0.12),
      );
    }
  }
  const steps = 8;
  return { spine: Array.from({ length: steps + 1 }, (_, index) => at(index / steps)), pinnae };
}

/**
 * The outline of a flower with broad petals that touch, seen from above: a circle with `lobes` round petals.
 * `cut` is how deep the outline goes in between two petals, as a part of the radius (0 to 1).
 * `tip` adds a small point in the middle of each petal (a moonflower). A negative `tip` makes a small dent there:
 * the petal has the shape of a heart (an evening primrose). `turn` is the direction of the first petal.
 * No point is farther from the center than `radius`.
 */
export function bloom(
  center: Point,
  radius: number,
  lobes: number,
  turn: number,
  cut: number,
  tip: number,
  corners: number,
): Point[] {
  return Array.from({ length: corners }, (_, index) => {
    const around = (FULL * index) / corners;
    // 1 in the middle of a petal, 0 between two petals.
    const petal = Math.abs(Math.cos((lobes * around) / 2));
    const far = 1 - cut * (1 - petal ** 0.7) + tip * petal ** 8;
    return away(center, turn + around, (radius * far) / (1 + Math.max(tip, 0)));
  });
}

/**
 * The petals of a closed flower, for example a daisy at night: all petals start at `base` and end at the same tip,
 * `length` units away in the direction `angle`. Each petal curves to another side. Together they make a bud that
 * is `width` units wide. `petals` is 2 or more.
 */
export function bud(
  base: Point,
  angle: number,
  length: number,
  width: number,
  petals: number,
): Blade[] {
  return Array.from({ length: petals }, (_, index) => {
    // From -1 (the petal at the left) to 1 (the petal at the right).
    const off = (2 * index) / (petals - 1) - 1;
    return blade(base, angle, length, width * 0.2, width * 0.36, (off * width) / 4);
  });
}

/** An orb web: straight threads from its middle (the spokes), and one long thread that goes around in a spiral. */
export type Web = { spokes: Point[][]; spiral: Point[] };

/** The spiral of a web starts at this part of the radius: the middle of a web has no sticky thread. */
const WEB_HUB = 0.2;
/** Between two spokes, the thread of the spiral hangs to the middle of the web by this part of its distance. */
const WEB_SAG = 0.05;

/**
 * An orb web of a garden spider. `angles` are the directions of its spokes, in their order around the web.
 * The spiral goes `rings` times around the web. It crosses each spoke one time per ring and is a little farther
 * out each time. Between two spokes, it hangs to the middle of the web. Each spoke ends `radius` units from the
 * center, and the spiral ends a little before that.
 */
export function orbWeb(center: Point, radius: number, angles: number[], rings: number): Web {
  const spokes = angles.map((angle) => [center, away(center, angle, radius)]);
  const crossings = rings * angles.length;
  const farAt = (crossing: number): number =>
    radius * (WEB_HUB + ((0.94 - WEB_HUB) * crossing) / crossings);
  const spiral: Point[] = [];
  for (let crossing = 0; crossing <= crossings; crossing++) {
    const angle = angles[crossing % angles.length] ?? 0;
    const place = away(center, angle, farAt(crossing));
    const before = spiral.at(-1);
    if (before !== undefined) {
      spiral.push(mix(mix(before, place, 0.5), center, WEB_SAG));
    }
    spiral.push(place);
  }
  return { spokes, spiral };
}

/** Places along a line with `gap` units between them: the drops of dew on a thread. The first is `gap` after the start. */
export function beads(line: Point[], gap: number): Point[] {
  const places: Point[] = [];
  let next = gap;
  let passed = 0;
  for (let index = 1; index < line.length; index++) {
    const from = line[index - 1];
    const to = line[index];
    if (from === undefined || to === undefined) continue;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    while (next <= passed + length) {
      places.push(mix(from, to, (next - passed) / length));
      next += gap;
    }
    passed += length;
  }
  return places;
}

/** A garden lantern, seen from above. Its light reaches `reach` units. Its frame has `posts` posts. */
export type Lantern = { center: Point; reach: number; posts: number; turn: number };

/** The directions of the posts of a lantern. Each post casts a narrow shade on the ground. */
export function postAngles(lantern: Lantern): number[] {
  return Array.from(
    { length: lantern.posts },
    (_, index) => lantern.turn + (FULL * index) / lantern.posts,
  );
}

/** The darkest place of the shade of a post has this part of the light. */
const POST_SHADE = 0.55;

/**
 * How much warm light a place gets from a lantern, from 0 to 1. The light is strongest at the lantern and ends
 * at its reach. Behind each post of the frame is a soft, narrow shade. The light goes around the seam:
 * a lantern near the top of the tile also lights the bottom of the tile.
 */
export function lanternLight(place: Point, lantern: Lantern, tile: number): number {
  const x = place.x - lantern.center.x;
  const down = place.y - lantern.center.y;
  // The shorter way to the lantern can go over the seam.
  const y = down - tile * Math.round(down / tile);
  const far = Math.hypot(x, y) / lantern.reach;
  if (far >= 1) return 0;
  const light = (1 - far * far) ** 2;
  // 0 behind a post, 1 in the middle between two posts.
  const between = Math.abs(Math.sin((lantern.posts * (Math.atan2(y, x) - lantern.turn)) / 2));
  const open = Math.min(between / 0.3, 1);
  return light * (POST_SHADE + (1 - POST_SHADE) * open);
}

/** One flat side of the roof of a lantern: a triangle from the top to two corners, and how much the moon lights it (0 to 1). */
export type Facet = { corners: [Point, Point, Point]; lit: number };

/**
 * The roof of a lantern, seen from above: a low pyramid with `sides` flat sides around its top at `center`.
 * A side that faces the moon is light, the side across from it is dark.
 */
export function roof(center: Point, radius: number, sides: number, turn: number): Facet[] {
  return Array.from({ length: sides }, (_, index) => {
    const from = turn + (FULL * index) / sides;
    const to = turn + (FULL * (index + 1)) / sides;
    const out = (from + to) / 2;
    return {
      corners: [center, away(center, from, radius), away(center, to, radius)],
      lit: 0.5 + 0.5 * (Math.cos(out) * MOON.x + Math.sin(out) * MOON.y),
    };
  });
}

/**
 * The middle of the row of stepping stones at the height `y`. The row is in the right part of the field,
 * swings a little to the left and to the right and fits at the seam. The middle of the field stays free.
 */
export function stoneRow(y: number, tile: number): number {
  const turn = (FULL * y) / tile;
  return FIELD.width * 0.74 + 80 * Math.sin(turn + 0.6) + 36 * Math.sin(2 * turn + 2.3);
}

/**
 * Places for drops of dew on a leaf that grows from `base` in the direction `angle`: `count` places between
 * the first quarter and the last quarter of its length, not farther from its middle line than a quarter of `width`.
 */
export function dewOn(
  random: () => number,
  base: Point,
  angle: number,
  length: number,
  width: number,
  count: number,
): Point[] {
  return Array.from({ length: count }, () => {
    const on = away(base, angle, length * (0.25 + 0.5 * random()));
    return away(on, angle + Math.PI / 2, width * 0.25 * (random() * 2 - 1));
  });
}
