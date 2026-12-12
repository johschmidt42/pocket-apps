import { describe, expect, it, vi } from "vitest";
import { fakeCloudFiles } from "./testing.ts";

const TREE = {
  files: ["Lebenslauf.pdf"],
  folders: {
    Dokumente: { files: ["Vertrag 2026.pdf"], folders: { Finanzamt: { files: ["Bescheid.pdf"] } } },
    Leer: {},
  },
};

describe("fakeCloudFiles", () => {
  it("lists the top folder and a folder below it, the folders first", async () => {
    const files = fakeCloudFiles("onedrive", TREE);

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
    const files = fakeCloudFiles("onedrive", TREE);

    expect((await files.search("bescheid")).map((item) => item.id)).toEqual([
      "/Dokumente/Finanzamt/Bescheid.pdf",
    ]);
    expect(await files.search("nichts")).toEqual([]);
  });

  it("finds a file by the ID in its link, but not a folder, a file at another path or another link", async () => {
    const files = fakeCloudFiles("onedrive", TREE);
    const link = "https://onedrive.example/Dokumente/Vertrag%202026.pdf";

    expect(files.idOf(link)).toBe("/Dokumente/Vertrag 2026.pdf");
    expect(files.idOf("https://1drv.ms/b/abc")).toBeNull();
    expect(await files.find("/Dokumente/Vertrag 2026.pdf")).toEqual({
      id: "/Dokumente/Vertrag 2026.pdf",
      name: "Vertrag 2026.pdf",
      kind: "file",
      link,
      folder: "/Dokumente",
    });
    expect(await files.find("/Lebenslauf.pdf")).toMatchObject({
      folder: "/",
    });
    expect(await files.find("/Dokumente")).toBeNull();
    expect(await files.find("/Alt/Vertrag 2026.pdf")).toBeNull();
  });

  it("keeps the ID of a file that moves, and gives its new place", async () => {
    const files = fakeCloudFiles("dropbox", TREE);
    const id = "/Dokumente/Vertrag 2026.pdf";
    files.move(id, "/Archiv/Vertrag alt.pdf");
    files.move("/Archiv/Vertrag alt.pdf", "/Archiv/Vertrag uralt.pdf");

    expect(await files.find(id)).toEqual({
      id,
      name: "Vertrag uralt.pdf",
      kind: "file",
      link: "https://www.dropbox.com/home/Archiv?preview=Vertrag%20uralt.pdf",
      folder: "/Archiv",
    });
    expect(files.idOf("https://onedrive.example/Lebenslauf.pdf")).toBeNull();
  });

  it("uploads a file into the app folder, with a new name for a name that is there", async () => {
    const files = fakeCloudFiles("onedrive", TREE);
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
    const files = fakeCloudFiles("onedrive", TREE);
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
    const files = fakeCloudFiles("onedrive", TREE);
    files.failure = "OneDrive hat mit dem Fehler 503 geantwortet.";

    await expect(files.list(null)).rejects.toThrow("Fehler 503");
    await expect(files.search("a")).rejects.toThrow("Fehler 503");
    await expect(files.find("/Lebenslauf.pdf")).rejects.toThrow("Fehler 503");
    await expect(files.upload(new File(["x"], "a.pdf"), "a")).rejects.toThrow("Fehler 503");
  });

  it("has access at the start, or gets it with a login in the window", async () => {
    expect(await fakeCloudFiles("onedrive", TREE).hasAccess()).toBe(true);

    const files = fakeCloudFiles("onedrive", TREE, { access: false });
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
    const files = fakeCloudFiles("onedrive", TREE, { uploadAccess: false });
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
    expect(await fakeCloudFiles("onedrive", TREE).uploadLogin.hasAccess()).toBe(true);
  });
});
