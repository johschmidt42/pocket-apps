import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 5. Only the photos of the chats change. */
const v5 = z.looseObject({
  results: z.array(
    z.looseObject({
      aiChat: z.array(z.looseObject({ photo: z.string().nullable() })).nullable(),
    }),
  ),
});

/**
 * Version 6 keeps the photos of a chat as extra files: the photo of a message changes from its
 * name to `{ name, file }`. Version 5 kept no photo, so the migration sets `file` to `null`.
 */
export const toV6: Migration = (data) => {
  const old = v5.parse(data);
  return {
    ...old,
    results: old.results.map((result) => ({
      ...result,
      aiChat:
        result.aiChat === null
          ? null
          : result.aiChat.map((turn) => ({
              ...turn,
              photo: turn.photo === null ? null : { name: turn.photo, file: null },
            })),
    })),
  };
};
