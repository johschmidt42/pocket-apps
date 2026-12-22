import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ExtraFiles } from "../data-file/index.ts";
import { ReceiptFileView, type StoredReceiptFile } from "./receipt-file-view.tsx";

const PDF: StoredReceiptFile = {
  name: "bon.pdf",
  originalName: "Kassenbon.pdf",
  type: "application/pdf",
};

/** Extra files with one answer for each read. */
function filesWith(read: ExtraFiles["read"]): ExtraFiles {
  return { read, write: () => Promise.resolve(), remove: () => Promise.resolve() };
}

const revoked = vi.fn();

// jsdom has no object URLs.
beforeEach(() => {
  revoked.mockClear();
  let number = 0;
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: () => `blob:${String(++number)}`,
  });
  Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revoked });
});

describe("ReceiptFileView", () => {
  const some = filesWith(() => Promise.resolve(new Blob(["x"])));

  it("shows a PDF file, opens it in a new tab, and frees it at the end", async () => {
    const { unmount } = render(<ReceiptFileView files={some} file={PDF} title="Edeka" />);
    expect(screen.getByText("Die Datei lädt …")).toBeInTheDocument();
    expect(await screen.findByTitle("Beleg: Edeka")).toHaveAttribute(
      "src",
      "blob:1#toolbar=0&navpanes=0&view=FitH",
    );
    expect(screen.getByRole("link", { name: "Öffnen" })).toHaveAttribute("href", "blob:1");
    expect(screen.getByText("Kassenbon.pdf")).toBeInTheDocument();
    unmount();
    expect(revoked).toHaveBeenCalledWith("blob:1");
  });

  it("shows a photo, and only the link for a file of another type", async () => {
    const photo = { name: "bon.jpg", originalName: "", type: "" };
    const { rerender } = render(<ReceiptFileView files={some} file={photo} title="Edeka" />);
    expect(await screen.findByRole("img", { name: "Beleg: Edeka" })).toBeInTheDocument();
    expect(screen.getByText("bon.jpg")).toBeInTheDocument();

    // Another file: the old one must not show while it loads.
    const other = { name: "bon.bin", originalName: "", type: "" };
    rerender(<ReceiptFileView files={some} file={other} title="Edeka" />);
    expect(screen.getByText("Die Datei lädt …")).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "Öffnen" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Beleg: Edeka" })).not.toBeInTheDocument();
  });

  it("says that the file is missing or does not load", async () => {
    const { rerender } = render(<ReceiptFileView files={null} file={PDF} title="Edeka" />);
    expect(
      await screen.findByText("Die Datei „bon.pdf“ ist nicht mehr im App-Ordner."),
    ).toBeInTheDocument();
    const failing = filesWith(() => Promise.reject(new Error("offline")));
    rerender(<ReceiptFileView files={failing} file={PDF} title="Edeka" />);
    expect(
      await screen.findByText("Die Datei lädt nicht. Prüfe die Verbindung."),
    ).toBeInTheDocument();
  });

  it("ignores a file that loads after the view is gone", async () => {
    const read = vi.fn(() => Promise.resolve(new Blob(["x"])));
    const create = vi.spyOn(URL, "createObjectURL");
    const { unmount } = render(
      <ReceiptFileView files={filesWith(read)} file={PDF} title="Edeka" />,
    );
    unmount();
    await waitFor(() => {
      expect(read).toHaveBeenCalled();
    });
    await Promise.resolve();
    expect(create).not.toHaveBeenCalled();

    const view = render(
      <ReceiptFileView files={filesWith(() => Promise.resolve(null))} file={PDF} title="Edeka" />,
    );
    view.unmount();
    await Promise.resolve();
    expect(create).not.toHaveBeenCalled();
  });
});
