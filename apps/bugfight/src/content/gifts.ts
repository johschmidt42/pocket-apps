import { isOneOf } from "@pocket-apps/core/one-of";
import { z } from "zod";
import type { CampaignProgress } from "../schema.ts";

/**
 * The gifts of the campaign (the user, 2026-12-23: two chapters with a fork, then one with a gift). The old scarab, the
 * mentor of Seven, waits in the first workshop of the chapter with it (`gifts` of the level). A gift gives Seven something
 * NEW, not only better numbers. It costs nothing, and no workshop sells it.
 * - "firefly" or "butterfly" (chapter 3): a companion. It flies beside Seven and shoots at the nearest enemy
 *   (`sim/companion.ts`). The player chooses one of the two (the user, 2026-12-23). Both shoot in the same way: it is a
 *   choice of the heart. The other one stays with the mentor.
 * - "holster": a second place for a special weapon. Chapter 6 gave it from 100.0 to 103.0. No level gives it now (the user,
 *   2026-12-26: chapter 6 gets another gift later). Who has it keeps it.
 */
export const COMPANIONS = ["firefly", "butterfly"] as const;
export type CompanionKind = (typeof COMPANIONS)[number];
export const GIFTS = [...COMPANIONS, "holster"] as const;
export type Gift = (typeof GIFTS)[number];

/** The gifts that Seven has, in the data file. */
export const giftsSchema = z.array(z.enum(GIFTS));

/** The places for special weapons with the double holster. */
export const HOLSTER_PLACES = 2;

/** The companion that flies with Seven, or null: he has none yet. */
export function companionOf(gifts: readonly Gift[]): CompanionKind | null {
  return COMPANIONS.find((kind) => gifts.includes(kind)) ?? null;
}

/**
 * The gifts of which Seven has to take one before the workshop sells anything: one alone, or two to choose from. Null: it has
 * none, or he has one of them already.
 */
export function openGiftsIn(
  { gifts: offered = [] }: { gifts?: readonly Gift[] },
  { gifts }: Pick<CampaignProgress, "gifts">,
): readonly Gift[] | null {
  return offered.length === 0 || offered.some((gift) => gifts.includes(gift)) ? null : offered;
}

/** True if Seven can take this gift: he does not have it, and only one companion flies with him. */
export function canTakeGift(gifts: readonly Gift[], gift: Gift): boolean {
  return !gifts.includes(gift) && !(isOneOf(COMPANIONS, gift) && companionOf(gifts) !== null);
}

/**
 * The companion that flies with Seven (`sim/companion.ts`). It is a friend, not a second weapon (the user, 2026-12-23:
 * "schießt schwach auf den nächsten Gegner"): one small shot each `seconds`, with this part of the damage of a plain stone of
 * Seven, at an enemy in its `reach`. `beside` and `behind`: its place at Seven. `follow`: the part of its way to this place in
 * one tick. All lengths are in field units.
 */
export const COMPANION = {
  seconds: 0.9,
  damage: 0.5,
  reach: 780,
  speed: 760,
  radius: 6,
  beside: 66,
  behind: 30,
  follow: 0.045,
} as const;
