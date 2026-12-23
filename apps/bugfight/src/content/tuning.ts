// The numbers of the balance. Change the feel of the game here, not in the logic.

/** The gas tank of Seven. The pressure goes from 0 (empty) to 1 (full). */
export const TANK = {
  /** A full tank is empty after this time of spraying. */
  spraySeconds: 4.5,
  /** An empty tank is full after this time without spraying. */
  refillSeconds: 2.2,
  /** After the tank was empty, the weapon is locked until the pressure is back at this value. */
  unlockAt: 1,
};

/** The fire power has the levels 1 to this number. */
export const MAX_LEVEL = 10;

/**
 * The free play offers the fire power 1 to this number at the start of a game (the setup screen). The weapon capsules
 * that made Seven stronger in a game are gone: with the single barrel, the ant queen needs about the level 9.
 */
export const MOST_FIRE_POWER = 9;

/** With this number of spots or fewer, the badge warns the player, and Seven's heart beats. */
export const FEW_SPOTS = 2;

/** The nearest level of the fire power for a number. A value that is no number gives level 1. */
export function levelOf(level: number): number {
  if (!Number.isFinite(level)) return 1;
  return Math.min(Math.max(Math.round(level), 1), MAX_LEVEL);
}

/** The end of the barrel of the "Kernspucker", in front of the center of Seven. The stones start there. */
export const MUZZLE_Y = 46;

/** The middle of the dandelion clock in front of Seven, relative to his center, and its radius. */
export const CLOCK = { y: 50, radius: 10 };

/** The place of the tip of the spray nozzle, relative to the center of Seven. */
export const NOZZLE = { x: 0, y: 41 };

/**
 * A level of the campaign without damage gives this part of its pollen once more, as a bonus (see CAMPAIGN.md). The
 * workshop makes Seven stronger.
 */
export const NO_DAMAGE_BONUS = 0.2;

/** A level in which Seven collects all its pollen gives this part of it once more (the user, 2026-12-12). */
export const ALL_POLLEN_BONUS = 0.1;

/** The lives of Seven. */
export const PLAYER = {
  /** Seven starts with this number of spots. One hit costs one spot. */
  spots: 7,
  /** After a hit, nothing can hurt Seven for this time. */
  safeSeconds: 1.5,
};

/** An enemy in the gas takes damage this number of times per second. More puffs on it do not hurt more. */
export const GAS_HITS_PER_SECOND = 10;

/** The pollen that dead enemies drop. All lengths are in field units, all times in seconds. */
/** Between two waves of a round, the field is free for this time. Seven can collect the pollen. */
export const WAVE_BREAK_SECONDS = 2.5;
/**
 * The pause is this short when enemies of the old wave stay in the field (`RoundState.staying`): the field is not free,
 * and the player must not wait long for the next wave (the user's wish).
 */
export const STAYING_BREAK_SECONDS = 0.5;

export const LOOT = {
  /** This part of the dead enemies drops pollen: about each fourth. */
  chance: 0.25,
  /**
   * The pollen comes as one grain or as a clump: [the number of grains, the part of all drops].
   * One grain is one point of the score.
   */
  clumps: [
    [1, 0.6],
    [2, 0.25],
    [3, 0.1],
    [4, 0.05],
  ] satisfies [number, number][],
  /** The radius of one grain, and how much each more grain adds to the radius of the clump. */
  radius: 9,
  radiusPerGrain: 2.5,
  /**
   * A new clump pops up with this speed, times a random factor from `popRange[0]` to `popRange[1]`, and flies to a side
   * with at most `sideSpeed`. (220 and 80 first, with no random factor. The user wanted the pollen to jump much more,
   * higher and farther, and with more chance, 2026-12-10: it is harder to collect.) The top edge sends a clump back
   * down, as the side edges do.
   */
  popSpeed: 480,
  popRange: [0.75, 1.5] satisfies [number, number],
  sideSpeed: 340,
  /** The fall, in field units per second, per second. */
  gravity: 900,
  /** At the bottom edge, the clump keeps this part of its speed. At this number of contacts, it lies still. */
  bounce: 0.68,
  bounces: 4,
  /** A clump that lies still goes away after this time. It blinks in this time. */
  restSeconds: 1.2,
  /**
   * The pollen of a dead boss never goes away (the user, 2026-12-23): it lies still without a blink. What Seven did not
   * fetch in this time flies to him.
   */
  bossRestSeconds: 5,
  /** Nearer than this to Seven, the clump flies to him with this speed. */
  magnetDistance: 110,
  magnetSpeed: 900,
  /** Seven collects a clump that is this near to his hit area. */
  catchDistance: 8,
};

/**
 * The arrival at a place: at a workshop and at the start of a boss fight, Seven flies over the scene until the place
 * is under him (the user's wish, 2026-12-09: nothing pops up or fades in when a level starts). The ground still goes
 * `distance` field units, in `seconds`: the flight gets fast and brakes. The tree, the hall of the queen and the shop
 * come with the ground from out of the field.
 */
export const ARRIVAL = { distance: 1100, seconds: 4.5 };
