import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BOOK, MONITOR, testData } from "./test-data.ts";
import { dataOfThisYear, fakeObjectUrls, openApp, savedData, waitForSaved } from "./test-app.tsx";

const PHOTO_NAME = /^foto-[0-9a-f]{16}\.jpg$/;

const photo = (name = "quark.jpg") => new File(["foto"], name, { type: "image/jpeg" });

/** The test data with photos at the book (a line that counts) and the toothbrush (skipped). */
function dataWithPhotos() {
  const data = testData();
  return dataOfThisYear({
    ...data,
    receipts: data.receipts.map((receipt) =>
      receipt.id === BOOK.id
        ? {
            ...receipt,
            items: receipt.items.map((item) => ({ ...item, photo: "foto-alt.jpg" })),
            skipped: receipt.skipped.map((item) => ({ ...item, photo: "foto-buerste.jpg" })),
          }
        : receipt,
    ),
  });
}

describe("the photo of a line", () => {
  it("is taken after the save, shows small and large, and a new photo replaces it", async () => {
    fakeObjectUrls();
    const { user, folder } = await openApp();
    await user.click(screen.getByRole("button", { name: /Fachbuch TypeScript/ }));

    await user.click(
      screen.getByRole("button", { name: "Foto zu Fachbuch TypeScript hinzufügen" }),
    );
    const dialog = screen.getByRole("dialog", { name: "Foto: Fachbuch TypeScript" });
    expect(within(dialog).queryByRole("button", { name: "Foto löschen" })).not.toBeInTheDocument();
    await user.upload(within(dialog).getByLabelText("Foto-Datei für Fachbuch TypeScript"), photo());

    expect(
      await within(dialog).findByRole("img", { name: "Foto von Fachbuch TypeScript" }),
    ).toBeInTheDocument();
    let first = "";
    await waitForSaved(folder, (data) => {
      first = data.receipts[0]?.items[0]?.photo ?? "";
      expect(first).toMatch(PHOTO_NAME);
    });
    expect(await folder.blobs.get(`belege/${first}`)?.text()).toBe("klein: foto");

    await user.upload(
      within(dialog).getByLabelText("Foto-Datei für Fachbuch TypeScript"),
      photo("neu.jpg"),
    );
    await waitForSaved(folder, (data) => {
      const next = data.receipts[0]?.items[0]?.photo ?? "";
      expect(next).toMatch(PHOTO_NAME);
      expect(next).not.toBe(first);
    });
    expect(folder.blobs.has(`belege/${first}`)).toBe(false);

    await user.click(within(dialog).getByRole("button", { name: "Fertig" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Foto von Fachbuch TypeScript" }),
    ).toBeInTheDocument();
  });

  it("is deleted after a question", async () => {
    fakeObjectUrls();
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    const { user, folder } = await openApp({
      data: dataWithPhotos(),
      files: { "foto-alt.jpg": new Blob(["alt"]) },
    });
    await user.click(screen.getByRole("button", { name: /Fachbuch TypeScript/ }));
    await user.click(screen.getByRole("button", { name: "Foto von Fachbuch TypeScript" }));
    const dialog = screen.getByRole("dialog", { name: "Foto: Fachbuch TypeScript" });
    expect(within(dialog).getByRole("button", { name: /Anderes Foto wählen/ })).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Foto löschen" }));
    expect(confirm).toHaveBeenCalledWith("Das Foto von „Fachbuch TypeScript“ löschen?");
    expect(folder.blobs.has("belege/foto-alt.jpg")).toBe(true);
    await user.click(within(dialog).getByRole("button", { name: "Foto löschen" }));
    await waitForSaved(folder, (data) => {
      expect(data.receipts[0]?.items[0]?.photo).toBeNull();
    });
    expect(folder.blobs.has("belege/foto-alt.jpg")).toBe(false);
    expect(within(dialog).queryByRole("img")).not.toBeInTheDocument();
  });

  it("shows a photo that is gone, and the photo of a skipped line", async () => {
    fakeObjectUrls();
    const { user } = await openApp({ data: dataWithPhotos() });
    await user.click(screen.getByRole("button", { name: /Fachbuch TypeScript/ }));
    await user.click(screen.getByRole("button", { name: "Nicht übernommen (1)" }));
    await user.click(screen.getByRole("button", { name: "Foto von Zahnbürste" }));
    expect(await screen.findByText("Das Foto ist nicht mehr im App-Ordner.")).toBeInTheDocument();
  });

  it("tells when the file is no image", async () => {
    const { user, folder } = await openApp({
      shrinkPhoto: () => Promise.reject(new Error("no image")),
    });
    await user.click(screen.getByRole("button", { name: /Monitor und Tastatur/ }));
    await user.click(screen.getByRole("button", { name: "Foto zu Monitor hinzufügen" }));
    const dialog = screen.getByRole("dialog", { name: "Foto: Monitor" });
    await user.upload(within(dialog).getByLabelText("Foto-Datei für Monitor"), photo());
    expect(
      await within(dialog).findByText("Die Datei ist kein Bild, das der Browser lesen kann."),
    ).toBeInTheDocument();
    // The message goes when the dialog closes.
    await user.click(within(dialog).getByRole("button", { name: "Fertig" }));
    await user.click(screen.getByRole("button", { name: "Foto zu Monitor hinzufügen" }));
    expect(screen.queryByText(/kein Bild/)).not.toBeInTheDocument();
    expect(savedData(folder).receipts.find((item) => item.id === MONITOR.id)?.items[0]?.photo).toBe(
      null,
    );
  });

  it("tells when the folder does not take the photo", async () => {
    const { user, folder } = await openApp();
    await user.click(screen.getByRole("button", { name: /Monitor und Tastatur/ }));
    await user.click(screen.getByRole("button", { name: "Foto zu Tastatur hinzufügen" }));
    folder.writeError = new Error("Der Ordner ist voll.");
    await user.upload(screen.getByLabelText("Foto-Datei für Tastatur"), photo());
    expect(
      await screen.findByText("Das Foto wurde nicht gespeichert: Der Ordner ist voll."),
    ).toBeInTheDocument();
  });

  it("goes with its line, and with its receipt", async () => {
    fakeObjectUrls();
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    const { user, folder } = await openApp({
      data: dataWithPhotos(),
      files: {
        "beleg-r1.pdf": new Blob(["%PDF"]),
        "foto-alt.jpg": new Blob(["alt"]),
        "foto-buerste.jpg": new Blob(["bürste"]),
      },
    });
    await user.click(screen.getByRole("button", { name: /Fachbuch TypeScript/ }));
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    // A line with a photo goes only after a question.
    await user.click(screen.getByRole("button", { name: "Zahnbürste entfernen" }));
    expect(confirm).toHaveBeenLastCalledWith(
      "„Zahnbürste“ hat ein Foto. Es wird beim Speichern gelöscht.",
    );
    expect(screen.getByRole("checkbox", { name: "Zahnbürste übernehmen" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Zahnbürste entfernen" }));
    // A line without a photo goes at once.
    await user.click(screen.getByRole("button", { name: "Position hinzufügen" }));
    confirm.mockClear();
    await user.click(screen.getByRole("button", { name: "Position 2 entfernen" }));
    expect(confirm).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await waitForSaved(folder, (data) => {
      expect(data.receipts[0]?.skipped).toEqual([]);
    });
    expect(folder.blobs.has("belege/foto-buerste.jpg")).toBe(false);
    expect(folder.blobs.has("belege/foto-alt.jpg")).toBe(true);

    await user.click(await screen.findByRole("button", { name: "Löschen" }));
    expect(confirm).toHaveBeenLastCalledWith(
      "Beleg „Fachbuch TypeScript“ löschen? Die Datei und die Fotos werden auch gelöscht.",
    );
    await waitForSaved(folder, (data) => {
      expect(data.receipts.map((receipt) => receipt.id)).toEqual(["r2", "r3"]);
    });
    expect(folder.blobs.has("belege/foto-alt.jpg")).toBe(false);
    expect(folder.blobs.has("belege/beleg-r1.pdf")).toBe(false);
  });

  it("stays after a change in the form: the form takes it from the saved receipt", async () => {
    fakeObjectUrls();
    const { user, folder } = await openApp({
      data: dataWithPhotos(),
      files: { "foto-alt.jpg": new Blob(["alt"]) },
    });
    await user.click(screen.getByRole("button", { name: /Fachbuch TypeScript/ }));
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    const title = screen.getByLabelText("Titel");
    await user.clear(title);
    await user.type(title, "Fachbuch TS");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await waitForSaved(folder, (data) => {
      expect(data.receipts[0]).toMatchObject({
        title: "Fachbuch TS",
        items: [{ photo: "foto-alt.jpg" }],
        skipped: [{ photo: "foto-buerste.jpg" }],
      });
    });
    expect(folder.blobs.has("belege/foto-alt.jpg")).toBe(true);
  });

  it("names the photos in the question before the delete of a receipt", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const data = testData();
    const { user } = await openApp({
      data: dataOfThisYear({
        ...data,
        receipts: data.receipts.map((receipt) =>
          receipt.id === MONITOR.id
            ? { ...receipt, items: receipt.items.map((item) => ({ ...item, photo: "foto-m.jpg" })) }
            : receipt,
        ),
      }),
    });
    await user.click(screen.getByRole("button", { name: /Monitor und Tastatur/ }));
    await user.click(screen.getByRole("button", { name: "Löschen" }));
    expect(confirm).toHaveBeenLastCalledWith(
      "Beleg „Monitor und Tastatur“ löschen? Die Fotos werden auch gelöscht.",
    );
    await user.click(screen.getByRole("button", { name: "Zurück" }));
  });

  it("asks only for the receipt when it has no file and no photos", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const { user } = await openApp();
    await user.click(screen.getByRole("button", { name: /Monitor und Tastatur/ }));
    await user.click(screen.getByRole("button", { name: "Löschen" }));
    expect(confirm).toHaveBeenLastCalledWith("Beleg „Monitor und Tastatur“ löschen?");
  });
});
