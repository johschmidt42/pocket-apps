import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/**
 * The data of schema version 10 (Bugfight 65.0): the setup, the records, the progress of the campaign with the ways of
 * the forks and the grains of each level, the sound, the flow of the campaign, and the limit of the frame rate. Only the
 * progress changes: the other fields go through as they are.
 */
const v10 = z.looseObject({
  campaign: z.object({
    cleared: z.array(z.string()),
    pollen: z.number(),
    upgrades: z.object({ strength: z.number(), magazine: z.number() }),
    spots: z.number(),
    forks: z.object({ core: z.string(), barrel: z.string(), drum: z.string() }),
    earned: z.record(z.string(), z.number()),
  }),
});

/** The ways of the forks of 65.0. The other values of a part ("plain", "single") are no ways. */
const WAYS = ["pierce", "split", "double", "long"];

/**
 * Version 11 (66.0, the user's wishes of 2026-12-13):
 * - The upgrades of the special weapon: none bought yet.
 * - `ways`: the ways that the player owns, with their steps. He has the ways that he used, each at its first step.
 * - The special weapons: he has the chestnut rocket. One place. The talismans: none, two places.
 * - `shelf`: no workshop is open.
 */
export const toV11: Migration = (data) => {
  const old = v10.parse(data);
  const { upgrades, forks } = old.campaign;
  const used = [forks.core, forks.barrel].filter((way) => WAYS.includes(way));
  return {
    ...old,
    campaign: {
      ...old.campaign,
      upgrades: { ...upgrades, blast: 0, charges: 0 },
      ways: Object.fromEntries(used.map((way) => [way, 1])),
      specials: { owned: ["rocket"], worn: ["rocket"], places: 1 },
      talismans: { owned: [], worn: [], places: 2 },
      shelf: null,
    },
  };
};
