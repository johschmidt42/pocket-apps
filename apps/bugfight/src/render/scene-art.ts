import type { Color } from "three";
import type { SceneLights } from "./lights.ts";
import type { Painting } from "./paint-canvas.ts";
import type { Fliers } from "./fliers.ts";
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
  /**
   * Optional. The place on the floor that is in the middle of the field in the fight with a boss (y in the tile of the
   * ground): the cake, the grill. Without it, the fight is wherever the flight ends.
   */
  arena?: number;
};

/**
 * How the sparks of a fire look: their number, their color, and how strong the brightest one shows (0 to 1). They are
 * small and deep orange: the pollen is larger and golden, and the enemy shots are pink.
 */
export type Sparks = { count: number; color: string; strength: number };

/** The speed of tall plants in field units per second: faster than each ground. */
export const PLANTS_SPEED = 50;

/** How strong the dots of dust show by day, from 0 to 1. */
export const DAY_DUST = 0.2;
