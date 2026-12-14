import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/**
 * The data of schema version 11 (Bugfight 66.0): the setup, the records, the progress of the campaign with the ways, the
 * special weapons and the talismans, the sound, the flow of the campaign, and the limit of the frame rate. Only the forks
 * and the ways change: the other fields go through as they are.
 */
const v11 = z.looseObject({
  campaign: z.looseObject({
    forks: z.object({ core: z.string(), barrel: z.string(), drum: z.string() }),
    ways: z.record(z.string(), z.number()),
  }),
});

/** The coatings: in version 11, they were kinds of stones, as "pierce" and "split". */
const COATS = ["chili", "resin"];
/** The kinds of stones that stay. */
const CORES = ["pierce", "split"];

/**
 * Version 12 (the user's wish of 2026-12-14): the coating of the stones is its own choice beside the kind of the stones.
 * - `forks.coat`: "none".
 * - Version 11 allowed "chili" and "resin" as a kind of stone, but no workshop sold them. If a file has one, Seven keeps it
 *   as the coating with its step, on the kind of stones that he owns (the first one), or on plain stones.
 */
export const toV12: Migration = (data) => {
  const old = v11.parse(data);
  const { forks, ways } = old.campaign;
  const isCoat = COATS.includes(forks.core);
  const core = isCoat ? (CORES.find((way) => way in ways) ?? "plain") : forks.core;
  return {
    ...old,
    campaign: {
      ...old.campaign,
      forks: { ...forks, core, coat: isCoat ? forks.core : "none" },
      ways: isCoat ? { [forks.core]: 1, ...ways } : ways,
    },
  };
};
