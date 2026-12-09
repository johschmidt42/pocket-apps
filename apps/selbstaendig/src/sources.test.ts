import { describe, expect, it } from "vitest";
import { documentsText, linkKind, sourceKind, sourceName } from "./sources.ts";

describe("sourceName", () => {
  it("knows OneDrive, Google Drive and Dropbox", () => {
    expect(sourceName("https://1drv.ms/b/c/abc")).toBe("OneDrive");
    expect(sourceName("https://onedrive.live.com/?id=1")).toBe("OneDrive");
    expect(sourceName("https://firma-my.sharepoint.com/personal/x")).toBe("OneDrive");
    expect(sourceName("https://drive.google.com/file/d/1/view")).toBe("Google Drive");
    expect(sourceName("https://docs.google.com/document/d/1")).toBe("Google Drive");
    expect(sourceName("https://www.dropbox.com/s/abc/file.pdf")).toBe("Dropbox");
  });

  it("gives the host name of another address, without www", () => {
    expect(sourceName("https://www.example.com/a.pdf")).toBe("example.com");
    expect(sourceName("https://evil-1drv.ms/b/abc")).toBe("evil-1drv.ms");
    expect(sourceName("https://notonedrive.live.com.example.org/")).toBe(
      "notonedrive.live.com.example.org",
    );
  });

  it("gives nothing for a text that is no web address", () => {
    expect(sourceName("Ordner im Schrank")).toBe("");
  });

  it("gives the kind of the place for the symbol", () => {
    expect(sourceKind("https://1drv.ms/b/c/abc")).toBe("onedrive");
    expect(sourceKind("https://onedrive.live.com/?id=1")).toBe("onedrive");
    expect(sourceKind("https://docs.google.com/document/d/1")).toBe("google-drive");
    expect(sourceKind("https://www.dropbox.com/s/abc")).toBe("dropbox");
    expect(sourceKind("https://example.com/a.pdf")).toBe("other");
    expect(sourceKind("https://evil-1drv.ms/b/abc")).toBe("other");
    expect(sourceKind("kein link")).toBe("other");
  });
});

describe("documentsText", () => {
  const link = (address: string) => ({ link: address });

  it("names a file in a storage a document, and a web page a link", () => {
    expect(linkKind("https://1drv.ms/b/c/abc")).toBe("document");
    expect(linkKind("https://www.dropbox.com/s/abc")).toBe("document");
    expect(linkKind("https://www.bzst.de/")).toBe("link");
  });

  it("counts the documents first, then the links", () => {
    const vertrag = link("https://onedrive.live.com?id=1");
    const seite = link("https://www.bzst.de/");
    expect(documentsText([seite, vertrag, vertrag])).toBe("2 Dokumente · 1 Link");
    expect(documentsText([vertrag])).toBe("1 Dokument");
    expect(documentsText([seite, seite], ", ")).toBe("2 Links");
    expect(documentsText([seite])).toBe("1 Link");
    expect(documentsText([])).toBe("");
  });
});
