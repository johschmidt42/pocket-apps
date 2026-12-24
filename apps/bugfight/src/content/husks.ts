import { isOneOf } from "@pocket-apps/core/one-of";
import { AUTUMN_FORMS, type AutumnForm, type SceneForm, type SceneName } from "./scenes.ts";

/**
 * The chestnut husks of the autumn garden (chapter 9): a tool of the player, as the ripe sunflower heads are in chapter 7.
 * A green, spiny husk hangs into the field on a twig from a side edge. Stones crack it in clear steps. Then it opens, and a
 * shiny chestnut shoots out. It bounces from enemy to enemy and off the edges, as in a pinball machine, and it hurts only
 * the enemies. A stone that hits the chestnut gives it a new push. After some bounces, it is tired and rolls out at the
 * bottom. The first chestnut of a level is a little chestnut man with arms and legs of matches. See `sim/husks.ts`. All
 * lengths are in field units, all times in seconds.
 */
export const HUSK = {
  /** A stone at this distance from the middle of a closed husk hits it. A stone flies over an open husk. */
  hitRadius: 50,
  /** The middle of a husk is this far inside of the side edge. */
  inset: 105,
  /** The husk cracks at each of these numbers of stones. At the last one, it opens. */
  cracks: [4, 8, 12],
  /** It swells for this time, then the chestnut flies out. */
  openSeconds: 0.22,
  /** A burst of a special weapon of the size 1 opens a husk at this distance, on top of its radius. */
  burstReach: 100,
  /** The twigs hang over the ground of the autumn garden: they come a little faster than it (28). */
  groundSpeed: 42,
  /** The next husk is this far behind the last one. */
  gap: 300,
  /**
   * The lanes of the husks, one after the other: the side (-1 left, 1 right), how much farther (more than 0) or less far it
   * reaches into the field, the slant of its twig (radians, up is positive), and the number of the chestnuts in it.
   */
  lanes: [
    { side: 1, reach: 6, slant: 0.3, nuts: 1 },
    { side: -1, reach: 20, slant: 0.15, nuts: 1 },
    { side: 1, reach: -8, slant: -0.2, nuts: 2 },
    { side: -1, reach: 0, slant: 0.4, nuts: 1 },
    { side: -1, reach: 26, slant: -0.15, nuts: 1 },
    { side: 1, reach: 16, slant: 0.2, nuts: 1 },
    { side: -1, reach: -6, slant: 0.25, nuts: 2 },
    { side: 1, reach: 10, slant: 0, nuts: 1 },
  ],
} as const;

/** The chestnut in the field. */
export const CHESTNUT = {
  radius: 25,
  /** The husk throws it at this speed. After a hit on an enemy, it has at least the speed `again`. */
  speed: 940,
  again: 900,
  most: 1350,
  /** It falls a little to the bottom, and it slows down a little. */
  gravity: 330,
  drag: 0.16,
  /** As in a pinball machine, the bottom edge is closed for this time after the throw: the chestnut bounces there too. */
  saveSeconds: 3.4,
  /** Two chestnuts of one husk fly this far apart (radians). */
  apart: 0.5,
  /**
   * It bounces this many times, off enemies and off the edges. Then it is tired: it hurts nobody, and it rolls out at the
   * bottom. A stone gives it `more` bounces, and wakes a tired one.
   */
  bounces: 15,
  more: 2,
  /** The push of a stone: up, and away from the stone. The chestnut keeps this part of its own speed. */
  push: 620,
  keep: 0.45,
  /** The damage of a hit, as a part of a stone of the plain barrel at the fire power of Seven. */
  damage: 10,
  /** A boss, and a part of one, takes only this part of it. */
  bossPart: 0.22,
  /** It hits the same enemy again only after this time. */
  againSeconds: 0.4,
  /** After a hit, it flies on to an enemy that is at most this far away, with a small error of its aim (radians). */
  aimReach: 640,
  aimError: 0.16,
} as const;

/** The chestnut husks of a place. An empty plan (`NO_HUSKS`) has none. */
export type HuskPlan = {
  /** The number of the first lane: each form has its own order. Null: no husks at all. */
  first: number | null;
  /** Optional. The next husk comes this far behind the last one (else `HUSK.gap`). */
  gap?: number;
};

/** For a wave that wants no husks, although its form has some. */
export const NO_HUSKS: HuskPlan = { first: null };

/** The forms of the autumn garden with waves. The arenas and the hazard levels have no husks: they have their own toys. */
type HuskForm = Exclude<AutumnForm, "chestnuts" | "woodpile" | "meadow" | "leafpile">;

/** The husks of each form of the autumn garden with waves. */
export const AUTUMN_HUSKS: Record<HuskForm, HuskPlan> = {
  orchard: { first: 0 },
  oak: { first: 1, gap: 330 },
  ivy: { first: 3 },
  pumpkins: { first: 5, gap: 320 },
  fog: { first: 6, gap: 280 },
  frost: { first: 2, gap: 330 },
  feast: { first: 4, gap: 270 },
};

/** The husks of a form of a scene, or undefined: the other places have none. */
export function husksOf(
  scene: SceneName,
  form: SceneForm | null | undefined,
): HuskPlan | undefined {
  if (scene !== "autumn" || form == null || !isOneOf(AUTUMN_FORMS, form)) return undefined;
  switch (form) {
    case "chestnuts":
    case "woodpile":
    case "meadow":
    case "leafpile":
      return undefined;
    case "orchard":
    case "oak":
    case "ivy":
    case "pumpkins":
    case "fog":
    case "frost":
    case "feast":
      return AUTUMN_HUSKS[form];
  }
}

/**
 * A wave in this form of a scene: the autumn garden gives it its husks, unless the wave brings its own plan. `plain` is false
 * for a boss fight and for a hazard level. Such a level can still ask for husks: its wave brings `husks`.
 */
export function withHusks<T extends { husks?: HuskPlan }>(
  wave: T,
  scene: SceneName,
  form: SceneForm | null | undefined,
  plain: boolean,
): T {
  const husks = husksOf(scene, form);
  if (wave.husks !== undefined || !plain || husks === undefined) return wave;
  return { ...wave, husks };
}
