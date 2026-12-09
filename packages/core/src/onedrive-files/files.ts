// The files of the person in OneDrive, to pick a document: the items of a folder and a search,
// over Microsoft Graph. The login is in `../data-file/cloud-login.ts`, with the provider
// `ONEDRIVE_FILES` of `../data-file/onedrive-files-login.ts`.
import { z } from "zod";
import { createCloudSession, type CloudDeps } from "../data-file/cloud-login.ts";
import { ONEDRIVE_FILES } from "../data-file/onedrive-files-login.ts";

const GRAPH = "https://graph.microsoft.com/";
const DRIVE = `${GRAPH}v1.0/me/drive`;
const FIELDS = "$select=id,name,folder,file,webUrl,parentReference";
/** A folder with more items than this shows only its first items. The search finds the rest. */
const MAX_PAGES = 5;

/** A folder or a file in OneDrive. */
export type OneDriveItem = {
  id: string;
  name: string;
  kind: "folder" | "file";
  /**
   * The web address that opens the item in OneDrive, for the owner. It has the ID of the item, so
   * it stays the same when the person renames or moves the item.
   */
  link: string;
  /** The folder of the item, for example "/Dokumente/Finanzamt". "": OneDrive did not tell. */
  folder: string;
};

/** What the dialog needs from OneDrive. Tests give a fake (see `testing.ts`). */
export type OneDriveFiles = {
  /** True with a valid login. */
  hasAccess: () => Promise<boolean>;
  /**
   * Opens the login in a window of its own. The window closes after the login. Call it in a click
   * handler. False: the browser blocked the window.
   */
  openLogin: () => boolean;
  /** The items of a folder, the folders first, each kind by name. `null`: the top folder. */
  list: (folderId: string | null) => Promise<OneDriveItem[]>;
  /** The items in all folders that match the text, the best match first. */
  search: (text: string) => Promise<OneDriveItem[]>;
};

const itemSchema = z.object({
  id: z.string(),
  name: z.string(),
  webUrl: z.string(),
  folder: z.unknown().optional(),
  file: z.unknown().optional(),
  parentReference: z.object({ path: z.string().optional() }).optional(),
});
/**
 * One page of a list. A special item can have another shape, for example the personal vault. It
 * cannot be a document, so the list leaves it out and keeps the other items.
 */
const pageSchema = z.object({
  value: z.array(z.unknown()),
  "@odata.nextLink": z.string().optional(),
});

/** The folder of an item as text: "/drive/root:/Dokumente/Briefe%202024" gives "/Dokumente/Briefe 2024". */
function folderText(path: string | undefined): string {
  if (path === undefined) return "";
  const below = path.replace(/^.*?root:/, "");
  try {
    return decodeURIComponent(below) || "/";
  } catch {
    return below;
  }
}

function toItems(items: readonly z.infer<typeof itemSchema>[]): OneDriveItem[] {
  return (
    items
      // An item that is no folder and no file, for example a notebook, cannot be a document.
      .filter((item) => item.folder !== undefined || item.file !== undefined)
      .map((item) => ({
        id: item.id,
        name: item.name,
        kind: item.folder === undefined ? ("file" as const) : ("folder" as const),
        link: item.webUrl,
        folder: folderText(item.parentReference?.path),
      }))
  );
}

/** The folders first, each kind by its name. */
function foldersFirst(items: readonly OneDriveItem[]): OneDriveItem[] {
  return items.toSorted((a, b) =>
    a.kind === b.kind ? a.name.localeCompare(b.name, "de") : a.kind === "folder" ? -1 : 1,
  );
}

/** The files of the person in OneDrive, with the login of the browser. `overrides` is only for tests. */
export function createOneDriveFiles(overrides: Partial<CloudDeps> = {}): OneDriveFiles {
  const session = createCloudSession(ONEDRIVE_FILES, overrides);

  /** The items of the answers from `url` on: Graph gives a long list in pages. */
  async function pages(url: string): Promise<OneDriveItem[]> {
    const items: z.infer<typeof itemSchema>[] = [];
    let next: string | undefined = url;
    // The access token goes only to Graph, not to another address in an answer.
    for (let page = 0; next?.startsWith(GRAPH) === true && page < MAX_PAGES; page += 1) {
      const response = await session.request(next);
      if (!response.ok) {
        throw session.failure(
          `OneDrive hat mit dem Fehler ${String(response.status)} geantwortet.`,
        );
      }
      const parsed = pageSchema.safeParse(await response.json().catch(() => null));
      if (!parsed.success)
        throw session.failure("OneDrive hat eine unerwartete Antwort geschickt.");
      for (const value of parsed.data.value) {
        const item = itemSchema.safeParse(value);
        if (item.success) items.push(item.data);
      }
      next = parsed.data["@odata.nextLink"];
    }
    return toItems(items);
  }

  return {
    hasAccess: async () => (await session.queryAccess()) === "granted",
    openLogin: session.openLogin,
    list: async (folderId) => {
      const folder = folderId === null ? "root" : `items/${encodeURIComponent(folderId)}`;
      return foldersFirst(
        await pages(`${DRIVE}/${folder}/children?${FIELDS}&$top=200&$orderby=name`),
      );
    },
    search: (text) => {
      // A quote in the text is doubled: the text is inside quotes in the address.
      const query = encodeURIComponent(text.replaceAll("'", "''"));
      return pages(`${DRIVE}/root/search(q='${query}')?${FIELDS}&$top=50`);
    },
  };
}

let browserFiles: OneDriveFiles | null = null;

/** The OneDrive of the person in this browser. The first call makes it. */
export function browserOneDriveFiles(): OneDriveFiles {
  browserFiles ??= createOneDriveFiles();
  return browserFiles;
}
