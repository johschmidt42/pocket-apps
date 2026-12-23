import type { BossParts, EnemyBase, Side } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `blackbiker`, the post of its fence and the bees of its gang.

/**
 * One point of a road (`sim/blackbiker-roads.ts`), one each `ROAD_STEP` field units. `bend` is the curve there: 1 to the
 * left, -1 to the right, 0 straight on.
 */
export type RoadPoint = { x: number; y: number; bend: -1 | 0 | 1 };

/** A spark of its burning exhaust on the road. It hurts until its ticks are over. */
export type Ember = { x: number; y: number; ticks: number };

/**
 * The Black Biker: the second mini boss of chapter 7. See `BLACK_BIKER` in `content/blackbiker.ts` and
 * `sim/blackbiker.ts`. Its front (its head) points along its aim: at rest, down the screen to Seven.
 */
export type BlackBiker = EnemyBase &
  BossParts & {
    kind: "blackbiker";
    /**
     * - "waiting": before its start.
     * - "entering": it is out of the field. Its shadow races over the ground. Nothing hurts it.
     * - "noticing": it brakes in the middle, looks at Seven and revs up. Nothing hurts it.
     * - "roaring", "raging": its cries. Nothing hurts it.
     * - "idling": it hangs on its line and waits for its next attack.
     *
     * The race:
     * - "revving": it stands and shakes. Dust shows its road.
     * - "racing": it races along its road.
     * - "braking": it brakes at the end of its road or of its ram.
     * - "skidding": it slipped in a curve and spins off its road.
     * - "crashed": it lies on the ground, dizzy. Its weak moment.
     *
     * The ram:
     * - "aiming": a line follows Seven.
     * - "ramming": it races along the line.
     *
     * The burnout:
     * - "parking": it flies to the middle, and revs up.
     * - "burning": it turns around itself and throws gusts of splinters.
     *
     * The drill:
     * - "landing": it flies to the post.
     * - "gnawing": it gnaws a hole.
     * - "inside": it is in the wood. Nothing reaches it. Sawdust falls out of its next hole.
     * - "looking": its head is out of the hole.
     *
     * - "whistling": it calls its gang.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "roaring"
      | "raging"
      | "idling"
      | "revving"
      | "racing"
      | "braking"
      | "skidding"
      | "crashed"
      | "aiming"
      | "ramming"
      | "parking"
      | "burning"
      | "landing"
      | "gnawing"
      | "inside"
      | "looking"
      | "whistling";
    /** The direction of its head (a unit vector). */
    aimX: number;
    aimY: number;
    /** The ticks to its next attack, the number of its attacks in this phase, and the number of its races in it. */
    attackTicks: number;
    attacks: number;
    races: number;
    /** The rams or the looks of this attack that came so far. */
    fired: number;
    /** Its road, and the road that it takes after it (both show at the same time in phase 3). */
    road: RoadPoint[];
    nextRoad: RoadPoint[];
    /** How far it is on its road, its speed there, and the way since the last spray and the last spark. */
    along: number;
    speed: number;
    sprayWay: number;
    emberWay: number;
    /** The damage on its side in the curves of this road: at `skidAt`, it slips. */
    slip: number;
    /** True if this is the road of its gang. */
    leads: boolean;
    /** The start and the end of its way now, for `moveOnWay()`. */
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    /** The place of Seven at which its ram aims. */
    markX: number;
    markY: number;
    /** The direction of its turn in a burnout and in a skid. */
    side: Side;
    /** The time that it lies dizzy after this crash, in seconds. */
    dizzy: number;
    /** The number of its hole in the post (`BIKER_POST.holes`). */
    hole: number;
    /** How high it jumps now, from 0 (on its way) to 1. */
    up: number;
    /** The sparks of its exhaust on the road (phase 3). */
    embers: Ember[];
    /** True if the last hit was on its forehead (`bikerDamage()` reads it). */
    frontHit: boolean;
  };

/** The post of the old fence in the field of the Black Biker (`sim/blackbiker-post.ts`). */
export type BikerPost = EnemyBase & {
  kind: "bikerpost";
  /**
   * - "waiting": before its start.
   * - "lying": it lies in the field (in the arrival, it comes with the ground).
   * - "rolling": the next post rolls in from the top edge. Nothing hits it.
   */
  state: "waiting" | "lying" | "rolling";
  /** Its turn: 0 lies from the left to the right. */
  angle: number;
  /** The number of its place in `BIKER_POST.places`. */
  place: number;
  /** The holes that the biker gnawed, by their number. */
  gnawed: number[];
  /** True while the biker is in the wood: then the bot shoots at the post. */
  occupied: boolean;
};

/** A small black bee of the gang (`sim/blackbiker-gang.ts`). */
export type BikerBee = EnemyBase & {
  kind: "bikerbee";
  /**
   * - "waiting": never in the fight. A new enemy of each kind starts with it.
   * - "riding": it races behind the biker, in the V.
   * - "wheeling": it circles Seven.
   * - "aiming": it stops and aims at Seven.
   * - "darting": it darts through the wheel and leaves the field.
   */
  state: "waiting" | "riding" | "wheeling" | "aiming" | "darting";
  aimX: number;
  aimY: number;
  /** Its number in the gang, from 0. */
  slot: number;
  /** The road of the V, how far it is on it, its speed, and its place beside it. */
  road: RoadPoint[];
  along: number;
  speed: number;
  aside: number;
  /** The middle of the wheel, and its angle on it. */
  middleX: number;
  middleY: number;
  angle: number;
  /** Its place where it left the road. */
  fromX: number;
  fromY: number;
  /** The ticks to its next shot. */
  shotTicks: number;
};
