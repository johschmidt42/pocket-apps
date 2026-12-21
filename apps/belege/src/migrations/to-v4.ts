import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 3. Only the lines of the receipts change. */
const v3 = z.looseObject({
  receipts: z.array(
    z.looseObject({
      items: z.array(z.looseObject({})),
      skipped: z.array(z.looseObject({})),
    }),
  ),
});

/** Version 4 has a photo for each line. The lines of version 3 have no photo: `null`. */
export const toV4: Migration = (data) => {
  const old = v3.parse(data);
  return {
    ...old,
    receipts: old.receipts.map((receipt) => ({
      ...receipt,
      items: receipt.items.map((item) => ({ ...item, photo: null })),
      skipped: receipt.skipped.map((item) => ({ ...item, photo: null })),
    })),
  };
};
