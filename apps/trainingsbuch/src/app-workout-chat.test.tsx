import type { AiRequest, AiResult, AskAi } from "@pocket-apps/core/ai";
import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { card, fran, openApp } from "./test-app.tsx";
import type { ChatAnswer } from "./workout-chat.ts";

// These tests render the whole app with the list of all 360 workouts. See "Longer time limit for
// the tests of the whole trainingsbuch app" in docs/decisions.md.
vi.setConfig({ testTimeout: 15_000 });

const USAGE = { inputTokens: 1800, cachedTokens: 0, outputTokens: 300, costUsd: 0.0099 };

function ok(answer: Partial<ChatAnswer>, pagesRead: string[] = []): AiResult<ChatAnswer> {
  const data = { answer: "", followUps: [], pageNotes: null, ...answer };
  return {
    kind: "ok",
    data,
    reply: { role: "assistant", text: JSON.stringify(data) },
    usage: USAGE,
    pagesRead,
  };
}

/** A fake AI that gives these results, one per request. */
function fakeAsk(...results: AiResult<ChatAnswer>[]) {
  const ask = vi.fn<(request: AiRequest<ChatAnswer>) => Promise<AiResult<ChatAnswer>>>();
  for (const result of results) ask.mockResolvedValueOnce(result);
  return ask;
}

async function openChat(ask: ReturnType<typeof fakeAsk>, workout = "Fran") {
  // The fake has the type of one request. `AskAi` is generic (allowed in tests).
  const opened = await openApp(
    { workouts: [], results: [fran("r1", 412, { loads: [], notes: "Pull-ups in 3 Sätzen" })] },
    ask as unknown as AskAi,
  );
  await opened.user.click(card(workout, workout === "Fran"));
  await opened.user.click(screen.getByRole("button", { name: "Frag die KI" }));
  return opened;
}

const chat = () => within(screen.getByRole("dialog", { name: "Frag die KI" }));

describe("Trainingsbuch: Frag die KI", () => {
  it("answers a tapped question with the workout, the results and the page", async () => {
    const ask = fakeAsk(
      ok({ answer: "Teile die Thruster 11-10, 8-7, 5-4.", followUps: ["Und die Pull-ups?"] }, [
        "https://www.crossfit.com/benchmark/fran",
      ]),
      ok({ answer: "Kipping, in 2 Sätzen.", followUps: [] }),
    );
    const { user } = await openChat(ask);
    expect(chat().getByText(/Diese Daten gehen an Claude/)).toHaveTextContent(
      "die Adresse der Seite auf crossfit.com",
    );

    await user.click(chat().getByRole("button", { name: "Wie kann ich mich verbessern?" }));

    expect(await chat().findByText("Teile die Thruster 11-10, 8-7, 5-4.")).toBeInTheDocument();
    const first = ask.mock.calls[0]?.[0];
    expect(first?.readPages).toEqual({ domains: ["www.crossfit.com"] });
    expect(first?.instructions).toContain("web_fetch");
    const text = first?.messages[0]?.text ?? "";
    expect(text).toContain("Workout: Fran (girls) · For Time");
    expect(text).toContain("Thruster, 43 kg");
    expect(text).toContain("Official page: https://www.crossfit.com/benchmark/fran");
    expect(text).toContain("2026-11-01 · 6:52 · Rx · notes: Pull-ups in 3 Sätzen");
    expect(text).toContain("Question of the user: Wie kann ich mich verbessern?");
    expect(chat().getByText(/Die KI hat die/)).toHaveTextContent(
      "Die KI hat die Seite auf crossfit.com gelesen.",
    );
    expect(chat().getByRole("link", { name: "Seite auf crossfit.com" })).toHaveAttribute(
      "href",
      "https://www.crossfit.com/benchmark/fran",
    );
    expect(chat().getByText("Bisher:")).toBeInTheDocument();

    // A follow-up: the next suggestions come from the AI. Only the question goes as text.
    await user.click(chat().getByRole("button", { name: "Und die Pull-ups?" }));
    expect(await chat().findByText("Kipping, in 2 Sätzen.")).toBeInTheDocument();
    const second = ask.mock.calls[1]?.[0];
    expect(second?.messages.map((message) => message.role)).toEqual(["user", "assistant", "user"]);
    expect(second?.messages[2]?.text).toBe("Und die Pull-ups?");
    expect(chat().queryByRole("list", { name: "Vorschläge" })).not.toBeInTheDocument();
  });

  it("sends a typed question and gives it back after an error", async () => {
    const ask = fakeAsk({ kind: "offline" }, ok({ answer: "Ja, mit 30 kg." }));
    const { user } = await openChat(ask);

    await user.click(chat().getByRole("button", { name: "Senden" }));
    expect(chat().getByRole("alert")).toHaveTextContent("Schreib eine Frage.");

    await user.type(chat().getByLabelText("Deine Frage"), "Geht das mit 30 kg?");
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(await chat().findByText(/Keine Verbindung zur KI/)).toBeInTheDocument();
    expect(chat().getByLabelText("Deine Frage")).toHaveValue("Geht das mit 30 kg?");

    await user.click(chat().getByRole("button", { name: "Senden" }));
    expect(await chat().findByText("Ja, mit 30 kg.")).toBeInTheDocument();
    expect(chat().getByLabelText("Noch eine Frage?")).toHaveValue("");
    expect(chat().queryByText(/Die KI hat die/)).not.toBeInTheDocument();
  });

  it("cancels a running request without a message", async () => {
    const ask = vi.fn<(request: AiRequest<ChatAnswer>) => Promise<AiResult<ChatAnswer>>>(
      (request) =>
        new Promise((resolve) => {
          request.signal?.addEventListener("abort", () => {
            resolve({ kind: "canceled" });
          });
        }),
    );
    const { user } = await openChat(ask);

    await user.click(
      chat().getByRole("button", { name: "Wie gehe ich das Workout am besten an?" }),
    );
    expect(chat().getByRole("status")).toHaveTextContent("Die KI denkt nach …");
    // Ctrl+Enter during the request starts no second request.
    await user.type(chat().getByLabelText("Noch eine Frage?"), "Und dann?");
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(ask).toHaveBeenCalledTimes(1);
    await user.click(chat().getByRole("button", { name: "Abbrechen" }));

    expect(chat().queryByRole("status")).not.toBeInTheDocument();
    expect(chat().queryByRole("alert")).not.toBeInTheDocument();
    // The text that the user typed during the request stays.
    expect(chat().getByLabelText("Deine Frage")).toHaveValue("Und dann?");
  });

  it("asks a Hero workout who it honors, and reads no page of an Open workout", async () => {
    const ask = fakeAsk(ok({ answer: "Locker anfangen." }));
    const { user } = await openChat(ask, "Murph");
    expect(chat().getByRole("button", { name: "Wem ist das Workout gewidmet?" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Close" }));
    await user.click(screen.getByRole("button", { name: "Alle Workouts" }));

    await user.click(card("Open 24.1"));
    await user.click(screen.getByRole("button", { name: "Frag die KI" }));
    expect(chat().getByText(/Diese Daten gehen an Claude/)).not.toHaveTextContent("Adresse");
    await user.click(chat().getByRole("button", { name: "Was ist eine gute Zeit für mich?" }));
    expect(await chat().findByText("Locker anfangen.")).toBeInTheDocument();
    expect(ask.mock.calls[0]?.[0].readPages).toBeUndefined();
    expect(ask.mock.calls[0]?.[0].instructions).toContain("You cannot read web pages.");
  });
});
