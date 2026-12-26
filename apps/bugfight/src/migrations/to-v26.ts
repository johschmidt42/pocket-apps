import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 25 (Bugfight 104.0). All fields go through as they are. */
const v25 = z.looseObject({});

/** Version 26: the difficulty of the campaign is a setting (`difficulty`). An old save game stays as it was: normal. */
export const toV26: Migration = (data) => ({ ...v25.parse(data), difficulty: "normal" });
