import type { EnemyBase, Side } from "./state-enemy-base.ts";
import type { Point } from "./enemy-helpers.ts";

// The state of the game (`sim/state.ts`): three guests of the cave (chapter 8). See `content/cave-jumpers.ts`.

/** A springtail of a crowd. See `SPRINGTAIL` in `content/cave-jumpers.ts` and `sim/springtails.ts`. */
export type Springtail = EnemyBase & {
  kind: "springtail";
  /**
   * - "waiting": out of the field. - "walking": in its crowd, or on its way back to it.
   * - "crouching": its fork is under tension, the warning of its flip. - "flying": in the air.
   * - "dizzy": on its back after its last hop.
   */
  state: "waiting" | "walking" | "crouching" | "flying" | "dizzy";
  /** The number of its crowd, and its place there, from the middle of the crowd. */
  crowd: number;
  placeX: number;
  placeY: number;
  /** A number from 0 to 1 that never changes: its own dance. */
  phase: number;
  /** The number of its color. */
  tint: 0 | 1 | 2 | 3;
  /** The ticks of its crouch, and the ticks for which nothing scares it. */
  fuseTicks: number;
  restTicks: number;
  /** Its speed in the air, the ticks of its hop now, and the hops that are left after this one. */
  speedX: number;
  speedY: number;
  hopTicks: number;
  hops: number;
  /** True in a chain that a hit started: its bumps hurt. The step of the chain, from 0. */
  wild: boolean;
  link: number;
  /** The enemy that it bumped into in this hop, or `null`. */
  bumped: number | null;
  /** The point from which it flies away, or the point at which it flips. */
  scareX: number;
  scareY: number;
  at: boolean;
  aimX: number;
  aimY: number;
};

/** The middle of a crowd of springtails, and its next goal. */
export type SpringtailCrowd = Point & { goalX: number; goalY: number; ticks: number };

/** The crowds of the springtails, and the ticks to the next flip of their own. */
export type SpringtailAttack = { crowds: SpringtailCrowd[]; ticks: number };

/** A cave cricket. See `CAVE_CRICKET` in `content/cave-jumpers.ts` and `sim/cavecrickets.ts`. */
export type CaveCricket = EnemyBase & {
  kind: "cavecricket";
  /**
   * - "waiting": out of a side edge. - "entering": it crawls to its place on the wall.
   * - "feeling": its feelers sweep the field. - "crouching": it found Seven, or it lost its patience: the warning.
   * - "leaping": in its arc to the other wall. - "clinging": it hit the wall and holds on: it is weak.
   */
  state: "waiting" | "entering" | "feeling" | "crouching" | "leaping" | "clinging";
  /** The wall on which it sits now. */
  side: Side;
  /** A number from 0 to 1 that never changes: its own sweep. */
  phase: number;
  /** The ticks of its sweep so far, and the ticks after which it leaps anyway. */
  sweepTicks: number;
  patienceTicks: number;
  /** True if its feelers found Seven: this leap goes through his place. */
  found: boolean;
  /** The arc of its leap: its start, its corner and its end (a quadratic curve). */
  fromX: number;
  fromY: number;
  cornerX: number;
  cornerY: number;
  toX: number;
  toY: number;
  leapTicks: number;
  aimX: number;
  aimY: number;
};

/** The ticks to the next leap. */
export type CaveCricketAttack = { ticks: number };

/** A trapdoor spider. See `TRAPDOOR` in `content/cave-jumpers.ts` and `sim/trapdoors.ts`. */
export type TrapdoorSpider = EnemyBase & {
  kind: "trapdoor";
  /**
   * - "waiting": it has no burrow yet. - "digging": its lid comes out of the ground.
   * - "lurking": under its closed lid. - "trembling": the lid trembles, the warning.
   * - "lunging": out of the lid. - "shooting": it stands before its lid and shoots a burst.
   * - "dazed": it leaped at Seven and missed: it is weak. - "retreating": back to its burrow.
   * - "closing": the lid falls shut. - "sinking": its burrow is too low: the lid goes away.
   */
  state:
    | "waiting"
    | "digging"
    | "lurking"
    | "trembling"
    | "lunging"
    | "shooting"
    | "dazed"
    | "retreating"
    | "closing"
    | "sinking";
  /** Its burrow. It goes with the ground. */
  burrowX: number;
  burrowY: number;
  /** The turn of its trip threads, in radians. */
  turn: number;
  restTicks: number;
  /** True if Seven touched a thread: it leaps at him. */
  lured: boolean;
  /** The place to which it lunges, and the volleys that it shot this time. */
  goalX: number;
  goalY: number;
  volleys: number;
  aimX: number;
  aimY: number;
};
