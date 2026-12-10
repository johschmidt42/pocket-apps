import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/**
 * The data of schema version 8 (Bugfight 55.0 to 59.0): the setup with the fire power of the free play, the records,
 * the progress of the campaign with the upgrades of the workshop, the volume of the sound, the flow of the campaign,
 * and the limit of the frame rate.
 */
const v8 = z.object({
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
  }),
  sound: z.object({ music: z.number(), effects: z.number(), muted: z.boolean() }),
  flow: z.string(),
  frameLimit: z.string(),
});

/**
 * Version 9 (60.0): the spots of Seven stay from level to level in the campaign, and the player buys spots in the
 * workshop (the user's decision of 2026-12-10). An old save game starts with all 7 spots.
 */
export const toV9: Migration = (data) => {
  const old = v8.parse(data);
  return { ...old, campaign: { ...old.campaign, spots: 7 } };
};
