import type { FlytrapSize } from "../content/flytraps.ts";
import type { Point } from "./enemy-helpers.ts";

// The state of the Venus flytraps of the greenhouse (`flytraps.ts`) and of the level "Feeding Time" (`feeding.ts`). The
// traps are things, no enemies.

/**
 * - "open": it waits, and its head bends toward the nearest enemy. A stone on its head makes it snap.
 * - "warning": Seven flew over its head, or it is a hungry trap of "Feeding Time": it trembles, and the mark of its bite
 *   shows. Then it bites.
 * - "snapping": its lobes close, and its head lunges to `aim`. At the end, it catches what is in its jaws.
 * - "shut": it digests. A stone bounces off.
 * - "opening": its lobes open slowly. A stone still bounces off.
 */
export type FlytrapPhase = "open" | "warning" | "snapping" | "shut" | "opening";

export type Flytrap = {
  id: number;
  /** The middle of its pot. In a flight, it moves with the floor. */
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The turn of its stalk from the pot into the field (0 is to the right), and the length of the stalk. */
  turn: number;
  long: number;
  size: FlytrapSize;
  /** The middle of its head now: at the end of its stalk, bent toward an enemy, or in a lunge. */
  headX: number;
  headY: number;
  prevHeadX: number;
  prevHeadY: number;
  phase: FlytrapPhase;
  /** The ticks in its phase. */
  ticks: number;
  /** The ticks of its phase "shut". */
  shutTicks: number;
  /** The place of its bite in the phases "warning" and "snapping". */
  aim: Point | null;
  /** The enemies that its last snap caught. */
  caught: number;
  /** True while it bites after a warning, not after a shot: only this bite can hurt Seven. */
  impatient: boolean;
  /** True in the tick in which it bit Seven. */
  bitten: boolean;
  /** "Feeding Time" only: the ticks since it last caught something, and the ticks of its patience. */
  hunger: number;
  patience: number;
};

/** The level "Feeding Time" (`feeding.ts`). */
export type Feeding = {
  /** The ticks since its start. */
  ticks: number;
  /** The number of the next swarm in the list of the level. */
  next: number;
  /** The enemies of the swarms that came, and the ones that the traps caught. */
  released: number;
  fed: number;
  /** The ticks since the count reached the goal, or null before. */
  doneTicks: number | null;
  /** The ticks since the first warning of a hungry trap, or null before. */
  warnedTicks: number | null;
};
