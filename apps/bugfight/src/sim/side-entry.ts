import { smooth } from "./curves.ts";
import { SIDE_ENTRY, TICKS_PER_SECOND } from "./field.ts";
import type { GameState } from "./state.ts";

/**
 * The way of Seven into a level from the side: at the start, he waits behind the left edge of the screen. The lowest
 * height that he can have rises for a moment and brings him in. The player can steer in this time: nothing takes the
 * control from him.
 */

/** The lowest height of Seven now while he comes in, or null: then the edge of the field counts. */
export function sideEntryFloor({ field, tick }: Pick<GameState, "field" | "tick">): number | null {
  const part = tick / (SIDE_ENTRY.seconds * TICKS_PER_SECOND);
  if (field.view !== "side" || part >= 1) return null;
  const { out, into } = SIDE_ENTRY;
  return field.bottom - out + (out + into) * smooth(part);
}

/** The sign that the level goes to the right shows for this time. */
const SIGN_SECONDS = 3.4;

/** True at the start of a level from the side: a sign says that it goes to the right. */
export const showsSideSign = ({ field, tick, over }: Pick<GameState, "field" | "tick" | "over">) =>
  field.view === "side" && over === null && tick < SIGN_SECONDS * TICKS_PER_SECOND;
