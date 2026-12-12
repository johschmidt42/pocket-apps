import { createContext, useContext } from "react";
import { createDropboxFiles } from "./dropbox.ts";
import { createOneDriveFiles } from "./onedrive.ts";
import type { CloudFiles, CloudService } from "./types.ts";

/**
 * The clouds that the dialogs and `useCloudFiles` use. A cloud that is missing here is the cloud
 * of the person in this browser. A test gives a fake:
 * `<CloudFilesContext value={{ onedrive: fakeCloudFiles("onedrive", …) }}>`.
 */
export const CloudFilesContext = createContext<Partial<Record<CloudService, CloudFiles>>>({});

const CREATE: Record<CloudService, () => CloudFiles> = {
  onedrive: createOneDriveFiles,
  dropbox: createDropboxFiles,
};

const browserFiles: Partial<Record<CloudService, CloudFiles>> = {};

/** The files of the person in this browser. The first call for a cloud makes the object. */
export function browserCloudFiles(service: CloudService): CloudFiles {
  return (browserFiles[service] ??= CREATE[service]());
}

/** The files in a cloud: the fake of a test, or else the cloud of the person in this browser. */
export function useCloudFiles(service: CloudService): CloudFiles {
  return useContext(CloudFilesContext)[service] ?? browserCloudFiles(service);
}
