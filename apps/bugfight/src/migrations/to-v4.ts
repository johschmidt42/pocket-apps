import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 3 (Bugfight 31.0 to 36.0): the setup, the records and the progress of the campaign. */
const v3 = z.object({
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
});

/** Version 4 adds the volume of the sound: the music and the sounds at their full volume, and not muted. */
export const toV4: Migration = (data) => {
  const old = v3.parse(data);
  return { ...old, sound: { music: 1, effects: 1, muted: false } };
};
