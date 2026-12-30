// What the running timer shows: the clock, the small time below it and the ring.

import { formatClock, type Position, type Timeline, type TimerConfig, workoutMs } from "./timer.ts";

/**
 * The lead-in and a rest show the time left. For Time counts up, the other modes count down.
 * With rests, For Time shows the time since the start, rests included: this is the result.
 */
export function clockText(
  config: TimerConfig,
  timeline: Timeline,
  position: Position,
  elapsed: number,
): string {
  const { segment, inSegmentMs, leftMs } = position;
  if (segment.kind === "lead-in") return String(Math.ceil((leftMs ?? 0) / 1000));
  if (config.mode === "for-time-rests" && segment.kind === "work") {
    return formatClock(Math.floor(workoutMs(timeline, elapsed) / 1000));
  }
  if (config.mode === "for-time" || leftMs === null) {
    return formatClock(Math.floor(inSegmentMs / 1000));
  }
  return formatClock(Math.ceil(leftMs / 1000));
}

/**
 * The other time, small below the clock: For Time with a time cap shows the time left, AMRAP
 * shows the time since the start. For Time with rests shows the time of the round. In the rest,
 * this is `lastRoundSeconds`, the time of the round before it. `null` for the lead-in and for the
 * other modes.
 */
export function secondClockText(
  config: TimerConfig,
  position: Position,
  lastRoundSeconds: number,
): string | null {
  const { segment, inSegmentMs, leftMs } = position;
  if (segment.kind === "lead-in") return null;
  const left = leftMs === null ? null : `noch ${formatClock(Math.ceil(leftMs / 1000))}`;
  if (config.mode === "for-time") return left;
  if (config.mode === "for-time-rests") {
    if (segment.kind === "rest") return `Rundenzeit ${formatClock(lastRoundSeconds)}`;
    const round = `Rundenzeit ${formatClock(Math.floor(inSegmentMs / 1000))}`;
    return left === null ? round : `${round} · ${left}`;
  }
  if (config.mode === "amrap") return `${formatClock(Math.floor(inSegmentMs / 1000))} vorbei`;
  return null;
}

/**
 * How full the ring is. For Time without a time cap has no end: the ring then goes round once
 * per minute, like the second hand of a clock. With a time cap, it shows how much of the time cap
 * is over, also when a rest was before the round. A rest shows how much of the rest is over.
 */
export function ringFraction(
  config: TimerConfig,
  timeline: Timeline,
  position: Position,
  elapsed: number,
): number {
  const { segment, inSegmentMs } = position;
  if (position.done) return 1;
  if (segment.durationMs === null) return (inSegmentMs % 60_000) / 60_000;
  if (config.mode === "for-time-rests" && segment.kind === "work" && timeline.endMs !== null) {
    return workoutMs(timeline, elapsed) / (timeline.endMs - timeline.leadInMs);
  }
  return inSegmentMs / segment.durationMs;
}
