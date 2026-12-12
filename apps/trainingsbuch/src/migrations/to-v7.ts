import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 6. The migration only adds two fields. */
const v6 = z.looseObject({ workouts: z.array(z.unknown()), results: z.array(z.unknown()) });

/**
 * Version 7 adds two lists of workout IDs: the favorites and the workouts that the user wants
 * to do next. Both start empty.
 */
export const toV7: Migration = (data) => ({ ...v6.parse(data), favorites: [], upNext: [] });
