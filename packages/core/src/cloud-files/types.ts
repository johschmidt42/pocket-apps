// The files of the person in a cloud (OneDrive or Dropbox): the types that the dialogs and the
// apps use, and the parts that both clouds share. The requests are in `onedrive.ts` and
// `dropbox.ts`.

/** The clouds whose files an app can show, in the order of the screen. */
export const CLOUD_SERVICES = ["onedrive", "dropbox"] as const;

export type CloudService = (typeof CLOUD_SERVICES)[number];

/** The name of each cloud for the texts of the screen. */
export const SERVICE_NAMES: Record<CloudService, string> = {
  onedrive: "OneDrive",
  dropbox: "Dropbox",
};

/** A folder or a file in a cloud. */
export type CloudItem = {
  /** The ID in the cloud. It stays the same when the person renames or moves the item. */
  id: string;
  name: string;
  kind: "folder" | "file";
  /**
   * The web address that opens the item in the cloud, for the owner only. OneDrive: it has the
   * ID of the item, so it stays valid after a move. Dropbox: it has the path, so a move ends it.
   * Then `find` gives the new address.
   */
  link: string;
  /** The folder of the item, for example "/Dokumente/Finanzamt". "": the cloud did not tell. */
  folder: string;
};

/** A file that the person picked or uploaded, and the cloud where it is. */
export type PickedFile = Omit<CloudItem, "kind"> & { service: CloudService };

/** What an upload tells and what stops it. */
export type UploadOptions = {
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
};

/** A login for the files in a cloud. It runs in a window of its own. */
export type CloudLogin = {
  /** True with a valid login. */
  hasAccess: () => Promise<boolean>;
  /**
   * Opens the login in a window of its own. The window closes after the login. Call it in a click
   * handler. False: the browser blocked the window.
   */
  openLogin: () => boolean;
};

/**
 * What the dialogs need from a cloud. Tests give a fake (see `testing.ts`). The object is the
 * login to read the files; `uploadLogin` is the login to upload one.
 */
export type CloudFiles = CloudLogin & {
  service: CloudService;
  /** The items of a folder, the folders first, each kind by name. `null`: the top folder. */
  list: (folderId: string | null) => Promise<CloudItem[]>;
  /** The items in all folders that match the text, the best match first. */
  search: (text: string) => Promise<CloudItem[]>;
  /**
   * The ID of the file of a link, for `find`, or `null`. A link to OneDrive from the dialog or
   * from the address bar has it. A link from "Teilen" ("1drv.ms/…"), a web page and each link to
   * Dropbox have none: for Dropbox, the app keeps the ID of the picked file.
   */
  idOf: (link: string) => string | null;
  /**
   * The file as it is now: its name, its folder and its web address. `null`: the cloud has no
   * file with this ID, or the file is in the recycle bin.
   */
  find: (id: string) => Promise<CloudItem | null>;
  /**
   * Puts a file of the device into a folder below "Apps/Pocket Apps" in the cloud, for example
   * "selbstaendig/Dokumente". A file with the same name stays: the cloud gives the new file
   * another name. It gives the new file. `onProgress` gets how much of the file is sent, from 0
   * to 1. A `signal` that aborts stops the upload: then the promise fails with an `AbortError`,
   * and the cloud keeps no file.
   */
  upload: (file: File, folder: string, options?: UploadOptions) => Promise<CloudItem>;
  /** The login for `upload`. OneDrive has a login of its own for it, Dropbox uses the same one. */
  uploadLogin: CloudLogin;
};

/** The folders first, each kind by its name. */
export function foldersFirst(items: readonly CloudItem[]): CloudItem[] {
  return items.toSorted((a, b) =>
    a.kind === b.kind ? a.name.localeCompare(b.name, "de") : a.kind === "folder" ? -1 : 1,
  );
}

/**
 * A name that each cloud takes: OneDrive forbids the signs " * : < > ? / \ | and a dot or a space
 * at the end, and the program of Dropbox cannot write such a file on Windows. Each forbidden sign
 * becomes "_". "Rechnung 3/2026.pdf" gives "Rechnung 3_2026.pdf".
 */
export function cloudFileName(name: string): string {
  const clean = name.replace(/["*:<>?/\\|]/g, "_").replace(/[. ]+$/, "");
  return clean === "" ? "Datei" : clean;
}

/** The names of a folder path: "selbstaendig/Dokumente" gives "selbstaendig" and "Dokumente". */
export function pathParts(path: string): string[] {
  return path.split("/").filter((part) => part !== "");
}
