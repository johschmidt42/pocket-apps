import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 3. Only the weight of the results changes. */
const v3 = z.looseObject({
  results: z.array(z.looseObject({ loadKg: z.number().nullable() })),
});

/**
 * Version 4 has several weights per result, each with its exercise: `loads` replaces `loadKg`.
 * Version 3 does not know the exercise of its one weight, so the migration sets it to `null`.
 */
export const toV4: Migration = (data) => {
  const old = v3.parse(data);
  return {
    ...old,
    results: old.results.map(({ loadKg, ...result }) => ({
      ...result,
      loads: loadKg === null ? [] : [{ exercise: null, kg: loadKg }],
    })),
  };
};
