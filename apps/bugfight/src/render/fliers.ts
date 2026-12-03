import { FIELD } from "../sim/field.ts";
import {
  chaseAt,
  circuitAt,
  danceAt,
  flightAt,
  stopsFlight,
  wanderAt,
  type Chase,
  type Circuit,
  type Dance,
  type Flight,
  type Motion,
  type StopPlan,
  type Wander,
} from "./flight-paths.ts";
import { dungSeats, type Dung } from "./dung-shapes.ts";
import { FULL, between, type Point, type Spot, type Tone } from "./paint-shapes.ts";
import { floorToField, wanderLoop, wrap } from "./workers.ts";

/**
 * The small insects that fly low over the ground of a scene: dragonflies, moths, butterflies, bumblebees, house flies
 * and gnats. This module knows the kinds: their looks, their colors and how each kind flies (with the ways of
 * `flight-paths.ts`). It has no three.js calls and no canvas calls. `fliers-view.ts` draws them.
 * The fliers are scenery: the sim does not know them. They cannot be hit and they never shoot.
 * A place of a flier is in the coordinates of the layer under it (its floor): x goes to the right and y goes down,
 * from 0 to the tile of the floor, as on its canvas. Its shadow falls on that floor and moves with it. The flier is
 * higher, nearer to the camera: it moves faster on the screen than its shadow (see `flierInField`). A flier that sits
 * (the height 0) is on its floor and moves exactly with it.
 */

/** How a dragonfly looks: a darter or a chaser. */
export type DragonflyLook = "darter" | "chaser";
/** How a moth looks: pale or brown. */
export type MothLook = "pale-moth" | "brown-moth";
/** How a butterfly looks: a cabbage white, a speckled wood or a red admiral. */
export type ButterflyLook = "cabbage-white" | "speckled-wood" | "red-admiral";
/** The looks of the fliers that fly from stop to stop. */
export type StopperLook = DragonflyLook | "bumblebee" | "house-fly";
/** How a flier looks. */
export type FlierLook =
  DragonflyLook | MothLook | ButterflyLook | "bumblebee" | "house-fly" | "gnat";

/** A flier at one time, in the coordinates of its floor. */
export type FlierPose = Motion & {
  /** The middle of its shadow on the floor. */
  shadow: Point;
  look: FlierLook;
};

/**
 * A flier that flies a round from stop to stop: a dragonfly hovers at each stop, a bumblebee or a house fly lands.
 * `offset`: its round starts at this time, in seconds.
 */
export type Stopper = { kind: "stops"; look: StopperLook; flight: Flight; offset: number };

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

/** A butterfly that wanders in a zig-zag along a loop, or (with `chase`) a partner that chases it. */
export type Butterfly = {
  kind: "butterfly";
  look: ButterflyLook;
  wander: Wander;
  chase: Chase | null;
};

/** A house fly that circles under a lamp in angular loops. */
export type Circler = { kind: "circler"; look: "house-fly"; circuit: Circuit };

/** A gnat in a dancing column. */
export type Gnat = { kind: "gnat"; look: "gnat"; dance: Dance };

export type Flier = Stopper | Moth | Butterfly | Circler | Gnat;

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
 * The main color of each look: dull and pale, never golden (the pollen), never pink (the enemy shots), never a bright
 * blue (the weapon capsule). They are scenery under the haze: they must not catch the eye as an enemy does.
 */
export const FLIER_TONES: Record<FlierLook, Tone> = {
  // A darter: a dull olive brown.
  darter: { hue: 32, saturation: 24, lightness: 40 },
  // A chaser: the dull blue gray of the powder on the body of a male.
  chaser: { hue: 212, saturation: 14, lightness: 50 },
  "pale-moth": { hue: 34, saturation: 16, lightness: 46 },
  "brown-moth": { hue: 24, saturation: 14, lightness: 36 },
  // A cabbage white: a pale gray white, not the cream white of the seeds of Seven.
  "cabbage-white": { hue: 64, saturation: 8, lightness: 64 },
  // A speckled wood: a dull dark brown.
  "speckled-wood": { hue: 30, saturation: 22, lightness: 28 },
  // A red admiral: a brown black.
  "red-admiral": { hue: 20, saturation: 12, lightness: 16 },
  // A bumblebee: a dark brown black, round and fuzzy. Not black and yellow as a wasp.
  bumblebee: { hue: 28, saturation: 14, lightness: 15 },
  // A house fly: a dull gray.
  "house-fly": { hue: 220, saturation: 6, lightness: 32 },
  gnat: { hue: 30, saturation: 10, lightness: 18 },
};

/** The other colors of each look: its marks, bands and spots. As dull as the main colors. */
export const FLIER_MARKS: Record<FlierLook, Tone[]> = {
  darter: [],
  chaser: [],
  "pale-moth": [],
  "brown-moth": [],
  // The gray tips of the forewings, and their spots.
  "cabbage-white": [{ hue: 220, saturation: 6, lightness: 38 }],
  // The pale spots.
  "speckled-wood": [{ hue: 44, saturation: 24, lightness: 56 }],
  // A muted rust band (no bright red), and pale gray spots at the tips.
  "red-admiral": [
    { hue: 14, saturation: 34, lightness: 36 },
    { hue: 40, saturation: 6, lightness: 58 },
  ],
  // A muted ochre band (not golden) and a buff tail.
  bumblebee: [
    { hue: 38, saturation: 30, lightness: 40 },
    { hue: 34, saturation: 14, lightness: 56 },
  ],
  // Dull red brown eyes, and darker stripes on the thorax.
  "house-fly": [
    { hue: 10, saturation: 28, lightness: 28 },
    { hue: 220, saturation: 6, lightness: 20 },
  ],
  gnat: [],
};

// ---------------------------------------------------------------------------------------------------------------
// Rounds from stop to stop
// ---------------------------------------------------------------------------------------------------------------

/** A dragonfly hovers at each stop, darts to the next stop, and glides there in a curve now and then. */
export const DRAGONFLY_PLAN: StopPlan = {
  stop: "hover",
  seconds: { least: 0.6, most: 2.8 },
  heights: { least: 0.5, most: 1 },
  moves: [
    {
      kind: "dart",
      share: 0.7,
      speed: { least: 520, most: 760 },
      bend: { least: 0, most: 0 },
      swing: { least: 0, most: 0 },
      turns: { least: 0, most: 0 },
      peak: 0,
    },
    {
      kind: "glide",
      share: 0.3,
      speed: { least: 150, most: 220 },
      bend: { least: 0.25, most: 0.55 },
      swing: { least: 0, most: 0 },
      turns: { least: 0, most: 0 },
      peak: 0,
    },
  ],
};

/** A bumblebee lands on a flower for a moment, and bumbles to the next one with a swing from side to side. */
export const BUMBLEBEE_PLAN: StopPlan = {
  stop: "land",
  seconds: { least: 1, most: 3.5 },
  heights: { least: 0, most: 0 },
  moves: [
    {
      kind: "bumble",
      share: 1,
      speed: { least: 110, most: 160 },
      bend: { least: 0.1, most: 0.3 },
      swing: { least: 6, most: 12 },
      turns: { least: 1.5, most: 3 },
      peak: 0.55,
    },
  ],
};

/** A house fly sits on food, darts to the next food, and buzzes in loops now and then. */
export const FOOD_FLY_PLAN: StopPlan = {
  stop: "land",
  seconds: { least: 1.5, most: 5 },
  heights: { least: 0, most: 0 },
  moves: [
    {
      kind: "dart",
      share: 0.6,
      speed: { least: 280, most: 380 },
      bend: { least: 0, most: 0 },
      swing: { least: 0, most: 0 },
      turns: { least: 0, most: 0 },
      peak: 0.45,
    },
    {
      kind: "loop",
      share: 0.4,
      speed: { least: 160, most: 220 },
      bend: { least: 0, most: 0 },
      swing: { least: 14, most: 22 },
      turns: { least: 1, most: 2 },
      peak: 0.5,
    },
  ],
};

/** A house fly sits on a pile of dung, and buzzes in short, tight loops close over it before it lands again. */
export const DUNG_FLY_PLAN: StopPlan = {
  stop: "land",
  seconds: { least: 1.2, most: 5 },
  heights: { least: 0, most: 0 },
  moves: [
    {
      kind: "loop",
      share: 1,
      speed: { least: 120, most: 170 },
      bend: { least: 0, most: 0 },
      swing: { least: 10, most: 18 },
      turns: { least: 1, most: 2.5 },
      peak: 0.3,
    },
  ],
};

/** Where a dragonfly patrols: around `home`, at most `reach` from it, with `stops` places to hover at. */
export type Patrol = { home: Point; reach: Point; stops: number };

/**
 * The places of the patrol of a dragonfly. Two places in a row are at least 70 field units apart: also the last and the
 * first place (if the patrol has room for all places).
 */
export function patrolPlaces(random: () => number, patrol: Patrol): Point[] {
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
  return places;
}

/**
 * The flight of a dragonfly in its patrol. It hovers at a place, turns sharply on the spot, darts to the next place
 * (or glides there in a curve, now and then), hovers again, and so on. After the last place, it goes back to the first.
 */
export function dragonflyFlight(random: () => number, patrol: Patrol): Flight {
  return stopsFlight(random, patrolPlaces(random, patrol), DRAGONFLY_PLAN);
}

/** The dragonflies of a pond: each one patrols its own part of the pond, most of them at the sides of the field. */
export function pondDragonflies(random: () => number, patrols: Patrol[]): Stopper[] {
  return patrols.map((patrol, index) => {
    const flight = dragonflyFlight(random, patrol);
    return {
      kind: "stops",
      look: index % 2 === 0 ? "darter" : "chaser",
      flight,
      offset: random() * flight.seconds,
    };
  });
}

/** Fliers of one look that fly from stop to stop: one flier for each route, each at its own time in its round. */
export function stopFliers(
  random: () => number,
  look: StopperLook,
  plan: StopPlan,
  routes: Point[][],
): Stopper[] {
  return routes.map((route) => {
    const flight = stopsFlight(random, route, plan);
    return { kind: "stops", look, flight, offset: random() * flight.seconds };
  });
}

/**
 * A round of a flier that visits flowers (or food): the flowers within `reach` of `around`, also over the seam of the
 * tile, in the order of their direction from `around`. Thus the round goes around once and does not cross itself. On
 * each flower, the flier lands at a random place, not at its edge (at most 0.4 of its radius from its middle).
 */
export function flowerRoute(
  random: () => number,
  flowers: Spot[],
  around: Point,
  reach: number,
  tile: number,
): Point[] {
  return flowers
    .map((flower) => {
      // The copy of the flower that is nearest to `around`.
      const y = around.y + wrap(flower.center.y - around.y + tile / 2, tile) - tile / 2;
      return { flower, at: { x: flower.center.x, y } };
    })
    .filter(({ at }) => Math.hypot(at.x - around.x, at.y - around.y) <= reach)
    .sort(
      (one, other) =>
        Math.atan2(one.at.y - around.y, one.at.x - around.x) -
        Math.atan2(other.at.y - around.y, other.at.x - around.x),
    )
    .map(({ flower, at }) => {
      const angle = random() * FULL;
      const distance = flower.radius * 0.4 * Math.sqrt(random());
      return { x: at.x + Math.cos(angle) * distance, y: at.y + Math.sin(angle) * distance };
    });
}

/** House flies on a pile of dung: each sits on it, buzzes in tight loops over it, and lands on it again. */
export function dungFlies(random: () => number, dung: Dung, count: number): Stopper[] {
  const routes = Array.from({ length: count }, () =>
    dungSeats(random, dung, Math.floor(between(random, 3, 6))),
  );
  return stopFliers(random, "house-fly", DUNG_FLY_PLAN, routes);
}

// ---------------------------------------------------------------------------------------------------------------
// Moths, butterflies, flies under a lamp and gnats
// ---------------------------------------------------------------------------------------------------------------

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
export function mothAt(moth: Moth, time: number): Motion {
  const at = mothPlace(moth, time);
  const ahead = mothPlace(moth, time + 0.04);
  const beat = moth.phases[5] ?? 0;
  return {
    at,
    height: 0.65 + 0.25 * Math.sin(time * 0.9 + beat * FULL),
    angle: Math.atan2(ahead.y - at.y, ahead.x - at.x),
    flap: 0.45 + 0.55 * Math.abs(Math.sin(time * 26 + beat * FULL)),
  };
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

/** How each kind of butterfly flies. */
const BUTTERFLY_FLIGHTS: Record<
  ButterflyLook,
  Omit<Wander, "loop" | "start" | "phase" | "speed"> & { speed: { least: number; most: number } }
> = {
  // A cabbage white flutters fast and unsteadily, in a clear zig-zag.
  "cabbage-white": {
    speed: { least: 70, most: 95 },
    zig: { size: 14, length: 60 },
    beats: 5,
    glide: { every: 9, seconds: 0.6 },
    height: 0.75,
  },
  // A speckled wood flies low and glides often from one fleck of sun to the next.
  "speckled-wood": {
    speed: { least: 60, most: 80 },
    zig: { size: 10, length: 70 },
    beats: 4.5,
    glide: { every: 6, seconds: 1 },
    height: 0.6,
  },
  // A red admiral flies strong and straight, with long glides.
  "red-admiral": {
    speed: { least: 80, most: 110 },
    zig: { size: 6, length: 120 },
    beats: 3.5,
    glide: { every: 4, seconds: 1.6 },
    height: 0.8,
  },
};

/** Where a butterfly wanders: a loop around `center`, at most `reach` from it. With `pair`, a partner chases it. */
export type ButterflyHome = { center: Point; reach: number; pair: boolean };

/** Butterflies of one look: one at each home, and a partner that chases it at a home with a pair. */
export function butterflies(
  random: () => number,
  look: ButterflyLook,
  homes: ButterflyHome[],
): Butterfly[] {
  const { speed, ...flight } = BUTTERFLY_FLIGHTS[look];
  return homes.flatMap((home) => {
    const loop = wanderLoop(random, home.center, home.reach, 6);
    const wander: Wander = {
      ...flight,
      loop,
      speed: between(random, speed.least, speed.most),
      start: random() * loop.length,
      phase: random(),
    };
    const leader: Butterfly = { kind: "butterfly", look, wander, chase: null };
    if (!home.pair) return [leader];
    const chase = {
      lag: between(random, 0.6, 1),
      radius: between(random, 18, 26),
      turns: (random() < 0.5 ? -1 : 1) * between(random, 0.8, 1.3),
    };
    return [leader, { ...leader, chase }];
  });
}

/** House flies that circle under a lamp, each on its own circuit of 5 to 7 corners around the lamp. */
export function lampFlies(random: () => number, lamp: Point, count: number): Circler[] {
  return Array.from({ length: count }, () => {
    const corners = Math.floor(between(random, 5, 8));
    const start = random() * FULL;
    const direction = random() < 0.5 ? -1 : 1;
    return {
      kind: "circler",
      look: "house-fly",
      circuit: {
        corners: Array.from({ length: corners }, (_, index) => {
          const angle =
            start + direction * ((index + between(random, -0.25, 0.25)) / corners) * FULL;
          const distance = between(random, 50, 130);
          return {
            x: lamp.x + Math.cos(angle) * distance,
            y: lamp.y + Math.sin(angle) * distance,
          };
        }),
        speed: between(random, 70, 110),
        start: random() * 500,
        height: between(random, 0.6, 0.9),
      },
    };
  });
}

/** A dancing column of gnats around a place: a loose cloud of `count` gnats. */
export function gnatColumn(random: () => number, center: Point, count: number): Gnat[] {
  return Array.from({ length: count }, () => ({
    kind: "gnat",
    look: "gnat",
    dance: {
      center: { x: center.x + between(random, -8, 8), y: center.y + between(random, -8, 8) },
      reach: { x: between(random, 12, 22), y: between(random, 10, 18) },
      phases: Array.from({ length: 5 }, () => random()),
    },
  }));
}

// ---------------------------------------------------------------------------------------------------------------
// All fliers: their shadows and their places in the field
// ---------------------------------------------------------------------------------------------------------------

/** A flier at a time, in seconds, with no shadow yet. */
function motionOf(flier: Flier, time: number): Motion {
  switch (flier.kind) {
    case "stops":
      return flightAt(flier.flight, time + flier.offset);
    case "moth":
      return mothAt(flier, time);
    case "butterfly":
      return flier.chase === null
        ? wanderAt(flier.wander, time)
        : chaseAt(flier.wander, flier.chase, time);
    case "circler":
      return circuitAt(flier.circuit, time);
    case "gnat":
      return danceAt(flier.dance, time);
  }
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
  const motion = motionOf(flier, time);
  return { ...motion, look: flier.look, shadow: shadowOf(motion.at, motion.height, light) };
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
