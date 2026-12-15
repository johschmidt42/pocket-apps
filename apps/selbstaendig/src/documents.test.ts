import { describe, expect, it } from "vitest";
import {
  addDocument,
  changeDocument,
  documentAddress,
  documentsOf,
  documentTitleOf,
  photoFileName,
  fileRef,
  pickedPlace,
  placeFor,
  removeDocument,
  setPlaces,
  typedDocument,
  typedDocumentErrorText,
  type DocumentInput,
} from "./documents.ts";
import { schema, type Business } from "./schema.ts";

const CONTRACT = {
  id: "d1",
  title: "Rahmenvertrag",
  link: "https://1drv.ms/b/abc",
  note: "",
  cloudFile: null,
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
      contactId: null,
      documents: [],
    },
  ],
};

const INPUT: DocumentInput = {
  title: "Angebot",
  link: "https://drive.google.com/file/d/1/view",
  note: "Stand 2026",
  cloudFile: null,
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
    cloudFile: null,
  };
  const OLD_LETTER = {
    id: "d6",
    title: "Altes Schreiben",
    link: "https://1drv.ms/b/alt",
    note: "",
    cloudFile: null,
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

describe("the place of a file in a cloud", () => {
  const PICKED = pickedPlace(
    {
      service: "onedrive",
      id: "A!s1",
      name: "Angebot.pdf",
      link: "https://onedrive.live.com?id=A!s1",
      folder: "/Kunden",
    },
    new Date("2026-12-09T12:00:00.000Z"),
  );
  const PLACE = PICKED.place;

  it("takes the place of the picked file, for its link only", () => {
    expect(PICKED).toEqual({
      link: "https://onedrive.live.com?id=A!s1",
      place: {
        service: "onedrive",
        fileId: "A!s1",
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

  it("gives the file for a check: of the place, or else of the ID in the link", () => {
    const idOf = (link: string) => (link === "https://a.de/mit-id" ? "A!s2" : null);
    expect(fileRef("https://a.de/mit-id", PLACE, idOf)).toEqual({
      service: "onedrive",
      fileId: "A!s1",
    });
    expect(fileRef("https://a.de/mit-id", null, idOf)).toEqual({
      service: "onedrive",
      fileId: "A!s2",
    });
    expect(fileRef("https://a.de/", null, idOf)).toBeNull();
  });

  it("keeps the place of a document while its link stays, and takes the place of a new pick", () => {
    // A check can also give a new link: the address of a file that moved in Dropbox.
    const checked = setPlaces(DATA, new Map([["d1", { link: "https://a.de/neu", place: PLACE }]]));
    expect(checked.clients[0]?.documents[0]?.link).toBe("https://a.de/neu");
    const withPlace = setPlaces(DATA, new Map([["d1", { link: CONTRACT.link, place: PLACE }]]));
    expect(withPlace.clients[0]?.documents[0]?.cloudFile).toBe(PLACE);
    expect(setPlaces(DATA, new Map())).toEqual(DATA);

    const renamed = changeDocument(withPlace, "d1", { ...CONTRACT, title: "Vertrag" }, null);
    expect(renamed.clients[0]?.documents[0]).toMatchObject({ title: "Vertrag", cloudFile: PLACE });

    const other = changeDocument(
      withPlace,
      "d1",
      { ...CONTRACT, link: "https://1drv.ms/b/x" },
      null,
    );
    expect(other.clients[0]?.documents[0]?.cloudFile).toBeNull();

    const picked = changeDocument(DATA, "d1", { ...CONTRACT, link: PICKED.link }, PICKED);
    expect(picked.clients[0]?.documents[0]?.cloudFile).toBe(PLACE);
  });
});

describe("photoFileName", () => {
  it("names a photo by the day and the time, and keeps the ending of the camera", () => {
    const now = new Date(2026, 11, 10, 9, 5);
    expect(photoFileName("1765372800000.jpg", now)).toBe("Foto 2026-12-10 09-05.jpg");
    expect(photoFileName("IMG_1.HEIC", now)).toBe("Foto 2026-12-10 09-05.HEIC");
    expect(photoFileName("image", now)).toBe("Foto 2026-12-10 09-05.jpg");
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

describe("typedDocument", () => {
  it("gives the document the place of the picked file, for its link only", () => {
    const place = {
      service: "dropbox" as const,
      fileId: "id:cv",
      folder: "/",
      fileName: "cv.pdf",
      found: true,
      checkedAt: "2026-12-09T12:00:00.000Z",
    };
    const known = { link: "https://1drv.ms/b/cv", place };

    expect(typedDocument("https://1drv.ms/b/cv", "Lebenslauf", known).document?.cloudFile).toBe(
      place,
    );
    expect(
      typedDocument("https://1drv.ms/b/neu", "Lebenslauf", known).document?.cloudFile,
    ).toBeNull();
  });

  it("gives no document for two empty fields", () => {
    expect(typedDocument("", " ")).toEqual({ document: null, error: null });
  });

  it("gives the document with a full web address", () => {
    expect(typedDocument(" 1drv.ms/b/cv ", " Lebenslauf ")).toEqual({
      document: { title: "Lebenslauf", link: "https://1drv.ms/b/cv", note: "", cloudFile: null },
      error: null,
    });
  });

  it("names the field that is wrong", () => {
    expect(typedDocument("kein link", "Lebenslauf").error).toBe("link");
    expect(typedDocument("", "Lebenslauf").error).toBe("link");
    expect(typedDocument("https://1drv.ms/b/cv", "").error).toBe("title");
  });

  it("gives the text of an error only to its field", () => {
    expect(typedDocumentErrorText("link", "link")).toContain("Web-Adresse");
    expect(typedDocumentErrorText("title", "title")).toContain("Namen");
    expect(typedDocumentErrorText("link", "title")).toBeNull();
    expect(typedDocumentErrorText(null, "link")).toBeNull();
  });
});
