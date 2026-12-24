// The state of the chestnut husks of the autumn garden (`husks.ts`), and of the chestnuts that shot out of them. They are
// things, no enemies.

/**
 * - "closed": it hangs on its twig. Stones crack it.
 * - "opening": the last crack. At the end of its swell, the chestnuts fly.
 * - "open": empty. It stays open.
 */
export type HuskPhase = "closed" | "opening" | "open";

export type Husk = {
  id: number;
  /** Its middle. It comes with the ground. */
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The edge from which its twig comes: -1 left, 1 right. */
  side: -1 | 1;
  /** The slant of its twig (radians, up is positive). */
  slant: number;
  phase: HuskPhase;
  /** The ticks in this phase. */
  ticks: number;
  /** The number of the chestnuts in it. */
  nuts: number;
  /** The stones that hit it, and the cracks so far. */
  stones: number;
  cracks: number;
  /** The direction from which the last stone pushed it (a unit vector), and the ticks since then. */
  pushX: number;
  pushY: number;
  pushTicks: number;
};

/** A chestnut that bounces through the field. */
export type Chestnut = {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  speedX: number;
  speedY: number;
  /** True for the first one of a level: a little chestnut man. */
  man: boolean;
  /** Where its pale spot is, on a ball with the radius 1: it turns as the chestnut rolls. +z is to the camera. */
  spotX: number;
  spotY: number;
  spotZ: number;
  /** The bounces that are left. With 0, it is tired. */
  bounces: number;
  /** The enemies that it hit, all together. */
  hits: number;
  ticks: number;
  /** The ticks since its last knock, and the direction of this knock (a unit vector): it squashes there. */
  knockTicks: number;
  knockX: number;
  knockY: number;
  /** The enemies that it cannot hit now, each for some ticks. */
  struck: { id: number; ticks: number }[];
};
