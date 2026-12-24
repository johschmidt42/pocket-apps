// The sub-pages of the app. `useSubPage()` keeps the page in the hash of the URL.

/** The form of a new order. */
export const NEW_PAGE = "neu";

const EDIT_PREFIX = "bearbeiten-";

/** The form of a saved order. */
export function editPage(orderId: string): string {
  return `${EDIT_PREFIX}${orderId}`;
}

export type Page =
  | { kind: "main" }
  | { kind: "new" }
  | { kind: "edit"; orderId: string }
  | { kind: "order"; orderId: string };

/** The page of a hash value. Any other value is the ID of an order. */
export function pageOf(page: string | null): Page {
  if (page === null) return { kind: "main" };
  if (page === NEW_PAGE) return { kind: "new" };
  if (page.startsWith(EDIT_PREFIX))
    return { kind: "edit", orderId: page.slice(EDIT_PREFIX.length) };
  return { kind: "order", orderId: page };
}
