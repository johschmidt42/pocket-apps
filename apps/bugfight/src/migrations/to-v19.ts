import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 18 (Bugfight 87.0 to 89.2). The fields go through as they are. */
const v18 = z.looseObject({ setup: z.looseObject({}), graphics: z.looseObject({}) });

/**
 * Version 19 (90.0): the aim of the barrels is a setting (`barrelAim`, the user's wish, 2026-12-21): straight, or the
 * swivel barrels that turn to the side to which Seven flies. An old file gets the straight barrels, as before. And the
 * setup keeps the parts of the "Kernspucker" in the free play (`setup.gear`, the user's wish, 2026-12-21): an old file
 * gets no way on any part, as the free play had before.
 */
export const toV19: Migration = (data) => {
  const old = v18.parse(data);
  return {
    ...old,
    setup: {
      ...old.setup,
      gear: {
        forks: { core: "plain", coat: "none", barrel: "single", drum: "plain", top: "none" },
        steps: { core: 1, coat: 1, barrel: 1, drum: 1, top: 1 },
      },
    },
    barrelAim: "straight",
  };
};
