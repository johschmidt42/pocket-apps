import { describe, expect, it } from "vitest";
import {
  addApplication,
  addStep,
  agoText,
  applicationLists,
  applicationRemoveQuestion,
  applicationsOf,
  changeApplication,
  changeStep,
  findStep,
  isClosed,
  latestStep,
  nextStepKind,
  removeApplication,
  removeStep,
  sentDocument,
  sentDocumentErrorText,
  stepsNewestFirst,
  summaryText,
} from "./applications.ts";
import { STEP_KINDS, type Application, type ApplicationStep, type Business } from "./schema.ts";

function step(id: string, kind: ApplicationStep["kind"], day: string): ApplicationStep {
  return { id, kind, day, note: "", documents: [] };
}

function application(id: string, steps: ApplicationStep[], more: Partial<Application> = {}) {
  return {
    id,
    title: `Bewerbung ${id}`,
    company: "",
    platformId: null,
    rate: "",
    note: "",
    steps,
    contacts: [],
    ...more,
  } satisfies Application;
}

const WAITING = application("wait", [step("w1", "applied", "2026-11-20")], { platformId: "a1" });
const TALK = application("talk", [
  step("t1", "contacted", "2026-11-01"),
  step("t3", "interview", "2026-12-05"),
  step("t2", "replied", "2026-11-02"),
]);
const LOST = application("lost", [
  step("l1", "applied", "2026-10-01"),
  step("l2", "rejected", "2026-12-01"),
]);

const DATA: Business = {
  groups: [],
  clients: [],
  platforms: [],
  projects: [],
  applications: [WAITING, TALK, LOST],
};

describe("steps of an application", () => {
  it("sorts the steps by their day, the newest first", () => {
    expect(stepsNewestFirst(TALK).map((item) => item.id)).toEqual(["t3", "t2", "t1"]);
  });

  it("puts the step that the user added later first, for two steps of one day", () => {
    const sameDay = application("x", [
      step("a", "applied", "2026-12-01"),
      step("b", "presented", "2026-12-01"),
    ]);

    expect(stepsNewestFirst(sameDay).map((item) => item.id)).toEqual(["b", "a"]);
    expect(latestStep(sameDay).id).toBe("b");
  });

  it("takes the step with the newest day as the status", () => {
    expect(latestStep(TALK).kind).toBe("interview");
    expect(isClosed(TALK)).toBe(false);
    expect(isClosed(LOST)).toBe(true);
  });

  it("adds a step to one application only", () => {
    const next = addStep(DATA, "wait", step("w2", "presented", "2026-12-02"));

    expect(next.applications.map((item) => item.steps.length)).toEqual([2, 3, 2]);
    expect(latestStep(next.applications[0]!).kind).toBe("presented");
  });

  it("changes a step and keeps its documents", () => {
    const document = {
      id: "d1",
      title: "Lebenslauf",
      link: "https://1drv.ms/b/cv",
      note: "",
      cloudFile: null,
    };
    const data = {
      ...DATA,
      applications: [
        application("x", [{ ...step("s", "applied", "2026-12-01"), documents: [document] }]),
      ],
    };

    const next = changeStep(data, "s", { kind: "contacted", day: "2026-11-30", note: "per Mail" });

    expect(next.applications[0]?.steps).toEqual([
      { id: "s", kind: "contacted", day: "2026-11-30", note: "per Mail", documents: [document] },
    ]);
  });

  it("removes a step, but not the only step of an application", () => {
    expect(removeStep(DATA, "l2").applications[2]?.steps.map((item) => item.id)).toEqual(["l1"]);
    expect(removeStep(DATA, "w1").applications[0]?.steps.map((item) => item.id)).toEqual(["w1"]);
  });

  it("finds a step with its application", () => {
    expect(findStep(DATA, "t2")).toEqual({ application: TALK, step: TALK.steps[2] });
    expect(findStep(DATA, "missing")).toBeNull();
  });

  it("proposes the step that often comes next", () => {
    expect(nextStepKind("contacted")).toBe("replied");
    expect(nextStepKind("applied")).toBe("presented");
    expect(nextStepKind("replied")).toBe("presented");
    expect(nextStepKind("followedUp")).toBe("presented");
    expect(nextStepKind("presented")).toBe("interview");
    expect(nextStepKind("interview")).toBe("accepted");
    for (const kind of ["accepted", "rejected", "withdrawn", "ghosted"] as const) {
      expect(nextStepKind(kind)).toBe("followedUp");
    }
    // Each kind has a proposal that is a kind too.
    for (const kind of STEP_KINDS) expect(STEP_KINDS).toContain(nextStepKind(kind));
  });
});

describe("applications", () => {
  const input = { title: "Neu", company: "Muster AG", platformId: null, rate: "", note: "" };

  it("adds an application with its first step and without contacts", () => {
    const first = step("n1", "applied", "2026-12-08");

    const next = addApplication(DATA, "new", input, first);

    expect(next.applications.at(-1)).toEqual({ ...input, id: "new", steps: [first], contacts: [] });
  });

  it("changes the fields of an application and keeps its steps", () => {
    const next = changeApplication(DATA, "talk", { ...input, rate: "95 €" });

    expect(next.applications[1]).toEqual({ ...TALK, ...input, rate: "95 €" });
    expect(next.applications[0]).toEqual(WAITING);
  });

  it("removes an application", () => {
    expect(removeApplication(DATA, "talk").applications).toEqual([WAITING, LOST]);
  });

  it("splits the applications into those that run and those that ended, the newest first", () => {
    const lists = applicationLists(DATA.applications);

    expect(lists.open.map((item) => item.id)).toEqual(["talk", "wait"]);
    expect(lists.closed.map((item) => item.id)).toEqual(["lost"]);
  });

  it("lists the applications through a platform", () => {
    expect(applicationsOf(DATA, "a1")).toEqual([WAITING]);
    expect(applicationsOf(DATA, "other")).toEqual([]);
  });
});

describe("texts of an application", () => {
  it("tells how long ago a day is", () => {
    expect(agoText("2026-12-08", "2026-12-08")).toBe("heute");
    expect(agoText("2026-12-07", "2026-12-08")).toBe("gestern");
    expect(agoText("2026-11-26", "2026-12-08")).toBe("vor 12 Tagen");
    // The change of the clock in a month does not change the number of days.
    expect(agoText("2026-03-28", "2026-03-30")).toBe("vor 2 Tagen");
    expect(agoText("2026-12-15", "2026-12-08")).toBe("am 15.12.2026");
  });

  it("writes the line of a closed card", () => {
    const full = { ...WAITING, company: "Muster AG" };

    expect(summaryText(full, "Muster Vermittlung", "2026-12-08")).toBe(
      "Muster AG · über Muster Vermittlung · vor 18 Tagen",
    );
    expect(summaryText(WAITING, null, "2026-11-20")).toBe("heute");
    // An application that ended shows the day of its last step.
    expect(summaryText(LOST, null, "2026-12-08")).toBe("01.12.2026");
  });

  it("names what goes away with an application", () => {
    const document = {
      id: "d1",
      title: "Lebenslauf",
      link: "https://1drv.ms/b/cv",
      note: "",
      cloudFile: null,
    };
    const contact = {
      id: "k1",
      name: "Anna Beispiel",
      role: "",
      email: "",
      phone: "",
      note: "",
      reference: false,
    };
    const rich = application(
      "rich",
      [
        { ...step("r1", "applied", "2026-12-01"), documents: [document] },
        { ...step("r2", "presented", "2026-12-03"), documents: [{ ...document, id: "d2" }] },
      ],
      { contacts: [contact, { ...contact, id: "k2" }] },
    );

    expect(applicationRemoveQuestion(WAITING)).toBe(
      "Bewerbung „Bewerbung wait“ löschen? Das löscht auch: 1 Schritt.",
    );
    expect(applicationRemoveQuestion(rich)).toBe(
      "Bewerbung „Bewerbung rich“ löschen? Das löscht auch: 2 Schritte, 2 Dokumente, 2 Kontakte.",
    );
    expect(applicationRemoveQuestion({ ...rich, contacts: [contact] })).toContain("1 Kontakt.");
  });
});

describe("sentDocument", () => {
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

    expect(sentDocument("https://1drv.ms/b/cv", "Lebenslauf", known).document?.cloudFile).toBe(
      place,
    );
    expect(
      sentDocument("https://1drv.ms/b/neu", "Lebenslauf", known).document?.cloudFile,
    ).toBeNull();
  });

  it("gives no document for two empty fields", () => {
    expect(sentDocument("", " ")).toEqual({ document: null, error: null });
  });

  it("gives the document with a full web address", () => {
    expect(sentDocument(" 1drv.ms/b/cv ", " Lebenslauf ")).toEqual({
      document: { title: "Lebenslauf", link: "https://1drv.ms/b/cv", note: "", cloudFile: null },
      error: null,
    });
  });

  it("names the field that is wrong", () => {
    expect(sentDocument("kein link", "Lebenslauf").error).toBe("link");
    expect(sentDocument("", "Lebenslauf").error).toBe("link");
    expect(sentDocument("https://1drv.ms/b/cv", "").error).toBe("title");
  });

  it("gives the text of an error only to its field", () => {
    expect(sentDocumentErrorText("link", "link")).toContain("Web-Adresse");
    expect(sentDocumentErrorText("title", "title")).toContain("Namen");
    expect(sentDocumentErrorText("link", "title")).toBeNull();
    expect(sentDocumentErrorText(null, "link")).toBeNull();
  });
});
