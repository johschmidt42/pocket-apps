import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 20 (Bugfight 93.0 and 93.1). The fields go through as they are. */
const v20 = z.looseObject({ setup: z.looseObject({}) });

/**
 * Version 21 (94.0): the free play has a step for its special weapon (`specialStep`): 0 is its plain strength, as before. The
 * last step gives each special weapon a feature (the user, 2026-12-22). The steps of the campaign stay as they are.
 */
export const toV21: Migration = (data) => {
  const old = v20.parse(data);
  return { ...old, setup: { ...old.setup, specialStep: 0 } };
};
