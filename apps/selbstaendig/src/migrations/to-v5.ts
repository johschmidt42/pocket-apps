import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** A list of documents of schema version 4. */
const v4Documents = z.array(z.looseObject({ id: z.string() }));

/** An item of schema version 4 with documents: a fact, an earlier value, a partner, a project, a step. */
const v4Owner = { documents: v4Documents };

/** A fact of schema version 4, with its earlier values. */
const v4Fact = z.looseObject({ ...v4Owner, earlier: z.array(z.looseObject(v4Owner)) });

/** The facts of a group, a client or a platform of schema version 4, and of its earlier states. */
const v4Facts = {
  facts: z.array(v4Fact),
  earlier: z.array(z.looseObject({ facts: z.array(v4Fact) })),
};

/** The data of schema version 4: a document has no place in OneDrive. */
const v4 = z.object({
  groups: z.array(z.looseObject(v4Facts)),
  clients: z.array(z.looseObject({ ...v4Facts, ...v4Owner })),
  platforms: z.array(z.looseObject({ ...v4Facts, ...v4Owner })),
  projects: z.array(z.looseObject(v4Owner)),
  applications: z.array(z.looseObject({ steps: z.array(z.looseObject(v4Owner)) })),
});

/** The documents of an item, each with `oneDrive: null`. */
function withPlaces<T extends z.infer<z.ZodObject<typeof v4Owner>>>(owner: T): T {
  return { ...owner, documents: owner.documents.map((item) => ({ ...item, oneDrive: null })) };
}

/**
 * Version 5 gives each document the place of its file in OneDrive: the folder, the name of the
 * file and the result of the last check. Version 4 did not keep it: each document starts with
 * `null`, and the next check of the documents fills it.
 */
export const toV5: Migration = (data) => {
  const old = v4.parse(data);
  const upgradeFact = (fact: z.infer<typeof v4Fact>) => ({
    ...withPlaces(fact),
    earlier: fact.earlier.map(withPlaces),
  });
  const upgradeFacts = <T extends z.infer<z.ZodObject<typeof v4Facts>>>(item: T): T => ({
    ...item,
    facts: item.facts.map(upgradeFact),
    earlier: item.earlier.map((state) => ({ ...state, facts: state.facts.map(upgradeFact) })),
  });
  return {
    groups: old.groups.map(upgradeFacts),
    clients: old.clients.map((client) => withPlaces(upgradeFacts(client))),
    platforms: old.platforms.map((platform) => withPlaces(upgradeFacts(platform))),
    projects: old.projects.map(withPlaces),
    applications: old.applications.map((application) => ({
      ...application,
      steps: application.steps.map(withPlaces),
    })),
  };
};
