import { MOUSETRAPS, type TrapStretch } from "../content/mousetraps.ts";
import type { TrapFloor } from "./cellar-hazards-state.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { dropPollen, sendPollen } from "./loot.ts";
import { openGrains } from "./pollen-budget.ts";
import type { GameState } from "./state.ts";

// The chain of the mousetraps: it runs as long as something snaps. Each link sounds higher, and it gives pollen. The pollen
// of the level comes evenly: the part of the level that is over opens the same part of it.

/** The floor of the level, or null in other levels. */
export function trapFloorOf(state: GameState): TrapFloor | null {
  return state.wave.mousetraps === undefined ? null : state.attacks.cricket;
}

/** The way of the floor in a stretch. */
export const wayOfStretch = ({ rows }: TrapStretch) => rows.rows * MOUSETRAPS.grid.high;

/** The part of the level that is over, from 0 to 1: by the way of the floor, and then by the strokes of the finale. */
export function trapPart(state: GameState): number {
  const floor = trapFloorOf(state);
  const { mousetraps } = state.wave;
  if (floor === null || mousetraps === undefined) return 0;
  if (floor.phase === "end") return 1;
  const run = 0.82;
  if (floor.phase === "finale")
    return run + ((1 - run) * floor.strokes) / (mousetraps.finale.paws.length + 1);
  const all = mousetraps.stretches.reduce((sum, stretch) => sum + wayOfStretch(stretch), 0);
  return run * clamp(floor.travelled / all, 0, 1);
}

/**
 * Something snapped or was knocked out at this place: the chain gets longer. Only what Seven does starts a new one
 * (`starts`): a cricket that sets a trap off alone starts none.
 */
export function linkChain(
  state: GameState,
  { x, y }: Point,
  starts: boolean,
  events: SimEvent[],
): void {
  const floor = state.attacks.cricket;
  if (floor.chain === null && !starts) return;
  const { seconds, great } = MOUSETRAPS.chain;
  if (floor.chain === null) {
    floor.chains += 1;
    floor.chain = { id: floor.chains, length: 0, left: 0 };
  }
  const { chain } = floor;
  chain.length += 1;
  chain.left = ticksOf(seconds);
  floor.longest = Math.max(floor.longest, chain.length);
  const number = chain.length;
  if (number > 1) events.push({ type: "trap-chain", x, y, chain: chain.id, number });
  if (number % great === 0) {
    // The words come once for each chain: more of them would cover the traps at the top.
    if (number === great) floor.wordTicks = ticksOf(MOUSETRAPS.wordSeconds);
    sendPollen(state, x, y, sparing(state, MOUSETRAPS.pollen.great));
    events.push({ type: "trap-great", x, y, count: number });
  } else if (number % MOUSETRAPS.pollen.every === 0) {
    dropPollen(state, x, y, sparing(state, 1));
  }
}

/** One tick less for the chain and for the words. */
export function tickChain(state: GameState): void {
  const floor = state.attacks.cricket;
  floor.wordTicks = Math.max(floor.wordTicks - 1, 0);
  if (floor.chain === null) return;
  floor.chain.left -= 1;
  if (floor.chain.left <= 0) floor.chain = null;
}

/** So many of the grains that are open now. The ones of the giant trap stay in the budget of the level until the end. */
function sparing(state: GameState, wanted: number): number {
  const { lured, early } = MOUSETRAPS.pollen;
  const { budget } = state.round;
  const part = Math.min(trapPart(state) + early, 1);
  const kept = part === 1 ? 0 : ((budget ?? 0) - lured) * (1 - part);
  const giant = state.attacks.cricket.phase === "end" ? 0 : lured;
  return Math.max(Math.min(wanted, Math.floor(openGrains(state) - giant - kept)), 0);
}
