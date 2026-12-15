import { createMemoryFolder, createMemoryFolderHost } from "@pocket-apps/core/data-file/testing";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Pages } from "./pages.tsx";
import { currentVersion } from "@pocket-apps/core/data-file";
import { DataFileProvider, schema, type Business, type Project } from "./schema.ts";

const FILE = "selbstaendig/selbstaendig.json";

function project(id: string, title: string, more: Partial<Project> = {}): Project {
  return {
    id,
    title,
    clientId: null,
    platformId: null,
    start: null,
    end: null,
    role: "",
    description: "",
    tech: "",
    contactId: null,
    documents: [],
    ...more,
  };
}

const DATA: Business = {
  groups: [{ id: "g1", title: "Steuer", validFrom: null, earlier: [], facts: [] }],
  clients: [
    {
      id: "c1",
      title: "Muster GmbH",
      validFrom: null,
      earlier: [],
      facts: [
        {
          id: "f1",
          label: "Ort",
          value: "Köln",
          validFrom: null,
          note: "",
          documents: [],
          earlier: [],
        },
      ],
      contacts: [],
      documents: [],
    },
    {
      id: "c2",
      title: "Beispiel AG",
      validFrom: null,
      earlier: [],
      facts: [],
      contacts: [],
      documents: [],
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
    project("old", "ID-Graph", { clientId: "c1", start: "2024-02-01", end: "2024-12-31" }),
    project("new", "Videoplattform", {
      clientId: "c1",
      platformId: "a1",
      start: "2025-01-01",
      role: "Software Engineer",
      description: "Backend und Web.\nZweite Zeile.",
      tech: "Python, TypeScript",
    }),
    project("plain", "Ohne Details"),
  ],
};

/** Opens the app with the data. `hash` is the hash of the URL at the start, for a bookmark. */
async function open(data: Business = DATA, hash = "") {
  if (hash !== "") window.history.replaceState(null, "", `/${hash}`);
  const folder = createMemoryFolder();
  folder.files.set(FILE, {
    text: JSON.stringify({
      app: "selbstaendig",
      schemaVersion: currentVersion(schema),
      savedWith: "9.0",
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
  await screen.findByRole("heading", { level: 2 });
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

async function showTab(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole("tab", { name }));
  await screen.findByRole("heading", { level: 2, name });
}

describe("Pages", () => {
  it("shows one tab for each part of the business", async () => {
    const { user } = await open();

    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "Stammdaten",
      "Kunden",
      "Projekte",
      "Bewerbungen",
      "Plattformen",
    ]);
    expect(screen.getByRole("tab", { name: "Stammdaten" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(titles()).toEqual(["Steuer"]);

    await showTab(user, "Kunden");
    expect(titles()).toEqual(["Muster GmbH", "Beispiel AG"]);
    await showTab(user, "Plattformen");
    expect(titles()).toEqual(["Muster Vermittlung"]);
    await showTab(user, "Projekte");
    expect(titles()).toEqual(["Videoplattform", "ID-Graph", "Ohne Details"]);
  });

  it("shows the projects with the newest first, and the details of an open project", async () => {
    const { user } = await open();
    await showTab(user, "Projekte");

    expect(screen.getByText("3 Projekte")).toBeInTheDocument();
    expect(
      group("ID-Graph").getByText("Muster GmbH · 02/2024 – 12/2024 · 11 Monate"),
    ).toBeInTheDocument();
    expect(
      group("Videoplattform").getByText(/^Muster GmbH · seit 01\/2025 · /),
    ).toBeInTheDocument();
    expect(group("Videoplattform").getByText("läuft")).toBeInTheDocument();
    expect(group("ID-Graph").queryByText("läuft")).toBeNull();
    expect(group("Ohne Details").getByText("Noch keine Details")).toBeInTheDocument();

    await user.click(group("Videoplattform").getByRole("button", { name: /^Videoplattform/ }));
    expect(
      group("Videoplattform").getByRole("button", { name: "Muster GmbH" }),
    ).toBeInTheDocument();
    expect(
      group("Videoplattform").getByRole("button", { name: "Muster Vermittlung" }),
    ).toBeInTheDocument();
    expect(group("Videoplattform").getByText(/^seit 01\/2025 · /)).toBeInTheDocument();
    expect(group("Videoplattform").getByText("Software Engineer")).toBeInTheDocument();
    expect(
      group("Videoplattform").getByText(/Backend und Web\.\s+Zweite Zeile\./),
    ).toBeInTheDocument();
    expect(group("Videoplattform").getByText("Python, TypeScript")).toBeInTheDocument();

    await user.click(group("Ohne Details").getByRole("button", { name: /^Ohne Details/ }));
    expect(
      group("Ohne Details").getByText("Noch keine Details. Trage sie mit „Bearbeiten“ ein."),
    ).toBeInTheDocument();
    expect(group("Ohne Details").queryByText("Kunde")).toBeNull();
    expect(group("Ohne Details").queryByText("Zeitraum")).toBeNull();
  });

  it("adds a project with a client, after a title and a correct time", async () => {
    const { user, folder } = await open({ ...DATA, projects: [] });
    await showTab(user, "Projekte");

    expect(screen.getByText("Noch keine Projekte. Füge das erste hinzu.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Projekt hinzufügen" }));
    const dialog = within(screen.getByRole("dialog", { name: "Neues Projekt" }));
    await user.click(dialog.getByRole("button", { name: "Speichern" }));
    expect(dialog.getByText("Gib einen Titel ein.")).toBeInTheDocument();

    await user.type(dialog.getByLabelText("Titel"), " Datenplattform ");
    await user.selectOptions(dialog.getByLabelText("Kunde"), "Beispiel AG");
    await user.selectOptions(dialog.getByLabelText("Plattform"), "Muster Vermittlung");
    await user.type(dialog.getByLabelText("Beginn"), "2026-03-01");
    await user.type(dialog.getByLabelText("Ende"), "2026-02-01");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));
    expect(
      dialog.getByText("Das Ende liegt vor dem Beginn. Wähle einen späteren Tag."),
    ).toBeInTheDocument();

    await user.clear(dialog.getByLabelText("Ende"));
    await user.type(dialog.getByLabelText("Ende"), "2026-05-31");
    await user.type(dialog.getByLabelText("Rolle"), "Data Engineer");
    await user.type(dialog.getByLabelText("Inhalt"), "Aufbau einer Plattform.");
    await user.type(dialog.getByLabelText("Technik"), "Python");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("1 Projekt")).toBeInTheDocument();
    expect(group("Datenplattform").getByText("03/2026 – 05/2026 · 3 Monate")).toBeInTheDocument();
    expect(
      group("Datenplattform").getByRole("button", { name: "Beispiel AG" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(saved(folder).projects).toMatchObject([
        {
          title: "Datenplattform",
          clientId: "c2",
          platformId: "a1",
          start: "2026-03-01",
          end: "2026-05-31",
          role: "Data Engineer",
          description: "Aufbau einer Plattform.",
          tech: "Python",
        },
      ]);
    });
  });

  it("picks a contact of the client or of the platform for a project, and links to its partner", async () => {
    const person = (id: string, name: string, role: string) => ({
      id,
      name,
      role,
      email: "",
      phone: "",
      note: "",
      reference: false,
    });
    const [client, other] = DATA.clients;
    const [platform] = DATA.platforms;
    const { user, folder } = await open({
      ...DATA,
      clients: [
        { ...client!, contacts: [person("k1", "Erika Beispiel", "Projektleiterin")] },
        other!,
      ],
      platforms: [{ ...platform!, contacts: [person("k2", "Max Muster", "")] }],
    });
    await showTab(user, "Projekte");
    await user.click(group("Videoplattform").getByRole("button", { name: /^Videoplattform/ }));
    await user.click(screen.getByRole("button", { name: "Projekt Videoplattform bearbeiten" }));
    let dialog = within(screen.getByRole("dialog", { name: "Projekt bearbeiten" }));
    const contact = dialog.getByLabelText("Ansprechpartner");
    expect(contact).toHaveValue("");
    expect(
      within(contact)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Kein Ansprechpartner", "Erika Beispiel", "Max Muster"]);
    expect(within(contact).getByRole("group", { name: "Muster Vermittlung" })).toBeInTheDocument();
    await user.selectOptions(contact, "Erika Beispiel");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));

    expect(group("Videoplattform").getByText("Ansprechpartner")).toBeInTheDocument();
    expect(group("Videoplattform").getByText("Projektleiterin")).toBeInTheDocument();
    await waitFor(() => {
      expect(saved(folder).projects[1]).toMatchObject({ id: "new", contactId: "k1" });
    });

    // Without the client, its contact is not the contact of the project.
    await user.click(screen.getByRole("button", { name: "Projekt Videoplattform bearbeiten" }));
    dialog = within(screen.getByRole("dialog", { name: "Projekt bearbeiten" }));
    expect(dialog.getByLabelText("Ansprechpartner")).toHaveValue("k1");
    await user.selectOptions(dialog.getByLabelText("Kunde"), "Beispiel AG");
    expect(dialog.getByLabelText("Ansprechpartner")).toHaveValue("");
    await user.selectOptions(dialog.getByLabelText("Plattform"), "Direkt, ohne Plattform");
    expect(dialog.getByLabelText("Ansprechpartner")).toHaveAccessibleDescription(
      "Wähle zuerst einen Kunden oder eine Plattform mit Kontakten.",
    );
    await user.selectOptions(dialog.getByLabelText("Plattform"), "Muster Vermittlung");
    await user.selectOptions(dialog.getByLabelText("Ansprechpartner"), "Max Muster");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));
    await waitFor(() => {
      expect(saved(folder).projects[1]).toMatchObject({ clientId: "c2", contactId: "k2" });
    });

    await user.click(group("Videoplattform").getByRole("button", { name: "Max Muster" }));
    expect(
      await screen.findByRole("heading", { level: 2, name: "Plattformen" }),
    ).toBeInTheDocument();
    expect(window.location.hash).toBe("#a1");
  });

  it("changes a project, and removes it only after the user confirms", async () => {
    const { user, folder } = await open();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await showTab(user, "Projekte");
    await user.click(group("ID-Graph").getByRole("button", { name: /^ID-Graph/ }));

    await user.click(screen.getByRole("button", { name: "Projekt ID-Graph bearbeiten" }));
    const dialog = within(screen.getByRole("dialog", { name: "Projekt bearbeiten" }));
    expect(dialog.getByLabelText("Kunde")).toHaveValue("c1");
    expect(dialog.getByLabelText("Beginn")).toHaveValue("2024-02-01");
    await user.selectOptions(dialog.getByLabelText("Kunde"), "Kein Kunde");
    await user.clear(dialog.getByLabelText("Ende"));
    await user.click(dialog.getByRole("button", { name: "Speichern" }));

    expect(group("ID-Graph").queryByRole("button", { name: "Muster GmbH" })).toBeNull();
    expect(group("ID-Graph").getByText("läuft")).toBeInTheDocument();
    await waitFor(() => {
      expect(saved(folder).projects[0]).toMatchObject({ id: "old", clientId: null, end: null });
    });

    await user.click(screen.getByRole("button", { name: "Projekt ID-Graph bearbeiten" }));
    await user.click(screen.getByRole("button", { name: "Projekt löschen" }));
    expect(confirm).toHaveBeenCalledWith("Projekt „ID-Graph“ löschen?");
    expect(screen.getByRole("dialog", { name: "Projekt bearbeiten" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();

    confirm.mockReturnValue(true);
    await user.click(screen.getByRole("button", { name: "Projekt ID-Graph bearbeiten" }));
    await user.click(screen.getByRole("button", { name: "Projekt löschen" }));
    expect(titles()).toEqual(["Videoplattform", "Ohne Details"]);
  });

  it("opens the own page of the client from a project, then a project from the client, and goes back", async () => {
    const { user } = await open();
    await showTab(user, "Projekte");
    await user.click(group("Videoplattform").getByRole("button", { name: /^Videoplattform/ }));

    await user.click(group("Videoplattform").getByRole("button", { name: "Muster GmbH" }));

    expect(await screen.findByRole("heading", { level: 2, name: "Kunden" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#c1");
    expect(screen.queryByRole("tab")).toBeNull();
    expect(titles()).toEqual(["Muster GmbH"]);
    expect(group("Muster GmbH").getByText("Köln")).toBeInTheDocument();
    expect(group("Muster GmbH").getByRole("button", { name: /^Muster GmbH/ })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Seite von Muster GmbH öffnen" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Kunden hinzufügen" })).toBeNull();
    const projects = within(group("Muster GmbH").getByRole("list", { name: "Projekte" }));
    expect(projects.getAllByRole("button").map((link) => link.textContent)).toEqual([
      "Videoplattform",
      "ID-Graph",
    ]);
    expect(projects.getByText("02/2024 – 12/2024")).toBeInTheDocument();

    await user.click(projects.getByRole("button", { name: "ID-Graph" }));
    expect(await screen.findByRole("heading", { level: 2, name: "Projekte" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#old");
    expect(titles()).toEqual(["ID-Graph"]);
    expect(screen.queryByRole("button", { name: "Seite von ID-Graph öffnen" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Projekt hinzufügen" })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Projekte" }));
    expect(await screen.findByRole("tab", { name: "Projekte" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(window.location.hash).toBe("");
  });

  it("opens the own page of a platform and of a project with the button on the card", async () => {
    const { user } = await open();
    await showTab(user, "Plattformen");
    await user.click(
      group("Muster Vermittlung").getByRole("button", { name: /^Muster Vermittlung/ }),
    );
    await user.click(screen.getByRole("button", { name: "Seite von Muster Vermittlung öffnen" }));

    expect(await screen.findByRole("button", { name: "Plattformen" })).toBeInTheDocument();
    expect(titles()).toEqual(["Muster Vermittlung"]);
    expect(
      within(group("Muster Vermittlung").getByRole("list", { name: "Projekte" })).getByRole(
        "button",
        { name: "Videoplattform" },
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Plattformen" }));
    await showTab(user, "Projekte");
    await user.click(group("Ohne Details").getByRole("button", { name: /^Ohne Details/ }));
    await user.click(screen.getByRole("button", { name: "Seite von Ohne Details öffnen" }));
    expect(await screen.findByRole("button", { name: "Projekte" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#plain");
  });

  it("shows no button for an own page in the master data", async () => {
    const { user } = await open();
    await user.click(group("Steuer").getByRole("button", { name: /^Steuer/ }));

    expect(screen.queryByRole("button", { name: "Seite von Steuer öffnen" })).toBeNull();
    expect(screen.getByRole("button", { name: "Mehr zu Steuer" })).toBeInTheDocument();
  });

  it("shows the own page of an item for a bookmark, and the main page for an unknown ID", async () => {
    await open(DATA, "#new");

    expect(screen.getByRole("heading", { level: 2, name: "Projekte" })).toBeInTheDocument();
    expect(titles()).toEqual(["Videoplattform"]);
    expect(screen.getByText("Software Engineer")).toBeInTheDocument();
  });

  it("shows the main page for a bookmark of an item that is gone", async () => {
    await open(DATA, "#gone");

    expect(screen.getByRole("tab", { name: "Stammdaten" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(titles()).toEqual(["Steuer"]);
  });

  it("changes a client on its own page: a new fact, a new contact and a new name", async () => {
    const { user, folder } = await open(DATA, "#c2");

    expect(titles()).toEqual(["Beispiel AG"]);
    await user.click(screen.getByRole("button", { name: "Angabe zu Beispiel AG hinzufügen" }));
    await user.type(screen.getByLabelText("Bezeichnung"), "Ort");
    await user.type(screen.getByLabelText("Wert"), "Bonn");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await user.click(screen.getByRole("button", { name: "Kontakt zu Beispiel AG hinzufügen" }));
    await user.type(screen.getByLabelText("Name"), "Ben Muster");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await user.click(screen.getByRole("button", { name: "Mehr zu Beispiel AG" }));
    await user.click(await screen.findByRole("menuitem", { name: "Umbenennen" }));
    await user.clear(screen.getByLabelText("Name des Kunden"));
    await user.type(screen.getByLabelText("Name des Kunden"), "Beispiel SE");
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    expect(titles()).toEqual(["Beispiel SE"]);
    expect(group("Beispiel SE").getByText("Bonn")).toBeInTheDocument();
    expect(group("Beispiel SE").getByText("Ben Muster")).toBeInTheDocument();
    expect(window.location.hash).toBe("#c2");
    expect(screen.getByRole("button", { name: "Kunden" })).toBeInTheDocument();
    await waitFor(() => {
      expect(saved(folder).clients[1]).toMatchObject({
        id: "c2",
        title: "Beispiel SE",
        facts: [{ label: "Ort", value: "Bonn" }],
        contacts: [{ name: "Ben Muster" }],
      });
    });
  });

  it("leaves the own page of a client after the user removes the client", async () => {
    const { user, folder } = await open(DATA, "#c1");
    vi.spyOn(window, "confirm").mockReturnValue(true);

    await user.click(screen.getByRole("button", { name: "Mehr zu Muster GmbH" }));
    await user.click(await screen.findByRole("menuitem", { name: "Löschen" }));

    expect(await screen.findByRole("tab", { name: "Stammdaten" })).toBeInTheDocument();
    await waitFor(() => {
      expect(saved(folder).clients.map((client) => client.title)).toEqual(["Beispiel AG"]);
    });
    expect(saved(folder).projects.map((item) => item.clientId)).toEqual([null, null, null]);
  });

  it("leaves the own page of a project after the user removes the project", async () => {
    const { user, folder } = await open(DATA, "#plain");
    vi.spyOn(window, "confirm").mockReturnValue(true);

    await user.click(screen.getByRole("button", { name: "Projekt Ohne Details bearbeiten" }));
    await user.click(screen.getByRole("button", { name: "Projekt löschen" }));

    expect(await screen.findByRole("tab", { name: "Stammdaten" })).toBeInTheDocument();
    await waitFor(() => {
      expect(saved(folder).projects.map((item) => item.id)).toEqual(["old", "new"]);
    });
  });
  it("adds a link to a document to a client, changes it and removes it", async () => {
    const { user, folder } = await open(DATA, "#c1");
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    const documents = () =>
      within(group("Muster GmbH").getByRole("list", { name: "Dokumente und Links" }));

    expect(
      group("Muster GmbH").getByText(
        "Noch keine Dokumente und Links. Füge zum Beispiel einen Vertrag aus OneDrive oder Dropbox hinzu.",
      ),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Dokument oder Link zu Muster GmbH hinzufügen" }),
    );
    const dialog = within(screen.getByRole("dialog", { name: "Dokument oder Link hinzufügen" }));
    await user.type(dialog.getByLabelText("Link"), "kein link");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));
    expect(dialog.getByText("Gib einen Namen ein.")).toBeInTheDocument();
    expect(
      dialog.getByText("Gib die Web-Adresse des Dokuments ein. Sie beginnt mit https://."),
    ).toBeInTheDocument();
    await user.type(dialog.getByLabelText("Name"), " Rahmenvertrag ");
    await user.clear(dialog.getByLabelText("Link"));
    await user.type(dialog.getByLabelText("Link"), " 1drv.ms/b/c/abc ");
    await user.type(dialog.getByLabelText("Notiz (optional)"), "vom 29.01.2024");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    const link = documents().getByRole("link", { name: "Rahmenvertrag" });
    expect(link).toHaveAttribute("href", "https://1drv.ms/b/c/abc");
    expect(link).toHaveAttribute("target", "_blank");
    // The logo tells OneDrive: the line has only the note.
    expect(documents().getByText("vom 29.01.2024", { exact: true })).toBeInTheDocument();
    await waitFor(() => {
      expect(saved(folder).clients[0]?.documents).toMatchObject([
        {
          title: "Rahmenvertrag",
          link: "https://1drv.ms/b/c/abc",
          note: "vom 29.01.2024",
          cloudFile: null,
        },
      ]);
    });

    await user.click(screen.getByRole("button", { name: "Dokument Rahmenvertrag bearbeiten" }));
    const editing = within(screen.getByRole("dialog", { name: "Dokument bearbeiten" }));
    await user.clear(editing.getByLabelText("Name"));
    await user.type(editing.getByLabelText("Name"), "Vertrag");
    await user.clear(editing.getByLabelText("Link"));
    await user.type(editing.getByLabelText("Link"), "example.com/vertrag.pdf");
    await user.clear(editing.getByLabelText("Notiz (optional)"));
    await user.click(editing.getByRole("button", { name: "Speichern" }));
    expect(documents().getByRole("link", { name: "Vertrag" })).toHaveAttribute(
      "href",
      "https://example.com/vertrag.pdf",
    );
    expect(documents().getByText("example.com")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Link Vertrag bearbeiten" }));
    confirm.mockReturnValueOnce(false);
    await user.click(screen.getByRole("button", { name: "Link löschen" }));
    expect(confirm).toHaveBeenCalledWith("Link „Vertrag“ löschen?");
    expect(screen.getByRole("dialog", { name: "Link bearbeiten" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Link Vertrag bearbeiten" }));
    await user.click(screen.getByRole("button", { name: "Link löschen" }));
    expect(screen.queryByRole("link", { name: "Vertrag" })).toBeNull();
    await waitFor(() => {
      expect(saved(folder).clients[0]?.documents).toEqual([]);
    });
  });

  it("adds a link to a document to a project, and the project keeps it after a change", async () => {
    const { user, folder } = await open(DATA, "#old");

    await user.click(
      screen.getByRole("button", { name: "Dokument oder Link zu ID-Graph hinzufügen" }),
    );
    await user.type(screen.getByLabelText("Name"), "Einzelvertrag");
    await user.type(screen.getByLabelText("Link"), "https://drive.google.com/file/d/1/view");
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    const documents = within(group("ID-Graph").getByRole("list", { name: "Dokumente und Links" }));
    expect(documents.getByRole("link", { name: "Einzelvertrag" })).toHaveAttribute(
      "href",
      "https://drive.google.com/file/d/1/view",
    );
    // The logo tells Google Drive: no line names it.
    expect(documents.queryByText("Google Drive")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Projekt ID-Graph bearbeiten" }));
    await user.type(screen.getByLabelText("Rolle"), "Data Engineer");
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    await waitFor(() => {
      expect(saved(folder).projects[0]).toMatchObject({
        id: "old",
        role: "Data Engineer",
        documents: [{ title: "Einzelvertrag", link: "https://drive.google.com/file/d/1/view" }],
      });
    });
  });
});
