import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/**
 * The data of schema version 5 (Bugfight 48.0): the setup, the records, the progress of the campaign with the upgrades
 * of the workshop, and the volume of the sound.
 */
const v5 = z.object({
  setup: z.object({
    round: z.object({
      fight: z.string(),
      boss: z.string(),
      waves: z.array(z.array(z.string())),
      settings: z.object({
        amount: z.string(),
        toughness: z.string(),
        pollen: z.string(),
        upgrades: z.string(),
      }),
    }),
    scene: z.string(),
    primary: z.string(),
    special: z.string(),
    sevenColor: z.string(),
  }),
  records: z.object({ games: z.number(), wins: z.number(), bestPollen: z.number() }),
  campaign: z.object({
    cleared: z.array(z.string()),
    pollen: z.number(),
    upgrades: z.object({ strength: z.number(), magazine: z.number() }),
  }),
  sound: z.object({ music: z.number(), effects: z.number(), muted: z.boolean() }),
});

/**
 * Version 6: the weapon capsules are gone, the drops came (49.0). The setting "upgrades" of a round (how often the
 * capsules came) is now the setting "drops" (how often the drops come), with the same step. The setup gets the fire
 * power at the start of a game of the free play: 1, as before without capsules.
 */
export const toV6: Migration = (data) => {
  const old = v5.parse(data);
  const { upgrades, ...settings } = old.setup.round.settings;
  return {
    ...old,
    setup: {
      ...old.setup,
      round: { ...old.setup.round, settings: { ...settings, drops: upgrades } },
      firePower: 1,
    },
  };
};
