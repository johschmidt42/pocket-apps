import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 15 (Bugfight 76.0 to 77.1). The other fields go through as they are. */
const v15 = z.looseObject({ setup: z.looseObject({}) });

/**
 * Version 16: the free play has talismans (`setup.talismans`, the user's wish, 2026-12-17: to test them). An old file
 * gets none: the free play was without talismans.
 */
export const toV16: Migration = (data) => {
  const old = v15.parse(data);
  return { ...old, setup: { ...old.setup, talismans: [] } };
};
