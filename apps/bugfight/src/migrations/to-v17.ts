import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 16 (Bugfight 78.0 to 83.0). The other fields go through as they are. */
const v16 = z.looseObject({ campaign: z.looseObject({}) });

/**
 * Version 17: the campaign knows the talismans that the workshops laid out for Seven (`campaign.seenTalismans`, the user's
 * wish, 2026-12-17: the workshop marks a talisman that he did not see yet). An old file does not know them: it gets none. Then
 * a talisman that he saw before is new one more time.
 */
export const toV17: Migration = (data) => {
  const old = v16.parse(data);
  return { ...old, campaign: { ...old.campaign, seenTalismans: [] } };
};
