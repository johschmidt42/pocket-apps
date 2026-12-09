import { createMemoryFolder, createMemoryFolderHost } from "@pocket-apps/core/data-file/testing";
import { OneDriveFilesContext } from "@pocket-apps/core/onedrive-files";
import { fakeOneDriveFiles } from "@pocket-apps/core/onedrive-files/testing";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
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

/** Opens the app with the data on the tab `tab`, with a fake OneDrive. */
async function open(tab: string) {
  const folder = createMemoryFolder();
  folder.files.set(FILE, {
    text: JSON.stringify({
      app: "selbstaendig",
      schemaVersion: 5,
      savedWith: "5.0",
      savedAt: "2026-12-08T12:00:00.000Z",
      data: DATA,
    }),
    lastModified: 1,
  });
  const user = userEvent.setup();
  render(
    <OneDriveFilesContext value={fakeOneDriveFiles(ONEDRIVE)}>
      <DataFileProvider folderHost={createMemoryFolderHost({ saved: folder })}>
        <Pages />
      </DataFileProvider>
    </OneDriveFilesContext>,
  );
  await user.click(await screen.findByRole("tab", { name: tab }));
  await screen.findByRole("heading", { level: 2, name: tab });
  return { user, folder };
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

    expect(dialog.getByLabelText("Name")).toHaveValue("Rahmenvertrag 2026");
    expect(dialog.getByLabelText("Link")).toHaveValue(
      "https://onedrive.example/Dokumente/Rahmenvertrag%202026.pdf",
    );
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
          // The place of the file in OneDrive helps to find it again later.
          oneDrive: { folder: "/Dokumente", fileName: "Rahmenvertrag 2026.pdf", found: true },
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

    expect(dialog.getByLabelText("Name")).toHaveValue("Vertrag mit Muster");
    expect(dialog.getByLabelText("Link")).toHaveValue(
      "https://onedrive.example/Dokumente/Rahmenvertrag%202026.pdf",
    );
  });

  it("saves no place in OneDrive when the user types another link after the pick", async () => {
    const { user, folder } = await open("Kunden");
    await user.click(screen.getByRole("button", { name: /^Muster GmbH/ }));
    await user.click(screen.getByRole("button", { name: "Kunden Muster GmbH bearbeiten" }));
    await user.click(
      screen.getByRole("button", { name: "Dokument oder Link zu Muster GmbH hinzufügen" }),
    );
    const dialog = within(screen.getByRole("dialog", { name: "Dokument oder Link hinzufügen" }));
    await user.click(dialog.getByRole("button", { name: "Aus OneDrive wählen" }));
    await pickInOneDrive(user, "Lebenslauf.pdf");

    await user.clear(dialog.getByLabelText("Link"));
    await user.type(dialog.getByLabelText("Link"), "https://1drv.ms/b/lebenslauf");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));

    await waitFor(() => {
      expect(saved(folder).clients[0]?.documents).toMatchObject([
        { title: "Lebenslauf", link: "https://1drv.ms/b/lebenslauf", oneDrive: null },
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
    expect(dialog.getByLabelText("Name des Dokuments")).toHaveValue("Lebenslauf");
    // A second pick changes the link, and the name stays.
    await user.click(dialog.getByRole("button", { name: "Aus OneDrive wählen" }));
    await pickInOneDrive(user, "Rahmenvertrag 2026.pdf");
    expect(dialog.getByLabelText("Name des Dokuments")).toHaveValue("Lebenslauf");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));

    await waitFor(() => {
      expect(saved(folder).applications[0]?.steps[1]?.documents).toMatchObject([
        {
          title: "Lebenslauf",
          link: "https://onedrive.example/Dokumente/Rahmenvertrag%202026.pdf",
          oneDrive: { folder: "/Dokumente", fileName: "Rahmenvertrag 2026.pdf" },
        },
      ]);
    });
  });
});
