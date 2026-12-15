import type { BossParts, EnemyBase, FloorWay } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `giantcutter` and its things.

/**
 * The giant leafcutter: a prototype of a mini boss. See `GIANT_CUTTER` in `content/minibosses.ts` and
 * `sim/giantcutter.ts`.
 */
export type GiantCutter = EnemyBase &
  BossParts &
  FloorWay & {
    kind: "giantcutter";
    /**
     * - "waiting": over the field, before her start.
     * - "entering": she sits on her pile of leaves, which comes with the ground, and cuts a leaf. Nothing hurts her.
     * - "noticing": she sees Seven. Nothing hurts her.
     * - "rising": she lifts off the floor and flies to her line. Nothing hurts her.
     * - "roaring": she cries out. Nothing hurts her.
     * - "raging": her cry of rage at the start of phase 2 and 3. Nothing hurts her.
     * - "gliding": she glides to a new place on her line: an attack comes.
     * - "winding": she fans out her leaf blades: the mark of her throw shows at the place of Seven.
     * - "throwing": her blades fly (a second volley in phase 3).
     * - "whetting": she whets her blunt jaws after her throw: her weak spot.
     * - "spinning": she spins on her line: the ring of pieces of leaf grows around her.
     * - "whirling": she sweeps down and across the field in her ring (`leg` 0: down to her side, 1: across).
     * - "dizzy": the pieces flew off, she is dizzy: her weak spot.
     * - "returning": she flies back up to her line.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "gliding"
      | "winding"
      | "throwing"
      | "whetting"
      | "spinning"
      | "whirling"
      | "dizzy"
      | "returning";
    /** The number of her attacks in this phase: her next attack follows it. */
    attacks: number;
    /** The volleys of this throw that flew so far. */
    fired: number;
    /** The mark of her throw: the place of Seven at the start of the volley, where her blades meet. */
    markX: number;
    markY: number;
    /** The turn of her ring of leaf pieces in radians, and its size now (0 to 1 of its reach). */
    spin: number;
    ring: number;
    /** The part of her sweep in her whirl: 0 down to her side, 1 across the field to the end (`endX`, `endY`). */
    leg: number;
    endX: number;
    endY: number;
  };

/** A leaf blade that the giant leafcutter threw. See `LEAF_BLADE` in `content/minibosses.ts`. */
export type LeafBlade = EnemyBase & {
  kind: "leafblade";
  /** It flies from its throw until it leaves the field. */
  state: "flying";
  /** Its speed in field units per second. */
  speedX: number;
  speedY: number;
  /** Its turn in radians per second, and the turn that is still to come: then it flies straight. */
  turn: number;
  turnLeft: number;
  /** Its spin in radians: the view turns it. */
  spin: number;
};
