import type { Point } from "./enemy-helpers.ts";
import type { EnemyBase, Side } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): two guests of the sunflower field (chapter 7). See `content/hoppers.ts`.

/** A locust of a flock. See `LOCUST` in `content/hoppers.ts` and `sim/locusts.ts`. */
export type Locust = EnemyBase & {
  kind: "locust";
  /**
   * - "waiting": out of the field, before its place in the river comes in, or after it left.
   * - "flying": in the river.
   * - "landing": it glides to its place on the floor.
   * - "chewing": it sits there, chews, and spits.
   * - "leaving": it takes off to the nearest side. Out of the field, it waits for the next pass.
   */
  state: "waiting" | "flying" | "landing" | "chewing" | "leaving";
  /** The number of its flock, from 0. */
  flock: number;
  /** Its way behind the head of the flock, and its place across the river, from -1 (at the right bank) to 1. */
  behind: number;
  lane: number;
  /** A number from 0 to 1 that never changes: its own dance. */
  phase: number;
  /** The start and the goal of its glide to the floor, and the number of its spits there. */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  spits: number;
  aimX: number;
  aimY: number;
};

/** A stone in the river: the locusts fly around it. `ticks` since it came. */
export type RiverStone = Point & { radius: number; ticks: number };

/** A flock of locusts: one river that flows along its course. */
export type LocustFlock = {
  number: number;
  /**
   * - "resting": out of the field, before the next pass. - "warning": its shade runs along the course.
   * - "flowing": the locusts fly along the course.
   */
  phase: "resting" | "warning" | "flowing";
  ticks: number;
  /** The ticks of its rest now. */
  restTicks: number;
  /** The points of its course, each one `COURSE_STEP` farther. */
  course: Point[];
  /** The name of its course now (`LOCUST_COURSES` in `locust-river.ts`): the next one is another one. */
  last: "valley" | "serpent" | "plunge" | "loop" | null;
  /** The way of its head from the start of the course. */
  way: number;
  /** The number of its passes, and the side from which it comes in. */
  passes: number;
  side: Side;
  /** Its locusts now (the sim counts them in each tick). */
  size: number;
};

/** All flocks of a wave, the stones in their rivers, and the ticks to the next landing. */
export type LocustAttack = {
  flocks: LocustFlock[];
  stones: RiverStone[];
  landTicks: number;
};

/** A click beetle. See `CLICK_BEETLE` in `content/hoppers.ts` and `sim/clickbeetles.ts`. */
export type ClickBeetle = EnemyBase & {
  kind: "clickbeetle";
  /**
   * - "waiting": over the top edge. - "entering": down to its place. - "hovering": at its place, its shield to Seven.
   * - "aiming": it pulls up, the warning of its dive. - "diving": in a straight line, its shield in front.
   * - "tumbling": through the air to the place where it lands on its back.
   * - "lying": on its back, it kicks. - "bending": it bends, the warning of its click.
   * - "flipping": high through the air after its click.
   */
  state:
    | "waiting"
    | "entering"
    | "hovering"
    | "aiming"
    | "diving"
    | "tumbling"
    | "lying"
    | "bending"
    | "flipping";
  /** Its place at the top, around which it sways. */
  homeX: number;
  homeY: number;
  /** A number from 0 to 1 that never changes: its own sway. */
  phase: number;
  /** The start and the goal of its dive or its toss, and the ticks of it. */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  wayTicks: number;
  /** The force of the hits on its shield: at `CLICK_BEETLE.shield.topple`, it falls on its back. */
  force: number;
  /** The ticks of its flinch that are left after a hit on its soft side. */
  hurtTicks: number;
  /** The ticks that it lies on its back this time. */
  lieTicks: number;
  /** The direction of the middle of the gap in its ring of shots, in radians. */
  gap: number;
  /** True if it dives again right after this flip. */
  again: boolean;
  aimX: number;
  aimY: number;
};
