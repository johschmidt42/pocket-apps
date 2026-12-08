import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** A value of schema version 2 with its one link: a fact, or an earlier value of a fact. */
const v2Linked = { id: z.string(), link: z.string() };

/** A fact of schema version 2. */
const v2Fact = z.looseObject({ ...v2Linked, earlier: z.array(z.looseObject(v2Linked)) });

/** A group, a client or a platform of schema version 2, with its earlier states. */
const v2Group = z.looseObject({
  facts: z.array(v2Fact),
  earlier: z.array(z.looseObject({ facts: z.array(v2Fact) })),
});

/** The data of schema version 2: a fact and an earlier value have one link, or an empty text. */
const v2 = z.object({
  groups: z.array(v2Group),
  clients: z.array(v2Group),
  platforms: z.array(v2Group),
  projects: z.array(z.unknown()),
});

/**
 * The one link of version 2 as the list of documents of version 3. The link had no name: the
 * document gets the name "Dokument", and the user gives it a better one.
 */
function withDocuments<T extends { id: string; link: string }>({ link, ...rest }: T) {
  const documents =
    link === "" ? [] : [{ id: `doc-${rest.id}`, title: "Dokument", link, note: "" }];
  return { ...rest, documents };
}

/**
 * Version 3 gives each fact and each earlier value a list of documents in place of the one link:
 * a value can have several documents, and each document has a name.
 */
export const toV3: Migration = (data) => {
  const old = v2.parse(data);
  const upgradeFact = (fact: z.infer<typeof v2Fact>) => ({
    ...withDocuments(fact),
    earlier: fact.earlier.map(withDocuments),
  });
  const upgradeGroup = (group: z.infer<typeof v2Group>) => ({
    ...group,
    facts: group.facts.map(upgradeFact),
    earlier: group.earlier.map((state) => ({ ...state, facts: state.facts.map(upgradeFact) })),
  });
  return {
    groups: old.groups.map(upgradeGroup),
    clients: old.clients.map(upgradeGroup),
    platforms: old.platforms.map(upgradeGroup),
    projects: old.projects,
  };
};
