import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/**
 * The data of schema version 7 (Bugfight 53.0 to 54.2): the setup with the fire power of the free play, the records,
 * the progress of the campaign with the upgrades of the workshop, the volume of the sound, and the flow of the
 * campaign.
 */
const v7 = z.object({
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
});

/** Version 8 (55.0): the limit of the frame rate is a setting. "60" is the default (the user's choice). */
export const toV8: Migration = (data) => ({ ...v7.parse(data), frameLimit: "60" });
