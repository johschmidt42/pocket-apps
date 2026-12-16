import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { aiChatInstructions, type AiChatAnswer } from "./ai-chat-answer.ts";
import { AiChat, type AiChatProps } from "./ai-chat.tsx";
import type { AiRequest, AiResult, AskAi } from "./ask.ts";

const USAGE = { inputTokens: 1800, cachedTokens: 0, outputTokens: 300, costUsd: 0.0099 };
const PAGE = { url: "https://www.example.org/fran", site: "example.org", readFor: "for the story" };

function ok(answer: Partial<AiChatAnswer>, pagesRead?: string[]): AiResult<AiChatAnswer> {
  const data = { answer: "", followUps: [], pageNotes: null, ...answer };
  return {
    kind: "ok",
    data,
    reply: { role: "assistant", text: JSON.stringify(data) },
    usage: USAGE,
    ...(pagesRead && { pagesRead }),
  };
}

type Ask = (request: AiRequest<AiChatAnswer>) => Promise<AiResult<AiChatAnswer>>;

/** A fake AI that gives these results, one per request. */
function fakeAsk(...results: AiResult<AiChatAnswer>[]) {
  const ask = vi.fn<Ask>();
  for (const result of results) ask.mockResolvedValueOnce(result);
  return ask;
}

function renderChat(ask: ReturnType<typeof fakeAsk>, props: Partial<AiChatProps> = {}) {
  const user = userEvent.setup();
  render(
    <AiChat
      // The fake has the type of one request. `AskAi` is generic (allowed in tests).
      ask={ask as unknown as AskAi}
      provider="anthropic"
      instructions="You are a cook."
      context="Recipe: Pfannkuchen"
      suggestions={["Womit ersetze ich die Milch?", "Für 2 Personen?"]}
      placeholder="z. B. Geht das ohne Ei?"
      data="deine Fragen und das Rezept"
      {...props}
    />,
  );
  return { user };
}

describe("aiChatInstructions", () => {
  it("has the role, the rules and the rule for the page", () => {
    const text = aiChatInstructions("You are a cook.", PAGE);
    expect(text.startsWith("You are a cook.\n")).toBe(true);
    expect(text).toContain("Answer in German, with du.");
    expect(text).toContain("web_fetch");
    expect(text).toContain("needs facts from it, for the story.");
    expect(aiChatInstructions("You are a cook.", null)).toContain("You cannot read web pages.");
  });
});

describe("AiChat", () => {
  it("answers a tapped suggestion, then a typed follow-up with the next suggestions", async () => {
    const ask = fakeAsk(
      ok({ answer: "Nimm Hafermilch.", followUps: ["Und ohne Ei?", "Zwei", "Drei", "Vier"] }),
      ok({ answer: "Nimm eine halbe Banane.", followUps: [] }),
    );
    const { user } = renderChat(ask);
    expect(screen.getByLabelText("Deine Frage")).toHaveAttribute(
      "placeholder",
      "z. B. Geht das ohne Ei?",
    );
    expect(screen.getByText(/Diese Daten gehen an Claude/)).toHaveTextContent(
      "deine Fragen und das Rezept. Sonst nichts.",
    );

    await user.click(screen.getByRole("button", { name: "Womit ersetze ich die Milch?" }));

    const chat = screen.getByRole("list", { name: "Gespräch" });
    expect(await within(chat).findByText("Nimm Hafermilch.")).toBeInTheDocument();
    const first = ask.mock.calls[0]?.[0];
    expect(first?.instructions).toBe(aiChatInstructions("You are a cook.", null));
    expect(first?.readPages).toBeUndefined();
    expect(first?.messages).toEqual([
      {
        role: "user",
        text: "Recipe: Pfannkuchen\n\nQuestion of the user: Womit ersetze ich die Milch?",
      },
    ]);
    // At most three suggestions of the AI.
    const suggestions = screen.getByRole("list", { name: "Vorschläge" });
    expect(
      within(suggestions)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Und ohne Ei?", "Zwei", "Drei"]);
    expect(screen.getByText("Bisher:")).toBeInTheDocument();
    expect(screen.queryByText(/Die KI hat die/)).not.toBeInTheDocument();

    await user.type(screen.getByLabelText("Noch eine Frage?"), "Und ohne Ei?");
    await user.click(screen.getByRole("button", { name: "Senden" }));
    expect(await within(chat).findByText("Nimm eine halbe Banane.")).toBeInTheDocument();
    const second = ask.mock.calls[1]?.[0];
    expect(second?.messages.map((message) => message.role)).toEqual(["user", "assistant", "user"]);
    expect(second?.messages[2]?.text).toBe("Und ohne Ei?");
    expect(screen.queryByRole("list", { name: "Vorschläge" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Noch eine Frage?")).toHaveValue("");
  });

  it("lets Claude read the page and says so", async () => {
    const ask = fakeAsk(ok({ answer: "Er war Soldat." }, [PAGE.url]));
    const { user } = renderChat(ask, { page: PAGE });
    expect(screen.getByText(/Diese Daten gehen an Claude/)).toHaveTextContent(
      "deine Fragen und das Rezept und die Adresse der Seite auf example.org.",
    );

    await user.click(screen.getByRole("button", { name: "Für 2 Personen?" }));

    expect(await screen.findByText("Er war Soldat.")).toBeInTheDocument();
    const first = ask.mock.calls[0]?.[0];
    expect(first?.readPages).toEqual({ domains: ["www.example.org"] });
    expect(first?.instructions).toContain("web_fetch");
    expect(first?.messages[0]?.text).toBe(
      "Recipe: Pfannkuchen\n\nPage that you can read: https://www.example.org/fran\n\nQuestion of the user: Für 2 Personen?",
    );
    expect(screen.getByText(/Die KI hat die/)).toHaveTextContent(
      "Die KI hat die Seite auf example.org gelesen.",
    );
    expect(screen.getByRole("link", { name: "Seite auf example.org" })).toHaveAttribute(
      "href",
      PAGE.url,
    );
  });

  it("gives OpenAI no page", async () => {
    const ask = fakeAsk(ok({ answer: "Ja." }, []));
    const { user } = renderChat(ask, { provider: "openai", page: PAGE });
    expect(screen.getByText(/Diese Daten gehen an OpenAI/)).not.toHaveTextContent("Adresse");

    await user.click(screen.getByRole("button", { name: "Für 2 Personen?" }));

    expect(await screen.findByText("Ja.")).toBeInTheDocument();
    expect(ask.mock.calls[0]?.[0].readPages).toBeUndefined();
    expect(ask.mock.calls[0]?.[0].instructions).toContain("You cannot read web pages.");
  });

  it("asks for a text, and gives the question back after an error", async () => {
    const ask = fakeAsk({ kind: "offline" }, ok({ answer: "Ja, mit Öl." }));
    const { user } = renderChat(ask);

    await user.click(screen.getByRole("button", { name: "Senden" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Schreib eine Frage.");

    await user.type(screen.getByLabelText("Deine Frage"), "Geht Öl statt Butter?");
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(await screen.findByText(/Keine Verbindung zur KI/)).toBeInTheDocument();
    expect(screen.getByLabelText("Deine Frage")).toHaveValue("Geht Öl statt Butter?");

    // Enter alone makes a new line.
    await user.type(screen.getByLabelText("Deine Frage"), "{Enter}");
    expect(ask).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Senden" }));
    expect(await screen.findByText("Ja, mit Öl.")).toBeInTheDocument();
    expect(ask.mock.calls[1]?.[0].messages[0]?.text).toContain("Geht Öl statt Butter?");
  });

  it("cancels a request, keeps a typed text and sends one request at a time", async () => {
    const ask = vi.fn<Ask>(
      (request) =>
        new Promise((resolve) => {
          request.signal?.addEventListener("abort", () => {
            resolve({ kind: "canceled" });
          });
        }),
    );
    const { user } = renderChat(ask);

    await user.click(screen.getByRole("button", { name: "Für 2 Personen?" }));
    expect(screen.getByRole("status")).toHaveTextContent("Die KI denkt nach …");
    expect(screen.queryByRole("list", { name: "Vorschläge" })).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("Noch eine Frage?"), "Und dann?");
    await user.keyboard("{Meta>}{Enter}{/Meta}");
    expect(ask).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Abbrechen" }));

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Deine Frage")).toHaveValue("Und dann?");
  });

  it("cancels a running request when it closes", async () => {
    const signals: AbortSignal[] = [];
    const ask = vi.fn<Ask>((request) => {
      if (request.signal) signals.push(request.signal);
      return new Promise(() => undefined);
    });
    const user = userEvent.setup();
    const view = render(
      <AiChat
        ask={ask as unknown as AskAi}
        provider="anthropic"
        instructions="r"
        context="c"
        suggestions={["Frage?"]}
        placeholder=""
        data="d"
      />,
    );
    await user.click(screen.getByRole("button", { name: "Frage?" }));
    view.unmount();
    expect(signals[0]?.aborted).toBe(true);
  });
});
