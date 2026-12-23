import type { SeedheadLook } from "../content/seedheads.ts";

// The state of the ripe heads of the sunflower field (`seedheads.ts`), and of the seeds that they throw. The heads are
// things, no enemies.

/**
 * - "ripe": it waits, full of seeds. A stone shakes it.
 * - "nodding": a stone hit it. At the end of its nod, the seeds fly.
 * - "empty": its cells are empty. In a sunflower, new seeds get ripe in them. A dandelion stays bare.
 */
export type SeedheadPhase = "ripe" | "nodding" | "empty";

export type Seedhead = {
  id: number;
  look: SeedheadLook;
  /** The middle of the head. It comes with the plants of the field. */
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The edge at which it stands: -1 left, 1 right. */
  side: -1 | 1;
  /** The slant of its stalk (radians, up is positive). */
  slant: number;
  phase: SeedheadPhase;
  /** The ticks in this phase. */
  ticks: number;
  /** The direction from which the last stone pushed it (a unit vector): it nods that way. */
  pushX: number;
  pushY: number;
};

/** A seed that a head threw. */
export type HeadSeed = {
  id: number;
  look: SeedheadLook;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  speedX: number;
  speedY: number;
  ticks: number;
  /** It flies through this many more enemies. */
  pierce: number;
  /** The enemies that it hit already. */
  hit: number[];
};
