import { FIELD } from "../sim/field.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { away, between, clearOf, FULL, type Point, type Spot, type Tone } from "./paint-shapes.ts";

/**
 * The math of the small worker ants that walk on the floor of a scene: their trails, their places and their poses at
 * a time. It has no three.js calls and no canvas calls. `workers-view.ts` draws them.
 * The workers are scenery: the sim does not know them. They cannot be hit and they never shoot.
 * A trail is in the coordinates of the floor layer: x goes to the right and y goes down, from 0 to the tile of the
 * floor, as on its canvas. Thus the workers move with the floor and stay on their trails.
 */

/**
 * What a worker carries in its mandibles: a grain to a store, brood (an egg or a larva) to a brood chamber, or a cut
 * piece of a leaf, which a leafcutter ant holds over its head as a sail.
 */
export type Load = "grain" | "brood" | "leaf";

/**
 * Who walks on a trail: a worker ant (the ant nest, the picnic and more), a small spider (the cave, the night, the
 * autumn garden, the cellar), a water strider (the pond), a small wasp on its nest of paper (the picnic), a beetle in the
 * guano of the bats, or a blind shrimp of the black lake (both in the cave). All but the ants walk alone: their trail has
 * one walker.
 */
export type Walker = "ant" | "spider" | "strider" | "wasp" | "beetle" | "shrimp";

/**
 * How a walker moves. `null`: at a steady speed, as the ants. Else in dashes, as a spider: it runs for `run` seconds,
 * then it stands still for `pause` seconds, and so on.
 */
export type Gait = { run: number; pause: number } | null;

/**
 * A trail of workers: a closed loop of two lanes. On the first lane, the workers walk from a hole (a tunnel) to the far
 * end of the trail. There they turn, and they walk back to the hole on the second lane.
 */
export type Trail = {
  /** The loop, as points about 1 field unit apart. It closes: the last point is next to the first. */
  loop: Point[];
  /** The places on the loop where the workers go into a hole and come out of it, as parts of the loop (0 to 1). */
  holes: number[];
  /** The place on the loop at the far end of the trail, as a part of the loop: the turn, or the other hole. */
  drop: number;
  /** What the carriers carry, or `null` for a trail without loads. */
  load: Load | null;
  /**
   * "out": the carriers carry the load from the hole to the far end (to a store of the nest).
   * "back": they pick it up at the far end and carry it back to the hole (crumbs of a picnic).
   */
  carried: "out" | "back";
  /** The share of the workers that carry a load, from 0 to 1. */
  carriers: number;
  /** How fast the workers walk on the floor, in field units per second (while they run, for a gait in dashes). */
  speed: number;
  walker: Walker;
  gait: Gait;
  /** How strongly the workers show, from 0 to 1: the workers on the trail across the middle are faint. */
  opacity: number;
  /** Optional. The workers are this many times their size (1): the leafcutter ants on their road are larger. */
  size?: number;
  /** The distance from one worker to the next along the loop, in field units: a random value in this range. */
  spacing: { least: number; most: number };
};

/** One worker on a trail. */
export type Worker = {
  /** The index of its trail. */
  trail: number;
  /** Its place on the loop at the time 0, in field units from the start of the loop. */
  start: number;
  /** A random value from 0 to 1: the workers do not sway in step. */
  phase: number;
  carries: boolean;
};

/**
 * All workers of a scene: their trails, the workers on them, and the tile of their floor in field units. `layer` is
 * the layer that they walk on: the ground, or with "plants" the plants layer (the water striders walk on the surface
 * of the pond, which is the plants layer there, and they move with it).
 */
export type Workers = { tile: number; trails: Trail[]; workers: Worker[]; layer?: "plants" };

/** A worker at one time, in the coordinates of the floor. */
export type WorkerPose = {
  at: Point;
  /** The direction in which it walks, in the coordinates of the floor (y goes down). */
  angle: number;
  /** 1 on the floor (or the `size` of its trail). It gets smaller to 0 where the worker goes into a hole. */
  size: number;
  load: Load | null;
  /** Which of the two steps its legs show: 0 or 1. */
  step: number;
  /** How strongly it shows, from 0 to 1: the opacity of its trail. */
  opacity: number;
  walker: Walker;
};

/**
 * The colors of a worker: a dark brown that is nearly black, and dull. The enemy ants are much larger, red brown
 * (`#b04a2b`) and have wings: a worker never looks like one of them.
 */
export const WORKER_TONE: Tone = { hue: 20, saturation: 24, lightness: 8 };
/** The dull light on the top of each part of the body of a worker. */
export const WORKER_SHINE: Tone = { hue: 24, saturation: 18, lightness: 24 };

/** The colors of the loads: pale and dull, never golden (the pollen) and never cream white (the seeds of Seven). */
export const LOAD_TONES: Record<Load, Tone> = {
  grain: { hue: 32, saturation: 16, lightness: 40 },
  brood: { hue: 44, saturation: 14, lightness: 48 },
  leaf: { hue: 94, saturation: 25, lightness: 40 },
};

/** Over this way, in field units, a worker gets smaller to nothing where it goes into a hole. */
const FADE = 12;
/** The way of one step, in field units: the legs change after it. */
const STEP = 2.4;

/** The rest of a division that is never negative: `wrap(-1, 10)` is 9. */
export function wrap(value: number, size: number): number {
  return ((value % size) + size) % size;
}

/** The length of a line through the points. With `closed`, the line goes back to the first point. */
export function pathLength(points: Point[], closed = false): number {
  let length = 0;
  points.forEach((point, index) => {
    const next = points[index + 1] ?? (closed ? points[0] : undefined);
    if (next !== undefined) length += Math.hypot(next.x - point.x, next.y - point.y);
  });
  return length;
}

/**
 * A soft curve through all the points (a Catmull-Rom curve): `steps` points from each point to the next. Returns
 * `(points.length - 1) * steps + 1` points. The first and the last point are the first and the last point of the curve.
 */
export function smoothPath(points: Point[], steps: number): Point[] {
  const curve: Point[] = [];
  for (let index = 0; index < points.length - 1; index++) {
    const one = points[index] ?? { x: 0, y: 0 };
    const two = points[index + 1] ?? one;
    const zero = points[index - 1] ?? one;
    const three = points[index + 2] ?? two;
    for (let step = 0; step < steps; step++) {
      const t = step / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const mix = (a: number, b: number, c: number, d: number) =>
        0.5 *
        (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
      curve.push({ x: mix(zero.x, one.x, two.x, three.x), y: mix(zero.y, one.y, two.y, three.y) });
    }
  }
  const last = points.at(-1);
  if (last !== undefined) curve.push(last);
  return curve;
}

/**
 * The points of a closed line, `step` field units apart (about: the loop must close). The first point stays the
 * first point.
 */
export function evenLoop(points: Point[], step: number): Point[] {
  const total = pathLength(points, true);
  const count = Math.max(Math.round(total / step), 3);
  const even: Point[] = [];
  let index = 0;
  let done = 0;
  for (let item = 0; item < count; item++) {
    const target = (item * total) / count;
    for (;;) {
      const from = points[index] ?? { x: 0, y: 0 };
      const to = points[(index + 1) % points.length] ?? from;
      const length = Math.hypot(to.x - from.x, to.y - from.y);
      if (done + length >= target || index >= points.length - 1) {
        const part = length > 0 ? Math.min((target - done) / length, 1) : 0;
        even.push({ x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part });
        break;
      }
      done += length;
      index += 1;
    }
  }
  return even;
}

/** The normal of a line at one of its points: a direction across the line, to the left of the way (y goes down). */
function normalAt(points: Point[], index: number): Point {
  const behind = points[Math.max(index - 1, 0)] ?? { x: 0, y: 0 };
  const ahead = points[Math.min(index + 1, points.length - 1)] ?? behind;
  const dx = ahead.x - behind.x;
  const dy = ahead.y - behind.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: dy / length, y: -dx / length };
}

/**
 * A loop of two lanes along an open line, `gap` field units apart: out along one side of the line, and back along
 * the other side. The loop starts at the first point of the out lane.
 */
export function laneLoop(path: Point[], gap: number): Point[] {
  const side = (sign: number) =>
    path.map((point, index) => {
      const normal = normalAt(path, index);
      return {
        x: point.x + (normal.x * gap * sign) / 2,
        y: point.y + (normal.y * gap * sign) / 2,
      };
    });
  return [...side(1), ...side(-1).reverse()];
}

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

/** Where the walkers of `loneWalkers` wander. */
export type SpiderGround = {
  /** The tile of the floor. */
  tile: number;
  /** The number of walkers. */
  count: number;
  /** The middles of their loops are between these two x. */
  left: number;
  right: number;
  /** The loops keep these spots free: a spider does not run over the roof of a lantern. */
  keepFree: Spot[];
};

/** A range of values: from `least` to `most`. */
export type Span = { least: number; most: number };

/**
 * How a walker that wanders alone looks and moves: its kind, the size of its loop, its speed in a dash, and how long
 * a dash and a pause last, in seconds.
 */
export type LoneLook = { walker: Walker; reach: Span; speed: Span; run: Span; pause: Span };

/** A small spider that hunts alone: short dashes and long pauses. */
export const SPIDER_LOOK: LoneLook = {
  walker: "spider",
  reach: { least: 60, most: 130 },
  speed: { least: 50, most: 85 },
  run: { least: 0.2, most: 0.6 },
  pause: { least: 1.5, most: 5 },
};

/**
 * A water strider: a very short, fast stroke of its long legs, then it stands on the water. Real water striders are
 * much faster: at the scale of the field, a real stroke would be a jump across it.
 */
export const STRIDER_LOOK: LoneLook = {
  walker: "strider",
  reach: { least: 70, most: 150 },
  speed: { least: 140, most: 200 },
  run: { least: 0.12, most: 0.25 },
  pause: { least: 0.4, most: 1.8 },
};

/** A wasp on its nest: it walks a short way over the paper, stops and works on it, and walks on. */
export const WASP_LOOK: LoneLook = {
  walker: "wasp",
  reach: { least: 70, most: 140 },
  speed: { least: 34, most: 52 },
  run: { least: 0.8, most: 2.2 },
  pause: { least: 1, most: 3.5 },
};

/** A beetle in the guano of the bats: it walks slowly for a while, digs, and walks on. */
export const BEETLE_LOOK: LoneLook = {
  walker: "beetle",
  reach: { least: 50, most: 120 },
  speed: { least: 20, most: 34 },
  run: { least: 1, most: 3 },
  pause: { least: 0.6, most: 3 },
};

/** A blind shrimp of the black lake: it stands in the water and darts away, a short way each time. */
export const SHRIMP_LOOK: LoneLook = {
  walker: "shrimp",
  reach: { least: 50, most: 130 },
  speed: { least: 90, most: 150 },
  run: { least: 0.12, most: 0.3 },
  pause: { least: 1.2, most: 4.5 },
};

/** A random value of the span. */
function within(random: () => number, span: Span): number {
  return between(random, span.least, span.most);
}

/**
 * Walkers that wander alone on the floor: each one on its own loop, in short dashes, and it stands still between them.
 * They are spread along the tile, one after the other.
 */
export function loneWalkers(random: () => number, ground: SpiderGround, look: LoneLook): Trail[] {
  const { tile, count, left, right, keepFree } = ground;
  const trails: Trail[] = [];
  for (let tries = 0; trails.length < count && tries < count * 20; tries++) {
    const reach = within(random, look.reach);
    const center = {
      x: between(random, left, right),
      y: ((trails.length + random()) * tile) / count,
    };
    if (!clearOf(center, reach * 2 + 40, keepFree, tile)) continue;
    const loop = wanderLoop(random, center, reach, 7);
    trails.push({
      loop,
      holes: [],
      drop: 0,
      load: null,
      carried: "out",
      carriers: 0,
      speed: within(random, look.speed),
      opacity: 1,
      // One walker on the loop: the next one would be a whole loop away.
      spacing: { least: loop.length - 1, most: loop.length },
      walker: look.walker,
      gait: { run: within(random, look.run), pause: within(random, look.pause) },
    });
  }
  return trails;
}

/**
 * Small spiders that hunt alone on the floor (a wolf spider on a lawn or in the leaf litter, a house spider in a
 * cellar).
 */
export function loneSpiders(random: () => number, ground: SpiderGround): Trail[] {
  return loneWalkers(random, ground, SPIDER_LOOK);
}

/** How a trail looks and how its workers walk: all of `Trail` but its loop, its holes and its drop. */
export type TrailLook = Omit<Trail, "loop" | "holes" | "drop"> & {
  /** The distance between the two lanes, in field units. */
  gap: number;
  /**
   * "turn": the workers come out of a hole at the start of the path and turn at its end.
   * "holes": there is a hole at each end of the path: the workers go into the other hole and come back out of it.
   */
  ends: "turn" | "holes";
};

/** A trail of two lanes along a path that starts at a hole. */
export function trailAlong(path: Point[], look: TrailLook): Trail {
  const { gap, ends, ...rest } = look;
  const out = pathLength(path);
  // The far end of the trail: the middle of the turn, or the other hole. The loop has two lanes, the turn at the far
  // end, and the way across at the start.
  const far = (out + gap / 2) / (2 * (out + gap));
  return {
    ...rest,
    loop: evenLoop(laneLoop(path, gap), 1),
    holes: ends === "turn" ? [0] : [0, far],
    drop: far,
  };
}

/**
 * The workers on the trails: a thin line on each loop, with a random distance from one worker to the next (in the
 * range of the trail). The distance from the last worker to the first, around the loop, is at least the least
 * distance of the trail.
 */
export function placeWorkers(random: () => number, trails: Trail[]): Worker[] {
  const workers: Worker[] = [];
  trails.forEach((trail, index) => {
    const length = trail.loop.length;
    const { least, most } = trail.spacing;
    const first = random() * least;
    for (let at = first; at < length - least + first; at += between(random, least, most)) {
      workers.push({
        trail: index,
        start: at,
        phase: random(),
        carries: random() < trail.carriers,
      });
    }
  });
  return workers;
}

/** All workers of a scene on its trails: the places of the workers come from the seed `seed`. */
export function workersOn(tile: number, trails: Trail[], seed: number): Workers {
  return { tile, trails, workers: placeWorkers(cosmeticRandom(seed), trails) };
}

/** A number from 0 to 1 that starts and ends soft. */
function smooth(value: number): number {
  const part = Math.min(Math.max(value, 0), 1);
  return part * part * (3 - 2 * part);
}

/**
 * The way that a walker went in `time` seconds, in field units. With a gait in dashes, it runs and stands still in
 * turns. `phase` (0 to 1) shifts the turns: two spiders do not run at the same time.
 */
export function wayAt(trail: Trail, time: number, phase: number): number {
  const { gait, speed } = trail;
  if (gait === null) return time * speed;
  const cycle = gait.run + gait.pause;
  const shifted = time + phase * cycle;
  const done = Math.floor(shifted / cycle);
  const now = shifted - done * cycle;
  return (done * gait.run + Math.min(now, gait.run)) * speed;
}

/** True while a walker with a gait in dashes runs, false while it stands still. A walker with no gait always runs. */
export function runsAt(trail: Trail, time: number, phase: number): boolean {
  const { gait } = trail;
  if (gait === null) return true;
  const cycle = gait.run + gait.pause;
  const shifted = time + phase * cycle;
  return shifted - Math.floor(shifted / cycle) * cycle < gait.run;
}

/** A worker at the time `time` (in seconds): its place on the floor, its direction, its size, its load and its step. */
export function workerAt(trail: Trail, worker: Worker, time: number): WorkerPose {
  const { loop } = trail;
  const length = loop.length;
  const walked = worker.start + wayAt(trail, time, worker.phase);
  const along = wrap(walked, length);
  const index = Math.floor(along);
  const part = along - index;
  const here = loop[index] ?? { x: 0, y: 0 };
  const next = loop[(index + 1) % length] ?? here;
  const ahead = loop[(index + 3) % length] ?? next;
  const behind = loop[wrap(index - 2, length)] ?? here;
  const way = Math.atan2(ahead.y - behind.y, ahead.x - behind.x);
  // The worker sways a little from side to side as it walks.
  const sway = Math.sin(walked * 0.9 + worker.phase * FULL) * 0.35;
  const at = {
    x: here.x + (next.x - here.x) * part - Math.sin(way) * sway,
    y: here.y + (next.y - here.y) * part + Math.cos(way) * sway,
  };
  const share = along / length;
  // The distance to the nearest hole on the loop. A plain loop: this runs for each worker in each frame.
  let fromHole = Number.POSITIVE_INFINITY;
  for (const hole of trail.holes) {
    const apart = Math.abs(share - hole);
    fromHole = Math.min(fromHole, Math.min(apart, 1 - apart) * length);
  }
  return {
    at,
    angle: way + Math.sin(walked * 1.7 + worker.phase * FULL) * 0.12,
    size: smooth(fromHole / FADE) * (trail.size ?? 1),
    load: worker.carries && share < trail.drop === (trail.carried === "out") ? trail.load : null,
    // A water strider rows with its legs in a dash and stands with its legs spread in a pause.
    step:
      trail.walker === "strider"
        ? Number(runsAt(trail, time, worker.phase))
        : wrap(Math.floor(walked / STEP), 2),
    opacity: trail.opacity,
    walker: trail.walker,
  };
}

/**
 * The place in the field of a place on the floor at the time `time`. The floor moves down at `speed` field units per
 * second and repeats after `tile` field units. Of all the copies of the place, it returns the copy from the bottom edge
 * of the field up to one tile above it. The field has its center at (0, 0), and its y goes up.
 */
export function floorToField(place: Point, time: number, speed: number, tile: number): Point {
  return {
    x: place.x - FIELD.width / 2,
    y: -FIELD.height / 2 + wrap(tile - place.y - time * speed, tile),
  };
}
