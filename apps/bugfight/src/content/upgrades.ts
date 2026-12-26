import { z } from "zod";
import { SPECIAL_WEAPONS, type MagazineSpec } from "./weapons.ts";

/**
 * The upgrades of the workshop (see "The workshop and the mechanic" in CAMPAIGN.md). The player buys them with pollen
 * from the mechanic. They last for the whole campaign: the data file keeps the steps that the player bought.
 * - "strength": the fire power starts one level higher for each step.
 * - "magazine": the magazine of the primary weapon (the drum of the "Kernspucker", the clock of the "Pusteblume")
 *   holds `extra` more rounds for each step. It fills in the same time per round.
 * - "charges": one more charge of each special weapon for each step.
 * All three are general: they count for each weapon of their kind. The power of a special weapon is not one of them: each special
 * weapon has its own steps (`POWER_PRICES`).
 */
export const UPGRADE_NAMES = ["strength", "magazine", "charges"] as const;
export type UpgradeName = (typeof UPGRADE_NAMES)[number];

/** The steps of each upgrade that the player bought. The data file keeps them (`schema.ts`). */
export const upgradesSchema = z.object({
  strength: z.number().int().nonnegative(),
  magazine: z.number().int().nonnegative(),
  charges: z.number().int().nonnegative(),
}) satisfies z.ZodType<Record<UpgradeName, number>>;
export type Upgrades = z.infer<typeof upgradesSchema>;

/** No upgrade bought: the start of the campaign, and each game of the free play. */
export const NO_UPGRADES: Upgrades = { strength: 0, magazine: 0, charges: 0 };

/**
 * The price of each step in pollen, and the number of steps. A workshop sells the steps up to its stock
 * (`Stock` in `content/workshop.ts`). A step that the player did not buy in a workshop stays for sale in the next.
 *
 * The rules of the user (2026-12-12): the tutorial sells no upgrade, only spots. In chapter 1, Seven starts with the fire
 * power 1 and can buy two steps: at most the fire power 3. The magazine grows only one time, by 15 %. The prices start at
 * 150 (first 20 to 110: he could buy all of them in the first workshop).
 *
 * The pollen of each level is fixed (`pollen` in `content/campaign.ts`). In all, the levels have 100 grains in the
 * tutorial, 200 more before the first workshop of the nest, 240 more before the second one and 190 more before the queen:
 * 730. The three upgrades cost 450 (500 before 100.2: the first step of the strength cost 150). With about 80 % of the pollen, the player can buy one upgrade in each workshop, and
 * only if he loses few spots.
 *
 * Chapter 2 sells one more step of each (Claude, 2026-12-13): the fire power 4 for 300, and the magazine once more for 250.
 * Its levels have 342 grains before the first workshop with upgrades, 300 more before the second
 * and 230 more before the third.
 *
 * Since 66.0, the pollen do not buy all: the special weapons, the ways of the forks and the talismans want pollen too.
 * The sums of the levels stay: each player chooses what he wants most.
 *
 * Chapter 3 sells one more step of each again (2026-12-13), and the prices go on as before: the fire power 5 for 400.
 * Chapter 4 sells the fire power 6 for 500 and the fourth step of the magazine for 450 (2026-12-14). The extra charge stays as
 * it is. Chapter 6 sells the fifth step of the magazine for 550 and the fire power 7 for 600 (Claude, 2026-12-21).
 * Chapter 7 sells the fire power 8 for 700 and 9 for 800 (the user, 2026-12-23: eight steps, each one adds the same damage).
 */
export const UPGRADES: Record<UpgradeName, { prices: number[] }> = {
  strength: { prices: [100, 200, 300, 400, 500, 600, 700, 800] },
  magazine: { prices: [150, 250, 350, 450, 550] },
  charges: { prices: [200, 300] },
};

/**
 * The power of each special weapon (the user, 2026-12-14: "Special Power sollte nicht allgemein sein, sondern pro special
 * weapon"; before, one upgrade made all of them stronger, and he did not see what it did): the steps that the player bought for
 * each one. Each step makes its burst larger and stronger (`SPECIAL.blast`). A weapon that is not here has no step.
 */
export const powersSchema = z.partialRecord(
  z.enum(SPECIAL_WEAPONS),
  z.number().int().nonnegative(),
);
export type Powers = z.infer<typeof powersSchema>;

/**
 * The price of each step of the power of a special weapon, in pollen. The last step gives a feature: it costs the most (the
 * user, 2026-12-22; before, 300).
 */
export const POWER_PRICES: readonly number[] = [120, 200, 500];

/**
 * Seven starts each level of the campaign with at least this many spots on the difficulty "normal" (the user's decision of
 * 2026-12-10). See `startSpots()` in `content/difficulties.ts`.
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
export const MAGAZINE_EXTRA = 0.15;

/** A magazine with the steps of the upgrade "magazine": more rounds, and the same time to fill one round. */
export function magazineOf(spec: MagazineSpec, upgrades: Upgrades): MagazineSpec {
  const factor = 1 + MAGAZINE_EXTRA * upgrades.magazine;
  return {
    ...spec,
    rounds: Math.round(spec.rounds * factor),
    refillSeconds: spec.refillSeconds * factor,
  };
}

/**
 * The upgrades of the free play (the user, 2026-12-21: "we actually need the firepower and magazine level from the
 * workshop"): the steps of the magazine and of the charges, as many as the workshops sell. The strength of the workshop
 * is the fire power at the start: the setup keeps it in `firePower`. The setup of the data file keeps these
 * (`schema.ts`).
 */
export const FREE_UPGRADES = ["magazine", "charges"] as const satisfies readonly UpgradeName[];
export type FreeUpgrade = (typeof FREE_UPGRADES)[number];
export const freeUpgradesSchema = z.object({
  magazine: z.number().int().min(0).max(UPGRADES.magazine.prices.length),
  charges: z.number().int().min(0).max(UPGRADES.charges.prices.length),
}) satisfies z.ZodType<Record<FreeUpgrade, number>>;
export type FreeUpgrades = z.infer<typeof freeUpgradesSchema>;

/** The free play before a choice: no step, as at the start of the campaign. */
export const NO_FREE_UPGRADES: FreeUpgrades = { magazine: 0, charges: 0 };

/** The upgrades of the free play with this many steps of one: from 0 to the steps that the workshops sell. */
export function withFreeUpgrade(
  upgrades: FreeUpgrades,
  name: FreeUpgrade,
  steps: number,
): FreeUpgrades {
  const most = UPGRADES[name].prices.length;
  return { ...upgrades, [name]: Math.min(Math.max(Math.round(steps), 0), most) };
}
