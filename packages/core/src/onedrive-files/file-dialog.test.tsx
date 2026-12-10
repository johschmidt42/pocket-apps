import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { OneDriveFileDialog } from "./file-dialog.tsx";
import { OneDriveFilesContext } from "./files-context.ts";
import type { OneDriveFiles, OneDriveItem } from "./files.ts";
import { fakeOneDriveFiles } from "./testing.ts";

const TREE = {
  files: ["Lebenslauf.pdf"],
  folders: {
    Dokumente: {
      files: ["Vertrag.pdf"],
      folders: { Finanzamt: { files: ["Bescheid 2024.pdf"] } },
    },
    Leer: {},
  },
};

function open(files: OneDriveFiles = fakeOneDriveFiles(TREE)) {
  const onPick = vi.fn();
  const onClose = vi.fn();
  const user = userEvent.setup();
  const view = render(
    <OneDriveFilesContext value={files}>
      <OneDriveFileDialog open onPick={onPick} onClose={onClose} />
    </OneDriveFilesContext>,
  );
  return { user, onPick, onClose, view };
}

/** The names of the rows of the list, in the order of the screen. */
async function rows(): Promise<string[]> {
  const list = await screen.findByRole("list", { name: "Ordner und Dateien" });
  return within(list)
    .getAllByRole("button")
    .map((button) => button.textContent);
}

/** The person comes back to the window of the app, for example after the login window closed. */
function comeBack() {
  act(() => {
    window.dispatchEvent(new Event("focus"));
  });
}

/** A phone shows the page of the app again, or puts it in the background. */
function showPage(state: "visible" | "hidden") {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

describe("OneDriveFileDialog", () => {
  it("shows the top folder, opens a folder, and gives the file that the person picks", async () => {
    const { user, onPick } = open();

    expect(await rows()).toEqual(["Ordner: Dokumente", "Ordner: Leer", "Datei: Lebenslauf.pdf"]);
    await user.click(screen.getByRole("button", { name: "Ordner: Dokumente" }));
    expect(await rows()).toEqual(["Ordner: Finanzamt", "Datei: Vertrag.pdf"]);
    await user.click(screen.getByRole("button", { name: "Ordner: Finanzamt" }));
    await user.click(await screen.findByRole("button", { name: "Datei: Bescheid 2024.pdf" }));

    expect(onPick).toHaveBeenCalledExactlyOnceWith({
      name: "Bescheid 2024.pdf",
      link: "https://onedrive.example/Dokumente/Finanzamt/Bescheid%202024.pdf",
      folder: "/Dokumente/Finanzamt",
    });
  });

  it("goes back to a folder of the trail, and tells when a folder is empty", async () => {
    const { user } = open();
    await user.click(await screen.findByRole("button", { name: "Ordner: Dokumente" }));
    await user.click(await screen.findByRole("button", { name: "Ordner: Finanzamt" }));
    const trail = within(screen.getByRole("navigation", { name: "Ordner" }));
    expect(trail.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "OneDrive",
      "Dokumente",
      "Finanzamt",
    ]);

    await user.click(trail.getByRole("button", { name: "Dokumente" }));
    expect(await rows()).toEqual(["Ordner: Finanzamt", "Datei: Vertrag.pdf"]);
    await user.click(trail.getByRole("button", { name: "OneDrive" }));
    await user.click(await screen.findByRole("button", { name: "Ordner: Leer" }));

    expect(await screen.findByText("Dieser Ordner ist leer.")).toBeInTheDocument();
  });

  it("searches in all folders, shows the folder of a match, and goes back to the folders", async () => {
    const { user } = open();
    await user.click(await screen.findByRole("button", { name: "Ordner: Dokumente" }));

    await user.type(screen.getByRole("textbox", { name: "In OneDrive suchen" }), " bescheid ");
    await user.click(screen.getByRole("button", { name: "Suchen" }));
    expect(await screen.findByText("Treffer für „bescheid“")).toBeInTheDocument();
    expect(await rows()).toEqual(["Datei: Bescheid 2024.pdf/Dokumente/Finanzamt"]);
    expect(screen.queryByRole("navigation", { name: "Ordner" })).toBeNull();

    // The folders show the folder from before the search.
    await user.click(screen.getByRole("button", { name: "Zurück zu den Ordnern" }));
    expect(await rows()).toEqual(["Ordner: Finanzamt", "Datei: Vertrag.pdf"]);
    expect(screen.getByRole("textbox", { name: "In OneDrive suchen" })).toHaveValue("");

    await user.type(screen.getByRole("textbox", { name: "In OneDrive suchen" }), "gibt es nicht");
    await user.click(screen.getByRole("button", { name: "Suchen" }));
    expect(await screen.findByText("Nichts gefunden.")).toBeInTheDocument();

    // A search without a text shows the folder again.
    await user.clear(screen.getByRole("textbox", { name: "In OneDrive suchen" }));
    await user.click(screen.getByRole("button", { name: "Suchen" }));
    expect(await rows()).toEqual(["Ordner: Finanzamt", "Datei: Vertrag.pdf"]);
  });

  it("opens a folder of the search as the only folder of the trail", async () => {
    const { user } = open();
    await screen.findByRole("list", { name: "Ordner und Dateien" });

    await user.type(screen.getByRole("textbox", { name: "In OneDrive suchen" }), "finanz{Enter}");
    await user.click(await screen.findByRole("button", { name: /^Ordner: Finanzamt/ }));

    expect(await rows()).toEqual(["Datei: Bescheid 2024.pdf"]);
    const trail = within(screen.getByRole("navigation", { name: "Ordner" }));
    expect(trail.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "OneDrive",
      "Finanzamt",
    ]);
  });

  it("asks for the login in a window, and goes on when the person comes back with a login", async () => {
    const files = fakeOneDriveFiles(TREE, { access: false });
    const { user } = open(files);

    expect(await screen.findByText(/liest die App die Namen deiner Dateien/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Anmeldung prüfen" })).toBeNull();
    // The person comes back to the window before a login started: nothing happens.
    comeBack();
    await user.click(screen.getByRole("button", { name: "Bei OneDrive anmelden" }));
    expect(screen.getByRole("status")).toHaveTextContent("Melde dich im neuen Fenster an.");

    comeBack();

    expect(await rows()).toEqual(["Ordner: Dokumente", "Ordner: Leer", "Datei: Lebenslauf.pdf"]);
  });

  it("goes on when a phone shows the page again, but not while the page is in the background", async () => {
    const files = fakeOneDriveFiles(TREE, { access: false });
    const { user } = open(files);
    await user.click(await screen.findByRole("button", { name: "Bei OneDrive anmelden" }));

    showPage("hidden");
    expect(screen.getByRole("status")).toHaveTextContent("Melde dich im neuen Fenster an.");
    showPage("visible");

    expect(await rows()).toEqual(["Ordner: Dokumente", "Ordner: Leer", "Datei: Lebenslauf.pdf"]);
  });

  it("uses the OneDrive of the browser without a fake", async () => {
    // jsdom has no IndexedDB for the tokens: the dialog shows the login with the error.
    render(<OneDriveFileDialog open onPick={vi.fn()} onClose={vi.fn()} />);

    expect(
      await screen.findByRole("button", { name: "Bei OneDrive anmelden" }),
    ).toBeInTheDocument();
  });

  it("does not show the error of an old request that ends after a newer request", async () => {
    const files = fakeOneDriveFiles(TREE);
    const { user } = open(files);
    await screen.findByRole("list", { name: "Ordner und Dateien" });
    // The request for "Dokumente" fails, and the look for the login takes long.
    let endLook: (granted: boolean) => void = () => undefined;
    files.failure = "OneDrive hat mit dem Fehler 503 geantwortet.";
    files.hasAccess = () =>
      new Promise<boolean>((resolve) => {
        endLook = resolve;
      });
    await user.click(screen.getByRole("button", { name: "Ordner: Dokumente" }));
    files.failure = null;
    await user.click(screen.getByRole("button", { name: "OneDrive" }));
    expect(await rows()).toEqual(["Ordner: Dokumente", "Ordner: Leer", "Datei: Lebenslauf.pdf"]);

    await act(async () => {
      endLook(false);
      await Promise.resolve();
    });

    expect(await rows()).toEqual(["Ordner: Dokumente", "Ordner: Leer", "Datei: Lebenslauf.pdf"]);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("waits while the person is not logged in yet, and tells when the login did not work", async () => {
    const files = fakeOneDriveFiles(TREE, { access: false });
    files.loginWorks = false;
    const { user } = open(files);
    await user.click(await screen.findByRole("button", { name: "Bei OneDrive anmelden" }));

    comeBack();
    expect(await screen.findByRole("status")).toHaveTextContent("Melde dich im neuen Fenster an.");
    expect(screen.queryByRole("alert")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Anmeldung prüfen" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Die Anmeldung hat nicht geklappt. Versuche es noch einmal.",
    );
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("tells when the browser blocks the window of the login", async () => {
    const files = fakeOneDriveFiles(TREE, { access: false });
    files.windowOpens = false;
    const { user } = open(files);

    await user.click(await screen.findByRole("button", { name: "Bei OneDrive anmelden" }));

    expect(screen.getByRole("alert")).toHaveTextContent(/Fenster für die Anmeldung blockiert/);
    expect(screen.queryByRole("button", { name: "Anmeldung prüfen" })).toBeNull();
  });

  it("shows the error when it cannot look for the login", async () => {
    const files = fakeOneDriveFiles(TREE);
    files.hasAccess = () => Promise.reject(new Error("OneDrive ist nicht erreichbar."));
    open(files);

    expect(await screen.findByRole("alert")).toHaveTextContent("OneDrive ist nicht erreichbar.");
    expect(screen.getByRole("button", { name: "Bei OneDrive anmelden" })).toBeInTheDocument();
  });

  it("shows the error of a request, and tries again on request", async () => {
    const files = fakeOneDriveFiles(TREE);
    files.failure = "OneDrive hat mit dem Fehler 503 geantwortet.";
    const { user } = open(files);

    expect(await screen.findByRole("alert")).toHaveTextContent("Fehler 503");
    files.failure = null;
    await user.click(screen.getByRole("button", { name: "Erneut versuchen" }));

    expect(await rows()).toEqual(["Ordner: Dokumente", "Ordner: Leer", "Datei: Lebenslauf.pdf"]);
  });

  it("shows the error of a request also when it cannot look for the login then", async () => {
    const files = fakeOneDriveFiles(TREE);
    const { user } = open(files);
    await screen.findByRole("list", { name: "Ordner und Dateien" });
    files.failure = "OneDrive ist nicht erreichbar.";
    files.hasAccess = () => Promise.reject(new Error("offline"));

    await user.click(screen.getByRole("button", { name: "Ordner: Dokumente" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("OneDrive ist nicht erreichbar.");
  });

  it("shows the login again when the login ended while the dialog was open", async () => {
    const files = fakeOneDriveFiles(TREE);
    const { user } = open(files);
    await screen.findByRole("list", { name: "Ordner und Dateien" });
    files.failure = "Deine Anmeldung bei OneDrive gilt nicht mehr.";
    files.access = false;

    await user.click(screen.getByRole("button", { name: "Ordner: Dokumente" }));

    expect(
      await screen.findByRole("button", { name: "Bei OneDrive anmelden" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("does not show an answer that comes after a newer request", async () => {
    const item = (name: string): OneDriveItem => ({
      id: name,
      name,
      kind: name.includes(".") ? "file" : "folder",
      link: `https://onedrive.example/${name}`,
      folder: "/",
    });
    const slow: { resolve: (items: OneDriveItem[]) => void; reject: (error: Error) => void }[] = [];
    const later = () =>
      new Promise<OneDriveItem[]>((resolve, reject) => {
        slow.push({ resolve, reject });
      });
    const files: OneDriveFiles = {
      hasAccess: () => Promise.resolve(true),
      openLogin: () => true,
      list: (folderId) =>
        folderId === null ? Promise.resolve([item("Alt"), item("Neu")]) : later(),
      search: () => later(),
      canFind: () => false,
      find: () => Promise.resolve(null),
      upload: () => Promise.reject(new Error("not used")),
      uploadLogin: { hasAccess: () => Promise.resolve(true), openLogin: () => true },
    };
    const { user } = open(files);

    // Two folders in a row, then a search: only the answer of the search shows.
    await user.click(await screen.findByRole("button", { name: "Ordner: Alt" }));
    await user.click(screen.getByRole("button", { name: "OneDrive" }));
    await user.click(await screen.findByRole("button", { name: "Ordner: Neu" }));
    await user.type(screen.getByRole("textbox", { name: "In OneDrive suchen" }), "x{Enter}");
    await act(async () => {
      slow[0]?.resolve([item("alt.pdf")]);
      slow[1]?.reject(new Error("zu spät"));
      await Promise.resolve();
    });
    expect(screen.getByRole("status")).toHaveTextContent("Lädt …");
    await act(async () => {
      slow[2]?.resolve([item("treffer.pdf")]);
      await Promise.resolve();
    });

    expect(await rows()).toEqual(["Datei: treffer.pdf/"]);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows nothing while it is closed, and starts at the top folder when it opens again", async () => {
    const files = fakeOneDriveFiles(TREE);
    const { user, view } = open(files);
    await user.click(await screen.findByRole("button", { name: "Ordner: Dokumente" }));
    await screen.findByRole("button", { name: "Datei: Vertrag.pdf" });
    const dialog = (isOpen: boolean) => (
      <OneDriveFilesContext value={files}>
        <OneDriveFileDialog open={isOpen} onPick={vi.fn()} onClose={vi.fn()} />
      </OneDriveFilesContext>
    );

    view.rerender(dialog(false));
    expect(screen.queryByRole("dialog")).toBeNull();
    view.rerender(dialog(true));

    expect(await rows()).toEqual(["Ordner: Dokumente", "Ordner: Leer", "Datei: Lebenslauf.pdf"]);
  });

  it("closes on request", async () => {
    const { user, onClose } = open();
    await screen.findByRole("list", { name: "Ordner und Dateien" });

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalled();
  });
});
