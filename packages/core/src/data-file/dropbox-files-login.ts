import type { CloudProvider } from "./cloud-login.ts";
import { DROPBOX } from "./dropbox-folder.ts";

/**
 * The login that lets the person pick, check and upload a document in Dropbox (see
 * `../cloud-files/`). It uses a Dropbox app of its own ("Full Dropbox"): the app of the storage
 * sees only its app folder. It is not a storage: the data folder stays where it is.
 */
export const DROPBOX_FILES: CloudProvider = {
  ...DROPBOX,
  kind: "dropbox-files",
  storage: false,
  clientId: "3yplch9dxuemq55",
};
