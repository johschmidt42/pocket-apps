import type { Color } from "three";
import type { SceneLights } from "./lights.ts";
import type { Painting } from "./paint-canvas.ts";
import type { Fliers } from "./fliers.ts";
import type { Pattern } from "./water-patterns.ts";
import type { Workers } from "./workers.ts";

/** Paints one layer of a scene. The same random numbers give the same picture. */
export type PaintLayer = (random: () => number) => Painting;

/**
 * All that makes one scene: its four painted layers from far to near, the small animals that walk on its ground and
 * fly over it, the dark color of its haze, the lights of its figures and how strong its dots of dust show.
 * Each painter of a scene (for example `garden-painter.ts`) exports one. `scenes.ts` collects them.
 * Every field is required: a new scene must give each of them.
 */
export type SceneArt = {
  /**
   * The far layer: the ground. It hides all that is behind it.
   * `speed` is in field units per second: a ground that is farther below the plants moves slower.
   */
  ground: { paint: PaintLayer; speed: number };
  /**
   * The plants in front of the ground. Tall plants are nearer to the camera than the ground and move faster
   * (`PLANTS_SPEED`). Things that lie or stand on the ground (the crates in the cellar) move at the speed of the ground.
   */
  plants: { paint: PaintLayer; speed: number };
  /**
   * The small worker ants that walk in lines on the ground and move with it (see `workers.ts`), or `null` for a scene
   * without them. The ant nest and the picnic have them.
   */
  workers: (() => Workers) | null;
  /**
   * The small insects that fly low over the ground, with their shadows on it (see `fliers.ts`), or `null` for a scene
   * without them. The pond has dragonflies, the night has moths around the lantern.
   */
  fliers: (() => Fliers) | null;
  /** The dark shapes at the edges, nearer to the camera than the plants. */
  near: PaintLayer;
  /** The large blurred shapes that pass in front of the haze. */
  blur: PaintLayer;
  /** The dark color of the still haze and of the frame over the scene. */
  haze: Color;
  /** The lights of the figures: the sun, or the moon and a lantern. */
  lights: SceneLights;
  /** How strong the dots of dust show, from 0 to 1. */
  dust: number;
  /**
   * Optional. The sparks of a fire that fly up on the hot air, behind all figures. Only the grill of the picnic has
   * them.
   */
  sparks?: Sparks;
  /** Optional. How the water of a scene moves: the forms of the pond have it. */
  water?: SceneWater;
  /**
   * Optional. The place on the floor that is in the middle of the field in the fight with a boss (y in the tile of the
   * ground): the cake, the grill. Without it, the fight is wherever the flight ends.
   */
  arena?: number;
};

/**
 * How the sparks of a fire look: their number, their color, and how strong the brightest one shows (0 to 1). They are
 * small and deep orange: the pollen is larger and golden, and the enemy shots are pink. With `flight` "wander", they are
 * fireflies far off: they do not rise, they wander a little, and they light up and go out slowly.
 */
export type Sparks = { count: number; color: string; strength: number; flight?: "wander" };

/**
 * How a layer sways, as a picture under moving water or as reeds in the wind: how far it moves to the sides and up and
 * down (field units), the length of a wave, and the seconds of one wave.
 */
export type Sway = { x: number; y: number; length: number; seconds: number };

/** The way of a film in field units per second: x to the right, y up (a stream goes down: a negative y). */
export type Drift = { x: number; y: number };

/**
 * A thin film of light, mist, foam or clouds that moves over a layer. It shows its pattern two times, each at its own
 * size and with its own way, and joins the two: "least" takes the weaker one at each place (a net of light that dances),
 * "both" multiplies them (clouds that change their shape), "one" shows only the first one.
 */
export type Film = {
  pattern: (random: () => number) => Pattern;
  join: "least" | "both" | "one";
  /** How large the pattern is, in field units (the second one is 1.37 times as large). */
  size: { x: number; y: number };
  drifts: [Drift, Drift];
  /** How much the film goes with the ground: 1 lies on it, 0 stands in the picture. */
  flow: number;
  color: string;
  /** How strong it shows at most (0 to 1). */
  strength: number;
  /** The part of the pattern that shows: from nothing at the first value to all at the second one. */
  from: number;
  to: number;
  /** "light" adds its color to the picture, "cover" lies over it. */
  mode: "light" | "cover";
  /** The layer that it lies on. */
  over: "ground" | "plants" | "near";
};

/**
 * Small marks on the water, which come and go at their own places: the rings of the rain, or the bubbles of the gas of a
 * swamp. They are small and faint: the large rings of `water-view.ts` are the warning of the enemies.
 */
export type Marks = {
  kind: "rain" | "bubbles";
  count: number;
  /** The seconds of one life, and the size at its end, in field units. */
  seconds: number;
  size: number;
  color: string;
  strength: number;
};

/** Fish under the water that glide through the picture, dark or pale, each school on its own way. */
export type Fish = {
  /** Paints one fish from above in a picture from -0.5 to 0.5 (its head at the right). */
  paint: (context: CanvasRenderingContext2D) => void;
  /** The length of a fish in field units, and the part of its length that its picture is high. */
  length: number;
  slim: number;
  /** How many schools, and how many fish in each. */
  schools: number;
  each: number;
  /** Field units per second. */
  speed: number;
  opacity: number;
  /** Optional. It is no fish but the shade of something with wings: they beat, and it falls on the things too. */
  wings?: true;
};

/** Leaves and sticks that the water carries along: pictures in a row, each in a square from -0.5 to 0.5. */
export type Drifters = {
  paints: ((context: CanvasRenderingContext2D, random: () => number) => void)[];
  count: number;
  /** The smallest and the largest size in field units. */
  sizes: [number, number];
  /** Their way in field units per second, on top of the way of the surface: down the picture, and to the sides. */
  down: number;
  side: number;
  /** How far they swing to the sides, in field units, and how fast they turn at most, in turns per second. */
  swing: number;
  turns: number;
};

/** How the water of a scene moves. Each part is optional. */
export type SceneWater = {
  /** The sway of the layers: the ground under the water, the things on the water, the plants near the camera. */
  ground?: Sway;
  plants?: Sway;
  near?: Sway;
  films?: Film[];
  marks?: Marks;
  fish?: Fish;
  drifters?: Drifters;
};

/** The scene is a little larger than the field: thus the screen shake does not show its edge. */
export const SCENE_SCALE = 1.05;

/** The speed of tall plants in field units per second: faster than each ground. */
export const PLANTS_SPEED = 50;

/** How strong the dots of dust show by day, from 0 to 1. */
export const DAY_DUST = 0.2;
