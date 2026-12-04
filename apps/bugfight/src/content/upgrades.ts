import { z } from "zod";
import type { MagazineSpec } from "./weapons.ts";

/**
 * The upgrades of the workshop (see "The workshop and the mechanic" in CAMPAIGN.md). The player buys them with pollen
 * from the mechanic. They last for the whole campaign: the data file keeps the steps that the player bought.
 * - "strength": the fire power starts one level higher for each step.
 * - "magazine": the magazine of the primary weapon (the drum of the "Kernspucker", the clock of the "Pusteblume")
 *   holds `extra` more rounds for each step. It fills in the same time per round.
 */
export const UPGRADE_NAMES = ["strength", "magazine"] as const;
export type UpgradeName = (typeof UPGRADE_NAMES)[number];

/** The steps of each upgrade that the player bought. The data file keeps them (`schema.ts`). */
export const upgradesSchema = z.object({
  strength: z.number().int().nonnegative(),
  magazine: z.number().int().nonnegative(),
}) satisfies z.ZodType<Record<UpgradeName, number>>;
export type Upgrades = z.infer<typeof upgradesSchema>;

/** No upgrade bought: the start of the campaign, and each game of the free play. */
export const NO_UPGRADES: Upgrades = { strength: 0, magazine: 0 };

/**
 * The price of each step in pollen, and the number of steps. The first workshop (in the tutorial, before the mini
 * boss) sells one step of each. The price lets each player buy one of them: the bot collects 24 to 35 grains in the
 * three levels before it (measured on 2026-12-04). A player who collects more, or gets the bonus for no damage, can
 * buy both.
 */
export const UPGRADES: Record<UpgradeName, { prices: number[] }> = {
  strength: { prices: [20] },
  magazine: { prices: [20] },
};

/** The magazine holds this part more rounds for each step of the upgrade "magazine". */
export const MAGAZINE_EXTRA = 0.25;

/** True if the player can buy the next step of an upgrade: it has one, and the pollen are enough. */
export function canBuy(name: UpgradeName, upgrades: Upgrades, pollen: number): boolean {
  const price = priceOf(name, upgrades);
  return price !== null && price <= pollen;
}

/** The price of the next step of an upgrade, or null if the player has all its steps. */
export function priceOf(name: UpgradeName, upgrades: Upgrades): number | null {
  return UPGRADES[name].prices[upgrades[name]] ?? null;
}

/** A magazine with the steps of the upgrade "magazine": more rounds, and the same time to fill one round. */
export function magazineOf(spec: MagazineSpec, upgrades: Upgrades): MagazineSpec {
  const factor = 1 + MAGAZINE_EXTRA * upgrades.magazine;
  return {
    ...spec,
    rounds: Math.round(spec.rounds * factor),
    refillSeconds: spec.refillSeconds * factor,
  };
}
