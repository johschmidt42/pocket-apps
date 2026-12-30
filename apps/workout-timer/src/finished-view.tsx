import { Button } from "@pocket-apps/ui/components/button";
import { Card, CardContent } from "@pocket-apps/ui/components/card";
import { Flag, RotateCcw, Settings2, Timer, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { SplitTable } from "./split-table.tsx";
import {
  buildTimeline,
  completedRounds,
  countsRounds,
  describeTimer,
  formatClock,
  positionAt,
  roundSplits,
  type TimerConfig,
  workoutMs,
} from "./timer.ts";

/**
 * How long the buttons wait after the end. They can be where "Fertig" was: the second tap of a
 * double tap must not start a new timer, because then the result is lost.
 */
const TAP_GUARD_MS = 600;

/** The result after the end: the time and the rounds. */
export function FinishedView({
  config,
  elapsed,
  rounds,
  roundEnds,
  onAgain,
  onNewTimer,
}: {
  config: TimerConfig;
  /** The time since the start, without pauses, in milliseconds. */
  elapsed: number;
  /** The rounds that the user counted (For Time, AMRAP). */
  rounds: number;
  /** The elapsed time at the end of each round (For Time with rests). */
  roundEnds: readonly number[];
  onAgain: () => void;
  onNewTimer: () => void;
}) {
  const [ready, setReady] = useState(false);
  const timeline = buildTimeline(config, roundEnds);
  const position = positionAt(timeline, elapsed);
  const seconds = Math.floor(workoutMs(timeline, elapsed) / 1000);
  const { title, Icon, badge } = outcome(config, position.done, roundEnds.length);
  const splits = roundSplits(timeline, roundEnds);
  const completed = completedRounds(config, roundEnds, elapsed);

  // Sync with a browser timer.
  useEffect(() => {
    const timer = setTimeout(() => {
      setReady(true);
    }, TAP_GUARD_MS);
    return () => {
      clearTimeout(timer);
    };
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent className="flex flex-col items-center gap-2 text-center">
          <div className={badge}>
            <Icon aria-hidden="true" className="size-8" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight">{title}</h2>
          <p className="text-sm text-muted-foreground">{describeTimer(config)}</p>
          <dl className="mt-2 grid w-full grid-cols-2 gap-2">
            <div className="flex flex-col gap-1 rounded-2xl bg-muted p-4">
              <dt className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
                Zeit
              </dt>
              <dd className="text-3xl font-bold tracking-tight tabular-nums">
                {formatClock(seconds)}
              </dd>
            </div>
            <div className="flex flex-col gap-1 rounded-2xl bg-muted p-4">
              <dt className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
                Runden
              </dt>
              <dd className="text-3xl font-bold tracking-tight tabular-nums">
                {countsRounds(config)
                  ? rounds
                  : `${String(completed)} von ${String(timeline.rounds ?? 0)}`}
              </dd>
            </div>
          </dl>
          {splits.length > 0 && <SplitTable splits={splits} />}
        </CardContent>
      </Card>
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" className="h-12" disabled={!ready} onClick={onAgain}>
          <RotateCcw aria-hidden="true" />
          Nochmal
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-12"
          disabled={!ready}
          onClick={onNewTimer}
        >
          <Settings2 aria-hidden="true" />
          Neuer Timer
        </Button>
      </div>
    </div>
  );
}

/**
 * For Time ends with "Fertig" (done) or at the time cap. The other modes end at the end of the
 * timeline (done) or with "Beenden" before it. For Time with rests can end in all three ways: it
 * is done after its last round.
 */
function outcome(config: TimerConfig, reachedEnd: boolean, endedRounds: number) {
  const done = {
    title: "Geschafft!",
    Icon: Trophy,
    badge: "mb-2 flex size-16 items-center justify-center rounded-full bg-chart-3/15",
  };
  const timeCap = {
    title: "Time Cap",
    Icon: Timer,
    badge: "mb-2 flex size-16 items-center justify-center rounded-full bg-chart-2/15",
  };
  const stopped = {
    title: "Beendet",
    Icon: Flag,
    badge: "mb-2 flex size-16 items-center justify-center rounded-full bg-muted",
  };
  switch (config.mode) {
    case "for-time":
      return reachedEnd ? timeCap : done;
    case "for-time-rests":
      if (endedRounds === config.rounds) return done;
      return reachedEnd ? timeCap : stopped;
    case "amrap":
    case "emom":
    case "tabata":
      return reachedEnd ? done : stopped;
  }
}
