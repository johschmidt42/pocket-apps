import type { EnemyBase } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): two guests of the autumn garden (chapter 9). See `content/ivy-guests.ts`.

/** An ivy bee: the female in the middle of a ball, or one of the males around her. See `sim/ivybees.ts`. */
export type IvyBee = EnemyBase & {
  kind: "ivybee";
  /**
   * - "waiting": out of the field. - "rolling": the female, in the middle of her ball.
   * - "clinging": on the ball. - "thrown": a hit or a burst threw it out. - "turning": it turns to Seven, the warning.
   * - "hovering": it shot, and waits a moment. - "returning": on its way back to a ball. - "loose": it has no ball.
   */
  state:
    "waiting" | "rolling" | "clinging" | "thrown" | "turning" | "hovering" | "returning" | "loose";
  /** The number of its ball, from 0. */
  ball: number;
  /** True for the female in the middle. */
  core: boolean;
  /** Its place on the ball, as a point of a ball with the radius 1: it turns as the ball rolls. +z is to the camera. */
  spotX: number;
  spotY: number;
  spotZ: number;
  speedX: number;
  speedY: number;
  /** A number from 0 to 1 that never changes. */
  phase: number;
  /** The female: the bees on her ball, the damage since the last ones came off, and the radius of her ball now. */
  coat: number;
  peeled: number;
  size: number;
  /** A loose bee: the middle of its circle. The female: the place of the last hit. The ticks to its next shot. */
  homeX: number;
  homeY: number;
  shotTicks: number;
  aimX: number;
  aimY: number;
};

/** The ticks to the next bees that leave their ball by themselves. */
export type IvyBeeAttack = { ticks: number };

/** A crane fly. See `CRANE_FLY` in `content/ivy-guests.ts` and `sim/craneflies.ts`. */
export type CraneFly = EnemyBase & {
  kind: "cranefly";
  /**
   * - "waiting": out of the field. - "entering": down to its place. - "dancing": up and down through the field.
   * - "spreading": it spreads its legs, the warning. - "darting": without a leg, it flies at Seven.
   */
  state: "waiting" | "entering" | "dancing" | "spreading" | "darting";
  /** Its legs: front, middle and hind leg of the right side, then of the left side. True while the leg is there. */
  legs: boolean[];
  /** The middle of its dance: it sinks through the field. */
  homeX: number;
  homeY: number;
  /** A number from 0 to 1 that never changes, and the time of its dance in seconds. */
  phase: number;
  danceSeconds: number;
  /** -1: its dance sinks through the field, 1: it goes up again. */
  way: 1 | -1;
  /** The hop after a lost leg: its way that is left, and the ticks in which no stone takes the next leg. */
  hopX: number;
  hopY: number;
  graceTicks: number;
  /** What the stone of this tick hit: a leg (its number), the body, or nothing (another kind of damage). */
  struck: number | "body" | null;
  aimX: number;
  aimY: number;
};

/** A leg that a crane fly threw off. It is a thing on the floor, no enemy. */
export type ShedLeg = {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** Its direction from the hip to the foot (radians), and its spin while it falls. */
  angle: number;
  prevAngle: number;
  spin: number;
  speedX: number;
  /** 1: its knee bends to the left, -1: to the right. */
  bend: 1 | -1;
  ticks: number;
};
