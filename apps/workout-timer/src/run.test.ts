import { describe, expect, it } from "vitest";
import { elapsedAt, type Run, runReducer } from "./run.ts";
import type { TimerConfig } from "./timer.ts";

/** The lead-in of the timers in these tests: 10 s. */
const LEAD_IN_MS = 10_000;

const amrap: TimerConfig = { leadInSeconds: 10, mode: "amrap", seconds: 60 };
const setup: Run = { status: "setup" };

describe("runReducer", () => {
  it("starts a run at the clock time", () => {
    const run = runReducer(setup, { type: "start", config: amrap, now: 1000 });

    expect(run).toEqual({
      status: "running",
      config: amrap,
      startedAt: 1000,
      elapsedBefore: 0,
      rounds: 0,
      roundEnds: [],
    });
    expect(elapsedAt(run, 4000)).toBe(3000);
  });

  it("does not count the time of a pause", () => {
    let run = runReducer(setup, { type: "start", config: amrap, now: 0 });
    run = runReducer(run, { type: "pause", now: 5000 });
    expect(elapsedAt(run, 60_000)).toBe(5000);

    run = runReducer(run, { type: "resume", now: 60_000 });
    expect(elapsedAt(run, 62_000)).toBe(7000);
  });

  it("never gives a negative time", () => {
    const run = runReducer(setup, { type: "start", config: amrap, now: 1000 });

    expect(elapsedAt(run, 500)).toBe(0);
  });

  it("finishes at the clock time, but not after the end", () => {
    const running = runReducer(setup, { type: "start", config: amrap, now: 0 });

    expect(runReducer(running, { type: "finish", now: 20_000 })).toMatchObject({
      status: "finished",
      elapsed: 20_000,
    });
    expect(runReducer(running, { type: "finish", now: 999_999 })).toMatchObject({
      status: "finished",
      elapsed: LEAD_IN_MS + 60_000,
    });
  });

  it("finishes a paused run and a run without an end", () => {
    const forTime: TimerConfig = { leadInSeconds: 10, mode: "for-time", capSeconds: null };
    let run = runReducer(setup, { type: "start", config: forTime, now: 0 });
    run = runReducer(run, { type: "pause", now: 999_999 });

    expect(runReducer(run, { type: "finish", now: 2_000_000 })).toMatchObject({
      status: "finished",
      elapsed: 999_999,
    });
  });

  it("counts rounds, but not below 0", () => {
    let run = runReducer(setup, { type: "start", config: amrap, now: 0 });
    run = runReducer(run, { type: "count-round", change: 1 });
    run = runReducer(run, { type: "count-round", change: 1 });
    run = runReducer(run, { type: "count-round", change: -1 });
    expect(run).toMatchObject({ rounds: 1 });

    run = runReducer(run, { type: "count-round", change: -1 });
    run = runReducer(run, { type: "count-round", change: -1 });
    expect(run).toMatchObject({ rounds: 0 });
  });

  describe("For Time with rests", () => {
    const threeRounds: TimerConfig = {
      leadInSeconds: 10,
      mode: "for-time-rests",
      rounds: 3,
      restSeconds: 60,
      capSeconds: null,
    };
    const start = (config = threeRounds) => runReducer(setup, { type: "start", config, now: 0 });

    it("ends each round and finishes after the last one", () => {
      let run = runReducer(start(), { type: "end-round", now: 100_000 });
      expect(run).toMatchObject({ status: "running", roundEnds: [100_000] });

      run = runReducer(run, { type: "end-round", now: 200_000 });
      run = runReducer(run, { type: "end-round", now: 300_000 });
      expect(run).toMatchObject({
        status: "finished",
        elapsed: 300_000,
        roundEnds: [100_000, 200_000, 300_000],
      });
    });

    it("ends no round in the lead-in and in the rest", () => {
      const running = start();
      expect(runReducer(running, { type: "end-round", now: 5000 })).toBe(running);

      const resting = runReducer(running, { type: "end-round", now: 100_000 });
      expect(runReducer(resting, { type: "end-round", now: 100_200 })).toBe(resting);
    });

    it("takes the end of a round back, but only in its rest", () => {
      const running = start();
      expect(runReducer(running, { type: "reopen-round", now: 50_000 })).toBe(running);

      const resting = runReducer(running, { type: "end-round", now: 100_000 });
      expect(runReducer(resting, { type: "reopen-round", now: 110_000 })).toEqual(running);
      expect(runReducer(resting, { type: "reopen-round", now: 170_000 })).toBe(resting);
    });

    it("does not count a pause in the rest", () => {
      let run = runReducer(start(), { type: "end-round", now: 100_000 });
      run = runReducer(run, { type: "pause", now: 110_000 });
      run = runReducer(run, { type: "resume", now: 500_000 });

      // 50 s of the rest are left.
      expect(runReducer(run, { type: "end-round", now: 549_000 })).toBe(run);
      expect(runReducer(run, { type: "end-round", now: 551_000 })).toMatchObject({
        roundEnds: [100_000, 161_000],
      });
    });

    it("finishes at the time cap when the round ends after it", () => {
      const run = start({ ...threeRounds, capSeconds: 60 });

      expect(runReducer(run, { type: "end-round", now: LEAD_IN_MS + 60_050 })).toMatchObject({
        status: "finished",
        elapsed: LEAD_IN_MS + 60_000,
        roundEnds: [],
      });
    });

    it("does nothing for the other timers", () => {
      const running = runReducer(setup, { type: "start", config: amrap, now: 0 });

      expect(runReducer(running, { type: "end-round", now: 20_000 })).toBe(running);
      expect(runReducer(running, { type: "reopen-round", now: 20_000 })).toBe(running);
      expect(runReducer(setup, { type: "end-round", now: 0 })).toBe(setup);
      expect(runReducer(setup, { type: "reopen-round", now: 0 })).toBe(setup);
    });
  });

  it("goes back to the setup", () => {
    const run = runReducer(setup, { type: "start", config: amrap, now: 0 });

    expect(runReducer(run, { type: "reset" })).toEqual(setup);
    expect(elapsedAt(setup, 1000)).toBe(0);
  });

  it("ignores actions that do not fit the status", () => {
    const running = runReducer(setup, { type: "start", config: amrap, now: 0 });
    const finished = runReducer(running, { type: "finish", now: 1000 });

    expect(runReducer(running, { type: "resume", now: 1 })).toBe(running);
    expect(runReducer(finished, { type: "pause", now: 1 })).toBe(finished);
    expect(runReducer(finished, { type: "finish", now: 1 })).toBe(finished);
    expect(runReducer(finished, { type: "count-round", change: 1 })).toBe(finished);
  });
});
