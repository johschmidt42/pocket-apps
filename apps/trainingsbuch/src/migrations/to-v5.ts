import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 4. Only the results change. */
const v4 = z.looseObject({
  results: z.array(z.looseObject({})),
});

/**
 * Version 5 keeps the chat with the AI that led to a result (`aiChat`). Version 4 kept no chat,
 * so the migration sets it to `null`.
 */
export const toV5: Migration = (data) => {
  const old = v4.parse(data);
  return {
    ...old,
    results: old.results.map((result) => ({ ...result, aiChat: null })),
  };
};
