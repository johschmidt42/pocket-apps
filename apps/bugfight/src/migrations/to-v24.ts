import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 23 (Bugfight 100.0). The other fields go through as they are. */
const v23 = z.looseObject({
  setup: z.looseObject({
    gear: z.looseObject({
      forks: z.looseObject({}),
      steps: z.looseObject({}),
    }),
  }),
  campaign: z.looseObject({ forks: z.looseObject({}) }),
});

/**
 * Version 24: the trigger, a new part of the "Kernspucker" with two ways (the fork of chapter 8). Each save starts with the plain
 * trigger, in the campaign and in the free play.
 */
export const toV24: Migration = (data) => {
  const { setup, campaign, ...rest } = v23.parse(data);
  const { gear } = setup;
  return {
    ...rest,
    setup: {
      ...setup,
      gear: {
        ...gear,
        forks: { ...gear.forks, trigger: "plain" },
        steps: { ...gear.steps, trigger: 1 },
      },
    },
    campaign: { ...campaign, forks: { ...campaign.forks, trigger: "plain" } },
  };
};
