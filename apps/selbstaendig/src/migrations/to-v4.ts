import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 3: it has no applications. */
const v3 = z.object({
  groups: z.array(z.unknown()),
  clients: z.array(z.unknown()),
  platforms: z.array(z.unknown()),
  projects: z.array(z.unknown()),
});

/** Version 4 adds the list of applications. It starts empty. */
export const toV4: Migration = (data) => ({ ...v3.parse(data), applications: [] });
