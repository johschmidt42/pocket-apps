import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** A fact of schema version 1. Only its list of earlier values matters here. */
const v1Fact = z.looseObject({ earlier: z.array(z.looseObject({})) });

/** A group, a client or a platform of schema version 1. Only the list of facts matters here. */
const v1Group = z.looseObject({ facts: z.array(v1Fact) });

/** The data of schema version 1: a group has only the facts of today. */
const v1 = z.object({
  groups: z.array(v1Group),
  clients: z.array(v1Group),
  platforms: z.array(v1Group),
  projects: z.array(z.unknown()),
});

/**
 * Version 2 keeps more of the past:
 *
 * - Each group gets earlier states: the facts that the group had before a change of the whole
 *   entry, for example the tax office before a move. An old group has no earlier state, and the
 *   first day of its facts of today is not known.
 * - Each earlier value of a fact gets its own link and note. An old earlier value has none.
 */
export const toV2: Migration = (data) => {
  const old = v1.parse(data);
  const upgradeGroup = (group: z.infer<typeof v1Group>) => ({
    ...group,
    facts: group.facts.map((fact) => ({
      ...fact,
      earlier: fact.earlier.map((earlier) => ({ ...earlier, link: "", note: "" })),
    })),
    validFrom: null,
    earlier: [],
  });
  return {
    groups: old.groups.map(upgradeGroup),
    clients: old.clients.map(upgradeGroup),
    platforms: old.platforms.map(upgradeGroup),
    projects: old.projects,
  };
};
