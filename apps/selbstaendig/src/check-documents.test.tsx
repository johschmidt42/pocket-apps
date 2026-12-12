import { createMemoryFolder, createMemoryFolderHost } from "@pocket-apps/core/data-file/testing";
import { CloudFilesContext } from "@pocket-apps/core/cloud-files";
import { fakeCloudFiles, type FakeCloudFiles } from "@pocket-apps/core/cloud-files/testing";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Pages } from "./pages.tsx";
import {
  DataFileProvider,
  type Business,
  type CloudFile,
  type DocumentLink,
  type Fact,
} from "./schema.ts";

const FILE = "selbstaendig/selbstaendig.json";
const LOOKED = "2026-11-01T10:00:00.000Z";

/**
 * A document with a link into the fake OneDrive, at the path `path`, which is the ID of the file.
 * `place`: the result of the last check, or `null`.
 */
function doc(
  id: string,
  title: string,
  path: string,
  place: Pick<CloudFile, "folder" | "fileName" | "found" | "checkedAt"> | null,
): DocumentLink {
  const cloudFile = place && { service: "onedrive" as const, fileId: path, ...place };
  return { id, title, link: `https://onedrive.example${encodeURI(path)}`, note: "", cloudFile };
}

function fact(id: string, label: string, more: Partial<Fact> = {}): Fact {
  return { id, label, value: "x", validFrom: null, note: "", documents: [], earlier: [], ...more };
}

const DATA: Business = {
  groups: [
    {
      id: "g1",
      title: "Steuer",
      validFrom: null,
      earlier: [],
      facts: [
        fact("f1", "Steuernummer", {
          documents: [
            // Still at its place.
            doc("d1", "Bescheid", "/Steuer/Bescheid.pdf", {
              folder: "/Steuer",
              fileName: "Bescheid.pdf",
              found: true,
              checkedAt: LOOKED,
            }),
            // Gone: OneDrive has no file with this ID any more.
            doc("d2", "Alter Brief", "/Steuer/Alt/Brief.pdf", {
              folder: "/Steuer/Alt",
              fileName: "Brief.pdf",
              found: true,
              checkedAt: LOOKED,
            }),
          ],
          earlier: [
            {
              id: "e1",
              value: "y",
              validFrom: null,
              note: "",
              // Not looked yet: the check finds its place.
              documents: [doc("d5", "Bescheid 2023", "/Steuer/Bescheid 2023.pdf", null)],
            },
          ],
        }),
        fact("f2", "Umsatzsteuer-ID", {
          documents: [
            // Moved and renamed since the last look.
            doc("d3", "Vertrag", "/Archiv/Vertrag 2026.pdf", {
              folder: "/Steuer",
              fileName: "Vertrag.pdf",
              found: true,
              checkedAt: LOOKED,
            }),
            // A web page: no file in OneDrive.
            { id: "d4", title: "Seite", link: "https://example.com/", note: "", cloudFile: null },
          ],
        }),
      ],
    },
    {
      id: "g2",
      title: "Bank",
      validFrom: null,
      earlier: [],
      facts: [
        fact("f3", "IBAN", {
          documents: [
            { id: "d6", title: "Seite", link: "https://example.com/", note: "", cloudFile: null },
          ],
        }),
      ],
    },
  ],
  clients: [],
  platforms: [],
  projects: [],
  applications: [],
};

const ONEDRIVE = {
  folders: {
    Steuer: { files: ["Bescheid.pdf", "Bescheid 2023.pdf"] },
    Archiv: { files: ["Vertrag 2026.pdf"] },
  },
};

/** Opens the app with the data and a fake OneDrive, and opens the group "Steuer". */
async function open(
  files: FakeCloudFiles = fakeCloudFiles("onedrive", ONEDRIVE),
  { dropbox = fakeCloudFiles("dropbox", {}), data = DATA } = {},
) {
  const folder = createMemoryFolder();
  folder.files.set(FILE, {
    text: JSON.stringify({
      app: "selbstaendig",
      schemaVersion: 6,
      savedWith: "5.0",
      savedAt: "2026-12-09T12:00:00.000Z",
      data,
    }),
    lastModified: 1,
  });
  const user = userEvent.setup();
  render(
    <CloudFilesContext value={{ onedrive: files, dropbox }}>
      <DataFileProvider folderHost={createMemoryFolderHost({ saved: folder })}>
        <Pages />
      </DataFileProvider>
    </CloudFilesContext>,
  );
  await user.click(await screen.findByRole("button", { name: /^Steuer/ }));
  return { user, folder, files };
}

function saved(folder: ReturnType<typeof createMemoryFolder>): Business {
  return (JSON.parse(folder.files.get(FILE)!.text) as { data: Business }).data;
}

/** The documents of the saved group "Steuer", by ID. */
function savedDocuments(folder: ReturnType<typeof createMemoryFolder>) {
  const facts = saved(folder).groups[0]?.facts ?? [];
  const all = facts.flatMap((item) => [
    ...item.documents,
    ...item.earlier.flatMap((value) => value.documents),
  ]);
  return new Map(all.map((item) => [item.id, item]));
}

describe("the check of the documents of a card", () => {
  it("shows the files that are gone, moved or renamed, and saves their places", async () => {
    const { user, folder } = await open();

    await user.click(screen.getByRole("button", { name: "Dokumente von Steuer prüfen" }));

    const dialog = within(screen.getByRole("dialog", { name: "Dokumente prüfen" }));
    expect(await dialog.findByText("4 Dokumente geprüft.")).toBeInTheDocument();
    const missing = within(dialog.getByRole("list", { name: "Nicht gefunden" }));
    expect(missing.getByRole("listitem")).toHaveTextContent(
      "Alter BriefSteuernummerZuletzt: Brief.pdf in /Steuer/Alt",
    );
    const changed = within(dialog.getByRole("list", { name: "Verschoben oder umbenannt" }));
    expect(changed.getByRole("listitem")).toHaveTextContent(
      "VertragUmsatzsteuer-IDDie Datei heißt jetzt Vertrag 2026.pdf. Sie liegt jetzt in /Archiv.",
    );
    expect(dialog.getByText("2 Dateien sind unverändert an ihrem Ort.")).toBeInTheDocument();
    expect(
      dialog.getByText("1 Link hat keine Datei, die die App prüfen kann."),
    ).toBeInTheDocument();

    await waitFor(() => {
      const documents = savedDocuments(folder);
      expect(documents.get("d2")?.cloudFile).toMatchObject({
        folder: "/Steuer/Alt",
        fileName: "Brief.pdf",
        found: false,
      });
      expect(documents.get("d3")?.cloudFile).toMatchObject({
        folder: "/Archiv",
        fileName: "Vertrag 2026.pdf",
        found: true,
      });
      expect(documents.get("d5")?.cloudFile).toMatchObject({
        folder: "/Steuer",
        fileName: "Bescheid 2023.pdf",
        found: true,
      });
      expect(documents.get("d1")?.cloudFile?.checkedAt).not.toBe(LOOKED);
      expect(documents.get("d4")?.cloudFile).toBeNull();
    });

    // The rows show the folder, and the hint at the file that is gone.
    await user.click(dialog.getByRole("button", { name: "Schließen" }));
    await user.click(screen.getByRole("button", { name: "Steuernummer: 2 Links" }));
    const documents = within(screen.getByRole("list", { name: "Dokumente: Steuernummer" }));
    // The folder shows at once on hover. (The fake links go to "onedrive.example", a host of its
    // own.)
    await user.hover(documents.getByRole("link", { name: "Bescheid" }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent("/Steuer");
    expect(
      documents.getByText(
        /^In OneDrive nicht gefunden \(geprüft am .+\) · zuletzt in \/Steuer\/Alt$/,
      ),
    ).toBeInTheDocument();

    // The dialog of the document tells the same.
    await user.click(screen.getByRole("button", { name: "Gruppe Steuer bearbeiten" }));
    await user.click(screen.getByRole("button", { name: "Link Alter Brief bearbeiten" }));
    expect(
      within(screen.getByRole("dialog", { name: "Link bearbeiten" })).getByText(
        /^Nicht gefunden \(geprüft am .+\) · zuletzt: Brief\.pdf in \/Steuer\/Alt$/,
      ),
    ).toBeInTheDocument();
  });

  it("says that all files are there, and has no button at a card without a file in OneDrive", async () => {
    const { user } = await open(
      fakeCloudFiles("onedrive", {
        folders: {
          Steuer: {
            files: ["Bescheid.pdf", "Bescheid 2023.pdf"],
            folders: { Alt: { files: ["Brief.pdf"] } },
          },
          Archiv: { files: ["Vertrag 2026.pdf"] },
        },
      }),
    );
    await user.click(screen.getByRole("button", { name: /^Bank/ }));
    expect(screen.queryByRole("button", { name: "Dokumente von Bank prüfen" })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Dokumente von Steuer prüfen" }));

    expect(
      await within(screen.getByRole("dialog", { name: "Dokumente prüfen" })).findByText(
        "4 Dokumente geprüft. Alle Dateien sind da.",
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("dialog", { name: "Dokumente prüfen" })).queryByRole("list", {
        name: "Nicht gefunden",
      }),
    ).toBeNull();
    expect(
      within(screen.getByRole("dialog", { name: "Dokumente prüfen" })).getByText(
        "3 Dateien sind unverändert an ihrem Ort.",
      ),
    ).toBeInTheDocument();
  });

  it("asks for the login in a window and checks after it", async () => {
    const { user } = await open(fakeCloudFiles("onedrive", ONEDRIVE, { access: false }));
    await user.click(screen.getByRole("button", { name: "Dokumente von Steuer prüfen" }));

    expect(
      await within(screen.getByRole("dialog", { name: "Dokumente prüfen" })).findByText(
        /braucht die App deine Anmeldung bei OneDrive/,
      ),
    ).toBeInTheDocument();
    await user.click(
      within(screen.getByRole("dialog", { name: "Dokumente prüfen" })).getByRole("button", {
        name: "Bei OneDrive anmelden",
      }),
    );
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });

    expect(
      await within(screen.getByRole("dialog", { name: "Dokumente prüfen" })).findByText(
        "4 Dokumente geprüft.",
      ),
    ).toBeInTheDocument();
  });

  it("shows a failed request and keeps the places as they were", async () => {
    const files = fakeCloudFiles("onedrive", ONEDRIVE);
    files.failure = "OneDrive hat mit dem Fehler 503 geantwortet.";
    const { user, folder } = await open(files);

    await user.click(screen.getByRole("button", { name: "Dokumente von Steuer prüfen" }));

    const dialog = within(screen.getByRole("dialog", { name: "Dokumente prüfen" }));
    expect(await dialog.findByText("4 Dokumente geprüft.")).toBeInTheDocument();
    const failed = within(dialog.getByRole("list", { name: "Nicht geprüft" }));
    expect(failed.getAllByRole("listitem")).toHaveLength(4);
    expect(failed.getAllByText("OneDrive hat mit dem Fehler 503 geantwortet.")).toHaveLength(4);
    expect(savedDocuments(folder).get("d2")?.cloudFile).toMatchObject({ found: true });
  });

  it("shows the login again when the login ended during the check", async () => {
    const files = fakeCloudFiles("onedrive", ONEDRIVE);
    files.failure = "Deine Anmeldung bei OneDrive gilt nicht mehr.";
    files.hasAccess = () => Promise.resolve(files.failure === null);
    const { user } = await open(files);

    await user.click(screen.getByRole("button", { name: "Dokumente von Steuer prüfen" }));

    expect(
      await within(screen.getByRole("dialog", { name: "Dokumente prüfen" })).findByRole("button", {
        name: "Bei OneDrive anmelden",
      }),
    ).toBeInTheDocument();
  });

  it("checks one document from its dialog and shows its new place there", async () => {
    const { user, folder } = await open();
    await user.click(screen.getByRole("button", { name: "Gruppe Steuer bearbeiten" }));
    await user.click(screen.getByRole("button", { name: "Umsatzsteuer-ID: 2 Links" }));
    await user.click(screen.getByRole("button", { name: "Link Vertrag bearbeiten" }));
    const documentDialog = within(screen.getByRole("dialog", { name: "Link bearbeiten" }));
    expect(
      documentDialog.getByText(/^Vertrag\.pdf in \/Steuer \(geprüft am .+\)$/),
    ).toBeInTheDocument();

    await user.click(documentDialog.getByRole("button", { name: "In OneDrive prüfen" }));
    expect(
      await within(screen.getByRole("dialog", { name: "Dokumente prüfen" })).findByText(
        "1 Dokument geprüft. Alle Dateien sind da.",
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("dialog", { name: "Dokumente prüfen" })).getByRole("list", {
        name: "Verschoben oder umbenannt",
      }),
    ).toBeInTheDocument();
    await user.click(
      within(screen.getByRole("dialog", { name: "Dokumente prüfen" })).getByRole("button", {
        name: "Schließen",
      }),
    );

    expect(
      await documentDialog.findByText(/^Vertrag 2026\.pdf in \/Archiv \(geprüft am .+\)$/),
    ).toBeInTheDocument();
    // The name and the link come from OneDrive: only the note changes, and the place stays.
    expect(documentDialog.queryByLabelText("Name")).toBeNull();
    await user.type(documentDialog.getByLabelText("Notiz (optional)"), "verschoben");
    await user.click(documentDialog.getByRole("button", { name: "Speichern" }));
    await waitFor(() => {
      expect(savedDocuments(folder).get("d3")).toMatchObject({
        title: "Vertrag",
        note: "verschoben",
        cloudFile: { folder: "/Archiv", fileName: "Vertrag 2026.pdf" },
      });
    });
  });

  it("shows the hint of a missing file and no button for a link without a file in OneDrive", async () => {
    const { user } = await open();
    await user.click(screen.getByRole("button", { name: "Gruppe Steuer bearbeiten" }));
    await user.click(screen.getByRole("button", { name: "Steuernummer: 1 früherer Wert" }));
    await user.click(screen.getByRole("button", { name: "Link Bescheid 2023 bearbeiten" }));
    const dialog = within(screen.getByRole("dialog", { name: "Link bearbeiten" }));
    expect(dialog.getByText("Die App hat die Datei noch nicht geprüft.")).toBeInTheDocument();
    // The check of one document tells where its file is.
    await user.click(dialog.getByRole("button", { name: "In OneDrive prüfen" }));
    const check = within(screen.getByRole("dialog", { name: "Dokumente prüfen" }));
    expect(await check.findByText("Gefunden: Bescheid 2023.pdf in /Steuer")).toBeInTheDocument();
    await user.click(check.getByRole("button", { name: "Schließen" }));
    await user.click(dialog.getByRole("button", { name: "Close" }));

    await user.click(screen.getByRole("button", { name: "Umsatzsteuer-ID: 2 Links" }));
    await user.click(screen.getByRole("button", { name: "Link Seite bearbeiten" }));

    expect(
      within(screen.getByRole("dialog", { name: "Link bearbeiten" })).queryByRole("button", {
        name: "In OneDrive prüfen",
      }),
    ).toBeNull();
  });

  it("picks a file that is gone again, or removes its document", async () => {
    const { user, folder } = await open();
    await user.click(screen.getByRole("button", { name: "Dokumente von Steuer prüfen" }));
    const dialog = within(screen.getByRole("dialog", { name: "Dokumente prüfen" }));
    await dialog.findByText("4 Dokumente geprüft.");

    // The user closes the dialog of OneDrive first, then picks the file in its new folder.
    await user.click(dialog.getByRole("button", { name: "Alter Brief: neu wählen" }));
    const picker = within(await screen.findByRole("dialog", { name: "Aus OneDrive wählen" }));
    await user.click(picker.getByRole("button", { name: "Close" }));
    await user.click(dialog.getByRole("button", { name: "Alter Brief: neu wählen" }));
    const again = within(await screen.findByRole("dialog", { name: "Aus OneDrive wählen" }));
    await user.click(await again.findByRole("button", { name: "Ordner: Archiv" }));
    await user.click(await again.findByRole("button", { name: "Datei: Vertrag 2026.pdf" }));

    expect(await dialog.findByText("Neu gewählt: Vertrag 2026.pdf in /Archiv")).toBeInTheDocument();
    expect(dialog.queryByRole("button", { name: "Alter Brief: entfernen" })).toBeNull();
    await waitFor(() => {
      expect(savedDocuments(folder).get("d2")).toMatchObject({
        title: "Alter Brief",
        link: "https://onedrive.example/Archiv/Vertrag%202026.pdf",
        cloudFile: { folder: "/Archiv", fileName: "Vertrag 2026.pdf", found: true },
      });
    });
  });

  it("removes the document of a file that is gone, after a question", async () => {
    const confirm = vi
      .spyOn(window, "confirm")
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);
    const { user, folder } = await open();
    await user.click(screen.getByRole("button", { name: "Dokumente von Steuer prüfen" }));
    const dialog = within(screen.getByRole("dialog", { name: "Dokumente prüfen" }));
    await dialog.findByText("4 Dokumente geprüft.");

    await user.click(dialog.getByRole("button", { name: "Alter Brief: entfernen" }));
    expect(savedDocuments(folder).has("d2")).toBe(true);
    await user.click(dialog.getByRole("button", { name: "Alter Brief: entfernen" }));

    expect(confirm).toHaveBeenCalledWith("Dokument „Alter Brief“ löschen?");
    expect(await dialog.findByText("Entfernt.")).toBeInTheDocument();
    await waitFor(() => {
      expect(savedDocuments(folder).has("d2")).toBe(false);
    });
  });

  it("keeps the results so far when the user closes the dialog during the check", async () => {
    const files = fakeCloudFiles("onedrive", ONEDRIVE);
    const find = files.find;
    // The answer for the second file does not come.
    files.find = (link) => (link.includes("Brief") ? new Promise(() => undefined) : find(link));
    const { user, folder } = await open(files);
    await user.click(screen.getByRole("button", { name: "Dokumente von Steuer prüfen" }));
    const dialog = within(screen.getByRole("dialog", { name: "Dokumente prüfen" }));
    expect(await dialog.findByText("1 von 4 geprüft …")).toBeInTheDocument();

    await user.click(dialog.getByRole("button", { name: "Schließen" }));

    await waitFor(() => {
      expect(savedDocuments(folder).get("d1")?.cloudFile?.checkedAt).not.toBe(LOOKED);
    });
    expect(savedDocuments(folder).get("d2")?.cloudFile?.checkedAt).toBe(LOOKED);
  });

  it("keeps a list of the missing documents after the check, until the user decides", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const { user, folder } = await open();
    expect(screen.queryByText(/Dokumente? nicht gefunden$/)).toBeNull();
    await user.click(screen.getByRole("button", { name: "Dokumente von Steuer prüfen" }));
    const check = within(screen.getByRole("dialog", { name: "Dokumente prüfen" }));
    await check.findByText("4 Dokumente geprüft.");
    await user.click(check.getByRole("button", { name: "Schließen" }));

    // The notice is above the tabs, in each tab.
    expect(await screen.findByText("1 Dokument nicht gefunden")).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Projekte" }));
    expect(screen.getByText("1 Dokument nicht gefunden")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ansehen" }));
    const dialog = within(screen.getByRole("dialog", { name: "Fehlende Dokumente" }));
    const row = within(dialog.getByRole("list", { name: "Fehlende Dokumente" }));
    expect(row.getByRole("listitem")).toHaveTextContent(
      /^Alter BriefSteuer › SteuernummerZuletzt: Brief\.pdf in \/Steuer\/Alt · geprüft am .+Neu wählenEntfernen$/,
    );

    await user.click(row.getByRole("button", { name: "Alter Brief: entfernen" }));

    expect(await row.findByText("Entfernt.")).toBeInTheDocument();
    await waitFor(() => {
      expect(savedDocuments(folder).has("d2")).toBe(false);
    });
    expect(dialog.getByRole("button", { name: "Erneut prüfen" })).toBeDisabled();
    await user.click(dialog.getByRole("button", { name: "Schließen" }));
    expect(screen.queryByText(/Dokumente? nicht gefunden$/)).toBeNull();
  });

  it("checks the missing documents again, for example after a restore from the recycle bin", async () => {
    const files = fakeCloudFiles("onedrive", ONEDRIVE);
    const { user } = await open(files);
    await user.click(screen.getByRole("button", { name: "Dokumente von Steuer prüfen" }));
    const check = within(screen.getByRole("dialog", { name: "Dokumente prüfen" }));
    await check.findByText("4 Dokumente geprüft.");
    await user.click(check.getByRole("button", { name: "Schließen" }));
    await user.click(await screen.findByRole("button", { name: "Ansehen" }));
    // The user gets the file back from the recycle bin of OneDrive.
    const find = files.find;
    files.find = (link) =>
      link.includes("Brief")
        ? Promise.resolve({
            id: "/Steuer/Alt/Brief.pdf",
            name: "Brief.pdf",
            kind: "file",
            link,
            folder: "/Steuer/Alt",
          })
        : find(link);

    await user.click(screen.getByRole("button", { name: "Erneut prüfen" }));
    const again = within(screen.getByRole("dialog", { name: "Dokumente prüfen" }));
    expect(await again.findByText("1 Dokument geprüft. Alle Dateien sind da.")).toBeInTheDocument();
    await user.click(again.getByRole("button", { name: "Schließen" }));

    const list = within(await screen.findByRole("dialog", { name: "Fehlende Dokumente" }));
    expect(list.getByText("Alle Dateien sind wieder da.")).toBeInTheDocument();
    await user.click(list.getByRole("button", { name: "Close" }));
    expect(screen.queryByText(/Dokumente? nicht gefunden$/)).toBeNull();
  });
});

describe("the check of documents in both clouds", () => {
  const DROPBOX = { folders: { Kunden: { files: ["Angebot.pdf"] } } };
  const OLD_LINK = "https://www.dropbox.com/home/Kunden?preview=Angebot.pdf";
  const NEW_LINK = "https://www.dropbox.com/home/Archiv?preview=Angebot%202026.pdf";
  const IN_DROPBOX: DocumentLink = {
    id: "d7",
    title: "Angebot",
    link: OLD_LINK,
    note: "",
    cloudFile: {
      service: "dropbox",
      fileId: "/Kunden/Angebot.pdf",
      folder: "/Kunden",
      fileName: "Angebot.pdf",
      found: true,
      checkedAt: LOOKED,
    },
  };

  /** The group "Steuer" with one document in OneDrive and one in Dropbox. */
  const both: Business = {
    ...DATA,
    groups: [
      {
        id: "g1",
        title: "Steuer",
        validFrom: null,
        earlier: [],
        facts: [
          fact("f1", "Steuernummer", {
            documents: [doc("d1", "Bescheid", "/Steuer/Bescheid.pdf", null), IN_DROPBOX],
          }),
        ],
      },
    ],
  };

  it("asks for each login, and saves the new address of a moved file in Dropbox", async () => {
    const dropbox = fakeCloudFiles("dropbox", DROPBOX, { access: false });
    dropbox.move("/Kunden/Angebot.pdf", "/Archiv/Angebot 2026.pdf");
    const onedrive = fakeCloudFiles("onedrive", ONEDRIVE, { access: false });
    const { user, folder } = await open(onedrive, { dropbox, data: both });
    await user.click(screen.getByRole("button", { name: "Dokumente von Steuer prüfen" }));
    const dialog = within(screen.getByRole("dialog", { name: "Dokumente prüfen" }));

    for (const name of ["Bei OneDrive anmelden", "Bei Dropbox anmelden"]) {
      await user.click(await dialog.findByRole("button", { name }));
      act(() => {
        window.dispatchEvent(new Event("focus"));
      });
    }

    expect(
      await dialog.findByText("2 Dokumente geprüft. Alle Dateien sind da."),
    ).toBeInTheDocument();
    expect(dialog.getByRole("list", { name: "Verschoben oder umbenannt" })).toHaveTextContent(
      "Die Datei heißt jetzt Angebot 2026.pdf. Sie liegt jetzt in /Archiv.",
    );
    await waitFor(() => {
      expect(savedDocuments(folder).get("d7")).toMatchObject({
        link: NEW_LINK,
        cloudFile: { service: "dropbox", fileId: "/Kunden/Angebot.pdf", folder: "/Archiv" },
      });
    });

    // The row has the saved address, also with an answer from before the move.
    await user.click(dialog.getByRole("button", { name: "Schließen" }));
    await user.click(screen.getByRole("button", { name: /^Steuernummer: 1 Dokument/ }));
    expect(screen.getByRole("link", { name: "Angebot" })).toHaveAttribute("href", NEW_LINK);
  });

  it("asks for the address again when the page shows again, and takes the address of a check", async () => {
    const dropbox = fakeCloudFiles("dropbox", DROPBOX);
    const { user } = await open(undefined, { dropbox, data: both });
    await user.click(screen.getByRole("button", { name: /^Steuernummer: 1 Dokument/ }));
    const link = screen.getByRole("link", { name: "Angebot" });
    const show = (state: "visible" | "hidden") => {
      vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
      act(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
    };

    show("hidden");
    dropbox.move("/Kunden/Angebot.pdf", "/Archiv/Angebot 2026.pdf");
    expect(link).toHaveAttribute("href", OLD_LINK);
    show("visible");
    await waitFor(() => {
      expect(link).toHaveAttribute("href", NEW_LINK);
    });

    // The file moves again. The check saves the new address, and the row does not keep the old one.
    dropbox.move("/Archiv/Angebot 2026.pdf", "/Ende/Angebot.pdf");
    await user.click(screen.getByRole("button", { name: "Dokumente von Steuer prüfen" }));
    const check = within(screen.getByRole("dialog", { name: "Dokumente prüfen" }));
    await check.findByText("2 Dokumente geprüft. Alle Dateien sind da.");
    expect(link).toHaveAttribute("href", "https://www.dropbox.com/home/Ende?preview=Angebot.pdf");
  });

  it("shows a new file with the same path as the old one as a new file", async () => {
    const gone = {
      ...IN_DROPBOX,
      cloudFile: { ...IN_DROPBOX.cloudFile!, fileId: "id:alt", found: false },
    };
    const data: Business = {
      ...both,
      groups: both.groups.map((group) => ({
        ...group,
        facts: [fact("f1", "Steuernummer", { documents: [gone] })],
      })),
    };
    const { user, folder } = await open(undefined, {
      dropbox: fakeCloudFiles("dropbox", DROPBOX),
      data,
    });
    await user.click(screen.getByRole("button", { name: "Gruppe Steuer bearbeiten" }));
    await user.click(screen.getByRole("button", { name: "Steuernummer: 1 Dokument" }));
    await user.click(screen.getByRole("button", { name: "Dokument Angebot bearbeiten" }));
    const dialog = within(screen.getByRole("dialog", { name: "Dokument bearbeiten" }));
    const card = () => dialog.getByRole("group", { name: "Datei in Dropbox: Angebot" });
    expect(card()).toHaveTextContent("Nicht gefunden");

    await user.click(dialog.getByRole("button", { name: "Aus Dropbox wählen" }));
    const picker = within(await screen.findByRole("dialog", { name: "Aus Dropbox wählen" }));
    await user.click(await picker.findByRole("button", { name: "Ordner: Kunden" }));
    await user.click(await picker.findByRole("button", { name: "Datei: Angebot.pdf" }));

    await waitFor(() => {
      expect(card()).toHaveTextContent("AngebotAngebot.pdf in /KundenDatei abwählen");
    });
    await user.click(dialog.getByRole("button", { name: "Speichern" }));
    await waitFor(() => {
      expect(savedDocuments(folder).get("d7")?.cloudFile).toMatchObject({
        fileId: "/Kunden/Angebot.pdf",
        found: true,
      });
    });
  });

  it.each(["onedrive", "dropbox"] as const)(
    "shows the login of %s again when it ended during the check",
    async (service) => {
      const clouds = {
        onedrive: fakeCloudFiles("onedrive", ONEDRIVE),
        dropbox: fakeCloudFiles("dropbox", DROPBOX),
      };
      const ended = clouds[service];
      ended.find = () => {
        ended.access = false;
        return Promise.reject(new Error("Deine Anmeldung gilt nicht mehr."));
      };
      const { user } = await open(clouds.onedrive, { dropbox: clouds.dropbox, data: both });
      // The link of the row can ask Dropbox too: the login is there when the check starts.
      ended.access = true;
      await user.click(screen.getByRole("button", { name: "Dokumente von Steuer prüfen" }));

      const name = service === "onedrive" ? "Bei OneDrive anmelden" : "Bei Dropbox anmelden";
      expect(
        await within(screen.getByRole("dialog", { name: "Dokumente prüfen" })).findByRole(
          "button",
          { name },
        ),
      ).toBeInTheDocument();
    },
  );

  it("keeps the file in the dialog of the document when the check changes its link", async () => {
    const dropbox = fakeCloudFiles("dropbox", DROPBOX);
    dropbox.move("/Kunden/Angebot.pdf", "/Archiv/Angebot 2026.pdf");
    const { user, folder } = await open(undefined, { dropbox, data: both });
    await user.click(screen.getByRole("button", { name: "Gruppe Steuer bearbeiten" }));
    await user.click(screen.getByRole("button", { name: /^Steuernummer: 1 Dokument/ }));
    await user.click(screen.getByRole("button", { name: "Dokument Angebot bearbeiten" }));
    const dialog = within(screen.getByRole("dialog", { name: "Dokument bearbeiten" }));
    await user.click(dialog.getByRole("button", { name: "In Dropbox prüfen" }));
    const check = within(screen.getByRole("dialog", { name: "Dokumente prüfen" }));
    await check.findByText("1 Dokument geprüft. Alle Dateien sind da.");
    await user.click(check.getByRole("button", { name: "Schließen" }));

    expect(dialog.getByRole("group", { name: "Datei in Dropbox: Angebot" })).toHaveTextContent(
      "Angebot 2026.pdf in /Archiv",
    );
    await user.type(dialog.getByLabelText("Notiz (optional)"), "alt");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));
    await waitFor(() => {
      expect(savedDocuments(folder).get("d7")).toMatchObject({
        note: "alt",
        link: NEW_LINK,
        cloudFile: { service: "dropbox", fileId: "/Kunden/Angebot.pdf", found: true },
      });
    });
  });

  it("picks a file that is gone in Dropbox again in Dropbox", async () => {
    const { user } = await open(undefined, { data: both });
    await user.click(screen.getByRole("button", { name: "Dokumente von Steuer prüfen" }));
    const dialog = within(screen.getByRole("dialog", { name: "Dokumente prüfen" }));

    await user.click(await dialog.findByRole("button", { name: "Angebot: neu wählen" }));

    expect(await screen.findByRole("dialog", { name: "Aus Dropbox wählen" })).toBeInTheDocument();
  });
});
