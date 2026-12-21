import { isOneOf } from "@pocket-apps/core/one-of";
/**
 * The drops (see "Drops" in CAMPAIGN.md, the user's choice of 2026-12-07): things that a dead enemy can drop besides
 * pollen. They replace the weapon capsules. Each drop floats in a soap bubble that sinks slowly; Seven catches it.
 * - "spot": a lost spot comes back (one life).
 * - "charge": one charge of the special weapon.
 * - "shield": a shield of dew: nothing hurts Seven for `shieldSeconds`.
 * - "rush": a rush of sugar: the primary weapon fires faster (`rushFactor`) and does not empty for `rushSeconds`.
 */
export const CHANCE_DROPS = ["spot", "charge", "shield", "rush"] as const;
export type ChanceDrop = (typeof CHANCE_DROPS)[number];

/**
 * The hearts of the bosses of the campaign: a boss drops its heart when it bursts (the user's wishes, 2026-12-12).
 * - "heart": the heart of the end boss of a part. It gives Seven all his spots back for the next chapter. It waits in
 *   the field, and the level ends only after Seven took it.
 * - "little-heart": the heart of a mini boss. It gives one spot. It sinks and leaves the field as the other drops do,
 *   and the level waits until Seven took it or it is gone.
 */
export const BOSS_HEARTS = ["heart", "little-heart"] as const;
export type BossHeart = (typeof BOSS_HEARTS)[number];

/** All drops. The hearts of the bosses never come by chance. */
export const DROP_KINDS = [...CHANCE_DROPS, ...BOSS_HEARTS] as const;
export type DropKind = (typeof DROP_KINDS)[number];

/** The drops that last some seconds: the shield of dew and the rush of sugar. */
export type BoostKind = Extract<DropKind, "shield" | "rush">;

/** The drops that give spots back: the spot and the hearts of the bosses. */
export const SPOT_DROPS = ["spot", ...BOSS_HEARTS] as const satisfies readonly DropKind[];

/** True for a drop that gives spots back (`SPOT_DROPS`). */
export function isSpotDrop(kind: DropKind): boolean {
  return isOneOf(SPOT_DROPS, kind);
}

/** All lengths are in field units, all times in seconds. */
export const DROPS = {
  /**
   * This part of the dead enemies drops something (with the setting "drops" of the free play as a factor). A chance
   * with bad luck protection, as in many games: the `atLeastEvery`th dead enemy with no drop before it drops one for
   * sure. On the average, about each 65th dead enemy drops a spot, a shield or a rush. (All drops together came about each
   * 16th and each 32nd enemy first: too often for the user, 2026-12-08 and 2026-12-11. Then each 55th, with the charges:
   * a spot, a shield or a rush came each 55th with all charges, and each 80th while Seven lacked one.)
   */
  chance: 0.0085,
  atLeastEvery: 95,
  /**
   * The charges of the special weapon have their own chance and their own count (the user, 2026-12-13: a little more
   * often, and not a part of the other drops): while Seven lacks a charge, about each 95th dead enemy drops one. Before,
   * it was about each 180th.
   */
  charge: { chance: 0.006, atLeastEvery: 140 },
  /**
   * The weight of each kind in the choice. The weight of the charge counts only for a sure drop (the help in a boss
   * fight): it has its own chance else (`charge`). A drop that Seven does not need does not come: no spot with all spots, no
   * charge with all charges (and none in a game with only the primary weapon). A spot is more likely when Seven has
   * fewer spots: its weight grows with each lost spot.
   */
  weights: { spot: 0.6, charge: 1, shield: 1, rush: 1.2 } satisfies Record<ChanceDrop, number>,
  /**
   * In the campaign, the player buys spots in the workshop: a spot drop is very rare there (`rareSpot` times its
   * weight) while Seven has more than `LEAST_SPOTS` spots (the user's wish, 2026-12-10).
   */
  rareSpot: 0.1,
  /**
   * In the campaign, with `LEAST_SPOTS` spots or fewer, the dead enemies drop `chance` times as often, and a spot gets
   * `weight` times its weight: at least about each second drop is a spot (the user's wish, 2026-12-12: more help with few lives).
   */
  fewSpots: { chance: 2, weight: 2 },
  /** The bubble sinks with this speed and sways to the sides; it leaves the field at the bottom. */
  speed: 95,
  sway: { width: 18, perSecond: 0.7 },
  radius: 22,
  /** The heart of an end boss is larger. It sinks (or rises) to the height `y` and waits there for Seven. */
  heart: { radius: 34, y: -90, mostX: 480 },
  /** The shield of dew and the rush of sugar last this time. */
  shieldSeconds: 5,
  rushSeconds: 6,
  /** In the rush, the primary weapon fires this many times as fast (the burning glass burns this many times as hot). */
  // The user found twice as fast too much.
  rushFactor: 1.5,
};
