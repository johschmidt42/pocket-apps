import { useEffect, useRef, useState } from "react";
import type { Cue, Show } from "./cleared-show.ts";
import { useUiSound } from "./ui-sound.ts";

/** True if the user asks his system for less motion. jsdom has no `matchMedia`. */
function wantsLessMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** The longest step of the clock. A late picture (the scene stops behind the screen) must not swallow the title. */
const LONGEST_STEP = 0.05;

/**
 * The clock of the show after a won level: the seconds since its start, up to its end. It plays the sounds of the show
 * at their moments. With less motion, the show is at its end at once, and only the sound of the lid plays.
 */
export function useShowClock(show: Show): number {
  const [time, setTime] = useState(() => (wantsLessMotion() ? show.end : 0));
  const play = useUiSound();
  // The show does not change while the screen is open. Each sound plays once, also when React runs the effect twice
  // (StrictMode in development).
  const running = useRef(show);
  const waiting = useRef<Cue[]>(
    time > 0 ? show.cues.filter(({ at }) => at === show.lid) : show.cues,
  );
  const now = useRef(time);
  useEffect(() => {
    let frame = 0;
    let before: number | null = null;
    const tick = (stamp: number) => {
      const step = Math.min((stamp - (before ?? stamp)) / 1000, LONGEST_STEP);
      now.current = Math.min(now.current + step, running.current.end);
      before = stamp;
      for (const { sound } of waiting.current.filter(({ at }) => at <= now.current)) play(sound);
      waiting.current = waiting.current.filter(({ at }) => at > now.current);
      setTime(now.current);
      if (now.current < running.current.end) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [play]);
  return time;
}
