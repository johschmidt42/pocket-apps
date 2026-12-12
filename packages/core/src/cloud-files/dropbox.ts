// The files of the person in Dropbox, to pick a document, to find it again later and to upload
// one, over the Dropbox API. The login is in `../data-file/cloud-login.ts`, with the provider
// `DROPBOX_FILES` of `../data-file/dropbox-files-login.ts`.
import { z } from "zod";
import { createCloudSession, type CloudDeps } from "../data-file/cloud-login.ts";
import { DROPBOX_FILES } from "../data-file/dropbox-files-login.ts";
import { apiArg } from "../data-file/dropbox-folder.ts";
import {
  cloudFileName,
  foldersFirst,
  pathParts,
  type CloudFiles,
  type CloudItem,
} from "./types.ts";

const API = "https://api.dropboxapi.com/2/files";
const UPLOAD = "https://content.dropboxapi.com/2/files/upload";
/** The folder of the Pocket Apps in Dropbox: the storage of the data folder uses it too. */
const APP_FOLDER = "/Apps/Pocket Apps";
/** The largest file that one simple upload takes. */
const MAX_UPLOAD_BYTES = 150 * 1024 * 1024;
/** A folder with more items than this shows only its first items. The search finds the rest. */
const MAX_PAGES = 5;

const itemSchema = z.object({
  /** The answer to an upload has no tag: it is always a file. */
  ".tag": z.enum(["file", "folder"]).default("file"),
  id: z.string(),
  name: z.string(),
  path_display: z.string(),
});
const pageSchema = z.object({
  entries: z.array(z.unknown()),
  cursor: z.string(),
  has_more: z.boolean(),
});
const searchSchema = z.object({
  matches: z.array(z.object({ metadata: z.object({ metadata: z.unknown() }) })),
});
/** The body of an error answer (409), for example "path/not_found/". */
const errorSchema = z.object({ error_summary: z.string() });

/**
 * The web address that opens an item on dropbox.com: a file in the preview over its folder.
 * Dropbox has no address with the ID of a file that only the owner can open.
 */
export function dropboxLink(path: string, kind: CloudItem["kind"]): string {
  const parts = pathParts(path).map(encodeURIComponent);
  const name = kind === "file" ? parts.pop() : undefined;
  const folder = ["https://www.dropbox.com/home", ...parts].join("/");
  return name === undefined ? folder : `${folder}?preview=${name}`;
}

/** The items of an answer. An entry with another shape, for example a deleted file, is left out. */
function toItems(entries: readonly unknown[]): CloudItem[] {
  return entries.flatMap((entry) => {
    const parsed = itemSchema.safeParse(entry);
    if (!parsed.success) return [];
    const { id, name, path_display: path, ".tag": kind } = parsed.data;
    const folder = path.slice(0, path.lastIndexOf("/")) || "/";
    return [{ id, name, kind, link: dropboxLink(path, kind), folder }];
  });
}

/** The files of the person in Dropbox, with the login of the browser. `overrides` is only for tests. */
export function createDropboxFiles(overrides: Partial<CloudDeps> = {}): CloudFiles {
  const session = createCloudSession(DROPBOX_FILES, overrides);
  const login = {
    hasAccess: async () => (await session.queryAccess()) === "granted",
    openLogin: () => session.openLogin(),
  };

  const statusFailure = (response: Response) =>
    session.failure(`Dropbox hat mit dem Fehler ${String(response.status)} geantwortet.`);
  const shapeFailure = () => session.failure("Dropbox hat eine unerwartete Antwort geschickt.");

  function post(route: string, arg: unknown): Promise<Response> {
    return session.request(`${API}/${route}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(arg),
    });
  }

  /** The body of a good answer in the shape of the schema. */
  async function bodyOf<T>(response: Response, schema: z.ZodType<T>): Promise<T> {
    if (!response.ok) throw statusFailure(response);
    const parsed = schema.safeParse(await response.json().catch(() => null));
    if (!parsed.success) throw shapeFailure();
    return parsed.data;
  }

  return {
    service: "dropbox",
    ...login,
    list: async (folderId) => {
      let page = await bodyOf(
        await post("list_folder", { path: folderId ?? "", limit: 1000 }),
        pageSchema,
      );
      const entries = [...page.entries];
      for (let count = 1; page.has_more && count < MAX_PAGES; count += 1) {
        page = await bodyOf(
          await post("list_folder/continue", { cursor: page.cursor }),
          pageSchema,
        );
        entries.push(...page.entries);
      }
      return foldersFirst(toItems(entries));
    },
    search: async (text) => {
      // Only the names: the search in the content of the files gives matches that look random.
      const options = { max_results: 50, filename_only: true };
      const body = await bodyOf(await post("search_v2", { query: text, options }), searchSchema);
      return toItems(body.matches.map((match) => match.metadata.metadata));
    },
    idOf: () => null,
    find: async (id) => {
      const response = await post("get_metadata", { path: id });
      if (response.status === 409) {
        const error = errorSchema.safeParse(await response.json().catch(() => null));
        if (error.success && error.data.error_summary.startsWith("path/not_found")) return null;
        throw statusFailure(response);
      }
      const item = toItems([await bodyOf(response, z.unknown())])[0];
      if (item === undefined) throw shapeFailure();
      return item;
    },
    upload: async (file, folder, { onProgress = () => undefined, signal } = {}) => {
      if (file.size > MAX_UPLOAD_BYTES) {
        throw session.failure("Die Datei ist größer als 150 MB. Lade sie in Dropbox selbst hoch.");
      }
      const path = [APP_FOLDER, ...pathParts(folder), cloudFileName(file.name)].join("/");
      const response = await session.request(
        UPLOAD,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/octet-stream",
            "Dropbox-API-Arg": apiArg({ path, mode: "add", autorename: true }),
          },
          body: file,
          signal: signal ?? null,
        },
        onProgress,
      );
      const item = toItems([await bodyOf(response, z.unknown())])[0];
      if (item === undefined) throw shapeFailure();
      return item;
    },
    uploadLogin: login,
  };
}
