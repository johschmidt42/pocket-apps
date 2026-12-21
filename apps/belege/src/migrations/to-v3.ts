import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 2. Only the receipts change. */
const v2 = z.looseObject({
  receipts: z.array(z.looseObject({})),
});

/**
 * Version 3 keeps the lines of an invoice that the user did not take, in the field `skipped`.
 * Version 2 did not keep them, so each receipt gets an empty list.
 */
export const toV3: Migration = (data) => {
  const old = v2.parse(data);
  return { ...old, receipts: old.receipts.map((receipt) => ({ ...receipt, skipped: [] })) };
};
