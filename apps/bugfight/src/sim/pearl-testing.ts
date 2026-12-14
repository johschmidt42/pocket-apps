import { PEARL, PEARL_POLLEN, type PearlPicture } from "../content/pearl.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import type { SimEvent } from "./events.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { pearlsOf } from "./pearl.ts";
import { createState, type GameState, type Pearl } from "./state.ts";
import { step } from "./step.ts";

// Helpers for the tests of the water pearl: small pictures with only the plants that a test needs.

const EMPTY: PearlPicture = {
  ...{ name: "carpet", seconds: 30, rows: [], pads: [], rings: [], midges: [], gifts: [] },
  ...{ pollen: { plants: 0, clear: 0 }, fastest: 560 },
};

/** A game with these pictures. Each picture needs only the parts that differ from an empty one. */
export function pearlGame(...pictures: Partial<PearlPicture>[]): GameState {
  const state = createState(1, {
    pearl: { pictures: pictures.map((picture) => ({ ...EMPTY, ...picture })) },
  });
  state.round.budget = PEARL_POLLEN;
  Object.assign(state.player, { primary: "seeds", weapon: "seeds" });
  return state;
}

/** Plays for some seconds, or until `stop` is true. Returns the events. */
export function playOn(
  state: GameState,
  seconds: number,
  stop: () => boolean = () => false,
  input: (state: GameState) => Input = () => NO_INPUT,
): SimEvent[] {
  const events: SimEvent[] = [];
  const end = state.tick + seconds * TICKS_PER_SECOND;
  while (state.tick < end && !stop()) events.push(...step(state, input(state)));
  return events;
}

/** Plays until the plants are at their places. */
export function playToPicture(state: GameState): SimEvent[] {
  return playOn(state, PEARL.come.seconds + 1, () => state.attacks.pearl.phase === "playing");
}

/** For `stop` of `playOn()`: a new pearl waits on its leaf for ever. Thus nothing disturbs the plants. */
export function onLeaf(state: GameState): () => boolean {
  return () => {
    for (const pearl of pearlsOf(state)) pearl.stateTicks = 0;
    return false;
  };
}

/** The only pearl: it flies in the field now, at this place and with this speed. */
export function throwPearl(state: GameState, place: Partial<Pearl>): Pearl {
  playOn(state, 4, () => pearlsOf(state).length > 0);
  const [pearl] = pearlsOf(state);
  if (pearl === undefined) throw new Error("No pearl.");
  Object.assign(pearl, { state: "bouncing", idle: 0 }, place);
  pearl.prevX = pearl.x;
  pearl.prevY = pearl.y;
  return pearl;
}
