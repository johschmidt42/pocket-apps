import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AiReadForm, type AiReadFormProps, type AiUserMessage } from "./ai-read-form.tsx";

type Read = AiReadFormProps["read"];

function renderForm(read: Read, maxPhotos = 2) {
  const user = userEvent.setup();
  const view = render(
    <AiReadForm
      provider="anthropic"
      textLabel="Text des Rezepts"
      placeholder="z. B. kopiert"
      photoText="Hier sind Fotos."
      maxPhotos={maxPhotos}
      data="dein Text und deine Fotos"
      readingText="Die KI liest …"
      submitLabel="Lesen"
      read={read}
    />,
  );
  return { user, ...view };
}

const photo = (name: string) => new File([new Uint8Array([1, 2])], name, { type: "image/png" });

/** A request that runs until the form aborts it. Returns the signal of each call. */
function endlessRead() {
  const signals: AbortSignal[] = [];
  const read = vi.fn<Read>(
    (_message, signal) =>
      new Promise((resolve) => {
        signals.push(signal);
        signal.addEventListener("abort", () => {
          resolve(null);
        });
      }),
  );
  return { read, signals };
}

describe("AiReadForm", () => {
  it("sends the text and shows the notice of the data", async () => {
    const read = vi.fn<Read>(() => Promise.resolve(null));
    const { user } = renderForm(read);
    expect(screen.getByText(/Diese Daten gehen an Claude/)).toHaveTextContent(
      "dein Text und deine Fotos",
    );

    await user.type(screen.getByLabelText("Text des Rezepts"), "  Pfannkuchen  ");
    await user.click(screen.getByRole("button", { name: "Lesen" }));

    expect(read).toHaveBeenCalledWith({ role: "user", text: "Pfannkuchen" }, expect.anything());
    expect(await screen.findByRole("button", { name: "Lesen" })).toBeEnabled();
  });

  it("asks for a text or a photo first", async () => {
    const read = vi.fn<Read>();
    const { user } = renderForm(read);

    await user.click(screen.getByRole("button", { name: "Lesen" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Gib einen Text ein, oder wähle ein Foto.");
    expect(read).not.toHaveBeenCalled();
  });

  it("sends only photos with the photo text, and at most the limit", async () => {
    // A phone: it shows the camera button.
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)" }));
    const read = vi.fn<Read>(() => Promise.resolve(null));
    const { user } = renderForm(read);
    expect(screen.getByText("Bis zu 2 Fotos")).toBeInTheDocument();

    await user.upload(screen.getByLabelText("Foto-Datei"), photo("a.png"));
    await user.upload(screen.getByLabelText("Kamera"), photo("b.png"));
    expect(screen.getByRole("button", { name: "Foto wählen" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Foto aufnehmen" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "a.png entfernen" }));
    expect(screen.getByRole("button", { name: "Foto wählen" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Lesen" }));

    const message: AiUserMessage | undefined = read.mock.calls[0]?.[0];
    expect(message?.text).toBe("Hier sind Fotos.");
    expect(message?.images).toHaveLength(1);
  });

  it("takes no more photos than the limit", async () => {
    const { user } = renderForm(vi.fn<Read>(), 1);

    await user.upload(screen.getByLabelText("Foto-Datei"), photo("a.png"));

    expect(screen.getByRole("list", { name: "Gewählte Fotos" })).toHaveTextContent("a.png");
    expect(screen.getByRole("button", { name: "Foto wählen" })).toBeDisabled();
  });

  it("shows a message for a file that is not an image", async () => {
    const { user } = renderForm(vi.fn<Read>());
    const anyFile = userEvent.setup({ applyAccept: false });

    await anyFile.upload(
      screen.getByLabelText("Foto-Datei"),
      new File(["x"], "notizen.txt", { type: "text/plain" }),
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Gewählte Fotos" })).not.toBeInTheDocument();

    // A good photo after that removes the message.
    await user.upload(screen.getByLabelText("Foto-Datei"), photo("a.png"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows the error of the request and keeps the text", async () => {
    const read = vi.fn<Read>(() => Promise.resolve("Keine Verbindung zum Internet."));
    const { user } = renderForm(read);

    await user.type(screen.getByLabelText("Text des Rezepts"), "Brot");
    await user.click(screen.getByRole("button", { name: "Lesen" }));

    expect(await screen.findByText("Keine Verbindung zum Internet.")).toBeInTheDocument();
    expect(screen.getByLabelText("Text des Rezepts")).toHaveValue("Brot");
  });

  it("cancels a running request with Abbrechen", async () => {
    const { read, signals } = endlessRead();
    const { user } = renderForm(read);
    await user.type(screen.getByLabelText("Text des Rezepts"), "Brot");
    await user.click(screen.getByRole("button", { name: "Lesen" }));
    expect(screen.getByRole("status")).toHaveTextContent("Die KI liest …");
    expect(screen.getByLabelText("Text des Rezepts")).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Abbrechen" }));

    expect(signals[0]?.aborted).toBe(true);
    expect(await screen.findByRole("button", { name: "Lesen" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("cancels a running request when the form closes", async () => {
    const { read, signals } = endlessRead();
    const { user, unmount } = renderForm(read);
    await user.type(screen.getByLabelText("Text des Rezepts"), "Brot");
    await user.click(screen.getByRole("button", { name: "Lesen" }));

    unmount();

    expect(signals[0]?.aborted).toBe(true);
  });
});
