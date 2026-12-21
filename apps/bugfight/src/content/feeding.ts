import type { FlytrapPlan } from "./flytraps.ts";
import { FLYTRAP } from "./flytraps.ts";
import type { Wave } from "./waves.ts";

// "Feeding Time" ("Fütterungszeit"): the third hazard level of chapter 6, on the bog bench of the carnivorous plants
// (form `carnivores`). Large hungry flytraps stand at the side edges and at the top edge. Swarms of small fliers come one
// after the other. Seven feeds them to the traps: he leads a swarm over a trap and shoots the trap. A sign counts the fed
// enemies. A trap that stays hungry too long gets impatient: it trembles, a mark shows where it bites, and then it bites
// there by itself. Such a bite can hurt Seven: only in this level. When the count reaches the goal, all traps are fed:
// they stop biting, a shower of pollen falls, and no more swarms come. See `sim/feeding.ts`. All lengths are in field
// units, all times in seconds.

/**
 * The kinds of the swarms. The fruit flies and the house flies are stand-ins: the whiteflies (a cloud) and the fungus
 * gnats of chapter 6 take their places later. Change only this record and `swarmWave()`.
 */
export const FEEDING_KINDS = { cloud: "fruitfly", gnats: "housefly" } as const;
export type FeedingSlot = keyof typeof FEEDING_KINDS;

/** A swarm that comes at `at` seconds at the earliest: it waits until no enemy of its kind is left in the field. */
export type FeedingSwarm = { at: number; slot: FeedingSlot; count: number };

/** The level in a wave: its swarms in the order of their times, and the number of fed enemies of its goal. */
export type FeedingGroup = { swarms: readonly FeedingSwarm[]; goal: number };

/** The group of the enemies of a swarm, as a wave. */
export function swarmWave({ slot, count }: Pick<FeedingSwarm, "slot" | "count">): Wave {
  switch (slot) {
    case "cloud":
      return { fruitflies: { count, top: 300 } };
    case "gnats":
      return { houseflies: { count, top: 280 } };
  }
}

/** The pot of a trap at a side edge: its middle is out of the field, and its stalk points to the middle. */
const side = (sign: -1 | 1, y: number, slant: number) => ({
  x: sign * (800 + FLYTRAP.potOut),
  y,
  turn: (sign === -1 ? 0 : Math.PI) - sign * slant,
});

/** A pot at the top edge: its stalk points down. */
const top = (x: number, slant: number) => ({
  x,
  y: 450 + FLYTRAP.potOut,
  turn: -Math.PI / 2 + slant,
});

/** Two traps at each side and two at the top. The lower half of the field stays free in the middle: there Seven rests. */
const TRAPS: FlytrapPlan = {
  places: [
    side(-1, 250, 0.1),
    side(-1, -150, -0.12),
    side(1, 160, -0.08),
    side(1, -230, 0.14),
    top(-390, -0.18),
    top(390, 0.18),
  ],
  size: "big",
  hungry: true,
};

export const FEEDING = {
  traps: TRAPS,
  /**
   * The swarms: a cloud first (the lesson: it rests and attacks near the traps), then by turns gnats and clouds. Each one
   * is a little larger than the last one of its kind.
   */
  swarms: [
    { at: 1, slot: "cloud", count: 22 },
    { at: 9, slot: "gnats", count: 5 },
    { at: 15, slot: "cloud", count: 26 },
    { at: 22, slot: "gnats", count: 6 },
    { at: 28, slot: "cloud", count: 28 },
    { at: 34, slot: "gnats", count: 7 },
    { at: 40, slot: "cloud", count: 30 },
    { at: 46, slot: "gnats", count: 7 },
    { at: 52, slot: "cloud", count: 32 },
    { at: 58, slot: "gnats", count: 8 },
    { at: 64, slot: "cloud", count: 34 },
    { at: 70, slot: "gnats", count: 8 },
  ] satisfies FeedingSwarm[],
  /** The fed enemies of the goal. */
  goal: 70,
  /**
   * A trap that caught nothing for this time gets impatient: at the start of the level, and at its end (the time in
   * between goes from one to the other). Its first patience is longer: the player learns the rule first.
   */
  patienceSeconds: [11, 6.5],
  firstPatienceSeconds: 16,
  /** It trembles for this time before it bites: the mark of its bite shows where. */
  warnSeconds: 1.05,
  /** It aims at Seven if he is this near to its head (the reach of its lunge and its jaws), else at its own place. */
  biteReach: 300,
  /** After a bite that caught nothing, it is shut for this time only. */
  missShutSeconds: 3,
  /** The hint of a hungry trap shows for this time at its first warning, the hint of the goal at the goal. */
  hintSeconds: 3.5,
  /**
   * The pollen: the kills share `kills` grains, which open with the swarms that came. The goal gives `goal` grains in one
   * shower over the traps.
   */
  pollen: { kills: 70, goal: 30 },
} as const;

/** All pollen of the level. */
export const FEEDING_POLLEN = FEEDING.pollen.kills + FEEDING.pollen.goal;

/** All enemies of all swarms of a group. */
export function swarmMembers({ swarms }: Pick<FeedingGroup, "swarms">): number {
  return swarms.reduce((sum, { count }) => sum + count, 0);
}
