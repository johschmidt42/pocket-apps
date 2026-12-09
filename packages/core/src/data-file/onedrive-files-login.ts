import type { CloudProvider } from "./cloud-login.ts";
import { ONEDRIVE } from "./onedrive-folder.ts";

/** Read access to the files of the person in OneDrive, and a refresh token. */
const SCOPE = "Files.Read offline_access";

/**
 * The login that lets the person pick a document in OneDrive (see `../onedrive-files/`). It uses
 * the app registration of the OneDrive storage, with read access to all files of the person. It
 * is not a storage: the data folder stays where it is, for example in Dropbox.
 */
export const ONEDRIVE_FILES: CloudProvider = {
  ...ONEDRIVE,
  kind: "onedrive-files",
  storage: false,
  authorizeFields: { scope: SCOPE },
  refreshFields: { scope: SCOPE },
};
