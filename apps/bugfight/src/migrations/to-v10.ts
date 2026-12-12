import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/**
 * The data of schema version 9 (Bugfight 60.0 to 64.1): the setup with the fire power of the free play, the records,
 * the progress of the campaign with the upgrades of the workshop and the spots of Seven, the volume of the sound, the
 * flow of the campaign, and the limit of the frame rate.
 */
const v9 = z.object({
  setup: z.object({
    round: z.object({
      fight: z.string(),
      boss: z.string(),
      waves: z.array(z.array(z.string())),
      settings: z.object({
        amount: z.string(),
        toughness: z.string(),
        pollen: z.string(),
        drops: z.string(),
      }),
    }),
    scene: z.string(),
    primary: z.string(),
    special: z.string(),
    sevenColor: z.string(),
    firePower: z.number(),
  }),
  records: z.object({ games: z.number(), wins: z.number(), bestPollen: z.number() }),
  campaign: z.object({
    cleared: z.array(z.string()),
    pollen: z.number(),
    upgrades: z.object({ strength: z.number(), magazine: z.number() }),
    spots: z.number(),
  }),
  sound: z.object({ music: z.number(), effects: z.number(), muted: z.boolean() }),
  flow: z.string(),
  frameLimit: z.string(),
});

/**
 * Version 10 (65.0): the ways of the forks of the "Kernspucker" (the user's decision of 2026-12-12): the core of the
 * stones, the barrel and the drum. An old save game has no fork yet: the plain stones, one barrel and the plain drum.
 */
export const toV10: Migration = (data) => {
  const old = v9.parse(data);
  return {
    ...old,
    campaign: { ...old.campaign, forks: { core: "plain", barrel: "single", drum: "plain" } },
  };
};
