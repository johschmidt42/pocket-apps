import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/**
 * The data of schema version 12 (Bugfight 68.0): the setup, the records, the progress of the campaign, the sound, the flow of
 * the campaign, and the limit of the frame rate. Only the forks and the upgrades change: the other fields go through as they are.
 */
const v12 = z.looseObject({
  campaign: z.looseObject({
    cleared: z.array(z.string()),
    upgrades: z.object({
      strength: z.number(),
      magazine: z.number(),
      blast: z.number(),
      charges: z.number(),
    }),
    specials: z.looseObject({ owned: z.array(z.string()) }),
    forks: z.object({ core: z.string(), coat: z.string(), barrel: z.string(), drum: z.string() }),
  }),
});

/** The levels of the tutorial before its workshop, as their names were in version 12. */
const BEFORE_THE_CHOICE = ["first-wings", "toolbox", "rain"];

/**
 * Version 13:
 * - The attachment on the barrel is a new part of the weapon. An old file has none: `forks.top` is "none".
 * - Each special weapon has its own steps of power (`powers`). Before, the upgrade "blast" counted for all of them: each weapon
 *   that the player owns gets its steps.
 * - The player chooses his first special weapon in the workshop of the tutorial. Before, he had the rocket from the start: if he
 *   was not in that workshop yet, he owns none now, and the choice opens there.
 */
export const toV13: Migration = (data) => {
  const old = v12.parse(data);
  const { campaign } = old;
  const { blast, ...upgrades } = campaign.upgrades;
  const powers = Object.fromEntries(
    blast === 0 ? [] : campaign.specials.owned.map((special) => [special, blast]),
  );
  const chooses = campaign.cleared.every((level) => BEFORE_THE_CHOICE.includes(level));
  const specials = chooses ? { ...campaign.specials, owned: [], worn: [] } : campaign.specials;
  const forks = { ...campaign.forks, top: "none" };
  return { ...old, campaign: { ...campaign, upgrades, powers, specials, forks } };
};
