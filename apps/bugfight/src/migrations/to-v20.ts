import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The ways of the parts of the "Kernspucker" that Seven uses. Only the attachment (`top`) changes. */
const forks = z.looseObject({ top: z.string() });

/** The data of schema version 19 (Bugfight 90.0 to 92.0). The fields go through as they are. */
const v19 = z.looseObject({
  setup: z.looseObject({ gear: z.looseObject({ forks }) }),
  campaign: z.looseObject({ forks, ways: z.looseObject({ crank: z.number().optional() }) }),
});

/** The attachment of version 20: the sight in the place of the crank. */
const withSight = (old: z.infer<typeof forks>) => ({
  ...old,
  top: old.top === "crank" ? "sight" : old.top,
});

/**
 * Version 20 (93.0): the sight takes the place of the crank, the second way of the fork of the attachment (the user,
 * 2026-12-22). Who had the crank gets the sight with the same steps, in the campaign and in the free play.
 */
export const toV20: Migration = (data) => {
  const old = v19.parse(data);
  const { crank, ...ways } = old.campaign.ways;
  return {
    ...old,
    setup: {
      ...old.setup,
      gear: { ...old.setup.gear, forks: withSight(old.setup.gear.forks) },
    },
    campaign: {
      ...old.campaign,
      forks: withSight(old.campaign.forks),
      ways: crank === undefined ? ways : { ...ways, sight: crank },
    },
  };
};
