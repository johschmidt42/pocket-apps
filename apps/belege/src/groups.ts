// Changes of the groups, their categories and their lump sums.

import type { Group, ReceiptData } from "./schema.ts";

/** The first category of a new group. The user renames it or adds more. */
export const FIRST_CATEGORY = "Allgemein";

function changeGroup(
  data: ReceiptData,
  groupId: string,
  change: (group: Group) => Group,
): ReceiptData {
  return {
    ...data,
    groups: data.groups.map((group) => (group.id === groupId ? change(group) : group)),
  };
}

/** Adds a group at the end, with one category and without a lump sum. */
export function addGroup(
  data: ReceiptData,
  ids: { groupId: string; categoryId: string },
  name: string,
): ReceiptData {
  return {
    ...data,
    groups: [
      ...data.groups,
      {
        id: ids.groupId,
        name: name.trim(),
        categories: [{ id: ids.categoryId, name: FIRST_CATEGORY }],
        allowances: [],
      },
    ],
  };
}

export function renameGroup(data: ReceiptData, groupId: string, name: string): ReceiptData {
  return changeGroup(data, groupId, (group) => ({ ...group, name: name.trim() }));
}

/** The number of receipts in a group. */
export function receiptsInGroup(data: ReceiptData, groupId: string): number {
  return data.receipts.filter((receipt) => receipt.groupId === groupId).length;
}

/** Why the group cannot go, or `null` if it can. */
export function whyKeepGroup(data: ReceiptData, groupId: string): string | null {
  if (data.groups.length === 1) return "Die letzte Gruppe bleibt.";
  const count = receiptsInGroup(data, groupId);
  if (count > 0)
    return `Die Gruppe hat ${count === 1 ? "einen Beleg" : `${String(count)} Belege`}.`;
  return null;
}

/** Removes a group. Call it only when `whyKeepGroup()` gives `null`. */
export function removeGroup(data: ReceiptData, groupId: string): ReceiptData {
  return { ...data, groups: data.groups.filter((group) => group.id !== groupId) };
}

export function addCategory(
  data: ReceiptData,
  groupId: string,
  category: { id: string; name: string },
): ReceiptData {
  return changeGroup(data, groupId, (group) => ({
    ...group,
    categories: [...group.categories, { id: category.id, name: category.name.trim() }],
  }));
}

export function renameCategory(
  data: ReceiptData,
  groupId: string,
  categoryId: string,
  name: string,
): ReceiptData {
  return changeGroup(data, groupId, (group) => ({
    ...group,
    categories: group.categories.map((category) =>
      category.id === categoryId ? { ...category, name: name.trim() } : category,
    ),
  }));
}

/** The number of receipt lines in a category. */
export function linesInCategory(data: ReceiptData, categoryId: string): number {
  return data.receipts
    .flatMap((receipt) => receipt.items)
    .filter((item) => item.categoryId === categoryId).length;
}

/** Why the category cannot go, or `null` if it can. */
export function whyKeepCategory(
  data: ReceiptData,
  group: Group,
  categoryId: string,
): string | null {
  if (group.categories.length === 1) return "Die letzte Kategorie einer Gruppe bleibt.";
  const count = linesInCategory(data, categoryId);
  if (count > 0) {
    return `Die Kategorie hat ${count === 1 ? "eine Position" : `${String(count)} Positionen`}.`;
  }
  return null;
}

/** Removes a category. Call it only when `whyKeepCategory()` gives `null`. */
export function removeCategory(
  data: ReceiptData,
  groupId: string,
  categoryId: string,
): ReceiptData {
  return changeGroup(data, groupId, (group) => ({
    ...group,
    categories: group.categories.filter((category) => category.id !== categoryId),
  }));
}

/** Sets the lump sum from `year` on. `null` removes the entry of this year. */
export function setAllowance(
  data: ReceiptData,
  groupId: string,
  year: number,
  amountCents: number | null,
): ReceiptData {
  return changeGroup(data, groupId, (group) => {
    const others = group.allowances.filter((allowance) => allowance.year !== year);
    const allowances = amountCents === null ? others : [...others, { year, amountCents }];
    return { ...group, allowances: allowances.toSorted((a, b) => a.year - b.year) };
  });
}
