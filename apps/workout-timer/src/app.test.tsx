import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { App } from "./app.tsx";
import type { Sound } from "./sound.ts";

/** The default lead-in: 10 s. */
const LEAD_IN_MS = 10_000;

/** A clock that the test moves forward. The app still ticks with a real interval. */
function setup() {
  const clock = { time: 0 };
  const sound: Sound = { unlock: vi.fn(), play: vi.fn() };
  const user = userEvent.setup();
  render(<App clock={() => clock.time} sound={sound} />);
  return { clock, sound, user };
}

async function chooseMode(user: ReturnType<typeof userEvent.setup>, mode: string) {
  await user.click(screen.getByRole("radio", { name: new RegExp(`^${mode}`) }));
}

async function setInput(user: ReturnType<typeof userEvent.setup>, label: string, value: string) {
  await user.clear(screen.getByLabelText(label));
  if (value !== "") await user.type(screen.getByLabelText(label), value);
}

/** The buttons of the result wait for a moment after the end. */
async function clickResultButton(user: ReturnType<typeof userEvent.setup>, name: string) {
  await waitFor(() => {
    expect(screen.getByRole("button", { name })).toBeEnabled();
  });
  await user.click(screen.getByRole("button", { name }));
}

async function expectClock(text: string) {
  expect(await screen.findByText(text, { selector: "[role=timer]" })).toBeInTheDocument();
}

describe("Workout Timer", () => {
  it("shows the settings of each mode", async () => {
    const { user } = setup();

    expect(screen.getByRole("heading", { level: 1, name: "Test-App" })).toBeInTheDocument();
    expect(screen.getByLabelText("Time Cap in Minuten")).toHaveValue("");

    await chooseMode(user, "Tabata");
    expect(screen.getByLabelText("Arbeit in Sekunden")).toHaveValue("20");
    expect(screen.getByLabelText("Pause in Sekunden")).toHaveValue("10");
    // 8 × 20 s work and 7 × 10 s rest.
    expect(screen.getByText(/^Tabata 8 × 20 s \/ 10 s/)).toBeInTheDocument();
    expect(screen.getByText("3:50")).toBeInTheDocument();

    await chooseMode(user, "EMOM");
    expect(screen.getByLabelText("Intervall in Minuten")).toHaveValue("1");

    await chooseMode(user, "AMRAP");
    expect(screen.getByText(/^AMRAP 12:00/)).toBeInTheDocument();
  });

  it("changes a setting with the buttons − and +", async () => {
    const { user } = setup();

    expect(screen.getByText("∞")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Time Cap verringern" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Time Cap erhöhen" }));
    await user.click(screen.getByRole("button", { name: "Time Cap erhöhen" }));
    expect(screen.getByLabelText("Time Cap in Minuten")).toHaveValue("2");
    expect(screen.getByText(/^For Time · Time Cap 2:00/)).toBeInTheDocument();
    // Below the minimum, the optional time cap is empty again.
    await user.click(screen.getByRole("button", { name: "Time Cap verringern" }));
    await user.click(screen.getByRole("button", { name: "Time Cap verringern" }));
    expect(screen.getByLabelText("Time Cap in Minuten")).toHaveValue("");

    await chooseMode(user, "Tabata");
    await user.click(screen.getByRole("button", { name: "Arbeit erhöhen" }));
    expect(screen.getByLabelText("Arbeit in Sekunden")).toHaveValue("25");
    await setInput(user, "Runden", "1");
    expect(screen.getByRole("button", { name: "Runden verringern" })).toBeDisabled();
    await setInput(user, "Runden", "99");
    await user.click(screen.getByRole("button", { name: "Runden erhöhen" }));
    expect(screen.getByLabelText("Runden")).toHaveValue("100");
    expect(screen.getByRole("button", { name: "Runden erhöhen" })).toBeDisabled();
    await setInput(user, "Runden", "500");
    await user.click(screen.getByRole("button", { name: "Runden verringern" }));
    expect(screen.getByLabelText("Runden")).toHaveValue("100");
  });

  it("accepts only digits", async () => {
    const { user } = setup();
    await chooseMode(user, "AMRAP");

    await setInput(user, "Dauer in Minuten", "1a5-,");

    expect(screen.getByLabelText("Dauer in Minuten")).toHaveValue("15");
  });

  it("sets the EMOM interval in minutes or in seconds", async () => {
    const { user } = setup();
    await chooseMode(user, "EMOM");

    expect(screen.getByLabelText("Intervall in Minuten")).toHaveValue("1");
    expect(screen.getByRole("radio", { name: "Minuten" })).toHaveAttribute("aria-checked", "true");

    await user.click(screen.getByRole("radio", { name: "Sekunden" }));
    expect(screen.getByLabelText("Intervall in Sekunden")).toHaveValue("60");
    await user.click(screen.getByRole("button", { name: "Intervall erhöhen" }));
    expect(screen.getByLabelText("Intervall in Sekunden")).toHaveValue("61");
    expect(screen.getByText(/^EMOM 10 × 1:01/)).toBeInTheDocument();

    // A click on the selected unit changes nothing.
    await user.click(screen.getByRole("radio", { name: "Sekunden" }));
    expect(screen.getByLabelText("Intervall in Sekunden")).toHaveValue("61");

    await user.click(screen.getByRole("radio", { name: "Minuten" }));
    expect(screen.getByLabelText("Intervall in Minuten")).toHaveValue("1");
  });

  it("starts at once without a lead-in", async () => {
    const { clock, sound, user } = setup();
    await setInput(user, "Vorlauf in Sekunden", "0");
    expect(screen.getByText(/ohne Vorlauf/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Start" }));

    expect(screen.getByRole("heading", { name: "Los!" })).toBeInTheDocument();
    clock.time = 2000;
    await expectClock("0:02");
    expect(sound.play).toHaveBeenCalledWith("work");
  });

  it("shows an error and blocks the start for a wrong input", async () => {
    const { user } = setup();
    await chooseMode(user, "AMRAP");

    await setInput(user, "Dauer in Minuten", "0");

    expect(screen.getByText("Bitte eine ganze Zahl von 1 bis 180.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start" })).toBeDisabled();
    expect(screen.getByText("Bitte prüfe die Eingaben.")).toBeInTheDocument();
  });

  it("runs For Time with a lead-in, counts rounds and shows the time at the end", async () => {
    const { clock, sound, user } = setup();

    await user.click(screen.getByRole("button", { name: "Start" }));

    expect(sound.unlock).toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Gleich geht’s los" })).toBeInTheDocument();
    expect(screen.getByRole("timer")).toHaveTextContent("10");

    clock.time = LEAD_IN_MS + 65_000;
    await expectClock("1:05");
    expect(screen.getByRole("heading", { name: "Los!" })).toBeInTheDocument();
    expect(sound.play).toHaveBeenLastCalledWith("work");

    await user.click(screen.getByRole("button", { name: "Runde zählen" }));
    await user.click(screen.getByRole("button", { name: "Runde zählen" }));
    await user.click(screen.getByRole("button", { name: "Runde zählen" }));
    await user.click(screen.getByRole("button", { name: "Eine Runde zurück" }));
    expect(screen.getByRole("status")).toHaveTextContent("2Runden");

    await user.click(screen.getByRole("button", { name: "Fertig" }));

    expect(screen.getByRole("heading", { name: "Geschafft!" })).toBeInTheDocument();
    expect(screen.getByText("1:05")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("keeps the result after a double tap on Fertig", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Start" }));

    await user.click(screen.getByRole("button", { name: "Fertig" }));

    // On a phone, the buttons of the result can be where "Fertig" was.
    expect(screen.getByRole("button", { name: "Nochmal" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Neuer Timer" })).toBeDisabled();
    await clickResultButton(user, "Neuer Timer");
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
  });

  it("keeps the mode after a click on the selected tile", async () => {
    const { user } = setup();

    await chooseMode(user, "For Time");

    expect(screen.getByRole("radio", { name: /^For Time/ })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("shows hours after one hour of For Time", async () => {
    const { clock, user } = setup();
    await user.click(screen.getByRole("button", { name: "Start" }));

    clock.time = LEAD_IN_MS + 3_725_000;

    expect(await screen.findByText("1:02:05")).toHaveAttribute("role", "timer");
    // Without a time cap, there is no time left to show.
    expect(screen.queryByText(/^noch/)).not.toBeInTheDocument();
  });

  it("shows the time left and stops For Time at the time cap", async () => {
    const { clock, user } = setup();
    await setInput(user, "Time Cap in Minuten", "1");
    await user.click(screen.getByRole("button", { name: "Start" }));

    clock.time = LEAD_IN_MS + 15_000;
    await expectClock("0:15");
    expect(screen.getByText("noch 0:45")).toBeInTheDocument();

    clock.time = LEAD_IN_MS + 61_000;

    expect(await screen.findByRole("heading", { name: "Time Cap" })).toBeInTheDocument();
    expect(screen.getByText("1:00")).toBeInTheDocument();
  });

  describe("For Time with a rest between the rounds", () => {
    /** Two rounds with a rest of one minute. */
    async function startRounds(cap = "") {
      const app = setup();
      await setInput(app.user, "Time Cap in Minuten", cap);
      await app.user.click(screen.getByRole("button", { name: "Pause erhöhen" }));
      await setInput(app.user, "Runden", "2");
      await app.user.click(screen.getByRole("button", { name: "Start" }));
      return app;
    }

    it("offers the rounds and the unit only with a rest", async () => {
      const { user } = setup();
      expect(screen.queryByLabelText("Runden")).not.toBeInTheDocument();
      expect(screen.queryByRole("radio", { name: "Sekunden" })).not.toBeInTheDocument();

      await setInput(user, "Pause in Minuten", "3");

      expect(screen.getByLabelText("Runden")).toHaveValue("5");
      expect(screen.getByText(/^For Time · 5 Runden · 3:00 Pause/)).toBeInTheDocument();
      await user.click(screen.getByRole("radio", { name: "Sekunden" }));
      expect(screen.getByLabelText("Pause in Sekunden")).toHaveValue("180");
      await user.click(screen.getByRole("button", { name: "Pause erhöhen" }));
      expect(screen.getByLabelText("Pause in Sekunden")).toHaveValue("181");
    });

    it("rests after a round, starts the next one and shows all times at the end", async () => {
      const { clock, sound, user } = await startRounds();
      expect(screen.getByRole("button", { name: "Runde fertig" })).toBeDisabled();

      clock.time = LEAD_IN_MS + 65_000;
      await expectClock("1:05");
      expect(screen.getByText("Rundenzeit 1:05")).toBeInTheDocument();
      expect(screen.getByText("Runde 1 von 2")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Runde fertig" }));

      expect(screen.getByRole("heading", { name: "Pause" })).toBeInTheDocument();
      expect(screen.getByRole("timer")).toHaveTextContent("1:00");
      expect(screen.getByRole("button", { name: "Runde fertig" })).toBeDisabled();
      clock.time += 20_000;
      await expectClock("0:40");
      expect(screen.getByText("Rundenzeit 1:05")).toBeInTheDocument();
      expect(sound.play).toHaveBeenLastCalledWith("rest");

      // The clock includes the rest: this is the result of the workout.
      clock.time = LEAD_IN_MS + 135_000;
      await expectClock("2:15");
      expect(sound.play).toHaveBeenLastCalledWith("work");
      expect(screen.getByText("Rundenzeit 0:10")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Fertig" }));

      expect(screen.getByRole("heading", { name: "Geschafft!" })).toBeInTheDocument();
      expect(screen.getByText("2:15")).toBeInTheDocument();
      expect(screen.getByText("2 von 2")).toBeInTheDocument();
      expect(screen.getByRole("row", { name: "1 1:05 1:05" })).toBeInTheDocument();
      expect(screen.getByRole("row", { name: "2 0:10 1:15" })).toBeInTheDocument();
    });

    it("continues the round after a tap by mistake", async () => {
      const { clock, user } = await startRounds();
      clock.time = LEAD_IN_MS + 30_000;
      await expectClock("0:30");
      await user.click(screen.getByRole("button", { name: "Runde fertig" }));
      clock.time += 5000;

      await user.click(screen.getByRole("button", { name: "Runde fortsetzen" }));

      expect(screen.getByRole("heading", { name: "Los!" })).toBeInTheDocument();
      expect(screen.getByRole("timer")).toHaveTextContent("0:35");
      expect(screen.queryByRole("button", { name: "Runde fortsetzen" })).not.toBeInTheDocument();
    });

    it("ends early in the rest", async () => {
      const { clock, user } = await startRounds();
      clock.time = LEAD_IN_MS + 30_000;
      await expectClock("0:30");
      await user.click(screen.getByRole("button", { name: "Runde fertig" }));

      await user.click(screen.getByRole("button", { name: "Beenden" }));

      expect(screen.getByRole("heading", { name: "Beendet" })).toBeInTheDocument();
      expect(screen.getByText("1 von 2")).toBeInTheDocument();
    });

    it("stops at the time cap", async () => {
      const { clock, user } = await startRounds("2");
      clock.time = LEAD_IN_MS + 30_000;
      await expectClock("0:30");
      expect(screen.getByText("Rundenzeit 0:30 · noch 1:30")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Runde fertig" }));

      clock.time = LEAD_IN_MS + 121_000;

      expect(await screen.findByRole("heading", { name: "Time Cap" })).toBeInTheDocument();
      expect(screen.getByText("2:00")).toBeInTheDocument();
      expect(screen.getByText("1 von 2")).toBeInTheDocument();
    });

    it("leaves no extra step in the browser history after the last round", async () => {
      window.history.replaceState({ before: true }, "");
      const { clock, user } = await startRounds();
      clock.time = LEAD_IN_MS + 10_000;
      await expectClock("0:10");
      await user.click(screen.getByRole("button", { name: "Runde fertig" }));
      clock.time = LEAD_IN_MS + 80_000;
      await expectClock("1:20");

      await user.click(screen.getByRole("button", { name: "Fertig" }));

      await waitFor(() => {
        expect(window.history.state).toEqual({ before: true });
      });
    });
  });

  it("counts AMRAP down, shows the time since the start and does not count a pause", async () => {
    const { clock, sound, user } = setup();
    await chooseMode(user, "AMRAP");
    await setInput(user, "Dauer in Minuten", "1");
    await user.click(screen.getByRole("button", { name: "Start" }));

    expect(screen.queryByText(/vorbei$/)).not.toBeInTheDocument();
    clock.time = LEAD_IN_MS + 10_000;
    await expectClock("0:50");
    expect(screen.getByText("0:10 vorbei")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByRole("heading", { name: "Pausiert" })).toBeInTheDocument();
    clock.time = 500_000;
    await user.click(screen.getByRole("button", { name: "Weiter" }));
    clock.time = 505_000;
    await expectClock("0:45");

    clock.time = 600_000;
    expect(await screen.findByRole("heading", { name: "Geschafft!" })).toBeInTheDocument();
    expect(sound.play).toHaveBeenLastCalledWith("end");
    expect(screen.getByText("1:00")).toBeInTheDocument();
  });

  it("shows the round of EMOM", async () => {
    const { clock, user } = setup();
    await chooseMode(user, "EMOM");
    await user.click(screen.getByRole("button", { name: "Start" }));

    clock.time = LEAD_IN_MS + 65_000;

    expect(await screen.findByText("Runde 2 von 10")).toBeInTheDocument();
    await expectClock("0:55");
    expect(screen.queryByRole("button", { name: "Runde zählen" })).not.toBeInTheDocument();

    // Round 2 still runs: only round 1 is complete.
    await user.click(screen.getByRole("button", { name: "Beenden" }));
    expect(screen.getByText("1 von 10")).toBeInTheDocument();
  });

  it("ends Tabata early, starts again and goes back to the settings", async () => {
    const { clock, user } = setup();
    await chooseMode(user, "Tabata");
    await user.click(screen.getByRole("button", { name: "Start" }));

    clock.time = LEAD_IN_MS + 25_000;
    expect(await screen.findByRole("heading", { name: "Pause" })).toBeInTheDocument();
    expect(screen.getByText("Runde 1 von 8")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Beenden" }));
    expect(screen.getByRole("heading", { name: "Beendet" })).toBeInTheDocument();
    expect(screen.getByText("1 von 8")).toBeInTheDocument();
    expect(screen.getByText("0:25")).toBeInTheDocument();

    await clickResultButton(user, "Nochmal");
    expect(screen.getByRole("heading", { name: "Gleich geht’s los" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Beenden" }));
    await clickResultButton(user, "Neuer Timer");
    expect(screen.getByRole("radio", { name: /^Tabata/ })).toHaveAttribute("aria-checked", "true");
  });

  it("plays no tones when the sound is off", async () => {
    const { clock, sound, user } = setup();
    await user.click(screen.getByRole("button", { name: "Start" }));

    await user.click(screen.getByRole("button", { name: "Ton aus" }));
    clock.time = LEAD_IN_MS + 1000;
    await expectClock("0:01");

    expect(sound.play).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Ton an" })).toBeInTheDocument();
  });

  describe("back gesture during a timer", () => {
    /** The back gesture of the phone, or the back button of the browser. */
    function goBack() {
      act(() => {
        window.history.back();
      });
    }

    it("asks first and keeps the timer", async () => {
      const { clock, user } = setup();
      await user.click(screen.getByRole("button", { name: "Start" }));

      goBack();

      expect(await screen.findByRole("dialog", { name: "Timer läuft noch" })).toBeInTheDocument();
      // The timer keeps running while the dialog shows.
      clock.time = LEAD_IN_MS + 3_000;
      await expectClock("0:03");
      await user.click(screen.getByRole("button", { name: "Weiter trainieren" }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

      // The app protects the timer again.
      goBack();
      expect(await screen.findByRole("dialog", { name: "Timer läuft noch" })).toBeInTheDocument();
    });

    it("keeps the timer when the user closes the dialog with Esc", async () => {
      const { user } = setup();
      await user.click(screen.getByRole("button", { name: "Start" }));

      goBack();
      await screen.findByRole("dialog", { name: "Timer läuft noch" });
      await user.keyboard("{Escape}");

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Gleich geht’s los" })).toBeInTheDocument();
    });

    it("ends the timer when the user confirms", async () => {
      const { user } = setup();
      await chooseMode(user, "Tabata");
      await user.click(screen.getByRole("button", { name: "Start" }));

      goBack();
      await user.click(await screen.findByRole("button", { name: "Timer beenden" }));

      expect(screen.getByRole("heading", { name: "Beendet" })).toBeInTheDocument();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("leaves no extra step when the timer ends in the app", async () => {
      // The entry before the start of the timer.
      window.history.replaceState({ before: true }, "");
      const { user } = setup();
      await chooseMode(user, "Tabata");
      await user.click(screen.getByRole("button", { name: "Start" }));
      expect(window.history.state).toEqual({ workoutTimerGuard: true });

      await user.click(screen.getByRole("button", { name: "Beenden" }));

      // The app went back over its extra entry, to the entry from before the start.
      await waitFor(() => {
        expect(window.history.state).toEqual({ before: true });
      });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("protects the next timer after Nochmal", async () => {
      window.history.replaceState({ before: true }, "");
      const { user } = setup();
      await chooseMode(user, "Tabata");
      await user.click(screen.getByRole("button", { name: "Start" }));
      await user.click(screen.getByRole("button", { name: "Beenden" }));

      await clickResultButton(user, "Nochmal");

      await waitFor(() => {
        expect(window.history.state).toEqual({ workoutTimerGuard: true });
      });
      goBack();
      expect(await screen.findByRole("dialog", { name: "Timer läuft noch" })).toBeInTheDocument();
    });

    it("removes the extra entry at the end of the time", async () => {
      window.history.replaceState({ before: true }, "");
      const { clock, user } = setup();
      await chooseMode(user, "AMRAP");
      await setInput(user, "Dauer in Minuten", "1");
      await user.click(screen.getByRole("button", { name: "Start" }));

      clock.time = LEAD_IN_MS + 60_000;

      expect(await screen.findByRole("heading", { name: "Geschafft!" })).toBeInTheDocument();
      await waitFor(() => {
        expect(window.history.state).toEqual({ before: true });
      });
    });

    it("lets the browser ask before the page closes while a timer runs", async () => {
      const { user } = setup();
      const leave = () => {
        const event = new Event("beforeunload", { cancelable: true });
        window.dispatchEvent(event);
        return event.defaultPrevented;
      };
      expect(leave()).toBe(false);

      await user.click(screen.getByRole("button", { name: "Start" }));
      expect(leave()).toBe(true);

      await user.click(screen.getByRole("button", { name: "Fertig" }));
      expect(leave()).toBe(false);
    });
  });
});
