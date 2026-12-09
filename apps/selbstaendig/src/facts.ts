import type { Business, EarlierValue, Fact, Group } from "./schema.ts";
import { rangeText } from "./values.ts";

/** A random ID. Works without a secure context, also under file://. */
export function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** The fields of a fact that the user types. */
export type FactInput = Pick<Fact, "label" | "value" | "validFrom" | "note">;

/** The fields of an earlier value that the user types. */
export type EarlierValueInput = Pick<EarlierValue, "value" | "validFrom" | "note">;

/** A list of groups in the data file: the master data (`groups`), the clients or the platforms. */
export type ListName = "groups" | "clients" | "platforms";

/** Changes the groups of all lists. A partner keeps its other fields. An ID is in one list only. */
export function changeGroups(data: Business, change: <T extends Group>(group: T) => T): Business {
  return {
    ...data,
    groups: data.groups.map(change),
    clients: data.clients.map(change),
    platforms: data.platforms.map(change),
  };
}

/** Changes each list of facts: the facts of today of each group, and those of its earlier states. */
function changeFacts(data: Business, change: (facts: readonly Fact[]) => Fact[]): Business {
  return changeGroups(data, (group) => ({
    ...group,
    facts: change(group.facts),
    earlier: group.earlier.map((state) => ({ ...state, facts: change(state.facts) })),
  }));
}

/** The number of facts as German text, for the card of a group: "4 Angaben". */
export function factCountText(count: number): string {
  if (count === 0) return "Noch keine Angaben";
  return count === 1 ? "1 Angabe" : `${String(count)} Angaben`;
}

/** The number of documents as German text: "1 Dokument", "2 Dokumente". */
export function documentCountText(count: number): string {
  return count === 1 ? "1 Dokument" : `${String(count)} Dokumente`;
}

/** The number of earlier values as German text: "1 früherer Wert", "2 frühere Werte". */
export function earlierCountText(count: number): string {
  return count === 1 ? "1 früherer Wert" : `${String(count)} frühere Werte`;
}

/**
 * The documents and the earlier values of a fact as German text, for the question before a
 * removal: "2 Dokumente, 1 früherer Wert". Without documents and earlier values: "Dokumente".
 */
export function detailsText(documentCount: number, earlierCount: number): string {
  const parts = [];
  if (documentCount > 0) parts.push(documentCountText(documentCount));
  if (earlierCount > 0) parts.push(earlierCountText(earlierCount));
  return parts.length === 0 ? "Dokumente" : parts.join(", ");
}

/**
 * The question before the app removes `what`, for example a fact. It names the documents and the
 * earlier values that go away with it.
 */
export function removeQuestion(what: string, documentCount: number, earlierCount: number): string {
  const question = `${what} löschen?`;
  if (documentCount === 0 && earlierCount === 0) return question;
  return `${question} Das löscht auch: ${detailsText(documentCount, earlierCount)}.`;
}

/** True if the fact has a value. */
export function hasValue(fact: Fact): boolean {
  return fact.value.trim() !== "";
}

// Groups

/** Adds an empty group at the end of the list `list`. */
export function addGroup(data: Business, list: ListName, id: string, title: string): Business {
  const group = { id, title, validFrom: null, facts: [], earlier: [] };
  if (list === "groups") return { ...data, groups: [...data.groups, group] };
  const partner = { ...group, contacts: [], documents: [] };
  return list === "clients"
    ? { ...data, clients: [...data.clients, partner] }
    : { ...data, platforms: [...data.platforms, partner] };
}

export function renameGroup(data: Business, groupId: string, title: string): Business {
  return changeGroups(data, (group) => (group.id === groupId ? { ...group, title } : group));
}

/**
 * Removes a group with all its facts. A project of a removed client or platform loses the link,
 * and so does an application through a removed platform.
 */
export function removeGroup(data: Business, groupId: string): Business {
  return {
    ...data,
    groups: data.groups.filter((group) => group.id !== groupId),
    clients: data.clients.filter((group) => group.id !== groupId),
    platforms: data.platforms.filter((group) => group.id !== groupId),
    projects: data.projects.map((project) => ({
      ...project,
      clientId: project.clientId === groupId ? null : project.clientId,
      platformId: project.platformId === groupId ? null : project.platformId,
    })),
    applications: data.applications.map((application) => ({
      ...application,
      platformId: application.platformId === groupId ? null : application.platformId,
    })),
  };
}

// Facts

/** Adds a fact at the end of `ownerId`: a group (its facts of today) or an earlier state. */
export function addFact(data: Business, ownerId: string, id: string, input: FactInput): Business {
  const add = (owner: { id: string; facts: Fact[] }) =>
    owner.id === ownerId
      ? [...owner.facts, { ...input, id, documents: [], earlier: [] }]
      : owner.facts;
  return changeGroups(data, (group) => ({
    ...group,
    facts: add(group),
    earlier: group.earlier.map((state) => ({ ...state, facts: add(state) })),
  }));
}

/**
 * Changes the fact `factId`.
 *
 * `keepOldValueAs` is the ID for the old value in the list of earlier values. Give it for a real
 * change, for example a new address after a move: the old value stays visible with its first day,
 * its note and its documents, and the new value starts without documents. `null` corrects the
 * fact, for example a typing error: the old value goes away. An empty old value never goes into
 * the list.
 */
export function changeFact(
  data: Business,
  factId: string,
  input: FactInput,
  keepOldValueAs: string | null,
): Business {
  return changeFacts(data, (facts) =>
    facts.map((fact) => {
      if (fact.id !== factId) return fact;
      if (keepOldValueAs === null || !hasValue(fact)) return { ...fact, ...input };
      const { value, validFrom, note, documents } = fact;
      const old = { id: keepOldValueAs, value, validFrom, note, documents };
      return { ...fact, ...input, documents: [], earlier: [old, ...fact.earlier] };
    }),
  );
}

export function removeFact(data: Business, factId: string): Business {
  return changeFacts(data, (facts) => facts.filter((fact) => fact.id !== factId));
}

/** Changes one earlier value of the fact `factId`, for example its note. */
export function changeEarlierValue(
  data: Business,
  factId: string,
  earlierId: string,
  input: EarlierValueInput,
): Business {
  return changeFacts(data, (facts) =>
    facts.map((fact) =>
      fact.id === factId
        ? {
            ...fact,
            earlier: fact.earlier.map((earlier) =>
              earlier.id === earlierId ? { ...earlier, ...input } : earlier,
            ),
          }
        : fact,
    ),
  );
}

/** Removes one earlier value of the fact `factId`. */
export function removeEarlierValue(data: Business, factId: string, earlierId: string): Business {
  return changeFacts(data, (facts) =>
    facts.map((fact) =>
      fact.id === factId
        ? { ...fact, earlier: fact.earlier.filter((earlier) => earlier.id !== earlierId) }
        : fact,
    ),
  );
}

/** A fact with its earlier values, or a group with its earlier states. */
type WithEarlier = {
  validFrom: string | null;
  earlier: readonly { validFrom: string | null }[];
};

/**
 * The time of the earlier value `index` of a fact as text, for example "01.02.2024 bis 01.09.2026".
 * An earlier value ends on the first day of the next value. "Früher": no day is known. It also
 * gives the time of the earlier state `index` of a group.
 */
export function earlierRangeText(owner: WithEarlier, index: number): string {
  const until = index === 0 ? owner.validFrom : (owner.earlier[index - 1]?.validFrom ?? null);
  return rangeText(owner.earlier[index]?.validFrom ?? null, until) || "Früher";
}

/** All facts of the data file: the facts of today of each group and of its earlier states. */
export function allFacts(data: Business): Fact[] {
  return [...data.groups, ...data.clients, ...data.platforms].flatMap((group) => [
    ...group.facts,
    ...group.earlier.flatMap((state) => state.facts),
  ]);
}

/** The fact with the ID `factId`, or `null`. It can be a fact of an earlier state. */
export function findFact(data: Business, factId: string): Fact | null {
  return allFacts(data).find((fact) => fact.id === factId) ?? null;
}
