import { describe, expect, it } from "vitest";
import { clockText, ringFraction, secondClockText } from "./display.ts";
import { buildTimeline, positionAt, type TimerConfig } from "./timer.ts";

const LEAD_IN_MS = 10_000;

/** What the timer shows at `elapsed`. */
function display(config: TimerConfig, elapsed: number, roundEnds: number[] = []) {
  const timeline = buildTimeline(config, roundEnds);
  const position = positionAt(timeline, elapsed);
  return {
    clock: clockText(config, timeline, position, elapsed),
    second: secondClockText(config, position, 42),
    ring: ringFraction(config, timeline, position, elapsed),
  };
}

describe("display", () => {
  const forTime: TimerConfig = { leadInSeconds: 10, mode: "for-time", capSeconds: null };
  const rests: TimerConfig = {
    leadInSeconds: 10,
    mode: "for-time-rests",
    rounds: 3,
    restSeconds: 60,
    capSeconds: null,
  };

  it("counts the lead-in down", () => {
    expect(display(forTime, 2500)).toEqual({ clock: "8", second: null, ring: 0.25 });
  });

  it("counts For Time up, and the ring goes round once per minute", () => {
    expect(display(forTime, LEAD_IN_MS + 90_000)).toEqual({
      clock: "1:30",
      second: null,
      ring: 0.5,
    });
  });

  it("shows how much of the time cap is over", () => {
    expect(display({ ...forTime, capSeconds: 120 }, LEAD_IN_MS + 30_000)).toEqual({
      clock: "0:30",
      second: "noch 1:30",
      ring: 0.25,
    });
    expect(display({ ...forTime, capSeconds: 120 }, 999_999).ring).toBe(1);
  });

  it("counts AMRAP and EMOM down", () => {
    expect(display({ leadInSeconds: 10, mode: "amrap", seconds: 60 }, LEAD_IN_MS + 15_000)).toEqual(
      { clock: "0:45", second: "0:15 vorbei", ring: 0.25 },
    );
    expect(
      display(
        { leadInSeconds: 10, mode: "emom", intervalSeconds: 60, rounds: 2 },
        LEAD_IN_MS + 75_000,
      ),
    ).toEqual({ clock: "0:45", second: null, ring: 0.25 });
  });

  it("counts a rest down and shows the time of the round before it", () => {
    expect(display(rests, 115_000, [100_000])).toEqual({
      clock: "0:45",
      second: "Rundenzeit 0:42",
      ring: 0.25,
    });
  });

  it("shows the total time with the rests, and the time of the round", () => {
    // Round 2 starts at 160 s.
    expect(display(rests, 175_000, [100_000])).toEqual({
      clock: "2:45",
      second: "Rundenzeit 0:15",
      ring: 0.25,
    });
  });

  it("shows the time cap of all rounds, not of one round", () => {
    expect(display({ ...rests, capSeconds: 300 }, LEAD_IN_MS + 225_000, [100_000])).toEqual({
      clock: "3:45",
      second: "Rundenzeit 1:15 · noch 1:15",
      ring: 0.75,
    });
  });
});
