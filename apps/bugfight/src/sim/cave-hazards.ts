import type { SimEvent } from "./events.ts";
import type { Point } from "./enemy-helpers.ts";
import {
  echoLakeHits,
  echoLakeHurts,
  echoLakeOf,
  echoLakePlay,
  touchesEchoThing,
} from "./echo-lake.ts";
import {
  curtainHits,
  curtainHurts,
  curtainPlay,
  curtainsOf,
  touchesCurtain,
} from "./glow-curtain.ts";
import { organHits, organHurts, organPlay, touchesOrgan } from "./organ.ts";
import type { GameState } from "./state.ts";

// The three hazard levels of the cave (chapter 8) with no kind of enemy of their own: the dripstone organ, the glowing
// curtain and the echo. Their guests are known enemies (`guests.ts`). In all other levels, these functions do nothing.

/** The stones of Seven on the things of the levels. `step()` calls it before the stones hit the enemies. */
export function caveHits(state: GameState, events: SimEvent[]): void {
  organHits(state, events);
  curtainHits(state, events);
  echoLakeHits(state, events);
}

/** The levels for one tick, after all hits and before the end of the wave. */
export function cavePlay(state: GameState, events: SimEvent[]): void {
  organPlay(state, events);
  curtainPlay(state, events);
  echoLakePlay(state, events);
}

/** True if a thing of these levels hurts Seven in this tick. */
export function caveHurts(state: GameState): boolean {
  return organHurts(state) || curtainHurts(state) || echoLakeHurts(state);
}

/** True if a special shot touches a thing of these levels: it bursts there. */
export function touchesCaveThing(state: GameState, shot: Point, size: number): boolean {
  return (
    touchesOrgan(state, shot, size) ||
    touchesCurtain(state, shot, size) ||
    touchesEchoThing(state, shot, size)
  );
}

/** The ground of a level whose things come with it: how far it went, and its speed. Null in the others. */
export function caveGroundOf(state: GameState): { travelled: number; speed: number } | null {
  return curtainsOf(state) ?? echoLakeOf(state);
}
