import { describe, expect, it, vi } from "vitest";
import { fakeOneDriveFiles } from "./testing.ts";

const TREE = {
  files: ["Lebenslauf.pdf"],
  folders: {
    Dokumente: { files: ["Vertrag 2026.pdf"], folders: { Finanzamt: { files: ["Bescheid.pdf"] } } },
    Leer: {},
  },
};

describe("fakeOneDriveFiles", () => {
  it("lists the top folder and a folder below it, the folders first", async () => {
    const files = fakeOneDriveFiles(TREE);

    expect(await files.list(null)).toEqual([
      {
        id: "/Dokumente",
        name: "Dokumente",
        kind: "folder",
        link: "https://onedrive.example/Dokumente",
        folder: "/",
      },
      expect.objectContaining({ id: "/Leer", kind: "folder" }),
      expect.objectContaining({ id: "/Lebenslauf.pdf", kind: "file", folder: "/" }),
    ]);
    expect(await files.list("/Dokumente")).toEqual([
      expect.objectContaining({ id: "/Dokumente/Finanzamt", kind: "folder" }),
      {
        id: "/Dokumente/Vertrag 2026.pdf",
        name: "Vertrag 2026.pdf",
        kind: "file",
        link: "https://onedrive.example/Dokumente/Vertrag%202026.pdf",
        folder: "/Dokumente",
      },
    ]);
    expect(await files.list("/Leer")).toEqual([]);
    expect(await files.list("/Fehlt")).toEqual([]);
  });

  it("searches the names in all folders, in small and capital letters", async () => {
    const files = fakeOneDriveFiles(TREE);

    expect((await files.search("bescheid")).map((item) => item.id)).toEqual([
      "/Dokumente/Finanzamt/Bescheid.pdf",
    ]);
    expect(await files.search("nichts")).toEqual([]);
  });

  it("finds a file by its link, but not a folder, a file at another path or another link", async () => {
    const files = fakeOneDriveFiles(TREE);
    const link = "https://onedrive.example/Dokumente/Vertrag%202026.pdf";

    expect(files.canFind(link)).toBe(true);
    expect(files.canFind("https://1drv.ms/b/abc")).toBe(false);
    expect(await files.find(link)).toEqual({
      id: "/Dokumente/Vertrag 2026.pdf",
      name: "Vertrag 2026.pdf",
      kind: "file",
      link,
      folder: "/Dokumente",
    });
    expect(await files.find("https://onedrive.example/Lebenslauf.pdf")).toMatchObject({
      folder: "/",
    });
    expect(await files.find("https://onedrive.example/Dokumente")).toBeNull();
    expect(await files.find("https://onedrive.example/Alt/Vertrag%202026.pdf")).toBeNull();
  });

  it("uploads a file into the app folder, with a new name for a name that is there", async () => {
    const files = fakeOneDriveFiles(TREE);
    const file = new File(["x"], "Brief.pdf");

    expect(await files.upload(file, "selbstaendig/Dokumente")).toEqual({
      id: "/Apps/Pocket Apps/selbstaendig/Dokumente/Brief.pdf",
      name: "Brief.pdf",
      kind: "file",
      link: "https://onedrive.example/Apps/Pocket%20Apps/selbstaendig/Dokumente/Brief.pdf",
      folder: "/Apps/Pocket Apps/selbstaendig/Dokumente",
    });
    expect((await files.upload(file, "selbstaendig/Dokumente/")).name).toBe("Brief 1.pdf");
    expect((await files.upload(file, "selbstaendig/Dokumente")).name).toBe("Brief 2.pdf");
    expect((await files.upload(new File(["x"], "README"), "x")).name).toBe("README");
    expect((await files.upload(new File(["x"], "README"), "x")).name).toBe("README 1");
    expect(
      (await files.list("/Apps/Pocket Apps/selbstaendig/Dokumente")).map((item) => item.name),
    ).toEqual(["Brief.pdf", "Brief 1.pdf", "Brief 2.pdf"]);
    // The tree of the test stays as it was.
    expect(TREE.folders).not.toHaveProperty("Apps");
  });

  it("tells the progress of an upload, and stops it on a signal", async () => {
    const files = fakeOneDriveFiles(TREE);
    const onProgress = vi.fn();
    await files.upload(new File(["x"], "a.pdf"), "a", { onProgress });
    expect(onProgress.mock.calls).toEqual([[0.5], [1]]);

    const controller = new AbortController();
    controller.abort();
    await expect(
      files.upload(new File(["x"], "b.pdf"), "a", { signal: controller.signal }),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect((await files.list("/Apps/Pocket Apps/a")).map((item) => item.name)).toEqual(["a.pdf"]);
  });

  it("fails each request with the message of the test", async () => {
    const files = fakeOneDriveFiles(TREE);
    files.failure = "OneDrive hat mit dem Fehler 503 geantwortet.";

    await expect(files.list(null)).rejects.toThrow("Fehler 503");
    await expect(files.search("a")).rejects.toThrow("Fehler 503");
    await expect(files.find("https://onedrive.example/Lebenslauf.pdf")).rejects.toThrow(
      "Fehler 503",
    );
    await expect(files.upload(new File(["x"], "a.pdf"), "a")).rejects.toThrow("Fehler 503");
  });

  it("has access at the start, or gets it with a login in the window", async () => {
    expect(await fakeOneDriveFiles(TREE).hasAccess()).toBe(true);

    const files = fakeOneDriveFiles(TREE, { access: false });
    files.windowOpens = false;
    expect(files.openLogin()).toBe(false);
    expect(await files.hasAccess()).toBe(false);

    files.windowOpens = true;
    files.loginWorks = false;
    expect(files.openLogin()).toBe(true);
    expect(await files.hasAccess()).toBe(false);

    files.loginWorks = true;
    expect(files.openLogin()).toBe(true);
    expect(await files.hasAccess()).toBe(true);
  });

  it("has a login of its own for the upload", async () => {
    const files = fakeOneDriveFiles(TREE, { uploadAccess: false });
    expect(await files.uploadLogin.hasAccess()).toBe(false);
    files.windowOpens = false;
    expect(files.uploadLogin.openLogin()).toBe(false);
    files.windowOpens = true;
    files.loginWorks = false;
    expect(files.uploadLogin.openLogin()).toBe(true);
    expect(await files.uploadLogin.hasAccess()).toBe(false);
    files.loginWorks = true;
    expect(files.uploadLogin.openLogin()).toBe(true);
    expect(await files.uploadLogin.hasAccess()).toBe(true);
    expect(await fakeOneDriveFiles(TREE).uploadLogin.hasAccess()).toBe(true);
  });
});
