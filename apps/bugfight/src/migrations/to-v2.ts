import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The round of schema version 1: its waves and its settings, without the boss fights. */
const roundV1 = z.object({
  waves: z.array(z.array(z.string())),
  settings: z.object({
    amount: z.string(),
    toughness: z.string(),
    pollen: z.string(),
    upgrades: z.string(),
  }),
});

/** The data of schema version 1 (Bugfight 28.0). */
const v1 = z.object({
  setup: z.object({
    round: roundV1,
    scene: z.string(),
    primary: z.string(),
    special: z.string(),
    sevenColor: z.string(),
  }),
  records: z.object({ games: z.number(), wins: z.number(), bestPollen: z.number() }),
});

/**
 * Version 2 adds the boss fights to the round: `fight` (its waves or a boss) and `boss`. An old round fights its
 * waves, and its boss is the first boss, the big caterpillar.
 */
export const toV2: Migration = (data) => {
  const old = v1.parse(data);
  return {
    ...old,
    setup: { ...old.setup, round: { fight: "waves", boss: "bigcaterpillar", ...old.setup.round } },
  };
};
