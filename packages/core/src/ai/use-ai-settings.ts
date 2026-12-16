import { useEffect, useState, useSyncExternalStore } from "react";
import { useOpenFolder } from "../data-file/data-folder-context.ts";
import { DataFileError } from "../data-file/errors.ts";
import type { DataFolder } from "../data-file/folder.ts";
import { errorText } from "../error-text.ts";
import { readAiSettings, writeAiSettings } from "./ai-file.ts";
import { readAiKeyDates, readAiKeys, writeAiKeyDates, writeAiKeys } from "./ai-keys.ts";
import type { AiSetup } from "./settings.ts";

export type AiSettingsState =
  | { status: "no-folder" }
  | { status: "loading" }
  | { status: "ready"; setup: AiSetup }
  | { status: "error"; message: string };

function message(error: unknown): string {
  if (error instanceof DataFileError) return error.message;
  return `Die App kann die KI-Einstellungen nicht lesen: ${errorText(error)}`;
}

/**
 * The last setup that this page read or saved, for each data folder. Then an AI dialog that opens
 * again is ready at once. This helps most with a cloud storage, where each read is a request. A
 * change in another tab or on another device shows after `reload()` or after a reload of the page.
 * A save on this page shows at once in all AI features of the page (for example after the button
 * "KI einrichten" in the header).
 */
const setupByFolder = new WeakMap<DataFolder, AiSetup>();
const listeners = new Set<() => void>();

function keep(folder: DataFolder, setup: AiSetup | null) {
  if (setup) setupByFolder.set(folder, setup);
  else setupByFolder.delete(folder);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * `kept`: use the setup that this page read before, if there is one (for an AI feature).
 * `fresh`: always read the folder first (for the settings form: else a save can write old values
 * over a change from another device).
 */
export type AiSettingsSource = "kept" | "fresh";

/**
 * The AI setup on this computer: the settings in the data folder (`ai/ai.json`) and the keys (with
 * their last days) in
 * the browser. Use it inside the `DataFileProvider` of an app. With `kept` (default), the hook
 * reads both once per page and data folder. With `fresh`, it reads both each time it starts.
 * `save()` writes both. `reload()` reads both again.
 */
export function useAiSettings(source: AiSettingsSource = "kept"): {
  state: AiSettingsState;
  save: (setup: AiSetup) => Promise<void>;
  /** Reads the settings and the keys again, for example after the dialog saved them. */
  reload: () => void;
} {
  const open = useOpenFolder();
  const folder = open?.folder ?? null;
  const [loadCount, setLoadCount] = useState(0);
  // The state belongs to one folder. For another folder, the hook starts again.
  const [loaded, setLoaded] = useState<{ folder: DataFolder; state: AiSettingsState } | null>(null);
  const kept = useSyncExternalStore(subscribe, () =>
    folder ? setupByFolder.get(folder) : undefined,
  );

  // The file lives in the data folder (an external system).
  useEffect(() => {
    if (!folder) return;
    if (source === "kept" && loadCount === 0 && setupByFolder.has(folder)) return;
    let active = true;
    Promise.all([readAiSettings(folder), readAiKeys(), readAiKeyDates()]).then(
      ([settings, keys, expires]) => {
        const setup = { settings, keys, expires };
        keep(folder, setup);
        if (active) setLoaded({ folder, state: { status: "ready", setup } });
      },
      (error: unknown) => {
        keep(folder, null);
        if (active) setLoaded({ folder, state: { status: "error", message: message(error) } });
      },
    );
    return () => {
      active = false;
    };
  }, [folder, loadCount, source]);

  let state: AiSettingsState = { status: "no-folder" };
  if (folder) {
    const own = loaded?.folder === folder ? loaded.state : null;
    // `kept` follows the last read or save of this page, also of another hook (the settings dialog).
    state =
      source === "kept" && kept ? { status: "ready", setup: kept } : (own ?? { status: "loading" });
  }

  async function save(setup: AiSetup): Promise<void> {
    if (!open) throw new Error("Es gibt keinen Datenordner.");
    // First the file: its write can fail (no access, a full disk). Then the keys stay as they
    // were, and the browser and the folder agree. Write the file only if it changes. Then
    // removing a key does not touch the file, which other computers use too.
    const before = state.status === "ready" ? state.setup.settings : null;
    if (JSON.stringify(before) !== JSON.stringify(setup.settings)) {
      await writeAiSettings(open.folder, setup.settings, open.appVersion);
    }
    await writeAiKeys(setup.keys);
    await writeAiKeyDates(setup.expires);
    keep(open.folder, setup);
    setLoaded({ folder: open.folder, state: { status: "ready", setup } });
  }

  function reload() {
    setLoadCount((count) => count + 1);
  }

  return { state, save, reload };
}
