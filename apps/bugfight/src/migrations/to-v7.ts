import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/**
 * The data of schema version 6 (Bugfight 49.0 to 52.0): the setup with the fire power of the free play, the records,
 * the progress of the campaign with the upgrades of the workshop, and the volume of the sound.
 */
const v6 = z.object({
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
});

/**
 * Version 7 (53.0): the flow of the campaign is a setting. "levels": the player starts each level on the map, as
 * before. "journey": a part of the campaign is one flight, and its levels are checkpoints.
 */
export const toV7: Migration = (data) => ({ ...v6.parse(data), flow: "levels" });
