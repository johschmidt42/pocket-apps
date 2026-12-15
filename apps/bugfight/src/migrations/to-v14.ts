import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/**
 * The data of schema version 13 (Bugfight 70.0). Only the progress of the campaign changes: the other fields go through
 * as they are.
 */
const v13 = z.looseObject({ campaign: z.looseObject({}) });

/**
 * Version 14: the map shows the two bonuses of each won level (the user's wish, 2026-12-15): the bonus for no damage and
 * the bonus for all pollen (`campaign.bonuses`, the ids of the levels). An old file does not know which bonus the player
 * got in which level: both lists start empty. The map still shows both bonuses for a level that gave all its pollen
 * (`hasAllPollen()`): only one game with both bonuses gives that sum.
 */
export const toV14: Migration = (data) => {
  const old = v13.parse(data);
  return { ...old, campaign: { ...old.campaign, bonuses: { noDamage: [], allPollen: [] } } };
};
