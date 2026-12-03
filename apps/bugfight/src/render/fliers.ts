import { FIELD } from "../sim/field.ts";
import { FULL, between, type Point, type Tone } from "./paint-shapes.ts";
import { floorToField, wrap } from "./workers.ts";

/**
 * The math of the small insects that fly low over the ground of a scene: the dragonflies over the pond and the moths
 * around the lantern at night. It has no three.js calls and no canvas calls. `fliers-view.ts` draws them.
 * The fliers are scenery: the sim does not know them. They cannot be hit and they never shoot.
 * A place of a flier is in the coordinates of the layer under it (its floor): x goes to the right and y goes down,
 * from 0 to the tile of the floor, as on its canvas. Its shadow falls on that floor and moves with it. The flier is
 * higher, nearer to the camera: it moves faster on the screen than its shadow (see `flierInField`).
 */

/** How a dragonfly looks: a darter or a chaser. */
export type DragonflyLook = "darter" | "chaser";
/** How a moth looks: pale or brown. */
export type MothLook = "pale-moth" | "brown-moth";
/** How a flier looks: two kinds of dragonflies and two kinds of moths. */
export type FlierLook = DragonflyLook | MothLook;

/** A flier at one time, in the coordinates of its floor. */
export type FlierPose = {
  at: Point;
  /** How high it flies over its floor, from 0 to 1. A higher flier casts its shadow farther away. */
  height: number;
  /** The direction of its head, in the coordinates of the floor (y goes down). */
  angle: number;
  /** How far its wings are open, from 0 to 1: 1 is fully spread. */
  flap: number;
  /** The middle of its shadow on the floor. */
  shadow: Point;
  look: FlierLook;
};

/** One part of the flight of a dragonfly. */
export type Leg = {
  /**
   * "hover": it stands still in the air. At the start, it turns on the spot to the next place.
   * "dart": a very fast, straight dash to the next place.
   * "glide": a slower curve to the next place.
   */
  kind: "hover" | "dart" | "glide";
  /** The time from the start of the flight to the start of this part, in seconds. */
  start: number;
  seconds: number;
  from: Point;
  to: Point;
  /**
   * The control point of the curve of a glide. A dart has it in the middle of its straight way. A hover does not use
   * it.
   */
  bend: Point;
  /** The height at the start and at the end of the part. */
  heights: { from: number; to: number };
  /** The direction of the head at the start and at the end of the part. */
  angles: { from: number; to: number };
};

/** The flight of a dragonfly: a closed round of parts. The last part ends where the first part starts. */
export type Flight = { legs: Leg[]; seconds: number };

/** A dragonfly that patrols its part of the pond. `offset`: its round starts at this time, in seconds. */
export type Dragonfly = { kind: "dragonfly"; look: DragonflyLook; flight: Flight; offset: number };

/**
 * A moth that flutters around the lamp of a lantern: on a ring around the lamp that grows and shrinks, with small
 * loops on it and a fast, erratic shake. The six `phases` (from 0 to 1) make each moth different.
 */
export type Moth = {
  kind: "moth";
  look: MothLook;
  lamp: Point;
  /** The mean distance from the lamp, in field units. */
  radius: number;
  /** How fast it goes around the lamp, in turns per second. Negative: the other way round. */
  turns: number;
  phases: number[];
};

export type Flier = Dragonfly | Moth;

/** Where the light that casts the shadows comes from: the sun (or the moon) at the top left, or a lamp. */
export type ShadowLight = { kind: "sun" } | { kind: "lamp"; at: Point };

/** All fliers of a scene, the light that casts their shadows, and the floor that their shadows fall on. */
export type Fliers = {
  /** The speed of the floor, in field units per second. */
  speed: number;
  /** The tile of the floor in field units: the fliers repeat with it. */
  tile: number;
  light: ShadowLight;
  /**
   * How much faster than its floor a flier at the height 1 moves on the screen: 0.3 is 30 % faster. A flier at the
   * height 0 moves with its floor, as its shadow does.
   */
  lift: number;
  fliers: Flier[];
};

/**
 * The direction of the shadows of the sun, in the coordinates of the floor: to the bottom right, as the shade of the
 * lily pads (10 units to the right and 14 down).
 */
export const SUN_SHADOW: Point = { x: 10 / Math.hypot(10, 14), y: 14 / Math.hypot(10, 14) };

/** The shadow of a flier at the height 1 falls this far from it, in field units, in the light of the sun. */
export const SUN_REACH = 30;

/**
 * In the light of a lamp, the shadow of a flier falls away from the lamp: at the height 1, it is this part farther
 * from the lamp than the flier (0.5: one and a half times as far).
 */
export const LAMP_SPREAD = 0.5;

/**
 * The colors of the bodies: dull and pale, never golden (the pollen), never pink (the enemy shots), never a bright
 * blue (the weapon capsule). They are scenery under the haze: they must not catch the eye as an enemy does.
 */
export const FLIER_TONES: Record<FlierLook, Tone> = {
  // A darter: a dull olive brown.
  darter: { hue: 32, saturation: 24, lightness: 40 },
  // A chaser: the dull blue gray of the powder on the body of a male.
  chaser: { hue: 212, saturation: 14, lightness: 50 },
  "pale-moth": { hue: 34, saturation: 16, lightness: 46 },
  "brown-moth": { hue: 24, saturation: 14, lightness: 36 },
};

/** The difference between two directions, from -π to π: the shorter way to turn. */
export function turnBetween(from: number, to: number): number {
  return wrap(to - from + Math.PI, FULL) - Math.PI;
}

/** A number from 0 to 1 that starts and ends soft. */
function ease(part: number): number {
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

/** The time that a dragonfly needs to turn on the spot, in seconds: a sharp turn. */
export const PIVOT_SECONDS = 0.14;
/** The speed of a dart and of a glide, in field units per second. */
const DART_SPEED = { least: 520, most: 760 };
const GLIDE_SPEED = { least: 150, most: 220 };

/** Where a dragonfly patrols: around `home`, at most `reach` from it, with `stops` places to hover at. */
export type Patrol = { home: Point; reach: Point; stops: number };

/**
 * The flight of a dragonfly in its patrol. It hovers at a place, turns sharply on the spot, darts to the next place
 * (or glides there in a curve, now and then), hovers again, and so on. After the last place, it goes back to the first.
 * Two places in a row are at least 70 field units apart: also the last and the first place (if the patrol has room
 * for all places).
 */
export function dragonflyFlight(random: () => number, patrol: Patrol): Flight {
  const { home, reach, stops } = patrol;
  const places: Point[] = [];
  for (let tries = 0; places.length < stops && tries < stops * 40; tries++) {
    const place = {
      x: home.x + between(random, -reach.x, reach.x),
      y: home.y + between(random, -reach.y, reach.y),
    };
    // The last place is also the place before the first one.
    const neighbors = places.length === stops - 1 ? [places.at(-1), places[0]] : [places.at(-1)];
    const apart = neighbors.every(
      (other) => other === undefined || Math.hypot(place.x - other.x, place.y - other.y) >= 70,
    );
    if (apart) places.push(place);
  }
  const heights = places.map(() => between(random, 0.5, 1));
  // The moves: a dart or a glide from each place to the next one. The last one goes back to the first place.
  const moves = places.map((from, index) => {
    const to = places[(index + 1) % places.length] ?? from;
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const glide = random() < 0.3;
    const side = (random() < 0.5 ? -1 : 1) * between(random, 0.25, 0.55) * distance;
    const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    const bend = glide
      ? {
          x: middle.x - ((to.y - from.y) / (distance || 1)) * side,
          y: middle.y + ((to.x - from.x) / (distance || 1)) * side,
        }
      : middle;
    const speed = glide
      ? between(random, GLIDE_SPEED.least, GLIDE_SPEED.most)
      : between(random, DART_SPEED.least, DART_SPEED.most);
    const length = glide ? distance * 1.15 : distance;
    return {
      kind: glide ? ("glide" as const) : ("dart" as const),
      from,
      to,
      bend,
      seconds: Math.max(length / speed, 0.12),
      leave: curveAngle(from, bend, to, 0),
      arrive: curveAngle(from, bend, to, 1),
    };
  });
  const legs: Leg[] = [];
  let start = 0;
  places.forEach((place, index) => {
    const into = moves[(index + moves.length - 1) % moves.length];
    const out = moves[index];
    if (into === undefined || out === undefined) return;
    const height = heights[index] ?? 0.7;
    const next = heights[(index + 1) % heights.length] ?? height;
    const hover = between(random, 0.6, 2.8);
    legs.push({
      kind: "hover",
      start,
      seconds: hover,
      from: place,
      to: place,
      bend: place,
      heights: { from: height, to: height },
      angles: { from: into.arrive, to: into.arrive + turnBetween(into.arrive, out.leave) },
    });
    start += hover;
    legs.push({
      kind: out.kind,
      start,
      seconds: out.seconds,
      from: out.from,
      to: out.to,
      bend: out.bend,
      heights: { from: height, to: next },
      angles: { from: out.leave, to: out.arrive },
    });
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

/** A dragonfly at a time, in seconds. Its wings are a soft blur that shimmers a little. */
export function dragonflyAt(dragonfly: Dragonfly, time: number): Omit<FlierPose, "shadow"> {
  const { flight, look } = dragonfly;
  const shifted = time + dragonfly.offset;
  const leg = legAt(flight, shifted);
  const flap = 0.9 + 0.1 * Math.abs(Math.sin(shifted * 23));
  if (leg === undefined) return { at: { x: 0, y: 0 }, height: 0, angle: 0, flap, look };
  const part = Math.min(Math.max((wrap(shifted, flight.seconds) - leg.start) / leg.seconds, 0), 1);
  const height = leg.heights.from + (leg.heights.to - leg.heights.from) * ease(part);
  switch (leg.kind) {
    case "hover": {
      // It holds its place in the air with a small drift, and turns on the spot at the start.
      const held = part * leg.seconds;
      const turn = Math.min(held / PIVOT_SECONDS, 1);
      const drift = 1.6 * Math.sin(part * Math.PI);
      return {
        at: {
          x: leg.from.x + drift * Math.sin(shifted * 4.7),
          y: leg.from.y + drift * Math.sin(shifted * 3.1),
        },
        height: height + 0.03 * Math.sin(part * Math.PI) * Math.sin(shifted * 2.3),
        angle: leg.angles.from + (leg.angles.to - leg.angles.from) * ease(turn),
        flap,
        look,
      };
    }
    case "dart":
      return {
        at: curveAt(leg.from, leg.bend, leg.to, ease(part)),
        height,
        angle: leg.angles.from,
        flap,
        look,
      };
    case "glide": {
      // A glide starts and ends a little slower: half steady, half soft.
      const t = 0.5 * part + 0.5 * ease(part);
      return {
        at: curveAt(leg.from, leg.bend, leg.to, t),
        height,
        angle: curveAngle(leg.from, leg.bend, leg.to, t),
        flap: 1,
        look,
      };
    }
  }
}

/** The place of a moth around its lamp, at a time in seconds, with no direction yet. */
function mothPlace(moth: Moth, time: number): Point {
  const [one = 0, two = 0, three = 0, four = 0, five = 0] = moth.phases.map(
    (phase) => phase * FULL,
  );
  // Around the lamp, with a pace that changes: it hurries and hesitates.
  const around = one + moth.turns * FULL * time + 0.7 * Math.sin(time * 1.3 + two);
  // The ring grows and shrinks: the moth flies to the lamp and away from it.
  const distance =
    moth.radius +
    0.22 * moth.radius * Math.sin(time * 2.1 + three) +
    8 * Math.sin(time * 5.3 + four);
  // Small loops on the ring.
  const loop = -3.7 * Math.sign(moth.turns || 1) * time + five;
  // A fast, erratic shake.
  const shake = {
    x: 2 * Math.sin(time * 13 + two) + 1.5 * Math.sin(time * 19.7 + four),
    y: 2 * Math.sin(time * 11.3 + three) + 1.5 * Math.sin(time * 17.9 + one),
  };
  return {
    x: moth.lamp.x + Math.cos(around) * distance + 15 * Math.cos(loop) + shake.x,
    y: moth.lamp.y + Math.sin(around) * distance + 15 * Math.sin(loop) + shake.y,
  };
}

/** A moth at a time, in seconds: its head points where it flies, and its wings beat fast. */
export function mothAt(moth: Moth, time: number): Omit<FlierPose, "shadow"> {
  const at = mothPlace(moth, time);
  const ahead = mothPlace(moth, time + 0.04);
  const beat = moth.phases[5] ?? 0;
  return {
    at,
    height: 0.65 + 0.25 * Math.sin(time * 0.9 + beat * FULL),
    angle: Math.atan2(ahead.y - at.y, ahead.x - at.x),
    flap: 0.45 + 0.55 * Math.abs(Math.sin(time * 26 + beat * FULL)),
    look: moth.look,
  };
}

/** The middle of the shadow of a flier at `at`, at the height `height`, on its floor. */
export function shadowOf(at: Point, height: number, light: ShadowLight): Point {
  switch (light.kind) {
    case "sun":
      return {
        x: at.x + SUN_SHADOW.x * SUN_REACH * height,
        y: at.y + SUN_SHADOW.y * SUN_REACH * height,
      };
    case "lamp": {
      const spread = 1 + LAMP_SPREAD * height;
      return {
        x: light.at.x + (at.x - light.at.x) * spread,
        y: light.at.y + (at.y - light.at.y) * spread,
      };
    }
  }
}

/** A flier at a time, in seconds, with its shadow. */
export function flierAt(flier: Flier, time: number, light: ShadowLight): FlierPose {
  const pose = flier.kind === "dragonfly" ? dragonflyAt(flier, time) : mothAt(flier, time);
  return { ...pose, shadow: shadowOf(pose.at, pose.height, light) };
}

/**
 * The place in the field of a place on the floor, at a time: of all its copies, the one nearest to the middle of the
 * field. The field has its center at (0, 0), and its y goes up.
 */
export function nearestInField(place: Point, time: number, speed: number, tile: number): Point {
  const field = floorToField(place, time, speed, tile);
  return { x: field.x, y: field.y - tile * Math.round(field.y / tile) };
}

/**
 * A flier and its shadow in the field. The shadow is on the floor: it moves with the floor. The flier is higher,
 * nearer to the camera: it is higher in the field than the place under it, by `lift` times its height times the
 * distance of that place from the bottom edge of the field. Thus it moves faster down the screen than its shadow, as a
 * nearer thing does. At the bottom edge, it is over its shadow. Above the bottom edge, it is farther up. Thus the
 * shadow is always below the flier, as the sun at the top left casts it.
 */
export function flierInField(
  pose: FlierPose,
  time: number,
  fliers: Pick<Fliers, "speed" | "tile" | "lift">,
): { body: Point; shadow: Point } {
  const under = nearestInField(pose.at, time, fliers.speed, fliers.tile);
  const shadow = nearestInField(pose.shadow, time, fliers.speed, fliers.tile);
  return {
    body: {
      x: under.x,
      y: under.y + fliers.lift * pose.height * (under.y + FIELD.height / 2),
    },
    // The shadow is the copy that is nearest to the place under the flier.
    shadow: {
      x: shadow.x,
      y: shadow.y - fliers.tile * Math.round((shadow.y - under.y) / fliers.tile),
    },
  };
}

/** The dragonflies of a pond: each one patrols its own part of the pond, most of them at the sides of the field. */
export function pondDragonflies(random: () => number, patrols: Patrol[]): Dragonfly[] {
  return patrols.map((patrol, index) => {
    const flight = dragonflyFlight(random, patrol);
    return {
      kind: "dragonfly",
      look: index % 2 === 0 ? "darter" : "chaser",
      flight,
      offset: random() * flight.seconds,
    };
  });
}

/** Moths around a lamp, at their own distances, some one way round and some the other way. */
export function lampMoths(random: () => number, lamp: Point, count: number): Moth[] {
  return Array.from({ length: count }, (_, index) => ({
    kind: "moth",
    look: index % 3 === 1 ? "brown-moth" : "pale-moth",
    lamp,
    radius: between(random, 50, 95),
    turns: (random() < 0.35 ? -1 : 1) * between(random, 0.18, 0.4),
    phases: Array.from({ length: 6 }, () => random()),
  }));
}
