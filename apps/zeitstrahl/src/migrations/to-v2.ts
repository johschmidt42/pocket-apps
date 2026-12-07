import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** A timeline of schema version 1. The migration does not change the entries. */
const timelineV1 = z.object({
  id: z.string(),
  name: z.string(),
  scale: z.string(),
  trunk: z.string(),
  entries: z.array(z.unknown()),
});

/** The data of schema version 1 (Zeitstrahl 2.6). */
const v1 = z.object({
  timelines: z.array(timelineV1),
  activeTimelineId: z.string(),
});

/**
 * Version 2 gives each timeline an orientation: `vertical` or `horizontal`. The timelines of
 * version 1 were all vertical.
 */
export const toV2: Migration = (data) => {
  const old = v1.parse(data);
  return {
    ...old,
    timelines: old.timelines.map((timeline) => ({ ...timeline, orientation: "vertical" })),
  };
};
