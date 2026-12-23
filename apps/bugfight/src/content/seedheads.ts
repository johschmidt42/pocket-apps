import { isOneOf } from "@pocket-apps/core/one-of";
import {
  FOREST_FORMS,
  SUNFLOWER_FORMS,
  type ForestForm,
  type SceneForm,
  type SceneName,
  type SunflowerForm,
} from "./scenes.ts";

/**
 * The ripe heads of the sunflower field (chapter 7): a tool of the player, as the lamps are in the cellar and the Venus
 * flytraps in the greenhouse. A heavy ripe head leans over an edge into the field on its bent stalk. A stone that hits it
 * shakes it: it nods, and it throws a fan of striped seeds into the field, a little toward the nearest crowd. The seeds hit
 * the enemies as strong stones do (a kill counts as a kill of the player), and a boss takes little from them. They never
 * hurt Seven. Then the head is empty, and new seeds get ripe in it. See `sim/seedheads.ts`. All lengths are in field units,
 * all times in seconds.
 */
export const SEEDHEAD = {
  /** A stone at this distance from the middle of a ripe head shakes it. A stone flies over an empty head. */
  hitRadius: 62,
  /** The middle of a head is this far inside of the side edge. Its stalk comes from outside of the edge. */
  inset: 112,
  /** The head nods for this time before its seeds fly. */
  nodSeconds: 0.1,
  /** The empty head of a sunflower has ripe seeds again after this time. A dandelion stays bare (the user, 2026-12-23). */
  ripenSeconds: 8,
  /** The fan: the number of its seeds, and the whole angle between its two outer seeds (radians). */
  seeds: 11,
  spread: 1.25,
  /** The fan points away from the edge. It turns toward the nearest crowd by this angle at most (radians). */
  lean: 0.5,
  /** An enemy counts for this aim when it is this near to the head. */
  aimReach: 900,
  /** The seeds start at this distance from the middle of the head. They fly for `life` at a speed that falls a little. */
  from: 52,
  speed: 1150,
  speedRange: 0.16,
  drag: 0.7,
  life: 1,
  /** A seed is this large, and it flies through this many enemies. */
  radius: 13,
  pierce: 1,
  /** The damage of a seed, as a part of a stone of the plain barrel at the fire power of Seven. */
  damage: 1.8,
  /** A boss, and a part of one, takes only this part of it: the plate of a boss is no crowd of small bugs. */
  bossPart: 0.3,
  /** A burst of a special weapon of the size 1 shakes a ripe head at this distance, on top of its radius. */
  burstReach: 100,
  /**
   * The heads come with the plants of the field: the speed of the layer of the plants (50) times the scale of the scene
   * (1.05). The next head is `gap` behind the last one: 3 or 4 of them are in the field at a time.
   */
  groundSpeed: 52.5,
  gap: 310,
  /**
   * The lanes of the heads, one after the other: the side (-1 left, 1 right), how much farther (more than 0) or less far it
   * reaches into the field, and the slant of its stalk (radians, up is positive).
   */
  lanes: [
    { side: 1, reach: 0, slant: 0.35 },
    { side: -1, reach: 14, slant: 0.2 },
    { side: 1, reach: 22, slant: -0.15 },
    { side: -1, reach: -10, slant: 0.45 },
    { side: -1, reach: 18, slant: -0.1 },
    { side: 1, reach: -8, slant: 0.3 },
    { side: -1, reach: 4, slant: 0.3 },
    { side: 1, reach: 12, slant: 0.1 },
  ],
} as const;

/**
 * What the heads are: the ripe sunflowers of chapter 7, or the clocks of giant dandelions at two places of the forest in
 * chapter 2 (the user, 2026-12-23: a sunflower means autumn there). Both work in the same way.
 */
export type SeedheadLook = "sunflower" | "dandelion";

/** The ripe heads of a place. An empty plan (`NO_SEEDHEADS`) has none. */
export type SeedheadPlan = {
  /** The number of the first lane: each form has its own order. Null: no heads at all. */
  first: number | null;
  /** Optional. The next head comes this far behind the last one (else `SEEDHEAD.gap`). */
  gap?: number;
  /** Optional. What the heads are (else sunflowers). */
  look?: SeedheadLook;
};

/** For a wave that wants no ripe heads, although its form has some. */
export const NO_SEEDHEADS: SeedheadPlan = { first: null };

/**
 * The ripe heads of each form of the sunflower field with waves. The arena of the Green Knight (`sunset`) has none. In
 * `gale`, Seven flies from the left to the right on a turned field: a head at a side edge would stand in his way.
 */
export const SUNFLOWER_SEEDHEADS: Record<
  Exclude<SunflowerForm, "sunset" | "gale">,
  SeedheadPlan
> = {
  edge: { first: 0 },
  rows: { first: 1, gap: 280 },
  blossoms: { first: 2 },
  wildflowers: { first: 3, gap: 330 },
  stubble: { first: 4, gap: 340 },
  scarecrow: { first: 5, gap: 280 },
};

/**
 * The clocks of the giant dandelions in the forest: on the sunny edge and at the road of the leafcutter ants. There are half as
 * many of them as of the sunflowers (the user, 2026-12-23).
 */
export const FOREST_SEEDHEADS: Partial<Record<ForestForm, SeedheadPlan>> = {
  edge: { first: 0, gap: 620, look: "dandelion" },
  leafroad: { first: 3, gap: 620, look: "dandelion" },
};

/**
 * The ripe heads of a form of a scene, or undefined: other places, `gale` and `sunset` have none. The scene counts too: the
 * forest and the sunflower field both have a form "edge".
 */
export function seedheadsOf(
  scene: SceneName,
  form: SceneForm | null | undefined,
): SeedheadPlan | undefined {
  if (form == null) return undefined;
  if (scene === "forest" && isOneOf(FOREST_FORMS, form)) return FOREST_SEEDHEADS[form];
  if (scene !== "sunflowers" || !isOneOf(SUNFLOWER_FORMS, form)) return undefined;
  return form === "sunset" || form === "gale" ? undefined : SUNFLOWER_SEEDHEADS[form];
}

/**
 * A wave in this form of a scene: the sunflower field and two places of the forest give it its ripe heads, unless the wave brings its own plan. `plain`
 * is false for a boss fight (its arena is free for the boss) and for a hazard level (it has its own toy, and its ground
 * often stands still). Such a level can still ask for heads: its wave brings `seedheads`.
 */
export function withSeedheads<T extends { seedheads?: SeedheadPlan }>(
  wave: T,
  scene: SceneName,
  form: SceneForm | null | undefined,
  plain: boolean,
): T {
  const seedheads = seedheadsOf(scene, form);
  if (wave.seedheads !== undefined || !plain || seedheads === undefined) return wave;
  return { ...wave, seedheads };
}
