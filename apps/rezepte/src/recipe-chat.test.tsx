import type { AiChatAnswer, AiRequest, AiResult, AskAi } from "@pocket-apps/core/ai";
import { createMemoryFolder, createMemoryFolderHost } from "@pocket-apps/core/data-file/testing";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RecipeBookView } from "./recipe-book-view.tsx";
import { RECIPE_ROLE, recipeContext, recipeQuestions } from "./recipe-chat.ts";
import { DataFileProvider, type Recipe } from "./schema.ts";

const SOUP: Recipe = {
  id: "a1",
  title: "Linsensuppe",
  servings: 4,
  minutes: 45,
  labels: ["vegan", "Suppe"],
  ingredients: [
    { id: "i1", amount: 200, unit: "g", name: "rote Linsen" },
    { id: "i2", amount: null, unit: null, name: "Salz" },
  ],
  steps: [
    { id: "s1", text: "Zwiebel würfeln." },
    { id: "s2", text: "Linsen 20 Minuten kochen." },
  ],
  notes: "Mit Zitrone.",
};

const EMPTY: Recipe = {
  id: "b2",
  title: "Apfelkuchen",
  servings: null,
  minutes: null,
  labels: [],
  ingredients: [],
  steps: [],
  notes: " ",
};

describe("recipeContext", () => {
  it("gives the recipe with its servings, time, labels, ingredients, steps and notes", () => {
    expect(recipeContext(SOUP)).toBe(
      [
        "Recipe: Linsensuppe",
        "Servings: 4",
        "Time: 45 minutes",
        "Labels: vegan, Suppe",
        "",
        "Ingredients:",
        "- 200 g rote Linsen",
        "- Salz",
        "",
        "Steps:",
        "1. Zwiebel würfeln.",
        "2. Linsen 20 Minuten kochen.",
        "",
        "Notes of the user: Mit Zitrone.",
      ].join("\n"),
    );
  });

  it("says when a recipe has no ingredients and no steps", () => {
    expect(recipeContext(EMPTY)).toBe(
      ["Recipe: Apfelkuchen", "", "Ingredients:", "(none)", "", "Steps:", "(none)"].join("\n"),
    );
  });
});

describe("recipeQuestions", () => {
  it("asks for 2 servings, or for 4 if the recipe is for 2", () => {
    expect(recipeQuestions(SOUP)).toContain("Wie rechne ich das Rezept auf 2 Portionen um?");
    expect(recipeQuestions({ ...SOUP, servings: 2 })).toContain(
      "Wie rechne ich das Rezept auf 4 Portionen um?",
    );
  });

  it("does not ask about servings if the recipe has none", () => {
    expect(recipeQuestions({ ...SOUP, servings: null })).toEqual([
      "Womit kann ich eine Zutat ersetzen?",
      "Was kann ich vorbereiten?",
      "Was passt als Beilage dazu?",
    ]);
  });
});

describe("Frag die KI in a recipe", () => {
  it("answers a question with the recipe", async () => {
    const data = { answer: "Nimm 100 g Linsen.", followUps: [], pageNotes: null };
    const result: AiResult<AiChatAnswer> = {
      kind: "ok",
      data,
      reply: { role: "assistant", text: JSON.stringify(data) },
      usage: { inputTokens: 900, cachedTokens: 0, outputTokens: 100, costUsd: 0.003 },
    };
    const ask = vi.fn<(request: AiRequest<AiChatAnswer>) => Promise<AiResult<AiChatAnswer>>>();
    ask.mockResolvedValueOnce(result);
    const folder = createMemoryFolder();
    folder.files.set("rezepte/rezepte.json", {
      text: JSON.stringify({
        app: "rezepte",
        schemaVersion: 1,
        savedWith: "1.0",
        savedAt: "2026-12-07T12:00:00.000Z",
        data: { recipes: [SOUP] },
      }),
      lastModified: 1,
    });
    const user = userEvent.setup();
    render(
      <DataFileProvider folderHost={createMemoryFolderHost({ saved: folder })}>
        {/* The fake has the type of one request. `AskAi` is generic (allowed in tests). */}
        <RecipeBookView ask={ask as unknown as AskAi} />
      </DataFileProvider>,
    );
    await user.click(await screen.findByRole("button", { name: "Linsensuppe" }));
    await user.click(screen.getByRole("button", { name: "Frag die KI" }));

    const chat = within(screen.getByRole("dialog", { name: "Frag die KI" }));
    expect(chat.getByText(/Diese Daten gehen an Claude/)).toHaveTextContent(
      "deine Fragen und das Rezept „Linsensuppe“ mit deinen Notizen. Sonst nichts.",
    );
    await user.click(
      chat.getByRole("button", { name: "Wie rechne ich das Rezept auf 2 Portionen um?" }),
    );

    expect(await chat.findByText("Nimm 100 g Linsen.")).toBeInTheDocument();
    const request = ask.mock.calls[0]?.[0];
    expect(request?.instructions.startsWith(RECIPE_ROLE)).toBe(true);
    expect(request?.readPages).toBeUndefined();
    expect(request?.messages[0]?.text).toContain("- 200 g rote Linsen");

    await user.click(chat.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
