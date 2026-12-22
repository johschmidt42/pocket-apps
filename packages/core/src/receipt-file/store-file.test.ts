import { describe, expect, it, vi } from "vitest";
import type { ExtraFiles } from "../data-file/index.ts";
import { removeOldFile, storeReceiptFile } from "./store-file.ts";

const OLD = { name: "alt.pdf", originalName: "Bon.pdf", type: "application/pdf" };
const NEW_NAME = { ...OLD, name: "2026-12-09-edeka.pdf" };
const picked = new File(["x"], "Foto.PNG", { type: "image/png" });

/** Extra files in memory. */
function memoryFiles(names: string[]) {
  const blobs = new Map<string, Blob>(names.map((name) => [name, new Blob([name])]));
  const files: ExtraFiles = {
    read: (name) => Promise.resolve(blobs.get(name) ?? null),
    write: (name, blob) => {
      blobs.set(name, blob);
      return Promise.resolve();
    },
    remove: (name) => {
      blobs.delete(name);
      return Promise.resolve();
    },
  };
  return { files, blobs };
}

const base = { baseName: "2026-12-09-edeka", taken: new Set<string>(), picked: null, old: null };

describe("storeReceiptFile", () => {
  it("writes a picked file, and throws if it cannot", async () => {
    const { files, blobs } = memoryFiles([]);
    const taken = new Set(["2026-12-09-edeka.png"]);
    expect(await storeReceiptFile({ ...base, files, taken, picked })).toEqual({
      name: "2026-12-09-edeka-2.png",
      originalName: "Foto.PNG",
      type: "image/png",
    });
    expect(blobs.has("2026-12-09-edeka-2.png")).toBe(true);
    await expect(storeReceiptFile({ ...base, files: null, picked })).rejects.toThrow(
      "Die App hat keinen Speicherort für die Datei.",
    );
  });

  it("gives the saved file its new name", async () => {
    const { files, blobs } = memoryFiles(["alt.pdf"]);
    expect(await storeReceiptFile({ ...base, files, old: OLD })).toEqual(NEW_NAME);
    expect([...blobs.keys()]).toEqual(["alt.pdf", "2026-12-09-edeka.pdf"]);
  });

  it("keeps the saved file if its name is right, or if the rename fails", async () => {
    const { files } = memoryFiles([]);
    expect(await storeReceiptFile({ ...base, files })).toBeNull();
    expect(await storeReceiptFile({ ...base, files: null, old: OLD })).toBe(OLD);
    expect(await storeReceiptFile({ ...base, files, old: NEW_NAME })).toBe(NEW_NAME);
    // The file is not in the folder.
    expect(await storeReceiptFile({ ...base, files, old: OLD })).toBe(OLD);
    const failing = { ...files, read: () => Promise.reject(new Error("offline")) };
    expect(await storeReceiptFile({ ...base, files: failing, old: OLD })).toBe(OLD);
  });
});

describe("removeOldFile", () => {
  it("removes the old file only after a new name", () => {
    const { files, blobs } = memoryFiles(["alt.pdf"]);
    removeOldFile(null, OLD, NEW_NAME);
    removeOldFile(files, null, NEW_NAME);
    removeOldFile(files, OLD, null);
    removeOldFile(files, OLD, OLD);
    expect(blobs.has("alt.pdf")).toBe(true);
    removeOldFile(files, OLD, NEW_NAME);
    expect(blobs.has("alt.pdf")).toBe(false);
  });

  it("ignores a failure", async () => {
    const remove = vi.fn(() => Promise.reject(new Error("offline")));
    removeOldFile({ ...memoryFiles([]).files, remove }, OLD, NEW_NAME);
    await Promise.resolve();
    expect(remove).toHaveBeenCalledWith("alt.pdf");
  });
});
