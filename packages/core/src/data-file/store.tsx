import type { AppInfo } from "@pocket-apps/vite-config";
import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import { Button } from "@pocket-apps/ui/components/button";
import { createContext, use, useEffect, useReducer, useState, type ReactNode } from "react";
import { errorText } from "../error-text.ts";
import { AppHeader } from "../app-shell/app-header.tsx";
import { extraFiles, type ExtraFiles } from "./extra-files.ts";
import { browserFolderHost } from "./browser-folder.ts";
import { DataFileStatus } from "./data-file-status.tsx";
import { RawDataButton } from "./raw-data-button.tsx";
import type { RawFile } from "./raw-data-dialog.tsx";
import { DataFolderContext } from "./data-folder-context.ts";
import { DataFolderGate } from "./data-folder-gate.tsx";
import { LoadingStatus } from "./loading-status.tsx";
import { serializeEnvelope } from "./envelope.ts";
import { DataFileError } from "./errors.ts";
import type { DataFolder, FolderHost } from "./folder.ts";
import { loadData } from "./migrate.ts";
import {
  dataFileReducer,
  type DataFileAction,
  type ReadyState,
  type SaveStatus,
} from "./reducer.ts";
import { currentVersion, type DataSchema } from "./schema.ts";

/** What the app components get from `useDataFile()`. */
export type DataFileApi<T> = {
  data: T;
  /** Changes the data. Without a folder (only with `folderOptional`), it does nothing. */
  update: (updater: (data: T) => T) => void;
  /** It is false only with `folderOptional`, while the app has no folder with access. */
  hasFolder: boolean;
  /**
   * The extra files of the app in the data folder (besides the data file), for example images. Their names start with
   * the app ID and a hyphen. `null` without a folder.
   */
  files: ExtraFiles | null;
  /**
   * Opens the dialog "Speicherort wählen": the person picks where the data lives. For an app that offers the storage
   * in its own menu (see `folderPrompt`). After the pick, the app loads the file of the new storage.
   */
  chooseFolder: () => void;
  /**
   * How far the store is with the save: "saved", "pending" (it saves soon), "saving", "failed" or "conflict". `null`
   * without a folder. The status line shows it. An app that covers the status line (a game in the full screen) can
   * show it too.
   */
  save: SaveStatus | null;
};

export type DataFileStoreOptions = {
  /** The app info. Use `__POCKET_APP__`. */
  app: AppInfo;
  /** Wait time before an automatic save. Default: 500 ms. */
  autosaveDelayMs?: number;
  /** Wait time before the next try after a failed save. Default: 5000 ms. */
  retryDelayMs?: number;
  /**
   * True: the app also works without a data folder, with `initial()` data and without saving.
   * Then a task card above the app asks for the folder. For the launcher. Default: false.
   */
  folderOptional?: boolean;
  /**
   * With `folderOptional`: how the app asks for the storage while the person has not picked one yet.
   * "card" (default): the task card above the app (the launcher).
   * "app": no card. The app offers the storage itself, for example in its menu, with `chooseFolder()` (a game, whose
   * field must keep its size). The card still shows when the browser lost the access to a picked folder.
   */
  folderPrompt?: "card" | "app";
};

export type DataFileProviderProps = {
  children: ReactNode;
  /** Only for tests. Default: the data folder of the browser. */
  folderHost?: FolderHost;
};

function errorMessage(error: unknown): string {
  if (error instanceof DataFileError) return error.message;
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return "Die App hat keinen Zugriff auf den Datenordner.";
  }
  if (error instanceof DOMException && error.name === "NotFoundError") {
    return "Die App findet den Datenordner nicht. Vielleicht hat jemand ihn verschoben oder gelöscht.";
  }
  return `Unerwarteter Fehler: ${errorText(error)}`;
}

/**
 * Creates the data file store for one app.
 * The data lives in `<schema.app>.json` in the data folder that the person picked.
 * Call it once per app, at module level, with the app's schema.
 */
export function createDataFileStore<T>(schema: DataSchema<T>, options: DataFileStoreOptions) {
  const Context = createContext<DataFileApi<T> | null>(null);
  // Each app has its own folder in the data folder: `<app>/<app>.json`, its backups and its
  // extra files. Before, the data file was `<app>.json` in the data folder itself.
  const fileName = `${schema.app}/${schema.app}.json`;
  const oldFileName = `${schema.app}.json`;
  const schemaVersion = currentVersion(schema);
  const autosaveDelayMs = options.autosaveDelayMs ?? 500;
  const retryDelayMs = options.retryDelayMs ?? 5000;
  const folderOptional = options.folderOptional ?? false;
  const folderPrompt = options.folderPrompt ?? "card";
  // One `files` object per folder. Then an effect that reads an extra file (for example a photo)
  // does not run again at each render, for example at each save.
  const filesByFolder = new WeakMap<DataFolder, ExtraFiles>();
  function filesOf(folder: DataFolder): ExtraFiles {
    const known = filesByFolder.get(folder);
    if (known) return known;
    const files = extraFiles(folder, schema.app);
    filesByFolder.set(folder, files);
    return files;
  }
  // Without a folder, the data stays `initial()`. Nothing can change it.
  const noFolderApi = (changeFolder: () => void): DataFileApi<T> => ({
    data: schema.initial(),
    hasFolder: false,
    update: () => undefined,
    files: null,
    chooseFolder: changeFolder,
    save: null,
  });

  function serialize(data: T): string {
    return serializeEnvelope({
      app: schema.app,
      schemaVersion,
      appVersion: options.app.version,
      data,
    });
  }

  /**
   * `<app>/<app>.backup-v<N>.json`. If that file exists: `<app>/<app>.backup-v<N>-2.json`,
   * and so on.
   */
  async function freeBackupName(folder: DataFolder, version: number): Promise<string> {
    const base = `${schema.app}/${schema.app}.backup-v${String(version)}`;
    for (let count = 1; ; count += 1) {
      const name = count === 1 ? `${base}.json` : `${base}-${String(count)}.json`;
      if ((await folder.lastModified(name)) === null) return name;
    }
  }

  /**
   * The data file. A data file at the old place (`<app>.json` in the data folder itself) moves
   * into the folder of the app first: the app writes the copy, reads it back and then deletes
   * the old file. An old app version in another tab then sees that its file is gone and shows
   * a conflict, instead of saving where nobody reads.
   */
  async function readDataFile(folder: DataFolder) {
    const file = await folder.read(fileName);
    if (file) return file;
    const oldFile = await folder.read(oldFileName);
    if (!oldFile) return null;
    await folder.write(fileName, oldFile.text);
    const moved = await folder.read(fileName);
    if (moved?.text !== oldFile.text) {
      throw new DataFileError(
        "move-failed",
        `Die App konnte „${oldFileName}“ nicht in den Ordner „${schema.app}“ verschieben.`,
      );
    }
    await folder.remove(oldFileName);
    return moved;
  }

  async function loadFile(folder: DataFolder): Promise<DataFileAction<T>> {
    try {
      const file = await readDataFile(folder);
      if (!file) {
        return { type: "loaded", data: schema.initial(), needsSave: false, lastModified: null };
      }
      const result = loadData(file.text, schema);
      if (result.migratedFrom !== null) {
        // Keep the old file before the app writes the new shape. Never overwrite an older backup.
        await folder.write(await freeBackupName(folder, result.migratedFrom), file.text);
      }
      return {
        type: "loaded",
        data: result.data,
        needsSave: result.migratedFrom !== null,
        lastModified: file.lastModified,
      };
    } catch (error) {
      return { type: "broken", message: errorMessage(error) };
    }
  }

  async function persist(
    folder: DataFolder,
    state: ReadyState<T>,
    dispatch: (action: DataFileAction<T>) => void,
  ): Promise<void> {
    dispatch({ type: "saving" });
    try {
      // Another device can have changed the file (for example through OneDrive).
      const lastModified = await folder.writeIfUnchanged(
        fileName,
        serialize(state.data),
        state.lastModified,
      );
      dispatch(
        lastModified === "changed"
          ? { type: "conflict" }
          : { type: "saved", data: state.data, lastModified },
      );
    } catch (error) {
      dispatch({ type: "failed", message: errorMessage(error) });
    }
  }

  type FileViewProps = { folder: DataFolder; changeFolder: () => void; children: ReactNode };

  function FileView({ folder, changeFolder, children }: FileViewProps) {
    const [state, dispatch] = useReducer(dataFileReducer<T>, { status: "loading" });
    const [loadCount, setLoadCount] = useState(0);

    // The file lives in the data folder (an external system).
    useEffect(() => {
      let active = true;
      void loadFile(folder).then((action) => {
        if (active) dispatch(action);
      });
      return () => {
        active = false;
      };
    }, [folder, loadCount]);

    // Automatic save, a moment after the last change.
    useEffect(() => {
      if (state.status !== "ready" || state.save !== "pending") return;
      const timer = setTimeout(() => {
        void persist(folder, state, dispatch);
      }, autosaveDelayMs);
      return () => {
        clearTimeout(timer);
      };
    }, [folder, state]);

    // After a failed save, try again a moment later.
    const failed = state.status === "ready" && state.save === "failed";
    useEffect(() => {
      if (!failed) return;
      const timer = setTimeout(() => {
        dispatch({ type: "retry" });
      }, retryDelayMs);
      return () => {
        clearTimeout(timer);
      };
    }, [failed]);

    // Warn before the person closes the tab with unsaved changes.
    const unsaved = state.status === "ready" && state.save !== "saved";
    useEffect(() => {
      if (!unsaved) return;
      const onBeforeUnload = (event: BeforeUnloadEvent) => {
        event.preventDefault();
      };
      window.addEventListener("beforeunload", onBeforeUnload);
      return () => {
        window.removeEventListener("beforeunload", onBeforeUnload);
      };
    }, [unsaved]);

    // After a click, ask for access again if the browser lost it. Then the next try can work.
    async function regainAccess() {
      try {
        if ((await folder.queryAccess()) !== "granted") await folder.requestAccess();
      } catch {
        // The next try shows the error.
      }
    }

    async function reload() {
      await regainAccess();
      dispatch({ type: "loading" });
      setLoadCount((count) => count + 1);
    }

    async function retry() {
      await regainAccess();
      dispatch({ type: "retry" });
    }

    /** Reads the data file for the raw view. A click on the button can give the access again. */
    async function readRaw(): Promise<RawFile> {
      await regainAccess();
      try {
        const file = await folder.read(fileName);
        return file ? { kind: "file", text: file.text } : { kind: "missing" };
      } catch (error) {
        return { kind: "error", message: errorMessage(error) };
      }
    }

    async function keepMine() {
      try {
        dispatch({ type: "overwrite", lastModified: await folder.lastModified(fileName) });
      } catch (error) {
        dispatch({ type: "failed", message: errorMessage(error) });
      }
    }

    if (state.status === "loading") {
      return <LoadingStatus />;
    }
    if (state.status === "broken") {
      const problem = (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-col items-start gap-2">
            <span>
              Die App kann die Datei „{fileName}“ im Ordner „{folder.name}“ nicht öffnen.{" "}
              {state.message}
            </span>
            <span className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => void reload()}>
                Erneut laden
              </Button>
              <Button size="sm" variant="outline" onClick={changeFolder}>
                Anderen Speicherort wählen …
              </Button>
              {/* A broken file is the case where the raw data helps most. */}
              <RawDataButton
                size="sm"
                variant="outline"
                label="Rohdaten ansehen"
                fileName={fileName}
                folderName={folder.name}
                unsaved={false}
                readRaw={readRaw}
              >
                Rohdaten ansehen
              </RawDataButton>
            </span>
          </AlertDescription>
        </Alert>
      );
      // With an optional folder, the app stays usable without its file.
      return folderOptional ? (
        <>
          <section aria-label="Datenordner" className="mx-auto max-w-3xl px-4 pt-4">
            {problem}
          </section>
          <Context value={noFolderApi(changeFolder)}>{children}</Context>
        </>
      ) : (
        <main className="mx-auto flex max-w-md flex-col gap-4 p-4 pt-12">{problem}</main>
      );
    }

    const api: DataFileApi<T> = {
      data: state.data,
      hasFolder: true,
      update: (updater) => {
        dispatch({ type: "updated", updater });
      },
      files: filesOf(folder),
      chooseFolder: changeFolder,
      save: state.save,
    };
    return (
      <Context value={api}>
        <DataFileStatus
          folderName={folder.name}
          folderKind={folder.kind}
          fileName={fileName}
          save={state.save}
          error={state.error}
          onRetry={() => void retry()}
          onReload={() => void reload()}
          onKeepMine={() => void keepMine()}
          onChangeFolder={changeFolder}
          readRaw={readRaw}
        />
        {children}
      </Context>
    );
  }

  function DataFileProvider({ children, folderHost = browserFolderHost }: DataFileProviderProps) {
    return (
      <>
        <AppHeader app={options.app} />
        <DataFolderGate host={folderHost} optional={folderOptional} prompt={folderPrompt}>
          {(folder, changeFolder) =>
            folder ? (
              // Shared files (for example the AI settings) work also when the data file is broken.
              <DataFolderContext value={{ folder, appVersion: options.app.version }}>
                <FileView folder={folder} changeFolder={changeFolder}>
                  {children}
                </FileView>
              </DataFolderContext>
            ) : (
              <Context value={noFolderApi(changeFolder)}>{children}</Context>
            )
          }
        </DataFolderGate>
      </>
    );
  }

  /** Returns the data and the update function. Use it only inside `DataFileProvider`. */
  function useDataFile(): DataFileApi<T> {
    const api = use(Context);
    if (!api) throw new Error("useDataFile() must be used inside <DataFileProvider>.");
    return api;
  }

  return { DataFileProvider, useDataFile };
}
