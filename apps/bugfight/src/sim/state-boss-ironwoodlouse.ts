import type { PhaseNumber } from "../content/enemies.ts";
import type { IronAttack } from "../content/ironwoodlouse.ts";
import type { Turn } from "./roll-turn.ts";
import type { BossParts, EnemyBase, FloorWay } from "./state-enemy-base.ts";
import type { Fall } from "./state-nest.ts";

// The state of the game (`sim/state.ts`): the boss `ironwoodlouse` and its things.

/** One of the seven plates of the Iron Woodlouse. */
export type IronPlate = {
  /** The damage on it so far. At `IRON_WOODLOUSE.plates.hitPoints` it breaks off. */
  wear: number;
  /** It broke off: the place stays bare for the rest of the fight. */
  broken: boolean;
  /** It flies as a disc now: the place is bare until it comes back. */
  away: boolean;
};

/** A flame on the track of the wheel of the Iron Woodlouse, and the ticks that it still burns. */
export type IronFlame = { x: number; y: number; ticks: number };

/**
 * The Iron Woodlouse: the boss of chapter 5. See `IRON_WOODLOUSE` in `content/ironwoodlouse.ts` and `sim/ironwoodlouse.ts`.
 */
export type IronWoodlouse = EnemyBase &
  BossParts<PhaseNumber> &
  FloorWay & {
    kind: "ironwoodlouse";
    /**
     * - "waiting": over the field, before its start.
     * - "entering": a heap of crates comes with the ground and rattles. Then the iron ball breaks through it, rolls down and
     *   stands. Nothing hurts it.
     * - "noticing": it unrolls and sees Seven. Nothing hurts it.
     * - "rising": it walks up to its line. Nothing hurts it.
     * - "roaring": its first cry. Nothing hurts it.
     * - "raging": its cry of rage at the start of each next phase. Nothing hurts it.
     * - "walking": it walks over Seven, broadside, and waits for its next attack.
     * - "turning": it turns round. Its body bends: the gaps between its plates are open.
     * - "curling": it rolls up.
     * - "winding": the ball spins on the spot, aims and draws back.
     * - "rolling": the ball rolls and bounces off the walls.
     * - "homing": after its last bounce, it rolls home in a curve: its gaps are open.
     * - "dizzy": it lies there, half open: its weak moment.
     * - "unrolling": it stands up on its legs again.
     * - "rearing": it lifts its front up: its belly is bare. A slam comes.
     * - "slamming": its front falls. Then it stands for a moment, with open gaps.
     * - "shaking": its plates lift: the rust comes.
     * - "spiking": rings of needles of rust fly from under its plates. Its gaps are open.
     * - "bracing": it braces: some of its plates will fly.
     * - "throwing": its plates fly as discs. It waits until the last one is back or lost.
     * - "spreading": its plates stand up side by side: the wall.
     * - "pushing": the wall pushes down.
     * - "retreating": the wall goes back and closes.
     * - "straining": one half of its shell splits: it moults. Its gaps are open.
     * - "leaping": the ball is in the air: to the cover of the well, or from its wheel to its line.
     * - "knocking": it knocks on the water: its young come out of the well.
     * - "bending": it bends down to the water.
     * - "drinking": it drinks. Nothing but its face is open.
     * - "choking": something disturbed its drink: it coughs, with open gaps.
     * - "heating": the ball spins on the spot and starts to glow.
     * - "wheeling": the glowing wheel runs around the arena.
     * - "cooling": it lies at its line and cools down, with open gaps.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "walking"
      | "turning"
      | "curling"
      | "winding"
      | "rolling"
      | "homing"
      | "dizzy"
      | "unrolling"
      | "rearing"
      | "slamming"
      | "shaking"
      | "spiking"
      | "bracing"
      | "throwing"
      | "spreading"
      | "pushing"
      | "retreating"
      | "straining"
      | "leaping"
      | "knocking"
      | "bending"
      | "drinking"
      | "choking"
      | "heating"
      | "wheeling"
      | "cooling";
    /** The ticks to its next attack, the number of its attacks in this phase, and the attack that comes now. */
    attackTicks: number;
    attacks: number;
    next: IronAttack | null;
    /** The rings, the discs, the rows of needles, the young or the bounces of this attack that came so far. */
    fired: number;
    /** The direction of its head (a unit vector). It walks broadside: to the left or to the right. */
    aimX: number;
    aimY: number;
    /** The angles of a turn: from where, and how far (radians). */
    turnFrom: number;
    turnBy: number;
    /** The shape of its body now: see `IronShape`. */
    curl: number;
    bend: number;
    spread: number;
    /** How high it is over the ground in a leap (0 to 1). In the air it hurts nobody. */
    air: number;
    /** The speed of its ball, and how the ball is turned now. */
    speedX: number;
    speedY: number;
    roll: Turn;
    /** Its seven plates, from the head to the tail. */
    plates: IronPlate[];
    /** The plate that the last hit found, true if it found a joint of its wall, and its force that still wears the plate. */
    hitPlate: number;
    hitJoint: boolean;
    hitForce: number;
    /** The ticks that its gaps stay open after a bounce, a ball of its young or a flare of a lamp. */
    openTicks: number;
    /** The ticks until a lamp can dazzle it again. */
    dazzleTicks: number;
    /** The half that is soft after its moult, and the ticks until it is hard again. */
    soft: "none" | "front" | "back";
    softTicks: number;
    /** The moults in this phase: the back half comes first. */
    moults: number;
    /** The bricks that fall from the vault, and their rubble. */
    bricks: Fall[];
    /** True from phase 4 on: the cover of the well is broken. */
    well: boolean;
    /** The damage since it started to drink. */
    disturbed: number;
    /** How much it glows, from 0 to 1. */
    heat: number;
    /** The way of its wheel so far, in laps, and the side to which it runs (1 or -1). */
    lap: number;
    lapSide: number;
    /** The flames on the track of its wheel. */
    flames: IronFlame[];
    /** The side of the gap of the next ring of rust: 1 or -1. */
    gapSide: number;
  };

/** A plate of the Iron Woodlouse that flies as a disc, or an old shell that lies in the arena. See `sim/iron-parts.ts`. */
export type IronPart = EnemyBase & {
  kind: "ironpart";
  /**
   * - "flying": a disc on its loop: to the place of Seven, and back.
   * - "lying": an old shell on the floor.
   */
  state: "flying" | "lying";
  /** The number of its plate (0 to 6). An old shell has the number of its half: 0 the front, 1 the back. */
  plate: number;
  /** The start of its loop, its far end, and the side to which it is wide (1 or -1). */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  side: number;
  /** Its turn in radians. */
  spin: number;
};
