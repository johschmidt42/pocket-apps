import { changeGroups } from "./facts.ts";
import type { Business, Fact, Group } from "./schema.ts";
import { dayLimits } from "./values.ts";

/** The facts with the same labels and no values: the start of a new state. */
function emptyFacts(facts: readonly Fact[], nextId: () => string): Fact[] {
  return facts.map((fact) => ({
    id: nextId(),
    label: fact.label,
    value: "",
    validFrom: null,
    note: "",
    documents: [],
    earlier: [],
  }));
}

/**
 * Starts a new state of the group `groupId`, for example after a change of the tax office. The
 * facts of today become the newest earlier state `stateId`. The group keeps the labels, with empty
 * values: the user fills them in next. `validFrom` is the first day of the new state.
 */
export function startNewState(
  data: Business,
  groupId: string,
  stateId: string,
  validFrom: string | null,
  nextId: () => string,
): Business {
  return changeGroups(data, (group) =>
    group.id === groupId
      ? {
          ...group,
          validFrom,
          facts: emptyFacts(group.facts, nextId),
          earlier: [
            { id: stateId, validFrom: group.validFrom, facts: group.facts },
            ...group.earlier,
          ],
        }
      : group,
  );
}

/**
 * Adds an empty earlier state `stateId` to the group `groupId`, as the oldest: the user fills in a
 * state that ended before they used the app. It has the labels of the facts of today.
 */
export function addEarlierState(
  data: Business,
  groupId: string,
  stateId: string,
  nextId: () => string,
): Business {
  return changeGroups(data, (group) =>
    group.id === groupId
      ? {
          ...group,
          earlier: [
            ...group.earlier,
            { id: stateId, validFrom: null, facts: emptyFacts(group.facts, nextId) },
          ],
        }
      : group,
  );
}

/** Sets the first day of a state. `stateId` is a group (its state of today) or an earlier state. */
export function changeStateDay(
  data: Business,
  stateId: string,
  validFrom: string | null,
): Business {
  return changeGroups(data, (group) => ({
    ...group,
    validFrom: group.id === stateId ? validFrom : group.validFrom,
    earlier: group.earlier.map((state) => (state.id === stateId ? { ...state, validFrom } : state)),
  }));
}

/** Removes an earlier state with all its facts. */
export function removeEarlierState(data: Business, stateId: string): Business {
  return changeGroups(data, (group) => ({
    ...group,
    earlier: group.earlier.filter((state) => state.id !== stateId),
  }));
}

/** The first days of all states of the group, the newest first: today, then the earlier states. */
function stateDays(group: Group): (string | null)[] {
  return [group.validFrom, ...group.earlier.map((state) => state.validFrom)];
}

/**
 * The days between which the first day of a state must lie, so that the states stay in order.
 * `stateId` is the group (its state of today) or one of its earlier states. `null`: no limit.
 */
export function stateDayLimits(
  group: Group,
  stateId: string,
): { min: string | null; max: string | null } {
  const position = group.id === stateId ? 0 : 1 + group.earlier.findIndex((s) => s.id === stateId);
  return dayLimits(stateDays(group), position);
}

/** The newest first day that the group knows: a new state cannot begin before it. */
export function newestStateDay(group: Group): string | null {
  return stateDays(group).find((day) => day !== null) ?? null;
}
