import { FIELD } from "../sim/field.ts";
import { between, FULL, type Point, type Spot, type Tone } from "./paint-shapes.ts";

/**
 * The math of a small pile of dung on the ground, with flies on it (the user's idea): a short dropping of a hedgehog in
 * the garden, and a small heap of pellets of a rabbit or a deer on the forest floor and on the lawn of the picnic.
 * It has no canvas calls: `dung-painter.ts` paints the piles.
 * The scale: a worker ant is 16 field units, about 5 mm. Thus 1 field unit is about 0.3 mm. A pellet of a rabbit or a
 * deer (about 8 to 12 mm) is 25 to 40 units, and the dropping of a hedgehog (about 3 cm) is about 100 units long.
 */

/** "hedgehog": one short, dark, bent piece. "pellets": a small heap of round pellets. */
export type DungKind = "hedgehog" | "pellets";

/** A pile of dung: its kind, its middle, and the direction of its length (a hedgehog dropping). */
export type Dung = { kind: DungKind; center: Point; angle: number };

/**
 * The colors of the dung: a dull dark brown, darker than all figures. The glints are the shells of eaten beetles.
 */
export const DUNG_TONE: Tone = { hue: 26, saturation: 22, lightness: 22 };
/**
 * The pellets of a rabbit or a deer: nearly black and a little glossy, as fresh pellets are. They are much darker than
 * the caps of the boletes (`BOLETE`, 30 % lightness), so that a heap of pellets does not look like a group of
 * mushrooms.
 */
export const PELLET_TONE: Tone = { hue: 22, saturation: 22, lightness: 13 };
export const GLINT_TONE: Tone = { hue: 168, saturation: 16, lightness: 34 };

/** The length and the thickness (the radius) of the dropping of a hedgehog, in field units. */
export const HEDGEHOG_DROPPING = { length: 100, radius: 16 };
/** The radius of a pellet of a rabbit or a deer, in field units. */
export const PELLET_RADIUS = { least: 12.5, most: 20 };

/**
 * The spot that a pile covers: the plants keep it free, and the flies sit in it. Its radius is half the length of a
 * dropping, or the reach of a heap of pellets.
 */
export function dungSpot(dung: Dung): Spot {
  switch (dung.kind) {
    case "hedgehog":
      return { center: dung.center, radius: HEDGEHOG_DROPPING.length / 2 + 6 };
    case "pellets":
      return { center: dung.center, radius: 72 };
  }
}

/** A point turned by an angle around (0, 0). */
export function turned(point: Point, angle: number): Point {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos };
}

/**
 * `count` places on a pile where flies sit, on the floor: along the dropping of a hedgehog, or on the heap of pellets
 * (not at its edge).
 */
export function dungSeats(random: () => number, dung: Dung, count: number): Point[] {
  return Array.from({ length: count }, () => {
    const local =
      dung.kind === "hedgehog"
        ? {
            x: between(random, -0.35, 0.35) * HEDGEHOG_DROPPING.length,
            y: between(random, -0.3, 0.3) * HEDGEHOG_DROPPING.radius,
          }
        : turned({ x: 26 * Math.sqrt(random()), y: 0 }, random() * FULL);
    const at = turned(local, dung.angle);
    return { x: dung.center.x + at.x, y: dung.center.y + at.y };
  });
}

/**
 * The place of a pile: at a side of the field, never in the middle, and free (a scene checks that no stone, path or
 * nest is there). `inset` is the range of its distance from an edge: by default 200 to 360 field units, because the
 * dark leaves of the near layer pass over the outer part. A scene with large blurred leaves at its edges (the garden)
 * moves the pile farther in. Returns `null` if no free place is found.
 */
export function dungPlace(
  random: () => number,
  tile: number,
  free: (place: Point) => boolean,
  inset: { least: number; most: number } = { least: 200, most: 360 },
): Point | null {
  for (let tries = 0; tries < 80; tries++) {
    const fromEdge = between(random, inset.least, inset.most);
    const place = { x: random() < 0.5 ? fromEdge : FIELD.width - fromEdge, y: random() * tile };
    if (free(place)) return place;
  }
  return null;
}

/**
 * A small heap of `count` round pellets around the middle of a pile, in the units of the pile (its middle at (0, 0)).
 * The pellets lie close together, and they touch at most a little.
 */
export function pelletHeap(random: () => number, count: number): Spot[] {
  const pellets: Spot[] = [];
  for (let tries = 0; pellets.length < count && tries < count * 40; tries++) {
    const radius = between(random, PELLET_RADIUS.least, PELLET_RADIUS.most);
    // The heap grows from its middle: the first tries are near the middle, the later tries farther out.
    const reach = Math.min(10 + tries * 1.5, 40);
    const center = {
      x: between(random, -reach, reach),
      y: between(random, -reach, reach) * 0.8,
    };
    const apart = pellets.every(
      (other) =>
        Math.hypot(center.x - other.center.x, center.y - other.center.y) >=
        (radius + other.radius) * 0.85,
    );
    if (apart) pellets.push({ center, radius });
  }
  return pellets;
}

/**
 * The outline of the dropping of a hedgehog, in the units of the pile: a short sausage along x, thicker at one end and
 * a little bent, with a thin, round front end. `bend` (field units) moves its middle to the side.
 */
export function hedgehogOutline(bend: number): Point[] {
  const { length, radius } = HEDGEHOG_DROPPING;
  const steps = 10;
  /** The middle line at the part `part` (0 to 1) of the length, and the thickness there. */
  const at = (part: number) => ({
    x: (part - 0.5) * length,
    y: bend * Math.sin(Math.PI * part),
    radius: radius * (part < 0.75 ? 1 - 0.15 * part : 0.89 - 1.6 * (part - 0.75)),
  });
  const side = (sign: number) =>
    Array.from({ length: steps + 1 }, (_, index) => {
      const part = index / steps;
      const here = at(part);
      return { x: here.x, y: here.y + sign * here.radius };
    });
  // The round back end, from the bottom side to the top side.
  const back = Array.from({ length: 5 }, (_, index) => {
    const angle = Math.PI / 2 + (Math.PI * (index + 1)) / 6;
    return { x: -length / 2 + Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  });
  // The round, thin front end, from the top side to the bottom side.
  const end = at(1);
  const front = Array.from({ length: 5 }, (_, index) => {
    const angle = -Math.PI / 2 + (Math.PI * (index + 1)) / 6;
    return { x: end.x + Math.cos(angle) * end.radius, y: end.y + Math.sin(angle) * end.radius };
  });
  return [...side(-1), ...front, ...side(1).reverse(), ...back];
}

/** The places of the small glints (shells of beetles) on a hedgehog dropping, in the units of the pile. */
export function glints(random: () => number, count: number): Point[] {
  const { length, radius } = HEDGEHOG_DROPPING;
  return Array.from({ length: count }, () => ({
    x: between(random, -0.4, 0.3) * length,
    y: between(random, -0.5, 0.3) * radius,
  }));
}
