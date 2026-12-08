import type { Business, Fact, Group } from "./schema.ts";
import { rangeText } from "./values.ts";

/** A random ID. Works without a secure context, also under file://. */
export function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** The fields of a fact that the user types. */
export type FactInput = Pick<Fact, "label" | "value" | "validFrom" | "link" | "note">;

/** A list of groups in the data file: the master data (`groups`), the clients or the platforms. */
export type ListName = "groups" | "clients" | "platforms";

/** Changes the groups of all lists. A partner keeps its other fields. An ID is in one list only. */
function changeGroups(data: Business, change: <T extends Group>(group: T) => T): Business {
  return {
    ...data,
    groups: data.groups.map(change),
    clients: data.clients.map(change),
    platforms: data.platforms.map(change),
  };
}

function changeFacts(data: Business, change: (facts: readonly Fact[]) => Fact[]): Business {
  return changeGroups(data, (group) => ({ ...group, facts: change(group.facts) }));
}

/** True if the fact has a value. */
export function hasValue(fact: Fact): boolean {
  return fact.value.trim() !== "";
}

// Groups

/** Adds an empty group at the end of the list `list`. */
export function addGroup(data: Business, list: ListName, id: string, title: string): Business {
  const group = { id, title, facts: [] };
  if (list === "groups") return { ...data, groups: [...data.groups, group] };
  const partner = { ...group, contacts: [], documents: [] };
  return list === "clients"
    ? { ...data, clients: [...data.clients, partner] }
    : { ...data, platforms: [...data.platforms, partner] };
}

export function renameGroup(data: Business, groupId: string, title: string): Business {
  return changeGroups(data, (group) => (group.id === groupId ? { ...group, title } : group));
}

/** Removes a group with all its facts. A project of a removed client or platform loses the link. */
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
  };
}

// Facts

/** Adds a fact at the end of the group `groupId`. */
export function addFact(data: Business, groupId: string, id: string, input: FactInput): Business {
  return changeGroups(data, (group) =>
    group.id === groupId
      ? { ...group, facts: [...group.facts, { ...input, id, earlier: [] }] }
      : group,
  );
}

/**
 * Changes the fact `factId`.
 *
 * `keepOldValueAs` is the ID for the old value in the list of earlier values. Give it for a real
 * change, for example a new address after a move: the old value stays visible with its first day.
 * `null` corrects the fact, for example a typing error: the old value goes away. An empty old
 * value never goes into the list.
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
      const keep = keepOldValueAs !== null && hasValue(fact);
      return {
        ...fact,
        ...input,
        earlier: keep
          ? [{ id: keepOldValueAs, value: fact.value, validFrom: fact.validFrom }, ...fact.earlier]
          : fact.earlier,
      };
    }),
  );
}

export function removeFact(data: Business, factId: string): Business {
  return changeFacts(data, (facts) => facts.filter((fact) => fact.id !== factId));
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

/**
 * The time of the earlier value `index` of a fact as text, for example "01.02.2024 bis 01.09.2026".
 * An earlier value ends on the first day of the next value. "Früher": no day is known.
 */
export function earlierRangeText(fact: Fact, index: number): string {
  const until = index === 0 ? fact.validFrom : (fact.earlier[index - 1]?.validFrom ?? null);
  return rangeText(fact.earlier[index]?.validFrom ?? null, until) || "Früher";
}

/** The fact with the ID `factId`, or `null`. */
export function findFact(data: Business, factId: string): Fact | null {
  for (const group of [...data.groups, ...data.clients, ...data.platforms]) {
    const fact = group.facts.find((candidate) => candidate.id === factId);
    if (fact) return fact;
  }
  return null;
}
