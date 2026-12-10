import type { CloudProvider } from "./cloud-login.ts";
import { ONEDRIVE } from "./onedrive-folder.ts";

/** Read access to the files of the person in OneDrive, and a refresh token. */
const READ_SCOPE = "Files.Read offline_access";

/** Write access to the app folder only, and a refresh token: the scope of the storage. */
const UPLOAD_SCOPE = "Files.ReadWrite.AppFolder offline_access";

/**
 * The login that lets the person pick and check a document in OneDrive (see
 * `../onedrive-files/`). It uses the app registration of the OneDrive storage, with read access to
 * all files of the person. It is not a storage: the data folder stays where it is, for example in
 * Dropbox.
 */
export const ONEDRIVE_FILES: CloudProvider = {
  ...ONEDRIVE,
  kind: "onedrive-files",
  storage: false,
  authorizeFields: { scope: READ_SCOPE },
  refreshFields: { scope: READ_SCOPE },
};

/**
 * The login that lets the person upload a file into the app folder in OneDrive. It is a login of
 * its own: Microsoft refused the consent for `Files.Read` and `Files.ReadWrite.AppFolder` in one
 * login ("Bad Request", 2026-12-10). It is not a storage either.
 */
export const ONEDRIVE_UPLOAD: CloudProvider = {
  ...ONEDRIVE,
  kind: "onedrive-upload",
  storage: false,
  authorizeFields: { scope: UPLOAD_SCOPE },
  refreshFields: { scope: UPLOAD_SCOPE },
};
