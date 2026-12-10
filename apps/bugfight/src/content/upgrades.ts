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
 * The price of each step in pollen, and the number of steps. A workshop sells the steps up to its `upTo`: the first
 * workshop (in the tutorial, before the mini boss) the first step of each, the workshop of the tunnels the second, the
 * workshop before the queen the third. A step that the player did not buy in a workshop stays for sale in the next.
 * In each workshop, each player can buy one step, and a player who collects more, or gets the bonus for no damage,
 * can buy both. The pollen of the bot in the levels before (with drops, measured on 2026-12-04 and 2026-12-09, before
 * the pollen jumped far: since 2026-12-10, the bot collects less, about half; a player who chases the pollen collects
 * more):
 * - before the first workshop: 24 to 35 grains in the three levels of the tutorial.
 * - before the workshop of the tunnels: about 105 grains (the entrance 28, the tunnels 26, the nuptial flight 50).
 * - before the workshop of the queen: about 225 grains (the storerooms 37, the fungus garden 32, the crumbling roof
 *   72, the honey chamber 33 to 48, the brood chambers 45).
 */
export const UPGRADES: Record<UpgradeName, { prices: number[] }> = {
  strength: { prices: [20, 60, 110] },
  magazine: { prices: [20, 45, 80] },
};

/**
 * Seven starts each level of the campaign with at least this many spots (the user's decision of 2026-12-10). The save
 * game keeps no fewer.
 */
export const LEAST_SPOTS = 3;

/**
 * The price of the next spot of Seven in a workshop, when he has `spots` (the user's decision of 2026-12-10: the spots
 * stay from level to level, and the player buys them). The spot from 3 to 4 costs 15 pollen, each next one 5 more: 15,
 * 20, 25, 30. Seven has at most `PLAYER.spots`.
 */
export function spotPrice(spots: number): number {
  return 15 + 5 * Math.max(spots - LEAST_SPOTS, 0);
}

/** The magazine holds this part more rounds for each step of the upgrade "magazine". */
export const MAGAZINE_EXTRA = 0.25;

/**
 * True if the player can buy the next step of an upgrade in a workshop that sells its steps up to `upTo`: it has one,
 * and the pollen are enough.
 */
export function canBuy(
  name: UpgradeName,
  upgrades: Upgrades,
  pollen: number,
  upTo: number,
): boolean {
  const price = priceOf(name, upgrades, upTo);
  return price !== null && price <= pollen;
}

/**
 * The price of the next step of an upgrade in a workshop that sells its steps up to `upTo`, or null if the player has
 * all these steps.
 */
export function priceOf(name: UpgradeName, upgrades: Upgrades, upTo: number): number | null {
  const step = upgrades[name];
  return step < upTo ? (UPGRADES[name].prices[step] ?? null) : null;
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
