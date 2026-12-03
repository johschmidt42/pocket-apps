import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 2 (Bugfight 29.0 and 30.0): the setup and the records. */
const v2 = z.object({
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
});

/** Version 3 adds the progress of the campaign: no level won yet, and no pollen. */
export const toV3: Migration = (data) => {
  const old = v2.parse(data);
  return { ...old, campaign: { cleared: [], pollen: 0 } };
};
