import { act, renderHook, waitFor } from "@testing-library/react";
import { IDBFactory } from "fake-indexeddb";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DataFolderContext } from "../data-file/data-folder-context.ts";
import type { DataFolder } from "../data-file/folder.ts";
import { createMemoryFolder } from "../data-file/testing.ts";
import { AI_FILE, writeAiSettings } from "./ai-file.ts";
import { readAiKeys } from "./ai-keys.ts";
import { initialAiSettings, noAiKeyDates, noAiKeys, type AiSetup } from "./settings.ts";
import { useAiSettings } from "./use-ai-settings.ts";

const SETUP: AiSetup = {
  settings: { active: "openai", models: { anthropic: null, openai: "gpt-x" } },
  keys: { anthropic: null, openai: "sk-2" },
  expires: { anthropic: null, openai: "2099-12-31" },
};

function inFolder(folder: DataFolder) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <DataFolderContext value={{ folder, appVersion: "2.0" }}>{children}</DataFolderContext>;
  };
}

describe("useAiSettings", () => {
  beforeEach(() => {
    vi.stubGlobal("indexedDB", new IDBFactory());
  });

  it("has no settings without a data folder", async () => {
    const { result } = renderHook(() => useAiSettings());

    expect(result.current.state).toEqual({ status: "no-folder" });
    await expect(result.current.save(SETUP)).rejects.toThrow("Es gibt keinen Datenordner.");
  });

  it("reads the setup, saves the key in the browser and the rest in the file", async () => {
    const folder = createMemoryFolder();
    const { result } = renderHook(() => useAiSettings(), { wrapper: inFolder(folder) });
    expect(result.current.state).toEqual({ status: "loading" });

    await waitFor(() => {
      expect(result.current.state).toEqual({
        status: "ready",
        setup: { settings: initialAiSettings(), keys: noAiKeys(), expires: noAiKeyDates() },
      });
    });
    await act(() => result.current.save(SETUP));

    expect(result.current.state).toEqual({ status: "ready", setup: SETUP });
    const file = folder.files.get(AI_FILE)?.text ?? "";
    expect(file).toContain('"savedWith": "2.0"');
    expect(file).not.toContain("sk-2");
    expect(await readAiKeys()).toEqual(SETUP.keys);
  });

  it("reads the file again on reload", async () => {
    const folder = createMemoryFolder();
    const { result } = renderHook(() => useAiSettings(), { wrapper: inFolder(folder) });
    await waitFor(() => {
      expect(result.current.state.status).toBe("ready");
    });
    folder.files.set(AI_FILE, { text: "{nope", lastModified: 2 });

    act(() => {
      result.current.reload();
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe("error");
    });
  });

  it("writes the file also when it saves before the load ends", async () => {
    const folder = createMemoryFolder();
    const slow: DataFolder = { ...folder, read: () => new Promise(() => undefined) };
    const { result } = renderHook(() => useAiSettings(), { wrapper: inFolder(slow) });

    await act(() => result.current.save(SETUP));

    expect(folder.files.get(AI_FILE)?.text).toContain('"active": "openai"');
    expect(result.current.state).toEqual({ status: "ready", setup: SETUP });
  });

  it("reads the folder once: the next hook is ready at once, also with a saved setup", async () => {
    const folder = createMemoryFolder();
    const read = vi.spyOn(folder, "read");
    const { result: first, unmount: unmountFirst } = renderHook(() => useAiSettings(), {
      wrapper: inFolder(folder),
    });
    await waitFor(() => {
      expect(first.current.state.status).toBe("ready");
    });
    unmountFirst();

    const { result: second, unmount: unmountSecond } = renderHook(() => useAiSettings(), {
      wrapper: inFolder(folder),
    });
    expect(second.current.state).toEqual({
      status: "ready",
      setup: { settings: initialAiSettings(), keys: noAiKeys(), expires: noAiKeyDates() },
    });
    await act(() => second.current.save(SETUP));
    unmountSecond();

    const { result: third } = renderHook(() => useAiSettings(), {
      wrapper: inFolder(folder),
    });
    expect(third.current.state).toEqual({ status: "ready", setup: SETUP });
    expect(read).toHaveBeenCalledTimes(1);
  });

  it("shows a save of the settings dialog at once in an open AI feature", async () => {
    const folder = createMemoryFolder();
    const { result: feature } = renderHook(() => useAiSettings(), { wrapper: inFolder(folder) });
    const { result: dialog } = renderHook(() => useAiSettings("fresh"), {
      wrapper: inFolder(folder),
    });
    await waitFor(() => {
      expect(dialog.current.state.status).toBe("ready");
    });

    await act(() => dialog.current.save(SETUP));

    expect(feature.current.state).toEqual({ status: "ready", setup: SETUP });
  });

  it("reads the folder again with fresh, also when the page kept a setup", async () => {
    const folder = createMemoryFolder();
    const { result: kept, unmount } = renderHook(() => useAiSettings(), {
      wrapper: inFolder(folder),
    });
    await act(() => kept.current.save(SETUP));
    unmount();
    // A change from another device.
    const other = { ...SETUP.settings, models: { anthropic: null, openai: "gpt-y" } };
    await writeAiSettings(folder, other, "2.0");

    const { result: fresh } = renderHook(() => useAiSettings("fresh"), {
      wrapper: inFolder(folder),
    });

    expect(fresh.current.state).toEqual({ status: "loading" });
    await waitFor(() => {
      expect(fresh.current.state).toEqual({
        status: "ready",
        setup: { settings: other, keys: SETUP.keys, expires: SETUP.expires },
      });
    });
  });

  it("reads the folder again after a reload that failed", async () => {
    const folder = createMemoryFolder();
    const { result: first } = renderHook(() => useAiSettings(), {
      wrapper: inFolder(folder),
    });
    await waitFor(() => {
      expect(first.current.state.status).toBe("ready");
    });
    folder.files.set(AI_FILE, { text: "{nope", lastModified: 2 });
    act(() => {
      first.current.reload();
    });
    await waitFor(() => {
      expect(first.current.state.status).toBe("error");
    });
    folder.files.delete(AI_FILE);

    const { result: second } = renderHook(() => useAiSettings(), {
      wrapper: inFolder(folder),
    });

    expect(second.current.state).toEqual({ status: "loading" });
    await waitFor(() => {
      expect(second.current.state.status).toBe("ready");
    });
  });

  it("starts again for another folder", async () => {
    const folders = [createMemoryFolder(), createMemoryFolder()];
    let index = 0;
    function Wrapper({ children }: { children: ReactNode }) {
      return (
        <DataFolderContext value={{ folder: folders[index]!, appVersion: "2.0" }}>
          {children}
        </DataFolderContext>
      );
    }
    const { result, rerender } = renderHook(() => useAiSettings(), { wrapper: Wrapper });
    await act(() => result.current.save(SETUP));

    index = 1;
    rerender();

    expect(result.current.state).toEqual({ status: "loading" });
    // The keys and their last days are in the browser: they are the same for both folders.
    await waitFor(() => {
      expect(result.current.state).toEqual({
        status: "ready",
        setup: { settings: initialAiSettings(), keys: SETUP.keys, expires: SETUP.expires },
      });
    });
  });

  it("shows why it cannot read the file", async () => {
    const broken = createMemoryFolder();
    broken.files.set(AI_FILE, { text: "{nope", lastModified: 1 });
    const failing: DataFolder = {
      ...createMemoryFolder(),
      read: () => Promise.reject(new Error("weg")),
    };

    const { result: brokenResult } = renderHook(() => useAiSettings(), {
      wrapper: inFolder(broken),
    });
    const { result: failingResult } = renderHook(() => useAiSettings(), {
      wrapper: inFolder(failing),
    });

    await waitFor(() => {
      expect(brokenResult.current.state).toEqual({
        status: "error",
        message: "Die Datei ist keine gültige JSON-Datei.",
      });
    });
    await waitFor(() => {
      expect(failingResult.current.state).toEqual({
        status: "error",
        message: "Die App kann die KI-Einstellungen nicht lesen: weg",
      });
    });
  });

  it("ignores a late answer after the component is gone", async () => {
    let finish: (value: null) => void = () => undefined;
    let fail: (error: Error) => void = () => undefined;
    const slow: DataFolder = {
      ...createMemoryFolder(),
      read: () => new Promise((resolve) => (finish = resolve)),
    };
    const slowFailing: DataFolder = {
      ...createMemoryFolder(),
      read: () => new Promise((_resolve, reject) => (fail = reject)),
    };

    const { result: slowResult, unmount: unmountSlow } = renderHook(() => useAiSettings(), {
      wrapper: inFolder(slow),
    });
    const { result: failingResult, unmount: unmountFailing } = renderHook(() => useAiSettings(), {
      wrapper: inFolder(slowFailing),
    });
    unmountSlow();
    unmountFailing();
    finish(null);
    fail(new Error("zu spät"));
    // The keys come from IndexedDB a moment later. Wait until both answers are there.
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(slowResult.current.state).toEqual({ status: "loading" });
    expect(failingResult.current.state).toEqual({ status: "loading" });
  });
});
