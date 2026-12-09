import type { OneDriveFiles, OneDriveItem } from "./files.ts";

/** A folder of the fake OneDrive: the names of its files, and its folders by name. */
export type FakeFolder = { files?: readonly string[]; folders?: Record<string, FakeFolder> };

/** The fake OneDrive of a test, and what the test can change. */
export type FakeOneDriveFiles = OneDriveFiles & {
  /** True while the person is logged in. A login in the window sets it, if `loginWorks` is true. */
  access: boolean;
  /** False: the person closes the window of the login without a login. */
  loginWorks: boolean;
  /** False: the browser blocks the window of the login. */
  windowOpens: boolean;
  /** A German error message: each request fails with it. `null`: the requests work. */
  failure: string | null;
};

/**
 * A OneDrive in memory for unit tests of an app that shows `OneDriveFileDialog`. The ID of an item
 * is its path ("/Dokumente/Vertrag.pdf"), and its link is `https://onedrive.example` plus the path.
 */
export function fakeOneDriveFiles(
  root: FakeFolder,
  options: { access?: boolean } = {},
): FakeOneDriveFiles {
  function itemsOf(folder: FakeFolder, path: string): OneDriveItem[] {
    const item = (name: string, kind: OneDriveItem["kind"]): OneDriveItem => ({
      id: `${path}/${name}`,
      name,
      kind,
      link: `https://onedrive.example${encodeURI(`${path}/${name}`)}`,
      folder: path || "/",
    });
    return [
      ...Object.keys(folder.folders ?? {}).map((name) => item(name, "folder")),
      ...(folder.files ?? []).map((name) => item(name, "file")),
    ];
  }

  /** The folder at the path, for example "/Dokumente". */
  function folderAt(path: string): FakeFolder {
    return path
      .split("/")
      .filter((name) => name !== "")
      .reduce<FakeFolder>((folder, name) => folder.folders?.[name] ?? {}, root);
  }

  function allItems(folder: FakeFolder, path: string): OneDriveItem[] {
    return [
      ...itemsOf(folder, path),
      ...Object.entries(folder.folders ?? {}).flatMap(([name, child]) =>
        allItems(child, `${path}/${name}`),
      ),
    ];
  }

  const fake: FakeOneDriveFiles = {
    access: options.access ?? true,
    loginWorks: true,
    windowOpens: true,
    failure: null,
    hasAccess: () => Promise.resolve(fake.access),
    openLogin: () => {
      if (fake.windowOpens && fake.loginWorks) fake.access = true;
      return fake.windowOpens;
    },
    list: (folderId) =>
      fake.failure === null
        ? Promise.resolve(itemsOf(folderAt(folderId ?? ""), folderId ?? ""))
        : Promise.reject(new Error(fake.failure)),
    search: (text) =>
      fake.failure === null
        ? Promise.resolve(
            allItems(root, "").filter((item) =>
              item.name.toLowerCase().includes(text.toLowerCase()),
            ),
          )
        : Promise.reject(new Error(fake.failure)),
  };
  return fake;
}
