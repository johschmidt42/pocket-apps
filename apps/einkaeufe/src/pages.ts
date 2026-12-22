// The sub-pages of the app. `useSubPage()` keeps the page in the hash of the URL.

/** The form of a new purchase. */
export const NEW_PAGE = "neu";

/** The page to manage the groups. */
export const GROUPS_PAGE = "gruppen";

const EDIT_PREFIX = "bearbeiten-";

/** The form of a saved purchase. */
export function editPage(purchaseId: string): string {
  return `${EDIT_PREFIX}${purchaseId}`;
}

export type Page =
  | { kind: "main" }
  | { kind: "new" }
  | { kind: "groups" }
  | { kind: "edit"; purchaseId: string }
  | { kind: "purchase"; purchaseId: string };

/** The page of a hash value. Any other value is the ID of a purchase. */
export function pageOf(page: string | null): Page {
  if (page === null) return { kind: "main" };
  if (page === NEW_PAGE) return { kind: "new" };
  if (page === GROUPS_PAGE) return { kind: "groups" };
  if (page.startsWith(EDIT_PREFIX)) {
    return { kind: "edit", purchaseId: page.slice(EDIT_PREFIX.length) };
  }
  return { kind: "purchase", purchaseId: page };
}
