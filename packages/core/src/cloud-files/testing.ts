import { dropboxLink } from "./dropbox.ts";
import type { CloudFiles, CloudItem, CloudService } from "./types.ts";

/** A folder of the fake cloud: the names of its files, and its folders by name. */
export type FakeFolder = { files?: readonly string[]; folders?: Record<string, FakeFolder> };

/** The fake cloud of a test, and what the test can change. */
export type FakeCloudFiles = CloudFiles & {
  /** True while the person is logged in. A login in the window sets it, if `loginWorks` is true. */
  access: boolean;
  /** The same for the login of the upload. */
  uploadAccess: boolean;
  /** False: the person closes the window of the login without a login. */
  loginWorks: boolean;
  /** False: the browser blocks the window of the login. */
  windowOpens: boolean;
  /** A German error message: each request fails with it. `null`: the requests work. */
  failure: string | null;
  /** Moves a file to another path, as the person does in the cloud. The file keeps its ID. */
  move: (from: string, to: string) => void;
};

/** The start of the link of each item of the fake OneDrive. */
const FAKE_ORIGIN = "https://onedrive.example";

/** The app folder of the fake cloud, as in the real one. `upload` puts the files below it. */
const APP_FOLDER = "/Apps/Pocket Apps";

/** A folder of the fake cloud that an upload can change. */
type Folder = { files: string[]; folders: Record<string, Folder> };

function copyFolder(folder: FakeFolder): Folder {
  return {
    files: [...(folder.files ?? [])],
    folders: Object.fromEntries(
      Object.entries(folder.folders ?? {}).map(([name, child]) => [name, copyFolder(child)]),
    ),
  };
}

/** The folder and the name of a path: "/Steuer/Brief.pdf" gives "/Steuer" and "Brief.pdf". */
function splitPath(path: string): { folder: string; name: string } {
  const cut = path.lastIndexOf("/");
  return { folder: path.slice(0, cut), name: path.slice(cut + 1) };
}

/** A name that the folder does not have yet: "Brief.pdf", else "Brief 1.pdf", "Brief 2.pdf". */
function freeName(folder: Folder, name: string): string {
  const dot = name.lastIndexOf(".");
  const [stem, ending] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""];
  let free = name;
  for (let number = 1; folder.files.includes(free); number += 1) {
    free = `${stem} ${String(number)}${ending}`;
  }
  return free;
}

/**
 * A cloud in memory for unit tests of an app that shows `CloudFileDialog` or looks for files with
 * `find`. The ID of an item is its path at the start ("/Dokumente/Vertrag.pdf"); `move` keeps the
 * ID. The link of an item of OneDrive is `https://onedrive.example` plus the ID, so it stays the
 * same after a move. The link of Dropbox is the real address with the path of today. `upload`
 * puts a file into `/Apps/Pocket Apps` plus its folder.
 */
export function fakeCloudFiles(
  service: CloudService,
  tree: FakeFolder,
  options: { access?: boolean; uploadAccess?: boolean } = {},
): FakeCloudFiles {
  // A copy: an upload changes it, and the tree of the test stays as it is.
  const root = copyFolder(tree);

  /** The IDs of the moved files, by the path of today. */
  const movedIds = new Map<string, string>();

  /** The item `name` of the folder at `path`. */
  function itemOf(path: string, name: string, kind: CloudItem["kind"]): CloudItem {
    const full = `${path}/${name}`;
    const id = movedIds.get(full) ?? full;
    return {
      id,
      name,
      kind,
      link: service === "dropbox" ? dropboxLink(full, kind) : `${FAKE_ORIGIN}${encodeURI(id)}`,
      folder: path || "/",
    };
  }

  function itemsOf(folder: Folder, path: string): CloudItem[] {
    const item = (name: string, kind: CloudItem["kind"]) => itemOf(path, name, kind);
    return [
      ...Object.keys(folder.folders).map((name) => item(name, "folder")),
      ...folder.files.map((name) => item(name, "file")),
    ];
  }

  /** The folder at the path, for example "/Dokumente". `create`: a missing folder comes new. */
  function folderAt(path: string, create = false): Folder {
    let folder = root;
    for (const name of path.split("/").filter((part) => part !== "")) {
      const child = folder.folders[name] ?? { files: [], folders: {} };
      if (create) folder.folders[name] = child;
      folder = child;
    }
    return folder;
  }

  function allItems(folder: Folder, path: string): CloudItem[] {
    return [
      ...itemsOf(folder, path),
      ...Object.entries(folder.folders).flatMap(([name, child]) =>
        allItems(child, `${path}/${name}`),
      ),
    ];
  }

  /** The result of a request: the value, or the failure of the test. */
  function answer<T>(value: () => T): Promise<T> {
    return fake.failure === null
      ? new Promise<T>((resolve) => {
          // An error of `value` fails the promise, as in a real request.
          resolve(value());
        })
      : Promise.reject(new Error(fake.failure));
  }

  const uploadLogin = {
    hasAccess: () => Promise.resolve(fake.uploadAccess),
    openLogin: () => {
      if (fake.windowOpens && fake.loginWorks) fake.uploadAccess = true;
      return fake.windowOpens;
    },
  };

  const fake: FakeCloudFiles = {
    service,
    access: options.access ?? true,
    uploadAccess: options.uploadAccess ?? true,
    loginWorks: true,
    windowOpens: true,
    failure: null,
    hasAccess: () => Promise.resolve(fake.access),
    openLogin: () => {
      if (fake.windowOpens && fake.loginWorks) fake.access = true;
      return fake.windowOpens;
    },
    list: (folderId) => answer(() => itemsOf(folderAt(folderId ?? ""), folderId ?? "")),
    search: (text) =>
      answer(() =>
        allItems(root, "").filter((item) => item.name.toLowerCase().includes(text.toLowerCase())),
      ),
    idOf: (link) =>
      service === "onedrive" && link.startsWith(`${FAKE_ORIGIN}/`)
        ? decodeURI(link.slice(FAKE_ORIGIN.length))
        : null,
    find: (id) =>
      answer(
        () => allItems(root, "").find((item) => item.kind === "file" && item.id === id) ?? null,
      ),
    uploadLogin,
    move: (from, to) => {
      const [source, target] = [splitPath(from), splitPath(to)];
      const files = folderAt(source.folder).files;
      files.splice(files.indexOf(source.name), 1);
      folderAt(target.folder, true).files.push(target.name);
      movedIds.set(to, movedIds.get(from) ?? from);
      movedIds.delete(from);
    },
    upload: (file, folder, { onProgress, signal } = {}) =>
      answer(() => {
        if (signal?.aborted === true)
          throw new DOMException("The upload was aborted.", "AbortError");
        onProgress?.(0.5);
        onProgress?.(1);
        const path = [APP_FOLDER, ...folder.split("/").filter((part) => part !== "")].join("/");
        const target = folderAt(path, true);
        const name = freeName(target, file.name);
        target.files.push(name);
        return itemOf(path, name, "file");
      }),
  };
  return fake;
}
