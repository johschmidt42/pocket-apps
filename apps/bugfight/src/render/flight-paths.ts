import { FULL, between, type Point } from "./paint-shapes.ts";
import { wrap } from "./workers.ts";

/**
 * The ways of the small insects that fly over the ground of a scene (see `fliers.ts`): where a flier is at a time, how
 * high, where its head points and how far its wings are open. It has no three.js calls and no canvas calls, and it
 * does not know the kinds of insects: `fliers.ts` gives each kind its way.
 * All places are in the coordinates of the floor of the flier: x goes to the right and y goes down.
 * Four ways:
 * - a round of stops and moves (`stopsFlight`): a dragonfly hovers and darts, a bumblebee or a fly lands and flies on,
 * - a wander along a loop (`wanderAt`): a butterfly in a zig-zag, with a partner that chases it,
 * - a circuit of straight lines with sharp corners (`circuitAt`): a house fly under a lamp,
 * - a dance on the spot (`danceAt`): a gnat in its column.
 */

/** A flier at one time: its place, its height (0 to 1), the direction of its head, and how far its wings are open. */
export type Motion = { at: Point; height: number; angle: number; flap: number };

/** A range of values: a random value is from `least` to `most`. */
export type Range = { least: number; most: number };

/** The difference between two directions, from -π to π: the shorter way to turn. */
export function turnBetween(from: number, to: number): number {
  return wrap(to - from + Math.PI, FULL) - Math.PI;
}

/** A number from 0 to 1 that starts and ends soft. */
export function ease(part: number): number {
  const clamped = Math.min(Math.max(part, 0), 1);
  return 0.5 - 0.5 * Math.cos(Math.PI * clamped);
}

/** A point on the soft curve from `from` over `bend` to `to`, at the part `t` (0 to 1). */
export function curveAt(from: Point, bend: Point, to: Point, t: number): Point {
  const rest = 1 - t;
  return {
    x: rest * rest * from.x + 2 * rest * t * bend.x + t * t * to.x,
    y: rest * rest * from.y + 2 * rest * t * bend.y + t * t * to.y,
  };
}

/** The direction of the curve from `from` over `bend` to `to`, at the part `t` (0 to 1). */
function curveAngle(from: Point, bend: Point, to: Point, t: number): number {
  const dx = 2 * (1 - t) * (bend.x - from.x) + 2 * t * (to.x - bend.x);
  const dy = 2 * (1 - t) * (bend.y - from.y) + 2 * t * (to.y - bend.y);
  return Math.atan2(dy, dx);
}

/** A random value of a range. */
function inRange(random: () => number, range: Range): number {
  return between(random, range.least, range.most);
}

/** The direction from one place to another. */
function direction(from: Point, to: Point): number {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

// ---------------------------------------------------------------------------------------------------------------
// A round of stops and moves
// ---------------------------------------------------------------------------------------------------------------

/**
 * How a flier moves from one stop to the next:
 * - "dart": a very fast, straight dash.
 * - "glide": a slower soft curve.
 * - "bumble": a soft curve that swings from side to side, as a bumblebee flies.
 * - "loop": tight loops on the way, as a fly buzzes.
 */
export type MoveKind = "dart" | "glide" | "bumble" | "loop";

/** One part of a round: a stop at a place, or a move to the next place. */
export type Leg = {
  /**
   * "hover": it stands still in the air. At the start, it turns on the spot to the next place.
   * "land": it sits on its floor (the height 0). At the end, it turns to the next place.
   * Else a move (see `MoveKind`).
   */
  kind: "hover" | "land" | MoveKind;
  /** The time from the start of the round to the start of this part, in seconds. */
  start: number;
  seconds: number;
  from: Point;
  to: Point;
  /** The control point of the curve of a move: in the middle of the way for a dart, a loop and a straight move. */
  bend: Point;
  /** The height at the start and at the end of the part. */
  heights: { from: number; to: number };
  /** How much higher a move is in its middle: a hop from one place where it sits to the next. */
  peak: number;
  /** A bumble: how far it swings to the side. A loop: the radius of the loops. Else 0. */
  swing: number;
  /** A bumble: the number of swings. A loop: the number of loops. Else 0. */
  turns: number;
  /** The direction of the head at the start and at the end of the part. */
  angles: { from: number; to: number };
};

/** A closed round of parts. The last part ends where the first part starts. */
export type Flight = { legs: Leg[]; seconds: number };

/** One way to move, and how often a flier moves this way (`share`, the shares of a plan add up to 1). */
export type MoveStyle = {
  kind: MoveKind;
  share: number;
  /** In field units per second. */
  speed: Range;
  /** How far the curve goes to the side, as a part of the way. */
  bend: Range;
  swing: Range;
  turns: Range;
  peak: number;
};

/** How a flier stops and moves. */
export type StopPlan = {
  stop: "hover" | "land";
  /** How long it stops, in seconds. */
  seconds: Range;
  /** The height of a hover. A flier that lands is at the height 0. */
  heights: Range;
  moves: MoveStyle[];
};

/** The time that a flier needs to turn on the spot in a hover, in seconds: a sharp turn. */
export const PIVOT_SECONDS = 0.14;
/** A flier that sits turns to its next place in this time at the end of its stop, in seconds. */
export const LAND_TURN_SECONDS = 0.35;
/** A move needs at least this time, in seconds. */
const LEAST_MOVE_SECONDS = 0.12;

/** The place of a move at the part `part` (0 to 1) of its time. */
function movePlace(leg: Leg, part: number): Point {
  const { from, to, bend } = leg;
  switch (leg.kind) {
    case "hover":
    case "land":
      return from;
    case "dart":
      return curveAt(from, bend, to, ease(part));
    case "glide":
      // A glide starts and ends a little slower: half steady, half soft.
      return curveAt(from, bend, to, 0.5 * part + 0.5 * ease(part));
    case "bumble": {
      const base = curveAt(from, bend, to, 0.5 * part + 0.5 * ease(part));
      const way = direction(from, to);
      const side = leg.swing * Math.sin(Math.PI * part) * Math.sin(FULL * leg.turns * part);
      return { x: base.x - Math.sin(way) * side, y: base.y + Math.cos(way) * side };
    }
    case "loop": {
      const t = ease(part);
      const reach = leg.swing * Math.sin(Math.PI * part);
      const around = direction(from, to) + FULL * leg.turns * part;
      return {
        x: from.x + (to.x - from.x) * t + reach * Math.cos(around),
        y: from.y + (to.y - from.y) * t + reach * Math.sin(around),
      };
    }
  }
}

/** The direction of the head during a move, at the part `part` (0 to 1) of its time: where it flies. */
function moveAngle(leg: Leg, part: number): number {
  switch (leg.kind) {
    case "hover":
    case "land":
    case "dart":
      return direction(leg.from, leg.to);
    case "glide":
      return curveAngle(leg.from, leg.bend, leg.to, 0.5 * part + 0.5 * ease(part));
    case "bumble":
    case "loop": {
      const step = 0.01;
      const before = movePlace(leg, Math.max(part - step, 0));
      const after = movePlace(leg, Math.min(part + step, 1));
      return direction(before, after);
    }
  }
}

/** The length of the way of a move, in field units (about). */
function moveLength(kind: MoveKind, distance: number, swing: number, turns: number): number {
  switch (kind) {
    case "dart":
      return distance;
    case "glide":
      return distance * 1.15;
    case "bumble":
      return distance * 1.15 + swing * turns * 2.5;
    case "loop":
      return distance + FULL * swing * turns * 0.7;
  }
}

/** A move style of the plan, chosen at random by the shares. */
function pickStyle(random: () => number, moves: MoveStyle[]): MoveStyle | undefined {
  const roll = random();
  let sum = 0;
  for (const style of moves) {
    sum += style.share;
    if (roll < sum) return style;
  }
  return moves.at(-1);
}

/**
 * A round through the places: a stop at each place (a hover or a landing), and a move to the next place. After the last
 * place, it moves back to the first. The head turns at each stop to its next move.
 */
export function stopsFlight(random: () => number, places: Point[], plan: StopPlan): Flight {
  const heights = places.map((): number =>
    plan.stop === "land" ? 0 : inRange(random, plan.heights),
  );
  const moves = places.map((from, index): Leg => {
    const to = places[(index + 1) % places.length] ?? from;
    const style = pickStyle(random, plan.moves);
    const kind = style?.kind ?? "dart";
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const side =
      (random() < 0.5 ? -1 : 1) * inRange(random, style?.bend ?? { least: 0, most: 0 }) * distance;
    const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    const bend = {
      x: middle.x - ((to.y - from.y) / (distance || 1)) * side,
      y: middle.y + ((to.x - from.x) / (distance || 1)) * side,
    };
    const swing = style === undefined ? 0 : inRange(random, style.swing);
    const turns = style === undefined ? 0 : inRange(random, style.turns);
    const speed = style === undefined ? 1 : inRange(random, style.speed);
    const height = heights[index] ?? 0;
    const leg: Leg = {
      kind,
      start: 0,
      seconds: Math.max(moveLength(kind, distance, swing, turns) / speed, LEAST_MOVE_SECONDS),
      from,
      to,
      bend: kind === "glide" || kind === "bumble" ? bend : middle,
      heights: { from: height, to: heights[(index + 1) % heights.length] ?? height },
      peak: style?.peak ?? 0,
      swing,
      turns,
      angles: { from: 0, to: 0 },
    };
    return { ...leg, angles: { from: moveAngle(leg, 0), to: moveAngle(leg, 1) } };
  });
  const legs: Leg[] = [];
  let start = 0;
  places.forEach((place, index) => {
    const into = moves[(index + moves.length - 1) % moves.length];
    const out = moves[index];
    if (into === undefined || out === undefined) return;
    const height = heights[index] ?? 0;
    const stop = inRange(random, plan.seconds);
    legs.push({
      kind: plan.stop,
      start,
      seconds: stop,
      from: place,
      to: place,
      bend: place,
      heights: { from: height, to: height },
      peak: 0,
      swing: 0,
      turns: 0,
      angles: {
        from: into.angles.to,
        to: into.angles.to + turnBetween(into.angles.to, out.angles.from),
      },
    });
    start += stop;
    legs.push({ ...out, start });
    start += out.seconds;
  });
  return { legs, seconds: start };
}

/** The part of a flight at a time in its round. */
function legAt(flight: Flight, time: number): Leg | undefined {
  const inRound = wrap(time, flight.seconds);
  let found = flight.legs[0];
  for (const leg of flight.legs) {
    if (leg.start <= inRound) found = leg;
  }
  return found;
}

/**
 * A flier on its round at a time, in seconds. While it flies, its wings are a blur that shimmers a little. While it
 * sits, its wings lie folded (`flap` 0.45), and it is exactly at its place on the floor.
 */
export function flightAt(flight: Flight, time: number): Motion {
  const leg = legAt(flight, time);
  const flap = 0.9 + 0.1 * Math.abs(Math.sin(time * 23));
  if (leg === undefined) return { at: { x: 0, y: 0 }, height: 0, angle: 0, flap };
  const part = Math.min(Math.max((wrap(time, flight.seconds) - leg.start) / leg.seconds, 0), 1);
  const height =
    leg.heights.from +
    (leg.heights.to - leg.heights.from) * ease(part) +
    leg.peak * Math.sin(Math.PI * part);
  const turnTo = (turn: number) => leg.angles.from + (leg.angles.to - leg.angles.from) * ease(turn);
  switch (leg.kind) {
    case "hover": {
      // It holds its place in the air with a small drift, and turns on the spot at the start.
      const held = part * leg.seconds;
      const drift = 1.6 * Math.sin(part * Math.PI);
      return {
        at: {
          x: leg.from.x + drift * Math.sin(time * 4.7),
          y: leg.from.y + drift * Math.sin(time * 3.1),
        },
        height: height + 0.03 * Math.sin(part * Math.PI) * Math.sin(time * 2.3),
        angle: turnTo(held / PIVOT_SECONDS),
        flap,
      };
    }
    case "land": {
      const left = (1 - part) * leg.seconds;
      return {
        at: leg.from,
        height: 0,
        angle: turnTo(1 - left / LAND_TURN_SECONDS),
        flap: 0.45,
      };
    }
    case "dart":
    case "glide":
    case "bumble":
    case "loop":
      return {
        at: movePlace(leg, part),
        height,
        angle: leg.kind === "dart" ? leg.angles.from : moveAngle(leg, part),
        flap: leg.kind === "glide" ? 1 : flap,
      };
  }
}

// ---------------------------------------------------------------------------------------------------------------
// A wander along a loop
// ---------------------------------------------------------------------------------------------------------------

/**
 * A butterfly that wanders along a closed loop (points about 1 field unit apart) in a zig-zag, and bobs up and down
 * with each beat of its wings. Now and then it glides with its wings spread.
 */
export type Wander = {
  loop: Point[];
  /** In field units per second, along the loop. */
  speed: number;
  /** Its place on the loop at the time 0, in field units from the start of the loop. */
  start: number;
  /** How far the zig-zag goes to each side, and the way of one zig and one zag, in field units. */
  zig: { size: number; length: number };
  /** The beats of its wings per second. */
  beats: number;
  /** It glides for `seconds` in each `every` seconds. */
  glide: { every: number; seconds: number };
  /** Its mean height, from 0 to 1. */
  height: number;
  /** From 0 to 1: two butterflies do not beat in step. */
  phase: number;
};

/** A partner that chases a butterfly: it follows `lag` seconds behind, and circles it (`turns` per second). */
export type Chase = { lag: number; radius: number; turns: number };

/** A point on a closed loop of points about 1 field unit apart, at the way `along` from its start. */
function loopAt(loop: Point[], along: number): Point {
  const length = loop.length;
  const at = wrap(along, length);
  const index = Math.floor(at);
  const part = at - index;
  const here = loop[index] ?? { x: 0, y: 0 };
  const next = loop[(index + 1) % length] ?? here;
  return { x: here.x + (next.x - here.x) * part, y: here.y + (next.y - here.y) * part };
}

/** A value from -1 to 1 and back that goes up and down in straight lines: one zig and one zag in each 1. */
function zigzag(value: number): number {
  return 1 - 4 * Math.abs(wrap(value, 1) - 0.5);
}

/** The place of a wandering butterfly at a time. */
function wanderPlace(wander: Wander, time: number): Point {
  const along = wander.start + wander.speed * time;
  const base = loopAt(wander.loop, along);
  const behind = loopAt(wander.loop, along - 3);
  const ahead = loopAt(wander.loop, along + 3);
  const way = direction(behind, ahead);
  const side = wander.zig.size * zigzag(along / wander.zig.length + wander.phase);
  return { x: base.x - Math.sin(way) * side, y: base.y + Math.cos(way) * side };
}

/** True while a butterfly glides with its wings spread. */
function glides(wander: Wander, time: number): boolean {
  const { every, seconds } = wander.glide;
  return wrap(time + wander.phase * every, every) < seconds;
}

/** A wandering butterfly at a time, in seconds. */
export function wanderAt(wander: Wander, time: number): Motion {
  const at = wanderPlace(wander, time);
  const ahead = wanderPlace(wander, time + 0.05);
  const beat = Math.cos(FULL * (wander.beats * time + wander.phase));
  const gliding = glides(wander, time);
  return {
    at,
    height:
      wander.height +
      0.12 * Math.sin(0.6 * time + wander.phase * FULL) +
      (gliding ? 0 : 0.05 * beat),
    angle: direction(at, ahead),
    flap: gliding ? 1 : 0.18 + 0.82 * (0.5 + 0.5 * beat),
  };
}

/** The place of a partner that chases a butterfly. */
function chasePlace(wander: Wander, chase: Chase, time: number): Point {
  const leader = wanderPlace(wander, time - chase.lag);
  const around = FULL * chase.turns * time;
  return {
    x: leader.x + chase.radius * Math.cos(around),
    y: leader.y + chase.radius * Math.sin(around),
  };
}

/** A butterfly that chases the butterfly of the wander, at a time, in seconds. */
export function chaseAt(wander: Wander, chase: Chase, time: number): Motion {
  const at = chasePlace(wander, chase, time);
  const ahead = chasePlace(wander, chase, time + 0.05);
  const leader = wanderAt({ ...wander, phase: wrap(wander.phase + 0.37, 1) }, time - chase.lag);
  return { ...leader, at, angle: direction(at, ahead), height: leader.height + 0.05 };
}

// ---------------------------------------------------------------------------------------------------------------
// A circuit with sharp corners
// ---------------------------------------------------------------------------------------------------------------

/** A house fly that flies around and around on straight lines between corners, with sharp turns at the corners. */
export type Circuit = {
  corners: Point[];
  /** In field units per second. */
  speed: number;
  /** Its place on the circuit at the time 0, in field units from the first corner. */
  start: number;
  height: number;
};

/** Over this way before and after a corner, in field units, the head turns: a sharp turn. */
const CORNER_TURN = 6;

/** A fly on its circuit at a time, in seconds. */
export function circuitAt(circuit: Circuit, time: number): Motion {
  const { corners } = circuit;
  const count = corners.length;
  const edges = corners.map((from, index) => {
    const to = corners[(index + 1) % count] ?? from;
    return {
      from,
      to,
      length: Math.hypot(to.x - from.x, to.y - from.y),
      angle: direction(from, to),
    };
  });
  const total = edges.reduce((sum, edge) => sum + edge.length, 0);
  let along = wrap(circuit.start + circuit.speed * time, total || 1);
  let index = 0;
  for (; index < count - 1; index++) {
    const length = edges[index]?.length ?? 0;
    if (along < length) break;
    along -= length;
  }
  const edge = edges[index] ?? { from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, length: 0, angle: 0 };
  const part = edge.length > 0 ? Math.min(along / edge.length, 1) : 0;
  const next = edges[(index + 1) % count] ?? edge;
  const previous = edges[(index + count - 1) % count] ?? edge;
  const toEnd = edge.length - along;
  // Near a corner, the head turns half way to the next line; just after a corner, the other half.
  const turn =
    toEnd < CORNER_TURN
      ? 0.5 * ease(1 - toEnd / CORNER_TURN) * turnBetween(edge.angle, next.angle)
      : along < CORNER_TURN
        ? 0.5 * ease(1 - along / CORNER_TURN) * turnBetween(edge.angle, previous.angle)
        : 0;
  return {
    at: {
      x: edge.from.x + (edge.to.x - edge.from.x) * part,
      y: edge.from.y + (edge.to.y - edge.from.y) * part,
    },
    height: circuit.height + 0.05 * Math.sin(1.7 * time),
    angle: edge.angle + turn,
    flap: 0.9 + 0.1 * Math.abs(Math.sin(time * 29)),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// A dance on the spot
// ---------------------------------------------------------------------------------------------------------------

/**
 * A gnat in a dancing column: it stays near its center, darts a little to and fro, and bobs up and down. The five
 * `phases` (0 to 1) make each gnat different.
 */
export type Dance = { center: Point; reach: Point; phases: number[] };

/** The place of a dancing gnat at a time. */
function dancePlace(dance: Dance, time: number): Point {
  const [one = 0, two = 0, three = 0, four = 0] = dance.phases.map((phase) => phase * FULL);
  return {
    x:
      dance.center.x +
      dance.reach.x * (0.7 * Math.sin(1.9 * time + one) + 0.3 * Math.sin(5.1 * time + two)),
    y:
      dance.center.y +
      dance.reach.y * (0.7 * Math.sin(1.4 * time + three) + 0.3 * Math.sin(4.6 * time + four)),
  };
}

/** A dancing gnat at a time, in seconds. */
export function danceAt(dance: Dance, time: number): Motion {
  const at = dancePlace(dance, time);
  const ahead = dancePlace(dance, time + 0.03);
  const bob = (dance.phases[4] ?? 0) * FULL;
  return {
    at,
    height: 0.5 + 0.35 * Math.sin(3.1 * time + bob),
    angle: direction(at, ahead),
    flap: 1,
  };
}
