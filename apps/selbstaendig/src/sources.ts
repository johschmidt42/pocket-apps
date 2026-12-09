// Where a link goes (OneDrive, Google Drive, Dropbox or a web page), and the names for the
// screen: a link to a file in a storage is a document, each other link is a link.

/** A place for documents that the app knows, or "other" for each other web address. */
export type SourceKind = "onedrive" | "google-drive" | "dropbox" | "other";

/** The places that the app knows by the end of the host name of a link. */
const SOURCES: readonly (readonly [string, SourceKind])[] = [
  ["1drv.ms", "onedrive"],
  ["onedrive.live.com", "onedrive"],
  ["sharepoint.com", "onedrive"],
  ["drive.google.com", "google-drive"],
  ["docs.google.com", "google-drive"],
  ["dropbox.com", "dropbox"],
];

const SOURCE_NAMES: Record<Exclude<SourceKind, "other">, string> = {
  onedrive: "OneDrive",
  "google-drive": "Google Drive",
  dropbox: "Dropbox",
};

/** The host name of a web address without "www.", or `null` for a text that is no web address. */
function hostOf(link: string): string | null {
  return URL.canParse(link) ? new URL(link).hostname.replace(/^www\./, "") : null;
}

/** Where a link goes: OneDrive, Google Drive, Dropbox, or another place. */
export function sourceKind(link: string): SourceKind {
  const host = hostOf(link);
  if (host === null) return "other";
  return SOURCES.find(([end]) => host === end || host.endsWith(`.${end}`))?.[1] ?? "other";
}

/**
 * Where a link goes, as text: "OneDrive", "Google Drive", "Dropbox", or the host name of another
 * address ("example.com"). "": the text is no web address.
 */
export function sourceName(link: string): string {
  const kind = sourceKind(link);
  return kind === "other" ? (hostOf(link) ?? "") : SOURCE_NAMES[kind];
}

/** What a link is for the screen: a file in OneDrive, Google Drive or Dropbox, or another link. */
export type LinkKind = "document" | "link";

/** A link to a file in a storage is a document. A link to a web page is a link. */
export function linkKind(link: string): LinkKind {
  return sourceKind(link) === "other" ? "link" : "document";
}

/**
 * The documents and the links of a list as German text: "2 Dokumente · 1 Link", "1 Link". The
 * documents come first. "": the list is empty.
 */
export function documentsText(items: readonly { link: string }[], separator = " · "): string {
  const documents = items.filter((item) => linkKind(item.link) === "document").length;
  const links = items.length - documents;
  const parts = [];
  if (documents > 0) parts.push(documents === 1 ? "1 Dokument" : `${String(documents)} Dokumente`);
  if (links > 0) parts.push(links === 1 ? "1 Link" : `${String(links)} Links`);
  return parts.join(separator);
}
