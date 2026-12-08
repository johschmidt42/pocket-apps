import { describe, expect, it } from "vitest";
import {
  addDocument,
  changeDocument,
  documentAddress,
  documentsOf,
  removeDocument,
  sourceKind,
  sourceName,
  type DocumentInput,
} from "./documents.ts";
import { schema, type Business } from "./schema.ts";

const CONTRACT = { id: "d1", title: "Rahmenvertrag", link: "https://1drv.ms/b/abc", note: "" };

const DATA: Business = {
  groups: [{ id: "g1", title: "Steuer", validFrom: null, earlier: [], facts: [] }],
  clients: [
    {
      id: "c1",
      title: "Muster GmbH",
      validFrom: null,
      earlier: [],
      facts: [],
      contacts: [],
      documents: [CONTRACT],
    },
  ],
  platforms: [
    {
      id: "a1",
      title: "Muster Vermittlung",
      validFrom: null,
      earlier: [],
      facts: [],
      contacts: [],
      documents: [],
    },
  ],
  projects: [
    {
      id: "p1",
      title: "Datenplattform",
      clientId: "c1",
      platformId: null,
      start: null,
      end: null,
      role: "",
      description: "",
      tech: "",
      documents: [],
    },
  ],
};

const INPUT: DocumentInput = {
  title: "Angebot",
  link: "https://drive.google.com/file/d/1/view",
  note: "Stand 2026",
};

describe("documents", () => {
  it("adds a document at the end of the documents of a client, a platform or a project", () => {
    const next = addDocument(
      addDocument(addDocument(DATA, "c1", "d2", INPUT), "a1", "d3", INPUT),
      "p1",
      "d4",
      INPUT,
    );

    expect(next.clients[0]?.documents).toEqual([CONTRACT, { ...INPUT, id: "d2" }]);
    expect(next.platforms[0]?.documents).toEqual([{ ...INPUT, id: "d3" }]);
    expect(next.projects[0]?.documents).toEqual([{ ...INPUT, id: "d4" }]);
    expect(schema.validate.safeParse(next).success).toBe(true);
  });

  it("adds nothing for an ID that no item has", () => {
    expect(addDocument(DATA, "g1", "d2", INPUT)).toEqual(DATA);
  });

  it("changes only the document with the ID, and keeps the ID", () => {
    const next = changeDocument(addDocument(DATA, "p1", "d2", INPUT), "d1", INPUT);

    expect(next.clients[0]?.documents).toEqual([{ ...INPUT, id: "d1" }]);
    expect(next.projects[0]?.documents).toEqual([{ ...INPUT, id: "d2" }]);
  });

  it("removes a document", () => {
    expect(removeDocument(DATA, "d1").clients[0]?.documents).toEqual([]);
    expect(removeDocument(DATA, "missing").clients[0]?.documents).toEqual([CONTRACT]);
  });

  it("gives the documents of an item, or null for an ID that no item has", () => {
    expect(documentsOf(DATA, "c1")).toEqual([CONTRACT]);
    expect(documentsOf(DATA, "a1")).toEqual([]);
    expect(documentsOf(DATA, "p1")).toEqual([]);
    expect(documentsOf(DATA, "g1")).toBeNull();
  });
});

describe("documentAddress", () => {
  it("keeps a web address, without spaces at the ends", () => {
    expect(documentAddress("  https://1drv.ms/b/c/abc?e=x1!y#z ")).toBe(
      "https://1drv.ms/b/c/abc?e=x1!y#z",
    );
    expect(documentAddress("http://example.com/a.pdf")).toBe("http://example.com/a.pdf");
  });

  it("adds https:// to an address without it", () => {
    expect(documentAddress("1drv.ms/b/abc")).toBe("https://1drv.ms/b/abc");
    expect(documentAddress("drive.google.com/file/d/1/view")).toBe(
      "https://drive.google.com/file/d/1/view",
    );
    expect(documentAddress("example.ch")).toBe("https://example.ch");
  });

  it("gives null for a text that is no address", () => {
    expect(documentAddress("")).toBeNull();
    expect(documentAddress("kein link")).toBeNull();
    expect(documentAddress("Vertrag")).toBeNull();
    expect(documentAddress("ftp://example.com/a.pdf")).toBeNull();
    expect(documentAddress("https://exa mple.com")).toBeNull();
    expect(documentAddress("Ordner/Vertrag.pdf")).toBeNull();
  });
});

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
