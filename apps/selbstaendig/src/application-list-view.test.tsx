import { createMemoryFolder, createMemoryFolderHost } from "@pocket-apps/core/data-file/testing";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Pages } from "./pages.tsx";
import {
  DataFileProvider,
  type Application,
  type ApplicationStep,
  type Business,
} from "./schema.ts";
import { todayIso } from "./values.ts";

const FILE = "selbstaendig/selbstaendig.json";

function step(
  id: string,
  kind: ApplicationStep["kind"],
  day: string,
  more: Partial<ApplicationStep> = {},
): ApplicationStep {
  return { id, kind, day, note: "", documents: [], ...more };
}

function application(
  id: string,
  title: string,
  steps: ApplicationStep[],
  more: Partial<Application> = {},
): Application {
  return {
    id,
    title,
    company: "",
    platformId: null,
    rate: "",
    note: "",
    steps,
    contacts: [],
    ...more,
  };
}

const CV = {
  id: "d1",
  title: "Lebenslauf für Hays",
  link: "https://1drv.ms/b/cv",
  note: "",
  oneDrive: null,
};

const DATA: Business = {
  groups: [],
  clients: [],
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
  projects: [],
  applications: [
    application(
      "wait",
      "Data Engineer",
      [step("w1", "applied", "2026-01-10", { documents: [CV] })],
      {
        company: "Muster AG",
        platformId: "a1",
        rate: "95 € pro Stunde",
        note: "Sechs Monate, remote.",
      },
    ),
    application("talk", "Cloud Architekt", [
      step("t1", "contacted", "2026-02-01"),
      step("t2", "replied", "2026-02-02", { note: "Profil gesendet" }),
      step("t3", "interview", "2026-02-10"),
    ]),
    application("lost", "Backend Entwickler", [
      step("l1", "applied", "2025-10-01"),
      step("l2", "rejected", "2025-12-01"),
    ]),
    application("won", "Plattform Team", [
      step("o1", "applied", "2025-08-01"),
      step("o2", "accepted", "2025-09-01"),
    ]),
  ],
};

/** Opens the app with the data on the tab "Bewerbungen". */
async function open(data: Business = DATA) {
  const folder = createMemoryFolder();
  folder.files.set(FILE, {
    text: JSON.stringify({
      app: "selbstaendig",
      schemaVersion: 4,
      savedWith: "4.0",
      savedAt: "2026-12-07T12:00:00.000Z",
      data,
    }),
    lastModified: 1,
  });
  const user = userEvent.setup();
  render(
    <DataFileProvider folderHost={createMemoryFolderHost({ saved: folder })}>
      <Pages />
    </DataFileProvider>,
  );
  await user.click(await screen.findByRole("tab", { name: "Bewerbungen" }));
  await screen.findByRole("heading", { level: 2, name: "Bewerbungen" });
  return { user, folder };
}

function saved(folder: ReturnType<typeof createMemoryFolder>): Business {
  return (JSON.parse(folder.files.get(FILE)!.text) as { data: Business }).data;
}

function group(title: string) {
  return within(screen.getByRole("group", { name: title }));
}

/** The titles of the cards in the order of the screen. */
function titles(): string[] {
  return screen
    .queryAllByRole("group")
    .map((item) => document.getElementById(item.getAttribute("aria-labelledby")!)!.textContent);
}

type User = ReturnType<typeof userEvent.setup>;

/** Shows the details of the application `title`. */
async function unfold(user: User, title: string) {
  await user.click(group(title).getByRole("button", { name: new RegExp(`^${title}`) }));
}

describe("ApplicationListView", () => {
  it("shows the applications that run first, then those that ended, each with its status", async () => {
    await open();

    expect(titles()).toEqual([
      "Cloud Architekt",
      "Data Engineer",
      "Backend Entwickler",
      "Plattform Team",
    ]);
    expect(
      within(screen.getByRole("region", { name: "Offen" })).getByText("Offen · 2"),
    ).toBeInTheDocument();
    expect(screen.getByText("Abgeschlossen · 2")).toBeInTheDocument();
    expect(group("Cloud Architekt").getByText("Kennenlernen")).toBeInTheDocument();
    expect(
      group("Data Engineer").getByText(/^Muster AG · über Muster Vermittlung · vor \d+ Tagen$/),
    ).toBeInTheDocument();
    expect(group("Backend Entwickler").getByText("Absage")).toBeInTheDocument();
    expect(group("Backend Entwickler").getByText("01.12.2025")).toBeInTheDocument();
    expect(group("Plattform Team").getByText("Zusage")).toBeInTheDocument();
  });

  it("shows the details, the steps with the newest first and the document of a step", async () => {
    const { user } = await open();
    await unfold(user, "Data Engineer");
    const card = within(screen.getByRole("group", { name: "Data Engineer" }));

    expect(card.getByText("Muster AG")).toBeInTheDocument();
    expect(card.getByRole("button", { name: "Muster Vermittlung" })).toBeInTheDocument();
    expect(card.getByText("95 € pro Stunde")).toBeInTheDocument();
    expect(card.getByText("Sechs Monate, remote.")).toBeInTheDocument();
    // The line of the closed card is gone: the details say the same.
    expect(card.queryByText(/über Muster Vermittlung/)).toBeNull();
    const steps = within(card.getByRole("list", { name: "Verlauf: Data Engineer" }));
    expect(steps.getByText("10.01.2026")).toBeInTheDocument();
    expect(steps.getByRole("link", { name: "Lebenslauf für Hays" })).toHaveAttribute(
      "href",
      "https://1drv.ms/b/cv",
    );
    // The buttons that change a step show only after "Bearbeiten".
    expect(card.queryByRole("button", { name: /^Schritt .* bearbeiten$/ })).toBeNull();
    expect(card.queryByRole("heading", { name: "Kontakte" })).toBeNull();

    await unfold(user, "Cloud Architekt");
    const talk = within(screen.getByRole("list", { name: "Verlauf: Cloud Architekt" }));
    expect(talk.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Kennenlernen10.02.2026",
      "Geantwortet02.02.2026Profil gesendet",
      "Anfrage erhalten01.02.2026",
    ]);
  });

  it("adds an application with its first step and the document that the other side got", async () => {
    const { user, folder } = await open({ ...DATA, applications: [] });

    expect(screen.getByText("Noch keine Bewerbungen. Füge die erste hinzu.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Bewerbung hinzufügen" }));
    const dialog = within(screen.getByRole("dialog", { name: "Neue Bewerbung" }));
    await user.clear(dialog.getByLabelText("Tag"));
    await user.type(dialog.getByLabelText("Link zum Dokument"), "1drv.ms/b/profil");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));
    expect(dialog.getByText("Gib einen Titel ein.")).toBeInTheDocument();
    expect(dialog.getByText("Wähle einen Tag.")).toBeInTheDocument();
    expect(dialog.getByText("Gib dem Dokument einen Namen.")).toBeInTheDocument();

    await user.type(dialog.getByLabelText("Titel"), " ML Engineer ");
    await user.type(dialog.getByLabelText("Firma (optional)"), "Beispiel AG");
    await user.selectOptions(dialog.getByLabelText("Vermittler"), "Muster Vermittlung");
    await user.type(dialog.getByLabelText("Stundensatz (optional)"), "100 €");
    await user.type(dialog.getByLabelText("Notiz (optional)"), "Remote");
    await user.selectOptions(
      dialog.getByLabelText("Wie fing es an?"),
      "Ich habe eine Anfrage erhalten",
    );
    await user.type(dialog.getByLabelText("Tag"), todayIso());
    await user.type(dialog.getByLabelText("Name des Dokuments"), "Profil als PDF");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    // The new application is open: the user sees its first step.
    const card = within(screen.getByRole("group", { name: "ML Engineer" }));
    expect(card.getAllByText("Anfrage erhalten")).toHaveLength(2);
    expect(card.getByRole("link", { name: "Profil als PDF" })).toHaveAttribute(
      "href",
      "https://1drv.ms/b/profil",
    );
    await waitFor(() => {
      expect(saved(folder).applications).toMatchObject([
        {
          title: "ML Engineer",
          company: "Beispiel AG",
          platformId: "a1",
          rate: "100 €",
          note: "Remote",
          steps: [
            {
              kind: "contacted",
              day: todayIso(),
              note: "",
              documents: [
                {
                  title: "Profil als PDF",
                  link: "https://1drv.ms/b/profil",
                  note: "",
                  oneDrive: null,
                },
              ],
            },
          ],
          contacts: [],
        },
      ]);
    });
  });

  it("adds a new platform together with the application, after the user typed its name", async () => {
    const { user, folder } = await open({ ...DATA, applications: [] });
    await user.click(screen.getByRole("button", { name: "Bewerbung hinzufügen" }));
    const dialog = within(screen.getByRole("dialog", { name: "Neue Bewerbung" }));
    await user.type(dialog.getByLabelText("Titel"), "DevOps");
    await user.selectOptions(dialog.getByLabelText("Vermittler"), "Neuer Vermittler …");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));
    expect(dialog.getByText("Gib den Namen des Vermittlers ein.")).toBeInTheDocument();

    await user.type(dialog.getByLabelText("Name des neuen Vermittlers"), " Beispiel Personal ");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));

    expect(group("DevOps").getAllByText("Beworben")).toHaveLength(2);
    await waitFor(() => {
      const { platforms, applications } = saved(folder);
      expect(platforms.map((platform) => platform.title)).toEqual([
        "Muster Vermittlung",
        "Beispiel Personal",
      ]);
      expect(applications[0]?.platformId).toBe(platforms[1]?.id);
      expect(applications[0]?.steps[0]?.documents).toEqual([]);
    });

    // The link in the card goes to the own page of the new platform.
    await user.click(group("DevOps").getByRole("button", { name: "Beispiel Personal" }));
    expect(await screen.findByRole("button", { name: "Plattformen" })).toBeInTheDocument();
    expect(titles()).toEqual(["Beispiel Personal"]);
    const list = within(screen.getByRole("list", { name: "Bewerbungen" }));
    expect(list.getByText(/^Beworben · /)).toBeInTheDocument();
    await user.click(list.getByRole("button", { name: "DevOps" }));
    expect(await screen.findByRole("button", { name: "Bewerbungen" })).toBeInTheDocument();
    expect(titles()).toEqual(["DevOps"]);
  });

  it("adds a step with the kind that often comes next, and the step becomes the status", async () => {
    const { user, folder } = await open();
    await unfold(user, "Data Engineer");

    await user.click(screen.getByRole("button", { name: "Schritt zu Data Engineer hinzufügen" }));
    const dialog = within(screen.getByRole("dialog", { name: "Neuer Schritt" }));
    expect(dialog.getByLabelText("Was ist passiert?")).toHaveValue("presented");
    expect(dialog.getByLabelText("Tag")).toHaveValue(todayIso());
    await user.type(dialog.getByLabelText("Link zum Dokument"), "kein link");
    await user.clear(dialog.getByLabelText("Tag"));
    await user.click(dialog.getByRole("button", { name: "Speichern" }));
    expect(dialog.getByText("Wähle einen Tag.")).toBeInTheDocument();
    expect(dialog.getByText(/^Gib die Web-Adresse des Dokuments ein/)).toBeInTheDocument();

    await user.type(dialog.getByLabelText("Tag"), "2026-03-01");
    await user.clear(dialog.getByLabelText("Link zum Dokument"));
    await user.type(dialog.getByLabelText("Link zum Dokument"), "https://1drv.ms/b/kunde");
    await user.type(dialog.getByLabelText("Name des Dokuments"), "Profil für den Kunden");
    await user.type(dialog.getByLabelText("Notiz (optional)"), "an die Fachabteilung");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));

    const steps = within(screen.getByRole("list", { name: "Verlauf: Data Engineer" }));
    expect(steps.getByText("an die Fachabteilung")).toBeInTheDocument();
    expect(steps.getByRole("link", { name: "Profil für den Kunden" })).toBeInTheDocument();
    expect(group("Data Engineer").getAllByText("Beim Kunden vorgestellt")).toHaveLength(2);
    await waitFor(() => {
      expect(saved(folder).applications[0]?.steps[1]).toMatchObject({
        kind: "presented",
        day: "2026-03-01",
        note: "an die Fachabteilung",
        documents: [{ title: "Profil für den Kunden", link: "https://1drv.ms/b/kunde" }],
      });
    });

    // A step without a document: the application ends and goes to the second list.
    await user.click(screen.getByRole("button", { name: "Schritt zu Data Engineer hinzufügen" }));
    const next = within(screen.getByRole("dialog", { name: "Neuer Schritt" }));
    expect(next.getByLabelText("Was ist passiert?")).toHaveValue("interview");
    await user.selectOptions(next.getByLabelText("Was ist passiert?"), "Keine Antwort");
    await user.click(next.getByRole("button", { name: "Speichern" }));

    expect(titles()).toEqual([
      "Cloud Architekt",
      "Data Engineer",
      "Backend Entwickler",
      "Plattform Team",
    ]);
    expect(screen.getByText("Offen · 1")).toBeInTheDocument();
    expect(screen.getByText("Abgeschlossen · 3")).toBeInTheDocument();
  });

  it("changes and removes a step after „Bearbeiten“, but keeps the only step", async () => {
    const { user, folder } = await open();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await unfold(user, "Cloud Architekt");
    await user.click(screen.getByRole("button", { name: "Bewerbung Cloud Architekt bearbeiten" }));

    await user.click(
      screen.getByRole("button", { name: "Schritt Geantwortet am 02.02.2026 bearbeiten" }),
    );
    const dialog = within(screen.getByRole("dialog", { name: "Schritt bearbeiten" }));
    await user.selectOptions(dialog.getByLabelText("Was ist passiert?"), "Nachgefragt");
    await user.clear(dialog.getByLabelText("Notiz (optional)"));
    await user.click(dialog.getByRole("button", { name: "Speichern" }));
    await waitFor(() => {
      expect(saved(folder).applications[1]?.steps[1]).toEqual(
        step("t2", "followedUp", "2026-02-02"),
      );
    });

    await user.click(
      screen.getByRole("button", { name: "Schritt Kennenlernen am 10.02.2026 bearbeiten" }),
    );
    await user.click(screen.getByRole("button", { name: "Schritt löschen" }));
    expect(confirm).toHaveBeenCalledWith("Schritt „Kennenlernen am 10.02.2026“ löschen?");
    expect(screen.getByRole("dialog", { name: "Schritt bearbeiten" })).toBeInTheDocument();
    confirm.mockReturnValue(true);
    await user.click(screen.getByRole("button", { name: "Schritt löschen" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(group("Cloud Architekt").getAllByText("Nachgefragt")).toHaveLength(2);
    await waitFor(() => {
      expect(saved(folder).applications[1]?.steps.map((item) => item.id)).toEqual(["t1", "t2"]);
    });

    await user.click(screen.getByRole("button", { name: "Fertig" }));
    expect(screen.queryByRole("button", { name: /^Schritt .* bearbeiten$/ })).toBeNull();

    // The only step of an application has no button to remove it.
    await unfold(user, "Data Engineer");
    await user.click(screen.getByRole("button", { name: "Bewerbung Data Engineer bearbeiten" }));
    await user.click(
      screen.getByRole("button", { name: "Schritt Beworben am 10.01.2026 bearbeiten" }),
    );
    expect(screen.getByRole("dialog", { name: "Schritt bearbeiten" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Schritt löschen" })).toBeNull();
  });

  it("adds a document to a step and a contact to an application after „Bearbeiten“", async () => {
    const { user, folder } = await open();
    await unfold(user, "Cloud Architekt");
    await user.click(screen.getByRole("button", { name: "Bewerbung Cloud Architekt bearbeiten" }));

    // A step that is there gets one more document in its dialog, not with a button of its own.
    expect(screen.queryByRole("button", { name: /^Dokument zu .* hinzufügen$/ })).toBeNull();
    await user.click(
      screen.getByRole("button", { name: "Schritt Kennenlernen am 10.02.2026 bearbeiten" }),
    );
    const stepDialog = within(screen.getByRole("dialog", { name: "Schritt bearbeiten" }));
    expect(stepDialog.getByText("Weiteres Dokument (optional)")).toBeInTheDocument();
    await user.type(stepDialog.getByLabelText("Name des Dokuments"), "Agenda");
    await user.type(stepDialog.getByLabelText("Link zum Dokument"), "https://example.com/agenda");
    await user.click(stepDialog.getByRole("button", { name: "Speichern" }));
    const documents = within(
      screen.getByRole("list", { name: "Dokumente: Kennenlernen am 10.02.2026" }),
    );
    expect(documents.getByRole("link", { name: "Agenda" })).toBeInTheDocument();
    // The user can change the document: its row has the button for the dialog.
    await user.click(documents.getByRole("button", { name: "Dokument Agenda bearbeiten" }));
    const documentDialog = within(screen.getByRole("dialog", { name: "Dokument bearbeiten" }));
    await user.clear(documentDialog.getByLabelText("Name"));
    await user.type(documentDialog.getByLabelText("Name"), "Agenda des Gesprächs");
    await user.click(documentDialog.getByRole("button", { name: "Speichern" }));

    await user.click(screen.getByRole("button", { name: "Kontakt zu Cloud Architekt hinzufügen" }));
    const contactDialog = within(screen.getByRole("dialog", { name: "Neuer Kontakt" }));
    expect(
      contactDialog.getByText(/^Eine Person der Bewerbung „Cloud Architekt“\./),
    ).toBeInTheDocument();
    // A person of an application is no reference for the work.
    expect(contactDialog.queryByLabelText("Referenz")).toBeNull();
    await user.type(contactDialog.getByLabelText("Name"), "Anna Beispiel");
    await user.type(contactDialog.getByLabelText("Rolle (optional)"), "Recruiterin");
    await user.click(contactDialog.getByRole("button", { name: "Speichern" }));

    expect(group("Cloud Architekt").getByText("Recruiterin")).toBeInTheDocument();
    await waitFor(() => {
      const talk = saved(folder).applications[1];
      expect(talk?.steps[2]?.documents).toMatchObject([
        { title: "Agenda des Gesprächs", link: "https://example.com/agenda" },
      ]);
      expect(talk?.contacts).toMatchObject([
        { name: "Anna Beispiel", role: "Recruiterin", reference: false },
      ]);
    });

    // The contacts stay on the screen after "Fertig".
    await user.click(screen.getByRole("button", { name: "Fertig" }));
    expect(group("Cloud Architekt").getByRole("heading", { name: "Kontakte" })).toBeInTheDocument();
  });

  it("changes the fields of an application, and removes it only after the user confirms", async () => {
    const { user, folder } = await open();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await unfold(user, "Data Engineer");
    await user.click(screen.getByRole("button", { name: "Bewerbung Data Engineer bearbeiten" }));

    await user.click(screen.getByRole("button", { name: "Angaben von Data Engineer ändern" }));
    const dialog = within(screen.getByRole("dialog", { name: "Bewerbung bearbeiten" }));
    expect(dialog.getByLabelText("Vermittler")).toHaveValue("a1");
    expect(dialog.queryByLabelText("Wie fing es an?")).toBeNull();
    await user.selectOptions(dialog.getByLabelText("Vermittler"), "Direkt, ohne Vermittler");
    await user.clear(dialog.getByLabelText("Titel"));
    await user.type(dialog.getByLabelText("Titel"), "Senior Data Engineer");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));

    const card = within(screen.getByRole("group", { name: "Senior Data Engineer" }));
    expect(card.queryByRole("button", { name: "Muster Vermittlung" })).toBeNull();
    await waitFor(() => {
      expect(saved(folder).applications[0]).toMatchObject({
        id: "wait",
        title: "Senior Data Engineer",
        platformId: null,
        steps: [{ id: "w1" }],
      });
    });

    await user.click(
      screen.getByRole("button", { name: "Bewerbung Senior Data Engineer löschen" }),
    );
    expect(confirm).toHaveBeenCalledWith(
      "Bewerbung „Senior Data Engineer“ löschen? Das löscht auch: 1 Schritt, 1 Dokument.",
    );
    expect(titles()).toContain("Senior Data Engineer");
    confirm.mockReturnValue(true);
    await user.click(
      screen.getByRole("button", { name: "Bewerbung Senior Data Engineer löschen" }),
    );
    expect(titles()).not.toContain("Senior Data Engineer");
    await waitFor(() => {
      expect(saved(folder).applications.map((item) => item.id)).toEqual(["talk", "lost", "won"]);
    });
  });

  it("shows an application on its own page, and leaves the page after the removal", async () => {
    const { user } = await open();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await unfold(user, "Data Engineer");

    await user.click(screen.getByRole("button", { name: "Seite von Data Engineer öffnen" }));
    expect(await screen.findByRole("button", { name: "Bewerbungen" })).toBeInTheDocument();
    expect(titles()).toEqual(["Data Engineer"]);
    expect(screen.queryByText(/^Offen · /)).toBeNull();
    expect(screen.queryByRole("region", { name: "Offen" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Bewerbung hinzufügen" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Seite von Data Engineer öffnen" })).toBeNull();
    expect(screen.getByRole("list", { name: "Verlauf: Data Engineer" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Bewerbung Data Engineer bearbeiten" }));
    await user.click(screen.getByRole("button", { name: "Bewerbung Data Engineer löschen" }));
    expect(await screen.findByRole("tab", { name: "Bewerbungen" })).toBeInTheDocument();
  });
});
