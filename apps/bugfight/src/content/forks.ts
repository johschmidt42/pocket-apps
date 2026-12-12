import { z } from "zod";
import { SEED_BARRELS, SEED_CORES, SEED_DRUMS } from "./weapons.ts";

/**
 * The forks of the "Kernspucker" (CAMPAIGN.md "Upgrades with a choice"). At a fork, the player takes one of two ways
 * for one part of the weapon. The user's decisions of 2026-12-12:
 * - The weapon has 3 parts with a way: the core of the stones, the barrel and the drum. Each part has one way at a
 *   time: at most 3 ways together. A later fork of a part replaces the way of that part.
 * - The first choice at a fork is free. The way stays, but in each later workshop the player can swap it for the
 *   other way of its fork, for many pollen (`SWAP_PRICE`).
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
export const STONE_FORK = { part: "core", ways: ["pierce", "split"] } as const;

/**
 * The fork of the barrel, the second fork (chapter 2): a double barrel (two stones side by side: swarms) or a long
 * barrel (one faster, stronger stone: tough enemies and bosses).
 */
export const BARREL_FORK = { part: "barrel", ways: ["double", "long"] } as const;
export type Fork = typeof STONE_FORK | typeof BARREL_FORK;
export type ForkWay = Fork["ways"][number];

/** The forks of the campaign, in their order. */
export const FORKS: readonly Fork[] = [STONE_FORK, BARREL_FORK];

/**
 * The pollen for a swap of a way: very much, more than the pollen of all levels of chapter 1 before the second workshop
 * (the user, 2026-12-12: "muss aber teuer sein", then "viel teurer … z.B. 250 Pollen").
 */
export const SWAP_PRICE = 250;

/** The way that the player took at a fork, or null before the fork. */
export function wayAt(forks: Forks, fork: Fork): ForkWay | null {
  const ways: readonly ForkWay[] = fork.ways;
  return ways.find((way) => forks[fork.part] === way) ?? null;
}

/**
 * The ways that the player can swap to now: for each fork that the player passed, the other way of the fork. Each
 * way comes with its fork.
 */
export function swapsOf(forks: Forks): ForkWay[] {
  return FORKS.flatMap((fork) => {
    const taken = wayAt(forks, fork);
    const ways: readonly ForkWay[] = fork.ways;
    return taken === null ? [] : ways.filter((way) => way !== taken);
  });
}

/** All ways of the forks. */
export const FORK_WAYS: readonly ForkWay[] = FORKS.flatMap((fork) => fork.ways);

/** The fork of each way. */
const FORK_OF: Record<ForkWay, Fork> = {
  pierce: STONE_FORK,
  split: STONE_FORK,
  double: BARREL_FORK,
  long: BARREL_FORK,
};

/** The fork of a way. */
export function forkOf(way: ForkWay): Fork {
  return FORK_OF[way];
}

/** True if a way belongs to this fork. False without a fork. */
export function isWayOf(way: ForkWay, fork: Fork | null): boolean {
  return forkOf(way) === fork;
}

/** The ways with one way taken: the way replaces the way of its part. */
export function withWay(forks: Forks, way: ForkWay): Forks {
  return { ...forks, [forkOf(way).part]: way };
}
