import { isOneOf } from "@pocket-apps/core/one-of";
import { z } from "zod";
import { SEED_BARRELS, SEED_CORES, SEED_DRUMS } from "./weapons.ts";

/**
 * The forks of the "Kernspucker" (CAMPAIGN.md "Upgrades with a choice"). At a fork, the player takes one of two ways
 * for one part of the weapon. The user's decisions of 2026-12-12:
 * - The weapon has 3 parts with a way: the core of the stones, the barrel and the drum. Each part has one way at a
 *   time: at most 3 ways together. A part can have two forks (the stones, in chapter 1 and chapter 4): a way of the later
 *   fork replaces the one of the first fork, but he keeps that one in his gear.
 * - The first choice at a fork is free. In each later workshop, the player can buy the other way of the fork too, for
 *   many pollen (`WAY_PRICE`). He keeps both then, and changes between them on the map for free (2026-12-13).
 * - Each way has 3 steps (2026-12-13, `WAY_STEP_PRICES`): a chapter sells one more step than the chapter before.
 */

/** The ways of the parts of the "Kernspucker" that the data file keeps: "plain", "single" and "plain" before a fork. */
export const forksSchema = z.object({
  core: z.enum(SEED_CORES),
  barrel: z.enum(SEED_BARRELS),
  drum: z.enum(SEED_DRUMS),
});
export type Forks = z.infer<typeof forksSchema>;

/** No fork yet: the start of the campaign. */
export const NO_FORKS: Forks = { core: "plain", barrel: "single", drum: "plain" };

/**
 * The fork of the stones, the first fork (chapter 1): a piercing stone (through one enemy: columns, chains) or a
 * splitting stone (two splinters: blocks, swarms).
 */
export const STONE_FORK = { id: "stones", part: "core", ways: ["pierce", "split"] } as const;

/**
 * The fork of the barrel, the second fork (chapter 2): a double barrel (two stones side by side: swarms) or a long
 * barrel (one faster, stronger stone: tough enemies and bosses).
 */
export const BARREL_FORK = { id: "barrel", part: "barrel", ways: ["double", "long"] } as const;

/**
 * The fork of the drum, the third fork (chapter 3): a drum that gets stones back from a kill (swarms: it seldom gets
 * empty), or a drum whose last stones are blast stones (tough enemies and bosses: it wants to get empty).
 */
export const DRUM_FORK = { id: "drum", part: "drum", ways: ["refill", "finale"] } as const;

/**
 * The second fork of the stones, the fourth fork (chapter 4): a chili stone (it sets the enemy on fire: tough and armored
 * ones) or a resin stone (it sticks: divers, rammers and crowds).
 */
export const COATING_FORK = { id: "coating", part: "core", ways: ["chili", "resin"] } as const;
export type Fork = typeof STONE_FORK | typeof BARREL_FORK | typeof DRUM_FORK | typeof COATING_FORK;
/** The name of a fork. Two forks can have the same part. */
export type ForkId = Fork["id"];

/** All ways of the forks. */
export const FORK_WAYS = [
  ...STONE_FORK.ways,
  ...BARREL_FORK.ways,
  ...DRUM_FORK.ways,
  ...COATING_FORK.ways,
] as const;
export type ForkWay = (typeof FORK_WAYS)[number];

/**
 * The ways that the player owns, with the step of each one: 1 at the fork, up to `WAY_STEPS`. A way that is not here is
 * not his.
 */
export const waysSchema = z.partialRecord(z.enum(FORK_WAYS), z.number().int().min(1));
export type Ways = z.infer<typeof waysSchema>;

/** The most steps of a way. */
export const WAY_STEPS = 3;

/** The pollen for the steps 2 and 3 of a way. The first one comes with the way. */
export const WAY_STEP_PRICES = [200, 300];

/**
 * The most steps of the ways of each fork that a workshop sells. 0: the ways of this fork are not on its bench. Either the
 * fork comes later, or it is over (the piercing and the splitting stones in chapter 4).
 */
export type WaySteps = Record<ForkId, number>;

/** The forks of the campaign, in their order. */
export const FORKS: readonly Fork[] = [STONE_FORK, BARREL_FORK, DRUM_FORK, COATING_FORK];

/**
 * The pollen for the second way of a fork: very much, more than the pollen of all levels of chapter 1 before the second
 * workshop (the user, 2026-12-12: "muss aber teuer sein", then "viel teurer … z.B. 250 Pollen").
 */
export const WAY_PRICE = 250;

/**
 * The way of this fork that Seven uses, or null: he did not pass the fork, or he uses a way of the other fork of the same
 * part. `passed()` tells the two apart.
 */
export function wayAt(forks: Forks, fork: Fork): ForkWay | null {
  const ways: readonly ForkWay[] = fork.ways;
  return ways.find((way) => forks[fork.part] === way) ?? null;
}

/** True if the player chose at this fork: he owns one of its ways, and never loses it. */
export function passed(ways: Ways, fork: Fork): boolean {
  const own: readonly ForkWay[] = fork.ways;
  return own.some((way) => (ways[way] ?? 0) > 0);
}

/** The way that Seven uses for this part, of whichever fork, or null before its first fork. */
export function wayOfPart(forks: Forks, part: Fork["part"]): ForkWay | null {
  return FORK_WAYS.find((way) => forks[part] === way) ?? null;
}

/** The fork of each way. */
const FORK_OF: Record<ForkWay, Fork> = {
  pierce: STONE_FORK,
  split: STONE_FORK,
  double: BARREL_FORK,
  long: BARREL_FORK,
  refill: DRUM_FORK,
  finale: DRUM_FORK,
  chili: COATING_FORK,
  resin: COATING_FORK,
};

/** True for a way of this part of the weapon, of whichever fork. */
export function isWayOfPart(item: string, part: Fork["part"]): item is ForkWay {
  return isOneOf(FORK_WAYS, item) && FORK_OF[item].part === part;
}

/** The fork of a way. */
export function forkOf(way: ForkWay): Fork {
  return FORK_OF[way];
}

/** Seven uses this way now: it replaces the way of its part. */
export function withWay(forks: Forks, way: ForkWay): Forks {
  return { ...forks, [forkOf(way).part]: way };
}

/** The step of the way that Seven uses for this part, from 1. Also 1 before its first fork. */
export function stepOf(forks: Forks, ways: Ways, part: Fork["part"]): number {
  const way = wayOfPart(forks, part);
  return way === null ? 1 : (ways[way] ?? 1);
}
