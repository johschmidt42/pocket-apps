import type { OneDriveFiles, OneDriveItem } from "./files.ts";

/** A folder of the fake OneDrive: the names of its files, and its folders by name. */
export type FakeFolder = { files?: readonly string[]; folders?: Record<string, FakeFolder> };

/** The fake OneDrive of a test, and what the test can change. */
export type FakeOneDriveFiles = OneDriveFiles & {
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
};

/** The start of the link of each item of the fake OneDrive. */
const FAKE_ORIGIN = "https://onedrive.example";

/** The app folder of the fake OneDrive, as in OneDrive. `upload` puts the files below it. */
const APP_FOLDER = "/Apps/Pocket Apps";

/** A folder of the fake OneDrive that an upload can change. */
type Folder = { files: string[]; folders: Record<string, Folder> };

function copyFolder(folder: FakeFolder): Folder {
  return {
    files: [...(folder.files ?? [])],
    folders: Object.fromEntries(
      Object.entries(folder.folders ?? {}).map(([name, child]) => [name, copyFolder(child)]),
    ),
  };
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
 * A OneDrive in memory for unit tests of an app that shows `OneDriveFileDialog` or looks for files
 * with `find`. The ID of an item is its path ("/Dokumente/Vertrag.pdf"), and its link is
 * `https://onedrive.example` plus the path. Thus `find` finds a file only at its path: a test
 * gives a file that the person moved as a file at another path than the path of the old link.
 * `upload` puts a file into `/Apps/Pocket Apps` plus its folder, as OneDrive does.
 */
export function fakeOneDriveFiles(
  tree: FakeFolder,
  options: { access?: boolean; uploadAccess?: boolean } = {},
): FakeOneDriveFiles {
  // A copy: an upload changes it, and the tree of the test stays as it is.
  const root = copyFolder(tree);

  /** The item `name` of the folder at `path`. */
  function itemOf(path: string, name: string, kind: OneDriveItem["kind"]): OneDriveItem {
    return {
      id: `${path}/${name}`,
      name,
      kind,
      link: `${FAKE_ORIGIN}${encodeURI(`${path}/${name}`)}`,
      folder: path || "/",
    };
  }

  function itemsOf(folder: Folder, path: string): OneDriveItem[] {
    const item = (name: string, kind: OneDriveItem["kind"]) => itemOf(path, name, kind);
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

  function allItems(folder: Folder, path: string): OneDriveItem[] {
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

  const fake: FakeOneDriveFiles = {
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
    canFind: (link) => link.startsWith(`${FAKE_ORIGIN}/`),
    find: (link) =>
      answer(() => {
        const path = decodeURI(link.slice(FAKE_ORIGIN.length));
        const folder = path.slice(0, path.lastIndexOf("/"));
        return (
          itemsOf(folderAt(folder), folder).find(
            (item) => item.kind === "file" && item.id === path,
          ) ?? null
        );
      }),
    uploadLogin: {
      hasAccess: () => Promise.resolve(fake.uploadAccess),
      openLogin: () => {
        if (fake.windowOpens && fake.loginWorks) fake.uploadAccess = true;
        return fake.windowOpens;
      },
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
