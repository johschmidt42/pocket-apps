import type { PuffSize } from "../content/puffballs.ts";
import type { RollSize } from "../content/rollers.ts";
import type { Turn } from "./roll-turn.ts";
import type { EnemyBase } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the enemies and things of chapter 2 (the forest floor) that the free play does not have.

/**
 * A puffball that the wind blows through the field. See `PUFFBALLS` in `content/puffballs.ts` and `puffballs.ts`. A shot
 * one bursts into two of the next smaller size.
 */
export type Puffball = EnemyBase & {
  kind: "puffball";
  state: "flying";
  size: PuffSize;
  speedX: number;
  speedY: number;
  /** How far it rolled, in radians, around the axis to the side and around the axis up. Only the picture uses them. */
  rollX: number;
  rollY: number;
};

/**
 * A golden ground beetle that steals the eggs of the ladybugs. See `EGG_THIEVES` in `content/egg-thieves.ts` and
 * `egg-thieves.ts`. `aimX` and `aimY` are the direction of its head.
 */
export type Thief = EnemyBase & {
  kind: "thief";
  /**
   * - "running": it runs to its egg. - "grabbing": it stands at the egg and takes it. - "carrying": it carries the egg
   * up and out of the field. - "hunting": there is no egg to take, it runs after Seven. - "leaving": it runs away.
   */
  state: "running" | "grabbing" | "carrying" | "hunting" | "leaving";
  aimX: number;
  aimY: number;
  /** The id of the egg that it wants or carries. */
  egg: number | null;
  /** The ticks until it can squirt its acid. */
  spitTicks: number;
};

/** A ladybug egg in the level of the egg thieves: it is no enemy. */
export type Egg = {
  id: number;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /**
   * - "home": on its leaf. - "stolen": in the jaws of a thief. - "lying": on the ground, where a thief lost it.
   * - "carried": Seven has it. - "returning": it flies to its place on the leaf. - "lost": a thief took it out of the
   * field. - "open": at the end, it opened and gave its pollen.
   */
  state: "home" | "stolen" | "lying" | "carried" | "returning" | "lost" | "open";
};

/**
 * A ball of earth and leaves that beetles roll to Seven. No weapon breaks it: each hit pushes it. See `ROLLERS` in
 * `content/rollers.ts` and `rollers.ts`. `aimX` and `aimY` are the direction in which its beetles push it.
 */
export type RollBall = EnemyBase & {
  kind: "rollball";
  state: "rolling";
  size: RollSize;
  speedX: number;
  speedY: number;
  aimX: number;
  aimY: number;
  /** The place at the bottom to which it rolls, or null: to Seven. */
  to: number | null;
  /** Its beetles roll it with this speed. */
  cruise: number;
  /** True after Seven pushed it, or a ball that he pushed knocked into it: it runs over beetles. */
  struck: boolean;
  /** In its run from the top edge, it is hard to push until it is under this height. Then null. */
  rushTo: number | null;
  /** The ticks in which its beetles still have a weak grip, after a hit. */
  shakenTicks: number;
  /** The ticks in which it does Seven no harm, after it touched him. */
  touchTicks: number;
  /** How far it rolled, as a turn in space: the picture shows it. */
  turn: Turn;
};

/** A beetle that rolls a ball backwards with its long hind legs. `aimX` and `aimY` are the direction of its head. */
export type Roller = EnemyBase & {
  kind: "roller";
  /**
   * - "pushing": it stands behind its ball and pushes it, or it runs to it. - "startled": it lost its ball. - "running":
   * it runs down to Seven without a ball.
   */
  state: "pushing" | "startled" | "running";
  /** The id of its ball. */
  ball: number | null;
  /** Its place behind the ball: alone in the middle (0), or with another beetle at the left or the right. */
  seat: -1 | 0 | 1;
  aimX: number;
  aimY: number;
  /** True after it took another ball: it does this only one time. */
  fetched: boolean;
};
