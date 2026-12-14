import type { AiRequest, AiResult, AskAi } from "@pocket-apps/core/ai";
import { createMemoryFolder, createMemoryFolderHost } from "@pocket-apps/core/data-file/testing";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { App } from "./app.tsx";
import type { AiAnswer } from "./recipe-ai.ts";
import type { Recipe } from "./schema.ts";

const FILE = "rezepte/rezepte.json";

const SOUP: Recipe = {
  id: "a1",
  title: "Linsensuppe",
  servings: null,
  minutes: null,
  labels: ["vegan"],
  ingredients: [],
  steps: [],
  notes: "",
};

const PANCAKES: AiAnswer = {
  status: "recipe",
  message: null,
  recipe: {
    title: "Pfannkuchen",
    servings: 2,
    minutes: 20,
    labels: ["Süß", "Vegan"],
    ingredients: [
      { amount: 250, unit: "ml", name: "Milch" },
      { amount: 2, unit: null, name: "Eier" },
    ],
    steps: ["Alles verrühren.", "Dünn ausbacken."],
    notes: null,
  },
};

function ok(answer: AiAnswer): AiResult<AiAnswer> {
  return {
    kind: "ok",
    data: answer,
    reply: { role: "assistant", text: JSON.stringify(answer) },
    usage: { inputTokens: 2400, cachedTokens: 0, outputTokens: 600, costUsd: 0.0108 },
  };
}

/** A fake AI that gives these results, one per request. */
function fakeAsk(...results: AiResult<AiAnswer>[]) {
  const ask = vi.fn<(request: AiRequest<AiAnswer>) => Promise<AiResult<AiAnswer>>>();
  for (const result of results) ask.mockResolvedValueOnce(result);
  return ask;
}

async function openApp(ask: ReturnType<typeof fakeAsk>, recipes: Recipe[] = [SOUP]) {
  const folder = createMemoryFolder();
  folder.files.set(FILE, {
    text: JSON.stringify({
      app: "rezepte",
      schemaVersion: 1,
      savedWith: "1.0",
      savedAt: "2026-12-07T12:00:00.000Z",
      data: { recipes },
    }),
    lastModified: 1,
  });
  const user = userEvent.setup();
  // The fake has the type of one request. `AskAi` is generic (allowed in tests).
  render(
    <App folderHost={createMemoryFolderHost({ saved: folder })} ask={ask as unknown as AskAi} />,
  );
  await screen.findByRole("heading", { level: 2, name: "Alle Rezepte" });
  return { folder, user };
}

/** Opens "Neues Rezept" and there the dialog of the AI. */
async function openAi(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: "Neues Rezept" }));
  await user.click(screen.getByRole("button", { name: "Mit KI ausfüllen" }));
}

function dialog() {
  return within(screen.getByRole("dialog", { name: "Rezept mit KI ausfüllen" }));
}

describe("Rezept mit KI ausfüllen", () => {
  it("reads a pasted text, fills the form of a new recipe and saves it after a check", async () => {
    const ask = fakeAsk(ok(PANCAKES));
    const { folder, user } = await openApp(ask);

    await openAi(user);
    expect(dialog().getByText(/Diese Daten gehen an Claude/)).toBeInTheDocument();
    await user.click(dialog().getByLabelText("Text des Rezepts"));
    await user.paste("Pfannkuchen: 250 ml Milch, 2 Eier …");
    await user.click(dialog().getByRole("button", { name: "Rezept lesen" }));

    expect(await screen.findByRole("heading", { name: "Neues Rezept" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("Von der KI gelesen")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mit KI ausfüllen" })).not.toBeInTheDocument();
    expect(screen.getByText("ca. 1,1 US-Cent")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("Pfannkuchen");
    expect(screen.getByLabelText("Name")).toHaveFocus();
    expect(screen.getByLabelText("Zutaten")).toHaveValue("250 ml Milch\n2 Eier");
    expect(screen.getByLabelText("Schritt 2")).toHaveValue("Dünn ausbacken.");
    expect(screen.getByRole("button", { name: "vegan" })).toHaveAttribute("aria-pressed", "true");

    const request = ask.mock.calls[0]?.[0];
    expect(request?.messages).toEqual([
      { role: "user", text: "Pfannkuchen: 250 ml Milch, 2 Eier …" },
    ]);
    expect(request?.instructions).toContain(
      "Prefer these labels of the user when they fit: vegan.",
    );

    await user.click(screen.getByRole("button", { name: "Speichern" }));

    expect(screen.getByRole("heading", { level: 2, name: "Pfannkuchen" })).toBeInTheDocument();
    await screen.findByText("Gespeichert");
    const saved = JSON.parse(folder.files.get(FILE)?.text ?? "") as { data: { recipes: Recipe[] } };
    expect(saved.data.recipes[1]).toMatchObject({
      title: "Pfannkuchen",
      servings: 2,
      minutes: 20,
      labels: ["Süß", "vegan"],
    });
  });

  it("sends the chosen photos, and a removed photo stays at home", async () => {
    // A phone: it shows the camera button.
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)" }));
    const ask = fakeAsk(ok(PANCAKES));
    const { user } = await openApp(ask);
    await openAi(user);

    const photo = (name: string) => new File([new Uint8Array([1, 2])], name, { type: "image/png" });
    await user.upload(dialog().getByLabelText("Foto-Datei"), photo("seite-1.png"));
    await user.upload(dialog().getByLabelText("Foto-Datei"), photo("seite-2.png"));
    await user.upload(dialog().getByLabelText("Kamera"), photo("seite-3.png"));
    expect(dialog().getByRole("button", { name: "Foto wählen" })).toBeDisabled();
    await user.click(dialog().getByRole("button", { name: "seite-2.png entfernen" }));
    await user.click(dialog().getByRole("button", { name: "Rezept lesen" }));

    await screen.findByRole("heading", { name: "Neues Rezept" });
    const message = ask.mock.calls[0]?.[0].messages[0];
    expect(message).toMatchObject({ role: "user", text: "Hier sind Fotos des Rezepts." });
    expect(message && "images" in message ? message.images : []).toHaveLength(2);
  });

  it("sends a PDF file", async () => {
    const ask = fakeAsk(ok(PANCAKES));
    const { user } = await openApp(ask);
    await openAi(user);

    await user.upload(
      dialog().getByLabelText("PDF-Datei"),
      new File(["%PDF"], "rezept.pdf", { type: "application/pdf" }),
    );
    await user.click(dialog().getByRole("button", { name: "Rezept lesen" }));

    await screen.findByText("Von der KI gelesen");
    expect(ask.mock.calls[0]?.[0].messages).toEqual([
      { role: "user", text: "Hier ist ein PDF mit dem Rezept.", pdfs: [{ base64: "JVBERg==" }] },
    ]);
  });

  it("asks for a text, a photo or a PDF first", async () => {
    const ask = fakeAsk();
    const { user } = await openApp(ask);
    await openAi(user);

    await user.click(dialog().getByRole("button", { name: "Rezept lesen" }));

    expect(dialog().getByRole("alert")).toHaveTextContent(
      "Gib einen Text ein, oder wähle ein Foto oder ein PDF.",
    );
    expect(ask).not.toHaveBeenCalled();
  });

  it("shows a message for a file that is not an image", async () => {
    const { user } = await openApp(fakeAsk());
    await openAi(user);
    const anyFile = userEvent.setup({ applyAccept: false });

    await anyFile.upload(
      dialog().getByLabelText("Foto-Datei"),
      new File(["x"], "rezept.txt", { type: "text/plain" }),
    );

    expect(dialog().getByRole("alert")).toBeInTheDocument();
    expect(dialog().queryByRole("list", { name: "Gewählte Dateien" })).not.toBeInTheDocument();
  });

  it("shows the message of the AI when the input has no recipe", async () => {
    const ask = fakeAsk(
      ok({ status: "no_recipe", message: "Das ist eine Einkaufsliste.", recipe: null }),
      ok({ status: "no_recipe", message: null, recipe: null }),
    );
    const { user } = await openApp(ask);
    await openAi(user);
    await user.type(dialog().getByLabelText("Text des Rezepts"), "Milch, Brot");

    await user.click(dialog().getByRole("button", { name: "Rezept lesen" }));
    expect(await dialog().findByText("Das ist eine Einkaufsliste.")).toBeInTheDocument();

    await user.click(dialog().getByRole("button", { name: "Rezept lesen" }));
    expect(
      await dialog().findByText("Die KI hat in deiner Eingabe kein Rezept gefunden."),
    ).toBeInTheDocument();
  });

  it("does not open a recipe without a name", async () => {
    const noName = { ...PANCAKES, recipe: { ...PANCAKES.recipe!, title: "  " } };
    const { user } = await openApp(fakeAsk(ok(noName)));
    await openAi(user);
    await user.type(dialog().getByLabelText("Text des Rezepts"), "Etwas");

    await user.click(dialog().getByRole("button", { name: "Rezept lesen" }));

    expect(
      await dialog().findByText("Die KI hat keinen Namen für das Rezept gefunden."),
    ).toBeInTheDocument();
  });

  it("shows the message of a failed request and keeps the text", async () => {
    const { user } = await openApp(fakeAsk({ kind: "offline" }));
    await openAi(user);
    await user.type(dialog().getByLabelText("Text des Rezepts"), "Brot backen");

    await user.click(dialog().getByRole("button", { name: "Rezept lesen" }));

    expect(await dialog().findByText(/Internet/)).toBeInTheDocument();
    expect(dialog().getByLabelText("Text des Rezepts")).toHaveValue("Brot backen");
  });

  it("cancels a running request with Abbrechen", async () => {
    const ask = vi.fn(
      (request: AiRequest<AiAnswer>) =>
        new Promise<AiResult<AiAnswer>>((resolve) => {
          request.signal?.addEventListener("abort", () => {
            resolve({ kind: "canceled" });
          });
        }),
    );
    const { user } = await openApp(ask);
    await openAi(user);
    await user.type(dialog().getByLabelText("Text des Rezepts"), "Brot backen");
    await user.click(dialog().getByRole("button", { name: "Rezept lesen" }));
    expect(dialog().getByRole("status")).toHaveTextContent("Die KI liest das Rezept …");

    await user.click(dialog().getByRole("button", { name: "Abbrechen" }));

    expect(await dialog().findByRole("button", { name: "Rezept lesen" })).toBeInTheDocument();
    expect(dialog().queryByRole("alert")).not.toBeInTheDocument();
  });

  it("closes with the × button, and a new recipe after that starts empty", async () => {
    const ask = fakeAsk(ok(PANCAKES));
    const { user } = await openApp(ask);
    await openAi(user);
    await user.type(dialog().getByLabelText("Text des Rezepts"), "Pfannkuchen");
    await user.click(dialog().getByRole("button", { name: "Rezept lesen" }));
    await screen.findByText("Von der KI gelesen");

    await user.click(screen.getByRole("button", { name: "Abbrechen" }));
    await user.click(await screen.findByRole("button", { name: "Neues Rezept" }));

    expect(screen.getByLabelText("Name")).toHaveValue("");
    expect(screen.queryByText("Von der KI gelesen")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Abbrechen" }));
    await openAi(user);
    await user.click(dialog().getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps what the AI read, with the cost, over a reload", async () => {
    const ask = fakeAsk(ok(PANCAKES));
    const folder = createMemoryFolder();
    const user = userEvent.setup();
    const app = () => (
      <App folderHost={createMemoryFolderHost({ saved: folder })} ask={ask as unknown as AskAi} />
    );
    const { unmount } = render(app());
    await openAi(user);
    await user.type(dialog().getByLabelText("Text des Rezepts"), "Pfannkuchen");
    await user.click(dialog().getByRole("button", { name: "Rezept lesen" }));
    await user.type(await screen.findByLabelText("Name"), " mit Zimt");

    // A reload: a new page with the same browser history.
    unmount();
    render(app());

    expect(await screen.findByText("Von der KI gelesen")).toBeInTheDocument();
    expect(screen.getByText("ca. 1,1 US-Cent")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("Pfannkuchen mit Zimt");
    expect(screen.getByLabelText("Zutaten")).toHaveValue("250 ml Milch\n2 Eier");
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it("asks before the AI replaces what the user typed", async () => {
    const confirm = vi
      .spyOn(window, "confirm")
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);
    const ask = fakeAsk(ok(PANCAKES));
    const { user } = await openApp(ask);
    await user.click(screen.getByRole("button", { name: "Neues Rezept" }));
    await user.type(screen.getByLabelText("Name"), "Brot");

    await user.click(screen.getByRole("button", { name: "Mit KI ausfüllen" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("Brot");

    await user.click(screen.getByRole("button", { name: "Mit KI ausfüllen" }));
    expect(confirm).toHaveBeenCalledTimes(2);
    await user.type(dialog().getByLabelText("Text des Rezepts"), "Pfannkuchen");
    await user.click(dialog().getByRole("button", { name: "Rezept lesen" }));

    await screen.findByText("Von der KI gelesen");
    expect(screen.getByLabelText("Name")).toHaveValue("Pfannkuchen");
  });

  it("closes the dialog with the back button of the browser", async () => {
    const { user } = await openApp(fakeAsk());
    await openAi(user);

    act(() => {
      window.history.back();
    });

    expect(await screen.findByRole("heading", { name: "Alle Rezepte" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("offers no AI for a recipe that exists", async () => {
    const { user } = await openApp(fakeAsk());
    await user.click(screen.getByRole("button", { name: /Linsensuppe/ }));
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));

    expect(screen.queryByRole("button", { name: "Mit KI ausfüllen" })).not.toBeInTheDocument();
  });
});
