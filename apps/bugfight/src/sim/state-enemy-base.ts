import type { MiniBossPhase, PhaseNumber } from "../content/enemies.ts";

// The state of the game (`sim/state.ts`): the fields of all enemies, and the parts of all bosses.

/** What all enemies have. */
export type EnemyBase = {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  hitPoints: number;
  /** The ticks since the state began. */
  stateTicks: number;
  /** It starts after this number of ticks. */
  delayTicks: number;
  /** The gas can hurt it again after this number of ticks. */
  gasTicks: number;
  /**
   * How deep it is in the water, from 0 (over it) to 1, while it comes up there in the way in "surface". Without it: 0. A
   * kind that dives by itself says its depth in its `under` (`enemy-kinds.ts`).
   */
  sunk?: number;
  /**
   * True for a guest of a hazard level of the greenhouse (`sim/guests.ts`): it drops no share of the pollen of the level,
   * because the hazard pays it.
   */
  guest?: true;
  /**
   * A member of a block that eats on the ground in the level "Chestnut Rain" (`sim/chestnut-feasts.ts`): its place now, in
   * place of its place in the formation.
   */
  feastAt?: { x: number; y: number };
};

/** A point of the way of the head of a chain: its place and its way from the start of the chain. */
export type TrailPoint = { x: number; y: number; at: number };

/**
 * A chain of processionary caterpillars. The head crawls on its way and spins the thread (`trail`). Each caterpillar
 * sits on the thread, its way `behind` the head.
 */
export type Chain = {
  /** The number of the chain in its group, from 0. Its caterpillars have the same number. */
  id: number;
  /** The way of the head, from its oldest point to its newest. The points that no caterpillar needs are gone. */
  trail: TrailPoint[];
  /** The way that the head crawled. The newest point of the trail is at this way. */
  crawled: number;
  /** The direction of the head, in radians: 0 is to the right, a quarter turn is up. */
  heading: number;
  /**
   * The part of its way:
   * - "entering": in from its side edge, along the first row.
   * - "snaking": in zigzags from side to side, one row lower each time.
   * - "milling": in a circle around Seven that gets smaller.
   */
  path: "entering" | "snaking" | "milling";
  /** The row of the zigzag, and the side to which the head crawls now. */
  row: number;
  side: Side;
  /** The ticks since the part of the way began. */
  pathTicks: number;
  /** The ticks to the next wave of its stinging hairs. Below 0, the wave runs: -1 is its first tick. */
  hairTicks: number;
};

/** A side of the field: -1 is the left side, 1 is the right side. */
export type Side = -1 | 1;

/**
 * The parts of the state that all bosses share (`sim/boss.ts`). Each boss also has the states "waiting", "entering",
 * "roaring" (its entrance) and "raging" (its cry at a new phase): the shared parts read them.
 */
export type BossParts<Phase extends PhaseNumber = MiniBossPhase> = {
  /**
   * Its phase: each phase after the first starts at a part of its hit points (`phases` in `BossInfo`). A mini boss
   * has 3 phases, the boss of a chapter 5.
   */
  phase: Phase;
  /** The ticks of its flinch after a hit, and true if the hit was on its weak spot (a stronger flinch). */
  hitTicks: number;
  hitWeak: boolean;
  /** The ticks of the shine after a hit that did not hurt it (in its entrance and its cries): the shot bounced off. */
  blockTicks: number;
  /**
   * The hit points that the bar of its life still shows as lost a moment ago: after a hit, they wait for
   * `trailTicks`, then they follow its hit points down.
   */
  trail: number;
  trailTicks: number;
  /** The ticks that its name card still shows: from its roar on, for the roar and a moment more. */
  cardTicks: number;
};

/**
 * The way and the entrance of a mini boss that sits on the floor in its entrance (`sim/floor-entrance.ts`): the start
 * (`fromX`, `fromY`) and the end (`toX`, `toY`) of its way now, and how far it flew up from the floor.
 */
export type FloorWay = {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** How far it flew up from the floor in its entrance: 0 on the floor (it looks smaller), 1 on its line. */
  up: number;
};
