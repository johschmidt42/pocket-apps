// The sub-pages of the app. `useSubPage()` keeps the page in the hash of the URL.

/** The form of new statements. */
export const NEW_PAGE = "neu";

const PREFIXES = { account: "konto-", statement: "auszug-", edit: "bearbeiten-" } as const;

type ItemPage = keyof typeof PREFIXES;

export type Page = { kind: "main" } | { kind: "new" } | { kind: ItemPage; id: string };

/** The hash of an account, a statement, or the form of a saved statement. */
export function itemPage(kind: ItemPage, id: string): string {
  return `${PREFIXES[kind]}${id}`;
}

/** The page of a hash value. An unknown value is the main page. */
export function pageOf(page: string | null): Page {
  if (page === NEW_PAGE) return { kind: "new" };
  for (const kind of ["account", "statement", "edit"] as const) {
    const prefix = PREFIXES[kind];
    if (page?.startsWith(prefix)) return { kind, id: page.slice(prefix.length) };
  }
  return { kind: "main" };
}
