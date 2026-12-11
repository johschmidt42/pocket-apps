import type { FloorEntrance } from "../content/minibosses.ts";
import { arrivalLeft } from "./arrival.ts";
import { smooth } from "./curves.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import type { FloorWay, GameState } from "./state.ts";

/**
 * The entrance of a mini boss that sits on the floor, as the seed cracker sits on its pile: it comes with the ground in
 * the arrival and does its own thing ("entering"). Then it sees Seven ("noticing"), lifts off and flies to its line
 * ("rising"). Then it cries out. The giant leafcutter and the bullet ant use it. Also the smooth way from a start to an
 * end, which they use for their moves.
 */

/** A boss on its way: its place, the time of its state, and its way. */
type Walker = FloorWay & { x: number; y: number; stateTicks: number };

/** A boss on a way from a start to an end: also the seed cracker, which has its own entrance. */
type OnWay = Pick<Walker, "fromX" | "fromY" | "toX" | "toY" | "x" | "y" | "stateTicks">;

/** The steps of the entrance, and "roar" at its end. */
export type EntranceStep = "entering" | "noticing" | "rising" | "roar";

/**
 * It moves on its way from its start (`fromX`, `fromY`) to its end (`toX`, `toY`): the part of the time `seconds` that
 * is over, slow at the start and at the end. Returns the part, from 0 to 1.
 */
export function moveOnWay(boss: OnWay, seconds: number): number {
  const part = Math.min(boss.stateTicks / ticksOf(seconds), 1);
  const way = smooth(part);
  boss.x = boss.fromX + (boss.toX - boss.fromX) * way;
  boss.y = boss.fromY + (boss.toY - boss.fromY) * way;
  return part;
}

/** The times of the entrance in seconds: the first time, or short in a new try after a death (`again`). */
export function entranceTimes(
  state: GameState,
  entrance: FloorEntrance,
  arrivalSeconds: number,
): { arrival: number; unaware: number; notice: number; rise: number } {
  if (state.round.again) {
    const { again } = entrance;
    return {
      arrival: 0,
      unaware: again.unawareSeconds,
      notice: again.noticeSeconds,
      rise: again.riseSeconds,
    };
  }
  return {
    arrival: arrivalSeconds,
    unaware: entrance.unawareSeconds,
    notice: entrance.noticeSeconds,
    rise: entrance.riseSeconds,
  };
}

/**
 * One tick of the entrance in its step `step`: it sits on the floor at `floorY`, which comes with the ground in the
 * arrival, then it sees Seven, then it flies up to `top` in the middle. Returns the step for the next tick: the same
 * step, the next one, or "roar" at the end. The caller sets the state.
 */
export function floorEntrance(
  state: GameState,
  boss: Walker,
  step: Exclude<EntranceStep, "roar">,
  entrance: FloorEntrance,
  arrivalSeconds: number,
  top: number,
): EntranceStep {
  const times = entranceTimes(state, entrance, arrivalSeconds);
  const seconds = boss.stateTicks * TICK_SECONDS;
  switch (step) {
    case "entering":
      boss.x = 0;
      boss.y = entrance.floorY + (times.arrival > 0 ? arrivalLeft(seconds) : 0);
      return seconds >= times.arrival + times.unaware ? "noticing" : "entering";
    case "noticing":
      boss.y = entrance.floorY;
      if (seconds < times.notice) return "noticing";
      boss.fromX = boss.x;
      boss.fromY = entrance.floorY;
      boss.toX = boss.x;
      boss.toY = top;
      return "rising";
    case "rising":
      boss.up = moveOnWay(boss, times.rise);
      return boss.up >= 1 ? "roar" : "rising";
  }
}
