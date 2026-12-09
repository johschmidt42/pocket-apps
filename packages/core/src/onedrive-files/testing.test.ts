import { describe, expect, it } from "vitest";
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

  it("fails each request with the message of the test", async () => {
    const files = fakeOneDriveFiles(TREE);
    files.failure = "OneDrive hat mit dem Fehler 503 geantwortet.";

    await expect(files.list(null)).rejects.toThrow("Fehler 503");
    await expect(files.search("a")).rejects.toThrow("Fehler 503");
    await expect(files.find("https://onedrive.example/Lebenslauf.pdf")).rejects.toThrow(
      "Fehler 503",
    );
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
});
