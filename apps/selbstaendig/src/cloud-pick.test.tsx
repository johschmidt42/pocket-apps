import { createMemoryFolder, createMemoryFolderHost } from "@pocket-apps/core/data-file/testing";
import { CloudFilesContext } from "@pocket-apps/core/cloud-files";
import { fakeCloudFiles } from "@pocket-apps/core/cloud-files/testing";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Pages } from "./pages.tsx";
import { DataFileProvider, type Business } from "./schema.ts";

const FILE = "selbstaendig/selbstaendig.json";

const DATA: Business = {
  groups: [],
  clients: [
    {
      id: "c1",
      title: "Muster GmbH",
      validFrom: null,
      earlier: [],
      facts: [],
      contacts: [],
      documents: [],
    },
  ],
  platforms: [],
  projects: [],
  applications: [
    {
      id: "b1",
      title: "Data Engineer",
      company: "",
      platformId: null,
      rate: "",
      note: "",
      steps: [{ id: "s1", kind: "applied", day: "2026-01-10", note: "", documents: [] }],
      contacts: [],
    },
  ],
};

const ONEDRIVE = {
  folders: { Dokumente: { files: ["Rahmenvertrag 2026.pdf", "Lebenslauf.pdf"] } },
};
const DROPBOX = { folders: { Kunden: { files: ["Angebot & Plan.pdf"] } } };

/** Opens the app with the data on the tab `tab`, with a fake OneDrive and a fake Dropbox. */
async function open(tab: string) {
  const dropbox = fakeCloudFiles("dropbox", DROPBOX);
  const clouds = { onedrive: fakeCloudFiles("onedrive", ONEDRIVE), dropbox };
  const folder = createMemoryFolder();
  folder.files.set(FILE, {
    text: JSON.stringify({
      app: "selbstaendig",
      schemaVersion: 6,
      savedWith: "5.0",
      savedAt: "2026-12-08T12:00:00.000Z",
      data: DATA,
    }),
    lastModified: 1,
  });
  const user = userEvent.setup();
  render(
    <CloudFilesContext value={clouds}>
      <DataFileProvider folderHost={createMemoryFolderHost({ saved: folder })}>
        <Pages />
      </DataFileProvider>
    </CloudFilesContext>,
  );
  await user.click(await screen.findByRole("tab", { name: tab }));
  await screen.findByRole("heading", { level: 2, name: tab });
  return { user, folder, dropbox };
}

function saved(folder: ReturnType<typeof createMemoryFolder>): Business {
  return (JSON.parse(folder.files.get(FILE)!.text) as { data: Business }).data;
}

type User = ReturnType<typeof userEvent.setup>;

/** Picks the file `name` of the folder "Dokumente" in the dialog of OneDrive. */
async function pickInOneDrive(user: User, name: string) {
  const picker = within(await screen.findByRole("dialog", { name: "Aus OneDrive wählen" }));
  await user.click(await picker.findByRole("button", { name: "Ordner: Dokumente" }));
  await user.click(await picker.findByRole("button", { name: `Datei: ${name}` }));
  await waitFor(() => {
    expect(screen.queryByRole("dialog", { name: "Aus OneDrive wählen" })).toBeNull();
  });
}

describe("a document from OneDrive", () => {
  it("fills the name and the link of a new document of a client", async () => {
    const { user, folder } = await open("Kunden");
    await user.click(screen.getByRole("button", { name: /^Muster GmbH/ }));
    await user.click(screen.getByRole("button", { name: "Kunden Muster GmbH bearbeiten" }));
    await user.click(
      screen.getByRole("button", { name: "Dokument oder Link zu Muster GmbH hinzufügen" }),
    );
    const dialog = within(screen.getByRole("dialog", { name: "Dokument oder Link hinzufügen" }));

    await user.click(dialog.getByRole("button", { name: "Aus OneDrive wählen" }));
    // A search in the dialog of OneDrive does not save the form of the document behind it.
    const picker = within(await screen.findByRole("dialog", { name: "Aus OneDrive wählen" }));
    await user.type(picker.getByRole("textbox", { name: "In OneDrive suchen" }), "vertrag{Enter}");
    await picker.findByText("Treffer für „vertrag“");
    expect(dialog.queryByText("Gib einen Namen ein.")).toBeNull();
    await user.click(picker.getByRole("button", { name: "Zurück zu den Ordnern" }));
    await pickInOneDrive(user, "Rahmenvertrag 2026.pdf");

    // The name and the link come from OneDrive: the form shows the file, not the fields.
    expect(
      dialog.getByRole("group", { name: "Datei in OneDrive: Rahmenvertrag 2026" }),
    ).toHaveTextContent("Rahmenvertrag 2026.pdf in /Dokumente");
    expect(dialog.queryByLabelText("Name")).toBeNull();
    expect(dialog.queryByLabelText("Link")).toBeNull();
    await user.type(dialog.getByLabelText("Notiz (optional)"), "unterschrieben");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));

    expect(await screen.findByRole("link", { name: "Rahmenvertrag 2026" })).toHaveAttribute(
      "href",
      "https://onedrive.example/Dokumente/Rahmenvertrag%202026.pdf",
    );
    await waitFor(() => {
      expect(saved(folder).clients[0]?.documents).toMatchObject([
        {
          title: "Rahmenvertrag 2026",
          link: "https://onedrive.example/Dokumente/Rahmenvertrag%202026.pdf",
          note: "unterschrieben",
          // The place of the file in OneDrive helps to find it again later.
          cloudFile: { folder: "/Dokumente", fileName: "Rahmenvertrag 2026.pdf", found: true },
        },
      ]);
    });
  });

  it("keeps a name that the user typed, and closes the dialog of OneDrive without a file", async () => {
    const { user } = await open("Kunden");
    await user.click(screen.getByRole("button", { name: /^Muster GmbH/ }));
    await user.click(screen.getByRole("button", { name: "Kunden Muster GmbH bearbeiten" }));
    await user.click(
      screen.getByRole("button", { name: "Dokument oder Link zu Muster GmbH hinzufügen" }),
    );
    const dialog = within(screen.getByRole("dialog", { name: "Dokument oder Link hinzufügen" }));
    await user.type(dialog.getByLabelText("Name"), "Vertrag mit Muster");

    await user.click(dialog.getByRole("button", { name: "Aus OneDrive wählen" }));
    const picker = within(await screen.findByRole("dialog", { name: "Aus OneDrive wählen" }));
    await user.click(picker.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog", { name: "Aus OneDrive wählen" })).toBeNull();
    expect(dialog.getByLabelText("Link")).toHaveValue("");

    await user.click(dialog.getByRole("button", { name: "Aus OneDrive wählen" }));
    await pickInOneDrive(user, "Rahmenvertrag 2026.pdf");

    expect(
      dialog.getByRole("group", { name: "Datei in OneDrive: Vertrag mit Muster" }),
    ).toBeInTheDocument();
  });

  it("shows the fields again when the user takes the file out, and saves no place then", async () => {
    const { user, folder } = await open("Kunden");
    await user.click(screen.getByRole("button", { name: /^Muster GmbH/ }));
    await user.click(screen.getByRole("button", { name: "Kunden Muster GmbH bearbeiten" }));
    await user.click(
      screen.getByRole("button", { name: "Dokument oder Link zu Muster GmbH hinzufügen" }),
    );
    const dialog = within(screen.getByRole("dialog", { name: "Dokument oder Link hinzufügen" }));
    await user.click(dialog.getByRole("button", { name: "Aus OneDrive wählen" }));
    await pickInOneDrive(user, "Lebenslauf.pdf");

    await user.click(dialog.getByRole("button", { name: "Datei abwählen" }));
    expect(dialog.getByLabelText("Name")).toHaveValue("");
    expect(dialog.getByLabelText("Link")).toHaveValue("");
    await user.type(dialog.getByLabelText("Name"), "Lebenslauf");
    await user.type(dialog.getByLabelText("Link"), "https://1drv.ms/b/lebenslauf");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));

    await waitFor(() => {
      expect(saved(folder).clients[0]?.documents).toMatchObject([
        { title: "Lebenslauf", link: "https://1drv.ms/b/lebenslauf", cloudFile: null },
      ]);
    });
  });

  it("fills the document of a new step of an application", async () => {
    const { user, folder } = await open("Bewerbungen");
    await user.click(screen.getByRole("button", { name: /^Data Engineer/ }));
    await user.click(screen.getByRole("button", { name: "Schritt zu Data Engineer hinzufügen" }));
    const dialog = within(screen.getByRole("dialog", { name: "Neuer Schritt" }));

    await user.click(dialog.getByRole("button", { name: "Aus OneDrive wählen" }));
    await pickInOneDrive(user, "Lebenslauf.pdf");
    expect(dialog.getByRole("group", { name: "Datei in OneDrive: Lebenslauf" })).toHaveTextContent(
      "Lebenslauf.pdf in /Dokumente",
    );
    // A second pick changes the link, and the name stays.
    await user.click(dialog.getByRole("button", { name: "Aus OneDrive wählen" }));
    await pickInOneDrive(user, "Rahmenvertrag 2026.pdf");
    expect(dialog.getByRole("group", { name: "Datei in OneDrive: Lebenslauf" })).toHaveTextContent(
      "Rahmenvertrag 2026.pdf in /Dokumente",
    );
    // The user can take the file out: then the fields show again, empty.
    await user.click(dialog.getByRole("button", { name: "Datei abwählen" }));
    expect(dialog.getByLabelText("Link zum Dokument")).toHaveValue("");
    expect(dialog.getByLabelText("Name des Dokuments")).toHaveValue("");
    await user.click(dialog.getByRole("button", { name: "Aus OneDrive wählen" }));
    await pickInOneDrive(user, "Rahmenvertrag 2026.pdf");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));

    await waitFor(() => {
      expect(saved(folder).applications[0]?.steps[1]?.documents).toMatchObject([
        {
          title: "Rahmenvertrag 2026",
          link: "https://onedrive.example/Dokumente/Rahmenvertrag%202026.pdf",
          cloudFile: { folder: "/Dokumente", fileName: "Rahmenvertrag 2026.pdf" },
        },
      ]);
    });
  });

  it("uploads a file of the device into the app folder, and fills the name and the link", async () => {
    const { user, folder } = await open("Kunden");
    await user.click(screen.getByRole("button", { name: /^Muster GmbH/ }));
    await user.click(screen.getByRole("button", { name: "Kunden Muster GmbH bearbeiten" }));
    await user.click(
      screen.getByRole("button", { name: "Dokument oder Link zu Muster GmbH hinzufügen" }),
    );
    const dialog = within(screen.getByRole("dialog", { name: "Dokument oder Link hinzufügen" }));
    // On a computer, there is no button for the camera.
    expect(dialog.queryByRole("button", { name: /^Foto/ })).toBeNull();

    await user.upload(
      dialog.getByLabelText("Datei zum Hochladen in OneDrive"),
      new File(["%PDF"], "Angebot 2027.pdf", { type: "application/pdf" }),
    );
    const upload = within(await screen.findByRole("dialog", { name: "In OneDrive hochladen" }));
    await user.click(await upload.findByRole("button", { name: "Hochladen" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "In OneDrive hochladen" })).toBeNull();
    });

    expect(
      dialog.getByRole("group", { name: "Datei in OneDrive: Angebot 2027" }),
    ).toHaveTextContent("Angebot 2027.pdf in /Apps/Pocket Apps/selbstaendig/Dokumente");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));
    await waitFor(() => {
      expect(saved(folder).clients[0]?.documents).toMatchObject([
        {
          title: "Angebot 2027",
          cloudFile: {
            folder: "/Apps/Pocket Apps/selbstaendig/Dokumente",
            fileName: "Angebot 2027.pdf",
            found: true,
          },
        },
      ]);
    });
  });

  it("uploads a photo of the camera on a phone, with the day in its name", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)" }));
    const { user } = await open("Bewerbungen");
    await user.click(screen.getByRole("button", { name: /^Data Engineer/ }));
    await user.click(screen.getByRole("button", { name: "Schritt zu Data Engineer hinzufügen" }));
    const dialog = within(screen.getByRole("dialog", { name: "Neuer Schritt" }));

    await user.upload(
      dialog.getByLabelText("Foto zum Hochladen in OneDrive"),
      new File(["jpg"], "1765372800000.jpg", { type: "image/jpeg" }),
    );
    const upload = within(await screen.findByRole("dialog", { name: "In OneDrive hochladen" }));
    expect(upload.getByText(/^Foto \d{4}-\d\d-\d\d \d\d-\d\d\.jpg$/)).toBeInTheDocument();
    // The user closes the dialog first, and the form stays empty.
    await user.click(upload.getByRole("button", { name: "Close" }));
    expect(dialog.getByLabelText("Link zum Dokument")).toHaveValue("");

    await user.upload(
      dialog.getByLabelText("Foto zum Hochladen in OneDrive"),
      new File(["jpg"], "1765372800000.jpg", { type: "image/jpeg" }),
    );
    const again = within(await screen.findByRole("dialog", { name: "In OneDrive hochladen" }));
    await user.click(await again.findByRole("button", { name: "Hochladen" }));

    await waitFor(() => {
      expect(
        dialog.getByRole("group", { name: /^Datei in OneDrive: Foto \d{4}-\d\d-\d\d \d\d-\d\d$/ }),
      ).toBeInTheDocument();
    });
  });
});

describe("a document from Dropbox", () => {
  /** Opens the dialog of a new document of the client. */
  async function openDialog() {
    const view = await open("Kunden");
    const { user } = view;
    await user.click(screen.getByRole("button", { name: /^Muster GmbH/ }));
    await user.click(screen.getByRole("button", { name: "Kunden Muster GmbH bearbeiten" }));
    await user.click(
      screen.getByRole("button", { name: "Dokument oder Link zu Muster GmbH hinzufügen" }),
    );
    const dialog = within(screen.getByRole("dialog", { name: "Dokument oder Link hinzufügen" }));
    return { ...view, dialog };
  }

  it("keeps the ID of the file, and the link follows the file after a move", async () => {
    const { user, folder, dropbox, dialog } = await openDialog();
    await user.click(dialog.getByRole("button", { name: "Aus Dropbox wählen" }));
    const picker = within(await screen.findByRole("dialog", { name: "Aus Dropbox wählen" }));
    await user.click(await picker.findByRole("button", { name: "Ordner: Kunden" }));
    await user.click(await picker.findByRole("button", { name: "Datei: Angebot & Plan.pdf" }));

    expect(
      await dialog.findByRole("group", { name: "Datei in Dropbox: Angebot & Plan" }),
    ).toHaveTextContent("Angebot & Plan.pdf in /Kunden");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));
    const link = "https://www.dropbox.com/home/Kunden?preview=Angebot%20%26%20Plan.pdf";
    expect(await screen.findByRole("link", { name: "Angebot & Plan" })).toHaveAttribute(
      "href",
      link,
    );
    await waitFor(() => {
      expect(saved(folder).clients[0]?.documents).toMatchObject([
        {
          link,
          cloudFile: {
            service: "dropbox",
            fileId: "/Kunden/Angebot & Plan.pdf",
            folder: "/Kunden",
            found: true,
          },
        },
      ]);
    });

    // The user moves the file in Dropbox, and comes back to the link.
    dropbox.move("/Kunden/Angebot & Plan.pdf", "/Archiv/Angebot alt.pdf");
    await user.hover(screen.getByRole("link", { name: "Angebot & Plan" }));
    await waitFor(() => {
      expect(screen.getByRole("link", { name: "Angebot & Plan" })).toHaveAttribute(
        "href",
        "https://www.dropbox.com/home/Archiv?preview=Angebot%20alt.pdf",
      );
    });
    // Only a check saves the new place.
    expect(saved(folder).clients[0]?.documents[0]?.link).toBe(link);

    // Without a connection, the last known address stays.
    dropbox.failure = "Dropbox hat mit dem Fehler 503 geantwortet.";
    await user.unhover(screen.getByRole("link", { name: "Angebot & Plan" }));
    await user.hover(screen.getByRole("link", { name: "Angebot & Plan" }));
    expect(screen.getByRole("link", { name: "Angebot & Plan" })).toHaveAttribute(
      "href",
      "https://www.dropbox.com/home/Archiv?preview=Angebot%20alt.pdf",
    );
  });

  it("uploads a file of the device into the same folder as in OneDrive", async () => {
    const { user, dialog } = await openDialog();
    await user.upload(
      dialog.getByLabelText("Datei zum Hochladen in Dropbox"),
      new File(["%PDF"], "Rechnung.pdf", { type: "application/pdf" }),
    );
    const upload = within(await screen.findByRole("dialog", { name: "In Dropbox hochladen" }));
    await user.click(await upload.findByRole("button", { name: "Hochladen" }));

    expect(
      await dialog.findByRole("group", { name: "Datei in Dropbox: Rechnung" }),
    ).toHaveTextContent("Rechnung.pdf in /Apps/Pocket Apps/selbstaendig/Dokumente");
  });
});
