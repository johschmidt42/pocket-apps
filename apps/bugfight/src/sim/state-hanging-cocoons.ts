import type { CocoonGuest } from "../content/hanging-cocoons.ts";

// The state of the cocoons that hang in the cave (`hanging-cocoons.ts`), and of what comes out of them. They are things, no
// enemies. The spiderlings are enemies: the kind `spiderling` with `loose`.

/**
 * - "closed": it hangs, and it moves in the way of its guest. Stones hurt it.
 * - "tearing": enough damage: the silk tears. At its end, the guest comes out.
 * - "open": an empty skin of silk.
 */
export type CocoonPhase = "closed" | "tearing" | "open";

export type HangingCocoon = {
  id: number;
  guest: CocoonGuest;
  /** Its middle. It comes with the ground of the cave. */
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The edge at which it hangs: -1 left, 1 right. */
  side: -1 | 1;
  phase: CocoonPhase;
  /** The ticks in this phase. */
  ticks: number;
  hitPoints: number;
  /** The ticks since the last hit, and the direction of it (a unit vector): it swings that way. */
  hitTicks: number;
  pushX: number;
  pushY: number;
};

/** A firefly that a stone freed. */
export type FreedFirefly = {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** "thanks": its small loop. "seeking": into the crowd. "waiting": around Seven. "leaving": up and home. */
  phase: "thanks" | "seeking" | "waiting" | "leaving";
  /** The ticks in this phase. */
  ticks: number;
  /** The direction of its flight in radians. */
  turn: number;
  /** The way of its loop: to the left or to the right. */
  side: -1 | 1;
};

/** A larva of a ladybug that crawls home. */
export type FreedLarva = {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  side: -1 | 1;
  ticks: number;
};
