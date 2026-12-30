import { AppHeader } from "@pocket-apps/core/app-shell";
import { useEffect, useReducer, useRef, useState } from "react";
import { armBackGuard, disarmBackGuard, useBackGuard } from "./back-guard.ts";
import { FinishedView } from "./finished-view.tsx";
import { LeaveDialog } from "./leave-dialog.tsx";
import { elapsedAt, runReducer } from "./run.ts";
import { RunningView } from "./running-view.tsx";
import { DEFAULT_SETTINGS, type Settings } from "./settings.ts";
import { SetupForm } from "./setup-form.tsx";
import { createSound, type Sound } from "./sound.ts";
import { buildTimeline, lastCue, type TimerConfig } from "./timer.ts";
import { useLeaveWarning } from "./use-leave-warning.ts";
import { useWakeLock } from "./use-wake-lock.ts";

/** A clock in milliseconds. Only the differences count. */
export type Clock = () => number;

/** The clock of the browser. It does not jump when the user changes the time of the computer. */
const systemClock: Clock = () => performance.now();

/** How often the clock on the screen updates. Faster than a second, so no second is skipped. */
const TICK_MS = 100;

/** Tests can give another clock and another sound. */
export function App({ clock = systemClock, sound }: { clock?: Clock; sound?: Sound }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [run, dispatch] = useReducer(runReducer, { status: "setup" });
  const [now, setNow] = useState(clock);
  const [muted, setMuted] = useState(false);
  const [tones] = useState(() => sound ?? createSound());
  // The elapsed time at the last tick. A tone plays when its time is between two ticks.
  const lastElapsed = useRef(0);
  // True after the back gesture during a timer: the app asks before the timer ends.
  const [asking, setAsking] = useState(false);
  const active = run.status === "running" || run.status === "paused";

  useWakeLock(active);
  useLeaveWarning(active);
  useBackGuard(active, () => {
    setAsking(true);
  });

  /** Ends the timer and removes the extra entry of the browser history. */
  const finish = (time: number) => {
    setAsking(false);
    dispatch({ type: "finish", now: time });
    disarmBackGuard();
  };

  // Sync with the clock: a timer that ticks while the workout runs.
  useEffect(() => {
    if (run.status !== "running") return;
    const timeline = buildTimeline(run.config, run.roundEnds);
    const timer = setInterval(() => {
      const time = clock();
      const elapsed = elapsedAt(run, time);
      const cue = lastCue(timeline, lastElapsed.current, elapsed);
      lastElapsed.current = elapsed;
      if (cue !== null && !muted) tones.play(cue);
      if (timeline.endMs !== null && elapsed >= timeline.endMs) finish(time);
      setNow(time);
    }, TICK_MS);
    return () => {
      clearInterval(timer);
    };
  }, [run, clock, muted, tones]);

  const start = (config: TimerConfig) => {
    tones.unlock();
    const time = clock();
    // From -1: without a lead-in, the work tone at 0 plays at the first tick.
    lastElapsed.current = -1;
    setNow(time);
    dispatch({ type: "start", config, now: time });
    armBackGuard();
  };

  /** For Time with rests: the rest starts. After the last round, the timer ends. */
  const endRound = () => {
    const time = clock();
    // The rest tone is at this time: the next tick must find it.
    lastElapsed.current = elapsedAt(run, time) - 1;
    setNow(time);
    const action = { type: "end-round", now: time } as const;
    dispatch(action);
    if (runReducer(run, action).status === "finished") {
      setAsking(false);
      disarmBackGuard();
    }
  };

  const content = () => {
    switch (run.status) {
      case "setup":
        return <SetupForm settings={settings} onChange={setSettings} onStart={start} />;
      case "running":
      case "paused":
        return (
          <RunningView
            config={run.config}
            elapsed={elapsedAt(run, now)}
            paused={run.status === "paused"}
            rounds={run.rounds}
            roundEnds={run.roundEnds}
            muted={muted}
            onPause={() => {
              dispatch({ type: "pause", now: clock() });
            }}
            onResume={() => {
              const time = clock();
              setNow(time);
              dispatch({ type: "resume", now: time });
            }}
            onFinish={() => {
              finish(clock());
            }}
            onCountRound={(change) => {
              dispatch({ type: "count-round", change });
            }}
            onEndRound={endRound}
            onReopenRound={() => {
              const time = clock();
              setNow(time);
              dispatch({ type: "reopen-round", now: time });
            }}
            onToggleMute={() => {
              setMuted(!muted);
            }}
          />
        );
      case "finished":
        return (
          <FinishedView
            config={run.config}
            elapsed={run.elapsed}
            rounds={run.rounds}
            roundEnds={run.roundEnds}
            onAgain={() => {
              start(run.config);
            }}
            onNewTimer={() => {
              dispatch({ type: "reset" });
            }}
          />
        );
    }
  };

  return (
    <>
      <AppHeader app={__POCKET_APP__} />
      <main className="mx-auto flex max-w-md flex-col gap-4 p-4">{content()}</main>
      <LeaveDialog
        open={asking}
        onKeep={() => {
          setAsking(false);
          armBackGuard();
        }}
        onFinish={() => {
          finish(clock());
        }}
      />
    </>
  );
}
