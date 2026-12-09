import { createContext } from "react";
import type { OneDriveFiles } from "./files.ts";

/**
 * The access to OneDrive that `OneDriveFileDialog` uses. `null`, the default: the OneDrive of the
 * person in this browser. A test gives a fake: `<OneDriveFilesContext value={fakeOneDriveFiles(…)}>`.
 */
export const OneDriveFilesContext = createContext<OneDriveFiles | null>(null);
