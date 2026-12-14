import {
  MOUSETRAPS_POLLEN,
  tableOf,
  type CricketGroup,
  type MousetrapGroup,
  type PawStart,
  type TrapFinale,
  type TrapStretch,
} from "../content/mousetraps.ts";
import type { Trap } from "./cellar-hazards-state.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Cricket, type GameState } from "./state.ts";
import { step } from "./step.ts";

// Small floors with mousetraps for the tests of `mousetraps.ts` and its parts.

const NO_FINALE: TrapFinale = { falls: [], crickets: [], paws: [] };

/** A stretch whose floor stands still: only its traps fall. */
export function stillStretch(
  falls: readonly string[],
  more: Partial<TrapStretch> = {},
): TrapStretch {
  return {
    speed: 0,
    falls: tableOf(...falls),
    rows: tableOf(".."),
    crickets: [],
    paws: [],
    ...more,
  };
}

/** A game of the mousetraps with these stretches and this finale. */
export function trapGame(
  stretches: readonly TrapStretch[],
  finale: Partial<TrapFinale> = {},
): GameState {
  const mousetraps: MousetrapGroup = { stretches, finale: { ...NO_FINALE, ...finale } };
  const state = createState(1, { mousetraps });
  state.round.budget = MOUSETRAPS_POLLEN;
  return state;
}

/** Runs the game for so many seconds, and returns its events. */
export function runTraps(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  const end = state.tick + Math.round(seconds * TICKS_PER_SECOND);
  while (state.tick < end) events.push(...step(state, NO_INPUT));
  return events;
}

/** A floor that stands still, with these traps on it. Seven is out of their way. */
export function laidTraps(falls: readonly string[], more: Partial<TrapStretch> = {}): GameState {
  const state = trapGame([stillStretch(falls, more)]);
  Object.assign(state.player, { x: -700, y: -380 });
  runTraps(state, 1.4);
  return state;
}

/** The trap with this number in the list of the floor. */
export function trapAt(state: GameState, index = 0): Trap {
  const trap = state.attacks.cricket.traps[index];
  if (trap === undefined) throw new Error("No trap.");
  return trap;
}

/** A stone of Seven just under this place. */
export function shootTrap(state: GameState, { x, y }: { x: number; y: number }): void {
  state.seeds.push({
    ...{ x, y: y - 60, prevX: x, prevY: y - 60, speedX: 0, speedY: 900, radius: 7, damage: 30 },
    ...{ kind: "stone", pierce: 0, hit: [], finale: false },
  });
}

export const countOf = (events: readonly SimEvent[], type: SimEvent["type"]): number =>
  events.filter((event) => event.type === type).length;

export const cricketsOf = (state: GameState): Cricket[] =>
  state.enemies.filter((enemy): enemy is Cricket => enemy.kind === "cricket");

/** One cricket from the left, high in the field. */
export const cricketGroup = (more: Partial<CricketGroup> = {}): CricketGroup => ({
  ...{ at: 0.1, from: "left", place: 300, count: 1, march: 0 },
  ...more,
});

/** One stroke of the paw. */
export const pawStart = (more: Partial<PawStart> = {}): PawStart => ({
  ...{ at: 0.1, aim: "seven", follow: 1.2, lock: 0.5, turn: 0 },
  ...more,
});
