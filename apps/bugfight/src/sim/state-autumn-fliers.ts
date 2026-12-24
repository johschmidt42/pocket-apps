import type { EnemyBase, Side } from "./state-enemy-base.ts";
import type { Point } from "./enemy-helpers.ts";

// The state of the game (`sim/state.ts`): three guests of the autumn garden (chapter 9). See `content/autumn-fliers.ts`.

/** A red admiral. See `ADMIRAL` in `content/autumn-fliers.ts` and `sim/admirals.ts`. */
export type Admiral = EnemyBase & {
  kind: "admiral";
  /**
   * - "waiting": out of the field. - "reeling": in its loops. - "puffing": it blows itself up, the warning of its hiccup.
   * - "thrown": its hiccup throws it. - "whizzing": a stone let its air out: it flies off as a balloon.
   * - "spinning": it bumped into another one: it is dizzy and weak.
   */
  state: "waiting" | "reeling" | "puffing" | "thrown" | "whizzing" | "spinning";
  /** The middle of its loop, and the goal of the middle. */
  middleX: number;
  middleY: number;
  goalX: number;
  goalY: number;
  goalTicks: number;
  /** Its place in the loop, in radians, and the way round. */
  loop: number;
  side: Side;
  /** A number from 0 to 1 that never changes: its own rhythm. */
  phase: number;
  /** Its speed while something throws it. */
  speedX: number;
  speedY: number;
  /** The pairs of drops of its braid that did not come yet, and the direction of the braid. */
  rowLeft: number;
  rowAngle: number;
  /** True: its next burp is a ring. */
  ring: boolean;
  /** The ticks for which it bumps into nobody. */
  bumpRest: number;
  aimX: number;
  aimY: number;
};

/** An acorn weevil. See `ACORN_WEEVIL` in `content/autumn-fliers.ts` and `sim/acornweevils.ts`. */
export type AcornWeevil = EnemyBase & {
  kind: "acornweevil";
  /**
   * - "waiting": out of the field. - "flying": to its next place. - "sitting": it looks for a place for its snout.
   * - "boring": the snout goes into the ground, the warning. - "spinning": it runs around its snout as a top.
   * - "stuck": the snout does not come out: it is weak. - "fallen": on its back: it is weak.
   * - "riding": on its acorn. - "aiming": the acorn trembles, the warning. - "rolling": the acorn rolls.
   */
  state:
    | "waiting"
    | "flying"
    | "sitting"
    | "boring"
    | "spinning"
    | "stuck"
    | "fallen"
    | "riding"
    | "aiming"
    | "rolling";
  /** The start and the end of its flight. The end is also the place to which it walks its acorn. */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  flightTicks: number;
  /** The tip of its snout in the ground, and the angle from there to its body. */
  tipX: number;
  tipY: number;
  angle: number;
  side: Side;
  /** The angle since its last drop, and the middle of the gap. */
  sinceDrop: number;
  gap: number;
  /** The hit points of its acorn. 0: it has none. */
  acorn: number;
  /** The speed of the acorn, the way that it rolled, and the ticks to its next charge. */
  speedX: number;
  speedY: number;
  rolled: number;
  chargeTicks: number;
  /** The enemy that its acorn hit last, or `null`. */
  bowled: number | null;
  aimX: number;
  aimY: number;
};

/** A male of the winter moth. See `WINTER_MOTH` in `content/autumn-fliers.ts` and `sim/wintermoths.ts`. */
export type WinterMoth = EnemyBase & {
  kind: "wintermoth";
  /**
   * - "waiting": out of the field. - "fluttering": from goal to goal. - "courting": on its way to a female that called.
   * - "pairing": it carries her.
   */
  state: "waiting" | "fluttering" | "courting" | "pairing";
  /** The id of its female, or `null`. */
  mate: number | null;
  goalX: number;
  goalY: number;
  /** The direction of its flight, in radians. */
  heading: number;
  /** A number from 0 to 1 that never changes: its own rhythm. */
  phase: number;
  /** The ticks to its next star. */
  starTicks: number;
  aimX: number;
  aimY: number;
};

/** A female of the winter moth: she has only stubs of wings. See `sim/wintermoths.ts`. */
export type WinterMothFemale = EnemyBase & {
  kind: "wintermothfemale";
  /**
   * - "waiting": out of the field. - "walking": over the ground. - "carried": by her male.
   * - "falling": he is dead: she falls to the ground.
   */
  state: "waiting" | "walking" | "carried" | "falling";
  /** The id of the male that comes, or that carries her. `null`: none. */
  mate: number | null;
  goalX: number;
  goalY: number;
  /** The ticks for which her call shows. */
  callTicks: number;
  aimX: number;
  aimY: number;
};

/** A star of ice in the air (`sim/ice-stars.ts`). */
export type IceStar = {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The ticks since a moth dropped it. */
  age: number;
  /** The turn of its arms. */
  turn: number;
  /** True for a star of a pair. */
  big: boolean;
  /** The ticks until it breaks: splinters of another star hit it. `null`: nothing hit it. */
  fuse: number | null;
};

/** The stars of the winter moths, the ticks to the next call of a female, and the next id of a star. */
export type WinterMothAttack = { stars: IceStar[]; callTicks: number; nextStar: number };

/** The way of a drop that reels: the ticks of its age. */
export type DropReel = { ticks: number; side: Side };

/** A place and a direction for a new drop that reels. */
export type ReelStart = Point & { angle: number; speed: number; side: Side };
