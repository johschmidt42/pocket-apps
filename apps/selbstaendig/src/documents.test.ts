import { describe, expect, it } from "vitest";
import {
  addDocument,
  changeDocument,
  documentAddress,
  documentsOf,
  documentTitleOf,
  pickedPlace,
  placeFor,
  removeDocument,
  setPlaces,
  sourceKind,
  sourceName,
  type DocumentInput,
} from "./documents.ts";
import { schema, type Business } from "./schema.ts";

const CONTRACT = {
  id: "d1",
  title: "Rahmenvertrag",
  link: "https://1drv.ms/b/abc",
  note: "",
  oneDrive: null,
};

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
  applications: [],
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
  oneDrive: null,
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
    const next = changeDocument(addDocument(DATA, "p1", "d2", INPUT), "d1", INPUT, null);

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

describe("documents of a fact", () => {
  const LETTER = {
    id: "d7",
    title: "Schreiben",
    link: "https://1drv.ms/b/neu",
    note: "",
    oneDrive: null,
  };
  const OLD_LETTER = {
    id: "d6",
    title: "Altes Schreiben",
    link: "https://1drv.ms/b/alt",
    note: "",
    oneDrive: null,
  };
  const number = {
    id: "f1",
    label: "Steuernummer",
    value: "249/268/90251",
    validFrom: null,
    note: "",
    documents: [LETTER],
    earlier: [
      { id: "e1", value: "257/269/22317", validFrom: null, note: "", documents: [OLD_LETTER] },
    ],
  };
  const office = { ...number, id: "f0", documents: [], earlier: [] };
  const city = { ...number, id: "f2", documents: [], earlier: [] };
  const WITH_FACTS: Business = {
    ...DATA,
    groups: [
      {
        id: "g1",
        title: "Steuer",
        validFrom: null,
        facts: [number],
        earlier: [{ id: "s1", validFrom: null, facts: [office] }],
      },
    ],
    clients: DATA.clients.map((client) => ({ ...client, facts: [city] })),
  };

  it("gives the documents of a fact and of an earlier value", () => {
    expect(documentsOf(WITH_FACTS, "f1")).toEqual([LETTER]);
    expect(documentsOf(WITH_FACTS, "e1")).toEqual([OLD_LETTER]);
    expect(documentsOf(WITH_FACTS, "f0")).toEqual([]);
    expect(documentsOf(WITH_FACTS, "f2")).toEqual([]);
  });

  it("adds a document to a fact, to an earlier value and to a fact of an earlier state", () => {
    const next = ["f1", "e1", "f0", "f2"].reduce(
      (data, ownerId) => addDocument(data, ownerId, `new-${ownerId}`, INPUT),
      WITH_FACTS,
    );

    expect(documentsOf(next, "f1")).toEqual([LETTER, { ...INPUT, id: "new-f1" }]);
    expect(documentsOf(next, "e1")).toEqual([OLD_LETTER, { ...INPUT, id: "new-e1" }]);
    expect(documentsOf(next, "f0")).toEqual([{ ...INPUT, id: "new-f0" }]);
    expect(documentsOf(next, "f2")).toEqual([{ ...INPUT, id: "new-f2" }]);
    // The documents of the client itself stay.
    expect(next.clients[0]?.documents).toEqual([CONTRACT]);
    expect(schema.validate.safeParse(next).success).toBe(true);
  });

  it("changes and removes a document of a fact and of an earlier value", () => {
    const changed = changeDocument(WITH_FACTS, "d6", INPUT, null);
    expect(documentsOf(changed, "e1")).toEqual([{ ...INPUT, id: "d6" }]);
    expect(documentsOf(changed, "f1")).toEqual([LETTER]);

    const removed = removeDocument(removeDocument(WITH_FACTS, "d7"), "d6");
    expect(documentsOf(removed, "f1")).toEqual([]);
    expect(documentsOf(removed, "e1")).toEqual([]);
  });
});

describe("documents of a step of an application", () => {
  const data: Business = {
    ...DATA,
    applications: [
      {
        id: "b1",
        title: "Data Engineer",
        company: "",
        platformId: "a1",
        rate: "",
        note: "",
        steps: [{ id: "s1", kind: "applied", day: "2026-12-01", note: "", documents: [] }],
        contacts: [],
      },
    ],
  };

  it("adds, changes and removes a document of a step", () => {
    const added = addDocument(data, "s1", "d5", INPUT);
    expect(documentsOf(added, "s1")).toEqual([{ ...INPUT, id: "d5" }]);
    expect(schema.validate.safeParse(added).success).toBe(true);

    const changed = changeDocument(added, "d5", { ...INPUT, title: "Lebenslauf" }, null);
    expect(documentsOf(changed, "s1")?.[0]?.title).toBe("Lebenslauf");
    expect(documentsOf(removeDocument(changed, "d5"), "s1")).toEqual([]);
  });
});

describe("the place of a file in OneDrive", () => {
  const PICKED = pickedPlace(
    { name: "Angebot.pdf", link: "https://onedrive.live.com?id=A!s1", folder: "/Kunden" },
    new Date("2026-12-09T12:00:00.000Z"),
  );
  const PLACE = PICKED.place;

  it("takes the place of the picked file, for its link only", () => {
    expect(PICKED).toEqual({
      link: "https://onedrive.live.com?id=A!s1",
      place: {
        folder: "/Kunden",
        fileName: "Angebot.pdf",
        found: true,
        checkedAt: "2026-12-09T12:00:00.000Z",
      },
    });
    expect(placeFor("https://onedrive.live.com?id=A!s1", PICKED)).toBe(PLACE);
    expect(placeFor("https://1drv.ms/b/x", PICKED)).toBeNull();
    expect(placeFor("https://onedrive.live.com?id=A!s1", null)).toBeNull();
  });

  it("keeps the place of a document while its link stays, and takes the place of a new pick", () => {
    const withPlace = setPlaces(DATA, new Map([["d1", PLACE]]));
    expect(withPlace.clients[0]?.documents[0]?.oneDrive).toBe(PLACE);
    expect(setPlaces(DATA, new Map())).toEqual(DATA);

    const renamed = changeDocument(withPlace, "d1", { ...CONTRACT, title: "Vertrag" }, null);
    expect(renamed.clients[0]?.documents[0]).toMatchObject({ title: "Vertrag", oneDrive: PLACE });

    const other = changeDocument(
      withPlace,
      "d1",
      { ...CONTRACT, link: "https://1drv.ms/b/x" },
      null,
    );
    expect(other.clients[0]?.documents[0]?.oneDrive).toBeNull();

    const picked = changeDocument(DATA, "d1", { ...CONTRACT, link: PICKED.link }, PICKED);
    expect(picked.clients[0]?.documents[0]?.oneDrive).toBe(PLACE);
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

describe("documentTitleOf", () => {
  it("takes the name of the file without its ending", () => {
    expect(documentTitleOf("Vertrag 2026.pdf")).toBe("Vertrag 2026");
    expect(documentTitleOf("archiv.tar.gz")).toBe("archiv.tar");
    expect(documentTitleOf("Notizen")).toBe("Notizen");
    expect(documentTitleOf(".gitignore")).toBe(".gitignore");
    expect(documentTitleOf("Brief vom 05.12.2023")).toBe("Brief vom 05.12.2023");
    expect(documentTitleOf("Scan.PDF")).toBe("Scan");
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
