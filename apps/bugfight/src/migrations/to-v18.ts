import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 17 (Bugfight 84.0 to 86.13). The fields go through as they are. */
const v17 = z.looseObject({ sevenLook: z.string() });

/**
 * Version 18 (87.0): the settings of the picture (`graphics`: the resolution, the glow and the counter of the frames,
 * the user's wish, 2026-12-18). An old file gets the settings that the game had before: the auto resolution, the glow,
 * and no counter.
 */
export const toV18: Migration = (data) => {
  const old = v17.parse(data);
  return { ...old, graphics: { resolution: "auto", glow: true, showFps: false } };
};
