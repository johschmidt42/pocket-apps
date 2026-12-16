import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 14 (Bugfight 71.0 to 75.0). The other fields go through as they are. */
const v14 = z.looseObject({ setup: z.looseObject({}) });

/**
 * Version 15: the look of Seven is a setting (`sevenLook`, the user's wish, 2026-12-16): his new look after his design
 * sheet, or his classic look. An old file gets the new look, the look of a new game.
 */
export const toV15: Migration = (data) => {
  const old = v14.parse(data);
  return { ...old, sevenLook: "new" };
};
