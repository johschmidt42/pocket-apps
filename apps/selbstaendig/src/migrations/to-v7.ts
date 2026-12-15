import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 6: a project has no contact. */
const v6 = z.looseObject({
  projects: z.array(z.looseObject({ id: z.string() })),
});

/** Version 7 gives each project a contact: `contactId`. The old projects have none: `null`. */
export const toV7: Migration = (data) => {
  const old = v6.parse(data);
  return { ...old, projects: old.projects.map((project) => ({ ...project, contactId: null })) };
};
