import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/**
 * The data of schema version 12 (Bugfight 68.0): the setup, the records, the progress of the campaign, the sound, the flow of
 * the campaign, and the limit of the frame rate. Only the forks change: the other fields go through as they are.
 */
const v12 = z.looseObject({
  campaign: z.looseObject({
    forks: z.object({ core: z.string(), coat: z.string(), barrel: z.string(), drum: z.string() }),
  }),
});

/** Version 13: the attachment on the barrel is a new part of the weapon. An old file has none: `forks.top` is "none". */
export const toV13: Migration = (data) => {
  const old = v12.parse(data);
  const { campaign } = old;
  return { ...old, campaign: { ...campaign, forks: { ...campaign.forks, top: "none" } } };
};
