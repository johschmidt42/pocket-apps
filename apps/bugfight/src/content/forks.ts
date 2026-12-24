import { z } from "zod";
import {
  SEED_BARRELS,
  SEED_COATS,
  SEED_CORES,
  SEED_DRUMS,
  SEED_TOPS,
  SEED_TRIGGERS,
} from "./weapons.ts";

/**
 * The forks of the "Kernspucker" (CAMPAIGN.md "Upgrades with a choice"). At a fork, the player takes one of two ways
 * for one part of the weapon. The user's decisions of 2026-12-12:
 * - The weapon has 3 parts with a way: the core of the stones, the barrel and the drum. Each part has one way at a time.
 * - A later fork can add a second layer to a part (the user, 2026-12-14: an addition to the choice that he made). The
 *   coating of chapter 5 is the second layer of the stones: it comes on top of the core and does not replace it. A layer
 *   has its own fork and its own field in `forksSchema`. The attachment of chapter 4 is the second layer of the barrel.
 * - The first choice at a fork is free. In each later workshop, the player can buy the other way of the fork too, for
 *   many pollen (`WAY_PRICE`). He keeps both then, and changes between them on the map for free (2026-12-13).
 * - Each way has 3 steps, and a way of the stones, of the barrel and of the attachment has 4 (`wayStepsOf()`). The step 4 is a star, as the feature of a
 *   special weapon. Each workshop after the fork sells all of them: only the pollen set the limit (the user, 2026-12-23;
 *   before, each chapter sold one more step).
 */

/** The ways of the "Kernspucker" that the data file keeps: "plain", "none", "single", "plain", "none" and "plain" before a fork. */
export const forksSchema = z.object({
  core: z.enum(SEED_CORES),
  coat: z.enum(SEED_COATS),
  barrel: z.enum(SEED_BARRELS),
  drum: z.enum(SEED_DRUMS),
  top: z.enum(SEED_TOPS),
  trigger: z.enum(SEED_TRIGGERS),
});
export type Forks = z.infer<typeof forksSchema>;

/** No fork yet: the start of the campaign. */
export const NO_FORKS: Forks = {
  core: "plain",
  coat: "none",
  barrel: "single",
  drum: "plain",
  top: "none",
  trigger: "plain",
};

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
 * The fork of the drum (chapter 7, until 99.0 chapter 3): a drum that gets stones back from a kill (swarms: it seldom gets
 * empty), or a drum whose last stones are blast stones (tough enemies and bosses: it wants to get empty).
 */
export const DRUM_FORK = { id: "drum", part: "drum", ways: ["refill", "finale"] } as const;

/**
 * The fork of the coating, the fifth fork (chapter 5, until 102.0 chapter 4): the second layer of the stones. Chili (it sets the enemy on fire:
 * tough and armored ones) or resin (it sticks: divers, rammers and crowds).
 */
export const COATING_FORK = { id: "coating", part: "coat", ways: ["chili", "resin"] } as const;

/**
 * The fork of the attachment, the fourth fork (chapter 4, until 102.0 chapter 5): it goes on top of the barrel. A fan (two small stones more to the
 * sides: enemies that stand far apart) or a sight (each hit on the same enemy makes the next ones stronger: tough enemies and bosses). Until 92.0, a crank was in its place.
 */
export const TOP_FORK = { id: "top", part: "top", ways: ["fan", "sight"] } as const;

/**
 * The fork of the trigger, the sixth fork (chapter 8): how Seven fires. Rapid fire (the longer he fires without a pause, the
 * faster it gets) or a drawn shot (after a short rest, the first stone is a big one).
 */
export const TRIGGER_FORK = { id: "trigger", part: "trigger", ways: ["rapid", "drawn"] } as const;

export type Fork =
  | typeof STONE_FORK
  | typeof BARREL_FORK
  | typeof DRUM_FORK
  | typeof COATING_FORK
  | typeof TOP_FORK
  | typeof TRIGGER_FORK;
/** The name of a fork. */
export type ForkId = Fork["id"];

/** All ways of the forks. */
export const FORK_WAYS = [
  ...STONE_FORK.ways,
  ...BARREL_FORK.ways,
  ...DRUM_FORK.ways,
  ...COATING_FORK.ways,
  ...TOP_FORK.ways,
  ...TRIGGER_FORK.ways,
] as const;
export type ForkWay = (typeof FORK_WAYS)[number];

/**
 * The ways that the player owns, with the step of each one: 1 at the fork, up to `WAY_STEPS`. A way that is not here is
 * not his.
 */
export const waysSchema = z.partialRecord(z.enum(FORK_WAYS), z.number().int().min(1));
export type Ways = z.infer<typeof waysSchema>;

/**
 * The pollen for the steps of a way of each fork after the first one. The first one comes with the way. The coating of chapter 5 is
 * dearer: its steps are the strongest ones against waves. The trigger of chapter 8 costs the same.
 */
export const WAY_STEP_PRICES: Record<ForkId, readonly number[]> = {
  stones: [150, 250, 500],
  barrel: [200, 300, 500],
  drum: [200, 300],
  coating: [280, 400],
  top: [200, 300, 500],
  trigger: [280, 400],
};

/** The steps of a way of this fork: the way itself, and one for each price. */
export function wayStepsOf(id: ForkId): number {
  return 1 + WAY_STEP_PRICES[id].length;
}

/** The most steps that a way of any fork has. */
export const WAY_STEPS = Math.max(
  ...Object.values(WAY_STEP_PRICES).map(({ length }) => 1 + length),
);

/**
 * The most steps of the ways of each fork that a workshop sells. 0: the ways of this fork are not on its bench: the
 * fork comes later.
 */
export type WaySteps = Record<ForkId, number>;

/** The forks of the campaign. The bench and the table of all upgrades show them in this order. */
export const FORKS: readonly Fork[] = [
  STONE_FORK,
  BARREL_FORK,
  DRUM_FORK,
  COATING_FORK,
  TOP_FORK,
  TRIGGER_FORK,
];

/**
 * The pollen for the second way of a fork: very much, more than the pollen of all levels of chapter 1 before the second
 * workshop (the user, 2026-12-12: "muss aber teuer sein", then "viel teurer … z.B. 250 Pollen").
 */
export const WAY_PRICE = 250;

/** The way of this fork that Seven uses, or null: he did not pass the fork. */
export function wayAt(forks: Forks, fork: Fork): ForkWay | null {
  const ways: readonly ForkWay[] = fork.ways;
  return ways.find((way) => forks[fork.part] === way) ?? null;
}

/** True if the player chose at this fork: he owns one of its ways, and never loses it. */
export function passed(ways: Ways, fork: Fork): boolean {
  const own: readonly ForkWay[] = fork.ways;
  return own.some((way) => (ways[way] ?? 0) > 0);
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
  fan: TOP_FORK,
  sight: TOP_FORK,
  rapid: TRIGGER_FORK,
  drawn: TRIGGER_FORK,
};

/** The fork of a way. */
export function forkOf(way: ForkWay): Fork {
  return FORK_OF[way];
}

/** A fork whose way comes on top of the way of another fork, and replaces nothing. */
export type ForkOnTop = "coating" | "top";

/** The fork whose way lies under the way of such a fork: the coating is on the stones, and the attachment on the barrel. */
const BASES: Record<ForkOnTop, Fork> = { coating: STONE_FORK, top: BARREL_FORK };

/** The way of Seven that lies under the ways of this fork, with the fork: the fork screen says that he keeps it. */
export function underOf({ id }: Fork, forks: Forks): { fork: ForkOnTop; way: ForkWay } | null {
  if (id !== "coating" && id !== "top") return null;
  const way = wayAt(forks, BASES[id]);
  return way === null ? null : { fork: id, way };
}

/** Seven uses this way now: it replaces the way of its part. */
export function withWay(forks: Forks, way: ForkWay): Forks {
  return { ...forks, [forkOf(way).part]: way };
}

/** The step of the way that Seven uses at this fork, from 1. Also 1 before the fork. */
export function stepOf(forks: Forks, ways: Ways, fork: Fork): number {
  const way = wayAt(forks, fork);
  return way === null ? 1 : (ways[way] ?? 1);
}

/** The parts of the "Kernspucker" with a way, in the order of the forks on the weapon: stones, coating, barrel, drum, top, trigger. */
export const SEED_PARTS = ["core", "coat", "barrel", "drum", "top", "trigger"] as const;
export type SeedPart = (typeof SEED_PARTS)[number];

/** The fork of each part. */
export const FORK_OF_PART: Record<SeedPart, Fork> = {
  core: STONE_FORK,
  coat: COATING_FORK,
  barrel: BARREL_FORK,
  drum: DRUM_FORK,
  top: TOP_FORK,
  trigger: TRIGGER_FORK,
};

/** The choices of a part in the free play: its way before the fork ("plain", "none", "single"), then the ways of its fork. */
export function choicesOf(part: SeedPart): readonly string[] {
  return [NO_FORKS[part], ...FORK_OF_PART[part].ways];
}

const wayStep = z.number().int().min(1).max(WAY_STEPS);

/**
 * The parts of the "Kernspucker" in the free play (the user, 2026-12-21: "I want to be able to test things"): the way of
 * each part and its step. The setup keeps them for the next games (since schema version 19).
 */
export const freeGearSchema = z.object({
  forks: forksSchema,
  steps: z.object({
    core: wayStep,
    coat: wayStep,
    barrel: wayStep,
    drum: wayStep,
    top: wayStep,
    trigger: wayStep,
  }),
});
export type FreeGear = z.infer<typeof freeGearSchema>;

/** The free play before a choice: no way on any part, as at the start of the campaign. */
export const NO_FREE_GEAR: FreeGear = {
  forks: NO_FORKS,
  steps: { core: 1, coat: 1, barrel: 1, drum: 1, top: 1, trigger: 1 },
};

/** The parts with this way of a part, or the same parts: the way is not one of the part. */
export function gearWithWay(gear: FreeGear, part: SeedPart, way: string): FreeGear {
  const forks = forksSchema.safeParse({ ...gear.forks, [part]: way });
  return forks.success ? { ...gear, forks: forks.data } : gear;
}

/** The parts with this step of a part, from 1 to the last one of its fork. */
export function gearWithStep(gear: FreeGear, part: SeedPart, step: number): FreeGear {
  const steps = Math.min(Math.max(Math.round(step), 1), wayStepsOf(FORK_OF_PART[part].id));
  return { ...gear, steps: { ...gear.steps, [part]: steps } };
}

/** The way of the fork of a part in the free play, or null: the part has its plain way. */
export function freeWayOf(gear: FreeGear, part: SeedPart): ForkWay | null {
  const ways: readonly ForkWay[] = FORK_OF_PART[part].ways;
  return ways.find((way) => way === gear.forks[part]) ?? null;
}
