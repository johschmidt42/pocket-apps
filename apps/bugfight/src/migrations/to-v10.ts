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

/** The steps of the upgrades that the campaign has since 65.0. */
const MOST = { strength: 2, magazine: 1 };

/**
 * Version 10 (65.0, the user's decisions of 2026-12-12):
 * - The ways of the forks of the "Kernspucker": the core of the stones, the barrel and the drum. An old save game has no
 *   fork yet: the plain stones, one barrel and the plain drum.
 * - The grains that Seven earned in each level: not known in an old save game. Thus a won level gives its pollen once more.
 * - The campaign has fewer steps of the upgrades: more steps count as the last one.
 */
export const toV10: Migration = (data) => {
  const old = v9.parse(data);
  const { strength, magazine } = old.campaign.upgrades;
  return {
    ...old,
    campaign: {
      ...old.campaign,
      upgrades: {
        strength: Math.min(strength, MOST.strength),
        magazine: Math.min(magazine, MOST.magazine),
      },
      forks: { core: "plain", barrel: "single", drum: "plain" },
      earned: {},
    },
  };
};
