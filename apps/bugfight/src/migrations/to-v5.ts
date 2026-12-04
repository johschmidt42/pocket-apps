import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/**
 * The data of schema version 4 (Bugfight 37.0 to 45.1): the setup, the records, the progress of the campaign and the
 * volume of the sound.
 */
const v4 = z.object({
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
  campaign: z.object({ cleared: z.array(z.string()), pollen: z.number() }),
  sound: z.object({ music: z.number(), effects: z.number(), muted: z.boolean() }),
});

/** Version 5 adds the upgrades of the workshop to the progress of the campaign: none bought yet. */
export const toV5: Migration = (data) => {
  const old = v4.parse(data);
  return { ...old, campaign: { ...old.campaign, upgrades: { strength: 0, magazine: 0 } } };
};
