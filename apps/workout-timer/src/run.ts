// The state of one run of the timer. Times come from the clock of the app (milliseconds).

import { buildTimeline, positionAt, type TimerConfig } from "./timer.ts";

export type Run =
  | { status: "setup" }
  | {
      status: "running";
      config: TimerConfig;
      /** The clock time of the start, or of the last "Weiter". */
      startedAt: number;
      /** The time that ran before `startedAt`. */
      elapsedBefore: number;
      /** The rounds that the user counted (For Time, AMRAP). */
      rounds: number;
      /** The elapsed time at the end of each round (For Time with rests). */
      roundEnds: readonly number[];
    }
  | {
      status: "paused" | "finished";
      config: TimerConfig;
      elapsed: number;
      rounds: number;
      roundEnds: readonly number[];
    };

export type RunAction =
  | { type: "start"; config: TimerConfig; now: number }
  | { type: "pause"; now: number }
  | { type: "resume"; now: number }
  | { type: "finish"; now: number }
  | { type: "count-round"; change: 1 | -1 }
  /** For Time with rests: ends the round. The rest starts, or the timer finishes. */
  | { type: "end-round"; now: number }
  /** For Time with rests: takes the end of the round back. Its rest becomes time of the round. */
  | { type: "reopen-round"; now: number }
  | { type: "reset" };

/** The time since the start, without the pauses. */
export function elapsedAt(run: Run, now: number): number {
  switch (run.status) {
    case "setup":
      return 0;
    case "running":
      return run.elapsedBefore + Math.max(0, now - run.startedAt);
    case "paused":
    case "finished":
      return run.elapsed;
  }
}

export function runReducer(run: Run, action: RunAction): Run {
  switch (action.type) {
    case "start":
      return {
        status: "running",
        config: action.config,
        startedAt: action.now,
        elapsedBefore: 0,
        rounds: 0,
        roundEnds: [],
      };
    case "pause":
      if (run.status !== "running") return run;
      return {
        status: "paused",
        config: run.config,
        elapsed: elapsedAt(run, action.now),
        rounds: run.rounds,
        roundEnds: run.roundEnds,
      };
    case "resume":
      if (run.status !== "paused") return run;
      return {
        status: "running",
        config: run.config,
        startedAt: action.now,
        elapsedBefore: run.elapsed,
        rounds: run.rounds,
        roundEnds: run.roundEnds,
      };
    case "finish": {
      if (run.status !== "running" && run.status !== "paused") return run;
      const { endMs } = buildTimeline(run.config, run.roundEnds);
      const elapsed = elapsedAt(run, action.now);
      return {
        status: "finished",
        config: run.config,
        elapsed: endMs === null ? elapsed : Math.min(elapsed, endMs),
        rounds: run.rounds,
        roundEnds: run.roundEnds,
      };
    }
    case "count-round":
      if (run.status !== "running" && run.status !== "paused") return run;
      return { ...run, rounds: Math.max(0, run.rounds + action.change) };
    case "end-round": {
      if (run.status !== "running" && run.status !== "paused") return run;
      if (run.config.mode !== "for-time-rests") return run;
      const elapsed = elapsedAt(run, action.now);
      const position = positionAt(buildTimeline(run.config, run.roundEnds), elapsed);
      // A tap can come after the time cap, but before the next tick.
      if (position.done) return runReducer(run, { type: "finish", now: action.now });
      // Not in the rest: a double tap ends only one round.
      if (position.segment.kind !== "work") return run;
      const next = { ...run, roundEnds: [...run.roundEnds, elapsed] };
      return next.roundEnds.length === run.config.rounds
        ? runReducer(next, { type: "finish", now: action.now })
        : next;
    }
    case "reopen-round": {
      if (run.status !== "running" && run.status !== "paused") return run;
      const timeline = buildTimeline(run.config, run.roundEnds);
      const { segment } = positionAt(timeline, elapsedAt(run, action.now));
      if (run.config.mode !== "for-time-rests" || segment.kind !== "rest") return run;
      return { ...run, roundEnds: run.roundEnds.slice(0, -1) };
    }
    case "reset":
      return { status: "setup" };
  }
}
