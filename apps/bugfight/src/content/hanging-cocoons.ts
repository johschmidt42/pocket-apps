import { isOneOf } from "@pocket-apps/core/one-of";
import { CAVE_FORMS, type CaveForm, type SceneForm, type SceneName } from "./scenes.ts";

/**
 * The cocoons that hang in the cave (chapter 8): the tool of the player, as the ripe heads are in the sunflower field. The
 * great spider keeps her prey in them, at the side edges. Each cocoon moves in its own way and shows what is in it. Some
 * stones open it. A warm light is a caught firefly: it thanks Seven with a small loop, flies into the densest crowd and
 * bursts in sparks that hurt only the enemies. Dark legs that kick are spiderlings: they come out and crawl at Seven (the
 * user's idea). A fat shape that turns slowly is the larva of a ladybug: it leaves some pollen. Thus the player looks
 * first, then he shoots. See `sim/hanging-cocoons.ts`. (`sim/cocoons.ts` has the cocoons of the silk bomb.) All lengths are
 * in field units, all times in seconds.
 */
export const HANGING_COCOON = {
  /** A stone at this distance from the middle of a closed cocoon hits it. A stone flies over an open one. */
  hitRadius: 46,
  /** This much damage opens it: some stones. */
  hitPoints: 95,
  /** The middle of a cocoon is this far inside of the side edge. */
  inset: 96,
  /** The silk tears for this time. Then its guest comes out. */
  tearSeconds: 0.22,
  /** A burst of a special weapon of the size 1 opens a cocoon at this distance, on top of its radius. */
  burstReach: 90,
  /** The cocoons hang over the floor: they come a little faster than the ground of the cave. */
  groundSpeed: 34,
  /** The next cocoon is this far behind the last one: 4 or 5 of them are in the field at a time. */
  gap: 280,
  /** The lanes, one after the other: the side (-1 left, 1 right), and how much farther it hangs into the field. */
  lanes: [
    { side: -1, reach: 0 },
    { side: 1, reach: 26 },
    { side: 1, reach: -12 },
    { side: -1, reach: 30 },
    { side: 1, reach: 8 },
    { side: -1, reach: -10 },
    { side: -1, reach: 18 },
    { side: 1, reach: 20 },
  ],
} as const;

/** A freed firefly. */
export const FREED_FIREFLY = {
  /** Its thanks: a small loop with this radius. */
  thanksSeconds: 0.75,
  loop: 52,
  /** It flies into the densest crowd: `speed`, and how fast it turns (1/s). */
  speed: 640,
  steer: 7,
  /** It bursts at this distance from its goal, or after this time at the latest. */
  near: 36,
  mostSeconds: 2.4,
  /** With no enemy in the field, it circles around Seven for this time. Then it flies home. */
  waitSeconds: 9,
  orbit: 88,
  /** Its burst: all enemies in this distance (on top of their radius). */
  reach: 205,
  /** The damage of the burst, as a part of a stone of the plain barrel at the fire power of Seven. */
  damage: 7,
  /** A boss, and a part of one, takes only this part of it. */
  bossPart: 0.3,
};

/** The spiderlings out of a cocoon (the kind `spiderling`): fewer than out of an egg sac, and they do not stay. */
export const COCOON_BROOD = {
  count: 6,
  /** They hunt Seven for this time. Then they flee, and so they do when all other enemies are dead. */
  huntSeconds: 8,
  fleeSpeed: 330,
};

/** The larva of a ladybug: the grains of pollen that it leaves, and the time in which it crawls home. */
export const COCOON_LARVA = { grains: 6, crawlSeconds: 2.2, crawlSpeed: 130 };

/** What is in a cocoon. */
export type CocoonGuest = "firefly" | "spiderlings" | "larva";

/** The cocoons of a place. An empty plan (`NO_COCOONS`) has none. */
export type CocoonPlan = {
  /** The number of the first lane: each form has its own order. Null: no cocoons at all. */
  first: number | null;
  /** What is in the cocoons, one after the other, again and again. */
  guests: readonly CocoonGuest[];
  /** Optional. The next cocoon comes this far behind the last one (else `HANGING_COCOON.gap`). */
  gap?: number;
};

/** For a wave that wants no cocoons, although its form has some. */
export const NO_COCOONS: CocoonPlan = { first: null, guests: [] };

/**
 * The cocoons of each form of the cave with waves. The arenas of the bosses and the places of the hazard levels have none
 * (a hazard level in a form of this list has none too: see `withCocoons()`). At the mouth of the cave, most of them hold
 * a firefly: the player learns the good ones first. Deep in the larder, he must look well.
 */
export const CAVE_COCOONS: Record<
  Exclude<CaveForm, "glowthreads" | "roost" | "lair">,
  CocoonPlan
> = {
  mouth: { first: 0, gap: 320, guests: ["firefly", "firefly", "spiderlings", "firefly", "larva"] },
  dripstones: { first: 1, guests: ["firefly", "spiderlings", "firefly", "larva", "spiderlings"] },
  crystals: {
    first: 2,
    gap: 320,
    guests: ["spiderlings", "firefly", "firefly", "spiderlings", "larva"],
  },
  silk: {
    first: 3,
    gap: 240,
    guests: ["firefly", "spiderlings", "spiderlings", "firefly", "larva", "firefly", "spiderlings"],
  },
  burrows: {
    first: 4,
    gap: 320,
    guests: ["spiderlings", "firefly", "larva", "spiderlings", "firefly"],
  },
  lake: { first: 5, guests: ["firefly", "spiderlings", "firefly", "spiderlings", "larva"] },
  larder: {
    first: 6,
    gap: 215,
    guests: [
      "spiderlings",
      "firefly",
      "spiderlings",
      "larva",
      "firefly",
      "spiderlings",
      "firefly",
      "spiderlings",
    ],
  },
};

/** The cocoons of a form of a scene, or undefined: other places, the arenas and the places of the hazards have none. */
export function cocoonsOf(
  scene: SceneName,
  form: SceneForm | null | undefined,
): CocoonPlan | undefined {
  if (scene !== "cave" || form == null || !isOneOf(CAVE_FORMS, form)) return undefined;
  if (form === "glowthreads" || form === "roost" || form === "lair") return undefined;
  return CAVE_COCOONS[form];
}

/**
 * A wave in this form of a scene: the cave gives it its cocoons, unless the wave brings its own plan. `plain` is false for a
 * boss fight and for a hazard level (it has its own toy). Such a level can still ask for cocoons: its wave brings `cocoons`.
 */
export function withCocoons<T extends { cocoons?: CocoonPlan }>(
  wave: T,
  scene: SceneName,
  form: SceneForm | null | undefined,
  plain: boolean,
): T {
  const cocoons = cocoonsOf(scene, form);
  if (wave.cocoons !== undefined || !plain || cocoons === undefined) return wave;
  return { ...wave, cocoons };
}
