import { createContext, useContext } from "react";
import { browserOneDriveFiles, type OneDriveFiles } from "./files.ts";

/**
 * The access to OneDrive that `OneDriveFileDialog`, `OneDriveAccess` and `useOneDriveFiles` use.
 * `null`, the default: the OneDrive of the person in this browser. A test gives a fake:
 * `<OneDriveFilesContext value={fakeOneDriveFiles(…)}>`.
 */
export const OneDriveFilesContext = createContext<OneDriveFiles | null>(null);

/** The files in OneDrive: the fake of a test, or else the OneDrive of the person in this browser. */
export function useOneDriveFiles(): OneDriveFiles {
  return useContext(OneDriveFilesContext) ?? browserOneDriveFiles();
}
