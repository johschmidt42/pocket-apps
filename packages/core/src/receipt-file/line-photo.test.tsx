import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ExtraFiles } from "../data-file/index.ts";
import { LinePhoto, type LinePhotoProps } from "./line-photo.tsx";

const image = () => new File(["foto"], "brot.jpg", { type: "image/jpeg" });

/** Extra files that keep all blobs in a map. */
function memoryFiles() {
  const blobs = new Map<string, Blob>();
  const files: ExtraFiles = {
    read: vi.fn((name: string) => Promise.resolve(blobs.get(name) ?? null)),
    write: vi.fn((name: string, blob: Blob) => {
      blobs.set(name, blob);
      return Promise.resolve();
    }),
    remove: vi.fn((name: string) => {
      blobs.delete(name);
      return Promise.resolve();
    }),
  };
  return { blobs, files };
}

/** Keeps the name of the photo, as the data of an app does. */
function Line({ photo: start, ...props }: Partial<LinePhotoProps>) {
  const [photo, setPhoto] = useState(start ?? null);
  return (
    <LinePhoto
      files={null}
      text="Brot"
      shrinkPhoto={(file) => Promise.resolve(file)}
      {...props}
      photo={photo}
      onChange={setPhoto}
    />
  );
}

// jsdom has no object URLs.
beforeEach(() => {
  Object.defineProperty(URL, "createObjectURL", { configurable: true, value: () => "blob:foto" });
  Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: () => undefined });
});

describe("LinePhoto", () => {
  it("adds a photo, replaces it, and deletes it after a question", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    const { blobs, files } = memoryFiles();
    // A failed remove only leaves the old file behind.
    vi.mocked(files.remove).mockRejectedValueOnce(new Error("weg"));
    const user = userEvent.setup();
    render(<Line files={files} />);
    await user.click(screen.getByRole("button", { name: "Foto zu Brot hinzufügen" }));
    await user.upload(screen.getByLabelText("Foto-Datei für Brot"), image());
    expect(await screen.findByRole("img", { name: "Foto von Brot" })).toBeInTheDocument();
    const [first] = blobs.keys();
    expect(first).toMatch(/^foto-[0-9a-f]{16}\.jpg$/);

    await user.upload(screen.getByLabelText("Foto-Datei für Brot"), image());
    await vi.waitFor(() => {
      expect(files.remove).toHaveBeenCalledWith(first);
    });
    await user.click(screen.getByRole("button", { name: "Foto löschen" }));
    expect(screen.getByRole("button", { name: "Foto löschen" })).toBeInTheDocument();
    vi.mocked(files.remove).mockRejectedValueOnce(new Error("weg"));
    await user.click(screen.getByRole("button", { name: "Foto löschen" }));
    expect(confirm).toHaveBeenLastCalledWith("Das Foto von „Brot“ löschen?");
    expect(screen.queryByRole("button", { name: "Foto löschen" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Fertig" }));
    expect(screen.getByRole("button", { name: "Foto zu Brot hinzufügen" })).toBeInTheDocument();
  });

  it("stays open while it saves the photo, and takes it from the camera", async () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    let finish: (blob: Blob) => void = () => undefined;
    const user = userEvent.setup();
    const { files } = memoryFiles();
    render(
      <Line
        files={files}
        text=""
        shrinkPhoto={() =>
          new Promise((resolve) => {
            finish = resolve;
          })
        }
      />,
    );
    await user.click(screen.getByRole("button", { name: "Foto zu Position hinzufügen" }));
    await user.upload(screen.getByLabelText("Kamera für Position"), image());
    expect(screen.getByText("Das Foto wird gespeichert …")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    finish(image());
    expect(await screen.findByRole("img", { name: "Foto von Position" })).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it("tells why the photo was not saved, until the dialog closes", async () => {
    const user = userEvent.setup();
    const { files } = memoryFiles();
    vi.mocked(files.write).mockRejectedValue(new Error("Der Ordner ist voll."));
    const shrink = vi.fn().mockRejectedValueOnce(new Error("no image")).mockResolvedValue(image());
    render(<Line files={files} shrinkPhoto={shrink} />);
    await user.click(screen.getByRole("button", { name: "Foto zu Brot hinzufügen" }));
    await user.upload(screen.getByLabelText("Foto-Datei für Brot"), image());
    expect(await screen.findByText(/Die Datei ist kein Bild/)).toBeInTheDocument();
    await user.upload(screen.getByLabelText("Foto-Datei für Brot"), image());
    expect(
      await screen.findByText("Das Foto wurde nicht gespeichert: Der Ordner ist voll."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Fertig" }));
    await user.click(screen.getByRole("button", { name: "Foto zu Brot hinzufügen" }));
    expect(screen.queryByText(/nicht gespeichert/)).not.toBeInTheDocument();
  });

  it("shows a photo that loads, that is gone, or that does not load", async () => {
    const user = userEvent.setup();
    const { files } = memoryFiles();
    vi.mocked(files.read).mockReturnValue(new Promise(() => undefined));
    const { unmount } = render(<Line files={files} photo="foto-1.jpg" />);
    await user.click(screen.getByRole("button", { name: "Foto von Brot" }));
    expect(screen.getByText("Das Foto lädt …")).toBeInTheDocument();
    unmount();

    vi.mocked(files.read).mockRejectedValue(new Error("offline"));
    const { unmount: unmountFailed } = render(<Line files={files} photo="foto-1.jpg" />);
    await user.click(screen.getByRole("button", { name: "Foto von Brot" }));
    expect(await screen.findByText(/Das Foto lädt nicht/)).toBeInTheDocument();
    unmountFailed();

    // Without a folder, nothing happens with a picked file.
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<Line photo="foto-1.jpg" />);
    await user.click(screen.getByRole("button", { name: "Foto von Brot" }));
    expect(await screen.findByText("Das Foto ist nicht mehr im App-Ordner.")).toBeInTheDocument();
    await user.upload(screen.getByLabelText("Foto-Datei für Brot"), image());
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Foto löschen" }));
    expect(screen.queryByText(/nicht mehr im App-Ordner/)).not.toBeInTheDocument();
  });
});
