import { createDataFileStore, defineDataSchema } from "@pocket-apps/core/data-file";
import { z } from "zod";
import { DEFAULT_ROUND, roundSchema } from "./content/rounds.ts";
import { MOST_FIRE_POWER, PLAYER } from "./content/tuning.ts";
import { DEFAULT_SCENE, SCENES } from "./content/scenes.ts";
import { DEFAULT_SEVEN_COLOR, SEVEN_COLORS } from "./content/seven-colors.ts";
import {
  DEFAULT_PRIMARY,
  DEFAULT_SPECIAL,
  PRIMARY_WEAPONS,
  SPECIAL,
  SPECIAL_WEAPONS,
} from "./content/weapons.ts";
import {
  freeUpgradesSchema,
  NO_FREE_UPGRADES,
  powersSchema,
  upgradesSchema,
} from "./content/upgrades.ts";
import { forksSchema, freeGearSchema, NO_FREE_GEAR, waysSchema } from "./content/forks.ts";
import { slotsSchema } from "./content/slots.ts";
import { MOST_FREE_TALISMANS, TALISMANS } from "./content/talismans.ts";
import { toV2 } from "./migrations/to-v2.ts";
import { toV3 } from "./migrations/to-v3.ts";
import { toV4 } from "./migrations/to-v4.ts";
import { toV5 } from "./migrations/to-v5.ts";
import { toV6 } from "./migrations/to-v6.ts";
import { toV7 } from "./migrations/to-v7.ts";
import { toV8 } from "./migrations/to-v8.ts";
import { toV9 } from "./migrations/to-v9.ts";
import { toV10 } from "./migrations/to-v10.ts";
import { toV11 } from "./migrations/to-v11.ts";
import { toV12 } from "./migrations/to-v12.ts";
import { toV13 } from "./migrations/to-v13.ts";
import { toV14 } from "./migrations/to-v14.ts";
import { toV15 } from "./migrations/to-v15.ts";
import { toV16 } from "./migrations/to-v16.ts";
import { toV17 } from "./migrations/to-v17.ts";
import { toV18 } from "./migrations/to-v18.ts";
import { toV19 } from "./migrations/to-v19.ts";
import { toV20 } from "./migrations/to-v20.ts";
import { toV21 } from "./migrations/to-v21.ts";
import { toV22 } from "./migrations/to-v22.ts";
import { toV23 } from "./migrations/to-v23.ts";
import { toV24 } from "./migrations/to-v24.ts";
import { toV25 } from "./migrations/to-v25.ts";
import { toV26 } from "./migrations/to-v26.ts";
import { CAMPAIGN_FLOWS, NEW_PROGRESS } from "./content/campaign.ts";
import { giftsSchema } from "./content/gifts.ts";
import { FRAME_LIMITS } from "./content/frame-limits.ts";
import { DEFAULT_GRAPHICS, graphicsSchema } from "./content/graphics.ts";
import { DEFAULT_SEVEN_LOOK, SEVEN_LOOKS } from "./content/seven-looks.ts";
import { BARREL_AIMS, DEFAULT_BARREL_AIM } from "./content/barrel-aims.ts";
import { DEFAULT_DIFFICULTY, DIFFICULTIES } from "./content/difficulties.ts";

/**
 * The data file of Bugfight (`bugfight/bugfight.json` in the data folder).
 * - `setup`: the choices of the last game: the round (its waves and its settings), the location, the two weapons, the
 *   color of Seven, the fire power at the start of a game of the free play and the talismans of the free play (up to 3,
 *   since schema version 16), the parts of the "Kernspucker" in the free play (`gear`, since schema version 19) and the
 *   steps of the magazine and of the charges in the free play (`upgrades`, since schema version 19), and the step of the
 *   special weapon in the free play (`specialStep`, since schema version 21). The setup screen
 *   shows them again at the next start.
 * - `records`: the games, the games that Seven won, and the most pollen in one game.
 * - `campaign`: the progress in the campaign: the ids of the levels that the player won (`LEVEL_IDS` in
 *   `content/campaign.ts`), and the pollen that Seven has. An unknown id does no harm: the game asks only for the ids
 *   of its levels, and the steps of the upgrades of the workshop that the player bought (`content/upgrades.ts`), and the
 *   spots of Seven: they stay from level to level, and the player buys more in the workshop, and the ways of the forks
 *   of the "Kernspucker" that he uses (`forks`, with the coating of his stones, the attachment on his barrel and, since schema version 24, his trigger), all ways that he owns with their steps (`ways`, `content/forks.ts`), his
 *   special weapons and his talismans (`content/slots.ts`: what he owns, what he carries, and the places), `powers`: the steps of
 *   each special weapon, `gifts`: the gifts of the mentor (since schema version 23, `content/gifts.ts`), and `shelf`: the
 *   talismans that the game dealt for the workshop that he visits now (null: none open, `dealTalismans()`),
 *   `seenTalismans`: the talismans that the workshops laid out for him before (since schema version 17: the workshop marks the
 *   other ones as new), and
 *   `earned`: the grains that he earned in each level, by its id. A level gives its pollen only one time. `bonuses`: the
 *   ids of the levels in which he got the bonus for no damage and the bonus for all pollen (the map shows them).
 * - `sound`: the volume of the music and of the sounds, from 0 to 1, and if each one is on (the keys M and N).
 * - `flow`: the flow of the campaign, a setting (`CAMPAIGN_FLOWS` in `content/campaign.ts`).
 * - `frameLimit`: the limit of the frame rate, a setting (`content/frame-limits.ts`).
 * - `sevenLook`: the look of Seven, a setting (`content/seven-looks.ts`).
 * - `graphics`: the settings of the picture: the resolution, the glow and the counter of the frames (since schema
 *   version 18, `content/graphics.ts`).
 * - `barrelAim`: the aim of the barrels of the "Kernspucker", a setting: straight, or swivel (since schema version 19,
 *   `content/barrel-aims.ts`).
 * - `difficulty`: the difficulty of the campaign, a setting (since schema version 26, `content/difficulties.ts`).
 */
const setupSchema = z.object({
  round: roundSchema,
  scene: z.enum(SCENES),
  primary: z.enum(PRIMARY_WEAPONS),
  special: z.enum(SPECIAL_WEAPONS),
  specialStep: z.number().int().min(0).max(SPECIAL.featureStep),
  sevenColor: z.enum(SEVEN_COLORS),
  firePower: z.number().int().min(1).max(MOST_FIRE_POWER),
  talismans: z.array(z.enum(TALISMANS)).max(MOST_FREE_TALISMANS),
  gear: freeGearSchema,
  upgrades: freeUpgradesSchema,
});

const count = z.number().int().nonnegative();
const recordsSchema = z.object({ games: count, wins: count, bestPollen: count });

const campaignSchema = z.object({
  cleared: z.array(z.string()),
  pollen: count,
  upgrades: upgradesSchema,
  spots: z.number().int().min(1).max(PLAYER.spots),
  forks: forksSchema,
  ways: waysSchema,
  specials: slotsSchema(z.enum(SPECIAL_WEAPONS)),
  powers: powersSchema,
  talismans: slotsSchema(z.enum(TALISMANS)),
  gifts: giftsSchema,
  shelf: z.array(z.enum(TALISMANS)).nullable(),
  seenTalismans: z.array(z.enum(TALISMANS)),
  earned: z.record(z.string(), count),
  bonuses: z.object({ noDamage: z.array(z.string()), allPollen: z.array(z.string()) }),
});

const volume = z.number().min(0).max(1);
const soundSchema = z.object({
  music: volume,
  effects: volume,
  musicOn: z.boolean(),
  effectsOn: z.boolean(),
});

const bugfightSchema = z.object({
  setup: setupSchema,
  records: recordsSchema,
  campaign: campaignSchema,
  sound: soundSchema,
  flow: z.enum(CAMPAIGN_FLOWS),
  frameLimit: z.enum(FRAME_LIMITS),
  sevenLook: z.enum(SEVEN_LOOKS),
  graphics: graphicsSchema,
  barrelAim: z.enum(BARREL_AIMS),
  difficulty: z.enum(DIFFICULTIES),
});

export type BugfightData = z.infer<typeof bugfightSchema>;
export type SavedSetup = z.infer<typeof setupSchema>;
export type Records = z.infer<typeof recordsSchema>;
export type CampaignProgress = z.infer<typeof campaignSchema>;
export type SoundVolume = z.infer<typeof soundSchema>;
export type CampaignFlow = BugfightData["flow"];

export const schema = defineDataSchema<BugfightData>({
  app: "bugfight",
  validate: bugfightSchema,
  initial: () => ({
    setup: {
      round: DEFAULT_ROUND,
      scene: DEFAULT_SCENE,
      primary: DEFAULT_PRIMARY,
      special: DEFAULT_SPECIAL,
      specialStep: 0,
      sevenColor: DEFAULT_SEVEN_COLOR,
      firePower: 1,
      talismans: [],
      gear: NO_FREE_GEAR,
      upgrades: NO_FREE_UPGRADES,
    },
    records: { games: 0, wins: 0, bestPollen: 0 },
    campaign: NEW_PROGRESS,
    sound: { music: 1, effects: 1, musicOn: true, effectsOn: true },
    flow: "levels",
    frameLimit: "60",
    sevenLook: DEFAULT_SEVEN_LOOK,
    graphics: DEFAULT_GRAPHICS,
    barrelAim: DEFAULT_BARREL_AIM,
    difficulty: DEFAULT_DIFFICULTY,
  }),
  // Append new migrations at the end. Never change old ones.
  migrations: [
    toV2,
    toV3,
    toV4,
    toV5,
    toV6,
    toV7,
    toV8,
    toV9,
    toV10,
    toV11,
    toV12,
    toV13,
    toV14,
    toV15,
    toV16,
    toV17,
    toV18,
    toV19,
    toV20,
    toV21,
    toV22,
    toV23,
    toV24,
    toV25,
    toV26,
  ],
});

/**
 * The game also works without a data folder: then it saves nothing. It shows no card above the field: the settings
 * offer the storage ("Save game"), so that the field keeps its size.
 */
export const { DataFileProvider, useDataFile } = createDataFileStore(schema, {
  app: __POCKET_APP__,
  folderOptional: true,
  folderPrompt: "app",
});
