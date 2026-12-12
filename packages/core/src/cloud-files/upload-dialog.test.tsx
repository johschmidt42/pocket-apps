import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CloudFilesContext } from "./context.ts";
import type { CloudItem } from "./types.ts";
import { fakeCloudFiles, type FakeCloudFiles } from "./testing.ts";
import { CloudUploadDialog } from "./upload-dialog.tsx";

const PDF = new File(["%PDF-1.7 ".repeat(200)], "Bescheid 2026.pdf", { type: "application/pdf" });

function open(files: FakeCloudFiles = fakeCloudFiles("onedrive", {}), file: File | null = PDF) {
  const onUploaded = vi.fn();
  const onClose = vi.fn();
  const user = userEvent.setup();
  const dialog = (current: File | null) => (
    <CloudFilesContext value={{ onedrive: files }}>
      <CloudUploadDialog
        service="onedrive"
        file={current}
        folder="selbstaendig/Dokumente"
        onUploaded={onUploaded}
        onClose={onClose}
      />
    </CloudFilesContext>
  );
  const view = render(dialog(file));
  return {
    user,
    onUploaded,
    onClose,
    files,
    rerender: (next: File | null) => {
      view.rerender(dialog(next));
    },
  };
}

describe("CloudUploadDialog", () => {
  it("uploads the file after a click and gives the new file", async () => {
    const { user, onUploaded, files } = open();

    expect(await screen.findByText("Bescheid 2026.pdf")).toBeInTheDocument();
    expect(screen.getByText("(2 KB)")).toBeInTheDocument();
    expect(
      screen.getByText(/in den Ordner „Apps\/Pocket Apps\/selbstaendig\/Dokumente“/),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Hochladen" }));

    expect(onUploaded).toHaveBeenCalledExactlyOnceWith({
      service: "onedrive",
      id: "/Apps/Pocket Apps/selbstaendig/Dokumente/Bescheid 2026.pdf",
      name: "Bescheid 2026.pdf",
      link: "https://onedrive.example/Apps/Pocket%20Apps/selbstaendig/Dokumente/Bescheid%202026.pdf",
      folder: "/Apps/Pocket Apps/selbstaendig/Dokumente",
    });
    expect(await files.list("/Apps/Pocket Apps/selbstaendig/Dokumente")).toHaveLength(1);
  });

  it("shows the size of a large file in MB, and nothing while it is closed", async () => {
    const large = new File(["x"], "Scan.pdf");
    Object.defineProperty(large, "size", { value: 1.25 * 1024 * 1024 });
    const { rerender } = open(fakeCloudFiles("onedrive", {}), large);

    expect(await screen.findByText("(1,3 MB)")).toBeInTheDocument();
    rerender(null);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows the progress while it runs, and its error with a new try", async () => {
    const files = fakeCloudFiles("onedrive", {});
    let progress: (sent: number) => void = () => undefined;
    let finish: (item: CloudItem) => void = () => undefined;
    const upload = files.upload;
    files.upload = (_file, _folder, options) =>
      new Promise((resolve) => {
        progress = (sent) => options?.onProgress?.(sent);
        finish = resolve;
      });
    const { user, onUploaded, rerender } = open(files);

    await user.click(await screen.findByRole("button", { name: "Hochladen" }));
    expect(screen.getByText("Lädt hoch … 0 %")).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: "Fortschritt des Hochladens" }),
    ).toBeInTheDocument();
    act(() => {
      progress(0.456);
    });
    expect(screen.getByText("Lädt hoch … 46 %")).toBeInTheDocument();
    act(() => {
      progress(1);
    });
    expect(screen.getByText("OneDrive speichert die Datei …")).toBeInTheDocument();
    await act(async () => {
      finish({
        id: "x",
        name: "x.pdf",
        kind: "file",
        link: "https://onedrive.example/x.pdf",
        folder: "/",
      });
      await Promise.resolve();
    });
    expect(onUploaded).toHaveBeenCalledOnce();
    // Until the app closes the dialog, a second click does not upload the file again.
    expect(screen.getByRole("button", { name: "Hochgeladen" })).toBeDisabled();

    // Another file starts anew.
    files.upload = upload;
    files.failure = "OneDrive hat mit dem Fehler 507 geantwortet.";
    rerender(new File(["x"], "Zweite Datei.pdf"));
    await user.click(await screen.findByRole("button", { name: "Hochladen" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Fehler 507");
    files.failure = null;
    await user.click(screen.getByRole("button", { name: "Erneut versuchen" }));
    expect(onUploaded).toHaveBeenCalledTimes(2);
  });

  it("stops the upload on request, and when the dialog closes", async () => {
    const files = fakeCloudFiles("onedrive", {});
    const signals: AbortSignal[] = [];
    files.upload = (_file, _folder, options) =>
      new Promise((_resolve, reject) => {
        const signal = options?.signal;
        if (signal === undefined) return;
        signals.push(signal);
        signal.addEventListener("abort", () => {
          reject(new DOMException("aborted", "AbortError"));
        });
      });
    const { user, onUploaded, rerender } = open(files);

    await user.click(await screen.findByRole("button", { name: "Hochladen" }));
    await user.click(screen.getByRole("button", { name: "Abbrechen" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Abgebrochen. Die Datei ist nicht in OneDrive.",
    );
    expect(signals[0]?.aborted).toBe(true);
    // The person can start it again, and then close the dialog.
    await user.click(screen.getByRole("button", { name: "Hochladen" }));
    expect(signals[1]?.aborted).toBe(false);
    rerender(null);
    expect(signals[1]?.aborted).toBe(true);
    expect(onUploaded).not.toHaveBeenCalled();
  });

  it("shows the login again when the upload needs a new permission", async () => {
    const files = fakeCloudFiles("onedrive", {});
    files.upload = () => {
      files.uploadAccess = false;
      return Promise.reject(new Error("Zum Hochladen braucht die App eine neue Erlaubnis."));
    };
    const { user } = open(files);

    await user.click(await screen.findByRole("button", { name: "Hochladen" }));

    expect(
      await screen.findByRole("button", { name: "Bei OneDrive anmelden" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Sie schreibt nur in ihren eigenen Ordner/)).toBeInTheDocument();
  });

  it("asks for the login of the upload in a window, also when the person can read the files", async () => {
    const files = fakeCloudFiles("onedrive", {}, { uploadAccess: false });
    const { user } = open(files);

    await user.click(await screen.findByRole("button", { name: "Bei OneDrive anmelden" }));
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });

    expect(await screen.findByRole("button", { name: "Hochladen" })).toBeInTheDocument();
    expect(files.uploadAccess).toBe(true);
  });

  it("shows the error also when it cannot look for the login then", async () => {
    const files = fakeCloudFiles("onedrive", {});
    const { user } = open(files);
    await screen.findByRole("button", { name: "Hochladen" });
    files.failure = "OneDrive ist nicht erreichbar.";
    files.uploadLogin.hasAccess = () => Promise.reject(new Error("offline"));

    await user.click(screen.getByRole("button", { name: "Hochladen" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("OneDrive ist nicht erreichbar.");
  });

  it("closes on request", async () => {
    const { user, onClose } = open();
    await screen.findByRole("button", { name: "Hochladen" });

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalled();
  });
});
