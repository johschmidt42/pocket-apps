import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 1. Only the groups change. */
const v1 = z.looseObject({
  groups: z.array(z.looseObject({ allowances: z.array(z.unknown()) })),
});

/**
 * Version 2 has no lump sum per group. A comparison with the "Arbeitnehmer-Pauschbetrag" misled:
 * costs without a receipt (for example the home office) are not in the app. The migration
 * removes the field `allowances`.
 */
export const toV2: Migration = (data) => {
  const old = v1.parse(data);
  return {
    ...old,
    groups: old.groups.map((group) =>
      Object.fromEntries(Object.entries(group).filter(([key]) => key !== "allowances")),
    ),
  };
};
