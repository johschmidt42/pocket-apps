import type { AiRequest, AiResult, AskAi } from "@pocket-apps/core/ai";
import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { AiWorkoutAnswer } from "./ai-workout.ts";
import { openApp, OWN, savedData, waitForSave } from "./test-app.tsx";

// These tests render the whole app with the list of all 360 workouts. See "Longer time limit for
// the tests of the whole trainingsbuch app" in docs/decisions.md.
vi.setConfig({ testTimeout: 15_000 });

const NO_EXTRA = { kgWomen: null, boxInches: null, boxInchesWomen: null };

const WHITEBOARD: AiWorkoutAnswer = {
  status: "workout",
  message: "Ich habe das Metcon genommen, nicht das Warm-up.",
  workout: {
    name: "Freitag Chipper",
    scoreType: "time-or-reps",
    timeCapMinutes: 15,
    rounds: 5,
    parts: [
      { exercise: "run", amount: 400, unit: "m", kg: null, ...NO_EXTRA },
      { exercise: "thruster", amount: 15, unit: "reps", ...NO_EXTRA, kg: 43, kgWomen: 29 },
    ],
    notes: "Scaled: 30/20 kg",
  },
};

function ok(answer: AiWorkoutAnswer): AiResult<AiWorkoutAnswer> {
  return {
    kind: "ok",
    data: answer,
    reply: { role: "assistant", text: JSON.stringify(answer) },
    usage: { inputTokens: 1800, cachedTokens: 0, outputTokens: 300, costUsd: 0.0099 },
  };
}

/** A fake AI that gives these results, one per request. */
function fakeAsk(...results: AiResult<AiWorkoutAnswer>[]) {
  const ask = vi.fn<(request: AiRequest<AiWorkoutAnswer>) => Promise<AiResult<AiWorkoutAnswer>>>();
  for (const result of results) ask.mockResolvedValueOnce(result);
  return ask;
}

async function openWithAi(ask: ReturnType<typeof fakeAsk>) {
  // The fake has the type of one request. `AskAi` is generic (allowed in tests).
  const opened = await openApp({ workouts: [OWN], results: [] }, ask as unknown as AskAi);
  await opened.user.click(screen.getByRole("button", { name: "Eigenes Workout" }));
  await opened.user.click(screen.getByRole("button", { name: "Mit KI ausfüllen" }));
  return opened;
}

const aiDialog = () => within(screen.getByRole("dialog", { name: "Workout mit KI ausfüllen" }));

describe("Trainingsbuch: a new workout with the AI", () => {
  it("fills the form from a text, and saves the workout without a result", async () => {
    const ask = fakeAsk(ok(WHITEBOARD));
    const { folder, user } = await openWithAi(ask);
    expect(aiDialog().getByText(/Diese Daten gehen an Claude/)).toBeInTheDocument();

    await user.type(aiDialog().getByLabelText("Das Workout"), "5 RFT: 400 m Run, 15 Thruster");
    await user.click(aiDialog().getByRole("button", { name: "Workout lesen" }));

    const form = within(await screen.findByRole("dialog", { name: "Eigenes Workout" }));
    expect(form.getByText("Von der KI gelesen")).toBeInTheDocument();
    expect(form.getByText(WHITEBOARD.message ?? "")).toBeInTheDocument();
    expect(form.getByText("ca. 0,99 US-Cent")).toBeInTheDocument();
    expect(form.getByLabelText("Name (optional)")).toHaveValue("Freitag Chipper");
    expect(form.getByLabelText("Wertung nach")).toHaveValue("time-or-reps");
    expect(form.getByLabelText("Time Cap in Minuten")).toHaveValue("15");
    expect(form.getByLabelText("Runden (optional)")).toHaveValue("5");
    expect(form.getByLabelText("Männer (kg)")).toHaveValue("43");
    expect(form.getByLabelText("Frauen (kg)")).toHaveValue("29");
    expect(form.getByLabelText("Notizen (optional)")).toHaveValue("Scaled: 30/20 kg");
    expect(ask.mock.calls[0]?.[0].messages).toEqual([
      { role: "user", text: "5 RFT: 400 m Run, 15 Thruster" },
    ]);

    await user.click(form.getByRole("button", { name: "Speichern" }));

    // The new workout opens. It has no result yet.
    expect(
      await screen.findByRole("heading", { level: 2, name: "Freitag Chipper" }),
    ).toBeInTheDocument();
    await waitForSave();
    const saved = savedData(folder);
    expect(saved.results).toEqual([]);
    expect(saved.workouts[1]).toMatchObject({ name: "Freitag Chipper", rounds: 5 });
  });

  it("tells in the chat for results where a workout without a result goes", async () => {
    const { user } = await openApp({ workouts: [], results: [] }, fakeAsk() as unknown as AskAi);

    await user.click(screen.getByRole("button", { name: "Mit KI eintragen" }));

    expect(
      within(screen.getByRole("dialog", { name: "Mit KI eintragen" })).getByText(
        /Nur ein Workout ohne Ergebnis\? Dann wähle „Eigenes Workout“ und „Mit KI ausfüllen“\./,
      ),
    ).toBeInTheDocument();
  });

  it("leaves the name empty if a workout has it already", async () => {
    const answer = { ...WHITEBOARD, message: null };
    const ask = fakeAsk(ok({ ...answer, workout: { ...WHITEBOARD.workout!, name: "fran" } }));
    const { user } = await openWithAi(ask);

    await user.type(aiDialog().getByLabelText("Das Workout"), "Fran");
    await user.click(aiDialog().getByRole("button", { name: "Workout lesen" }));

    const form = within(await screen.findByRole("dialog", { name: "Eigenes Workout" }));
    expect(form.getByText(/Ein Workout „fran“ gibt es schon\./)).toBeInTheDocument();
    expect(form.getByLabelText("Name (optional)")).toHaveValue("");
  });

  it("shows why the AI found no workout", async () => {
    const ask = fakeAsk(
      ok({ status: "no_workout", message: "Das ist eine Einkaufsliste.", workout: null }),
      ok({ status: "no_workout", message: null, workout: null }),
    );
    const { user } = await openWithAi(ask);
    await user.type(aiDialog().getByLabelText("Das Workout"), "Milch, Brot");

    await user.click(aiDialog().getByRole("button", { name: "Workout lesen" }));
    expect(await aiDialog().findByText("Das ist eine Einkaufsliste.")).toBeInTheDocument();

    await user.click(aiDialog().getByRole("button", { name: "Workout lesen" }));
    expect(
      await aiDialog().findByText("Die KI hat in deiner Eingabe kein Workout gefunden."),
    ).toBeInTheDocument();
  });

  it("shows the message of a failed request and keeps the text", async () => {
    const { user } = await openWithAi(fakeAsk({ kind: "offline" }));
    await user.type(aiDialog().getByLabelText("Das Workout"), "Cindy");

    await user.click(aiDialog().getByRole("button", { name: "Workout lesen" }));

    expect(await aiDialog().findByText(/Internet/)).toBeInTheDocument();
    expect(aiDialog().getByLabelText("Das Workout")).toHaveValue("Cindy");
  });

  it("goes back to the empty form, and cancels a running request", async () => {
    const ask = vi.fn(
      (request: AiRequest<AiWorkoutAnswer>) =>
        new Promise<AiResult<AiWorkoutAnswer>>((resolve) => {
          request.signal?.addEventListener("abort", () => {
            resolve({ kind: "canceled" });
          });
        }),
    );
    const { user } = await openWithAi(ask);
    await user.type(aiDialog().getByLabelText("Das Workout"), "Cindy");
    await user.click(aiDialog().getByRole("button", { name: "Workout lesen" }));
    expect(aiDialog().getByRole("status")).toHaveTextContent("Die KI liest das Workout …");

    await user.click(aiDialog().getByRole("button", { name: "Abbrechen" }));
    expect(await aiDialog().findByRole("button", { name: "Workout lesen" })).toBeInTheDocument();

    await user.click(aiDialog().getByRole("button", { name: "Ohne KI ausfüllen" }));
    const form = within(screen.getByRole("dialog", { name: "Eigenes Workout" }));
    expect(form.getByLabelText("Name (optional)")).toHaveValue("");
    expect(form.getByRole("button", { name: "Mit KI ausfüllen" })).toBeInTheDocument();
  });
});
