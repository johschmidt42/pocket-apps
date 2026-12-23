import type { PhaseNumber } from "../content/enemies.ts";
import type { BossParts, EnemyBase, FloorWay } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `stagbeetle` and its things.

/**
 * A wave in the year rings of the stump (`sim/year-rings.ts`): the stag beetle stamps, and it runs outwards from its
 * middle (`x`, `y`).
 */
export type YearRing = {
  x: number;
  y: number;
  /** The radius of the wave now, and in the tick before (the view draws between them). */
  radius: number;
  prevRadius: number;
  /** The angle (radians) of the middle of its first gap. The other gaps follow at the same distance all around. */
  gap: number;
};

/**
 * The stag beetle: the boss of chapter 2. See `STAG_BEETLE` in `content/stagbeetle.ts` and `sim/stagbeetle.ts`.
 */
export type StagBeetle = EnemyBase &
  BossParts<PhaseNumber> &
  FloorWay & {
    kind: "stagbeetle";
    /** The times to the next guests at his sap, and to the next small ants. Each one runs only while none of them lives. */
    guestTicks: number;
    antTicks: number;
    /**
     * - "waiting": over the field, before his start.
     * - "entering": he stands at the flow of sap, which comes with the ground, his back to Seven, and licks. Nothing
     *   hurts him.
     * - "noticing": he sees Seven and turns round. Nothing hurts him.
     * - "rising": he walks to his line. Nothing hurts him.
     * - "roaring": he rears up and cries out. Nothing hurts him.
     * - "raging": his cry of rage at the start of each next phase. Nothing hurts him.
     * - "walking": he walks over Seven, his antlers to him, and waits for his next attack.
     * - "opening": he opens his antlers: the mark of their reach shows.
     * - "lunging": he shoots down to the mark.
     * - "biting": the antlers snapped shut: they hurt for a moment.
     * - "stuck": the antlers stick in the wood: his weak moment.
     * - "returning": he walks back up to his line.
     * - "hooking": he bends down and hooks a piece of bark.
     * - "tossing": he threw it.
     * - "centering": he walks to the middle of his line: he will stamp.
     * - "rearing": he rears up: a stamp comes.
     * - "stamping": he stamped: a wave runs along the year rings.
     * - "dipping": he swings his antlers back to the sap.
     * - "flinging": he flings the sap up.
     * - "unfolding": he opens his wing covers: his back is bare, his weak moment until he closes them.
     * - "leaving": he flies up out of the field.
     * - "aiming": he is out of the field: the lane of his next charge shows.
     * - "charging": he flies along the lane.
     * - "arriving": he comes back over the top edge to his line.
     * - "folding": he folds his thin wings under the covers.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "walking"
      | "opening"
      | "lunging"
      | "biting"
      | "stuck"
      | "returning"
      | "hooking"
      | "tossing"
      | "centering"
      | "rearing"
      | "stamping"
      | "dipping"
      | "flinging"
      | "unfolding"
      | "leaving"
      | "aiming"
      | "charging"
      | "arriving"
      | "folding";
    /** The ticks to his next attack, and the number of his attacks in this phase: his next attack follows it. */
    attackTicks: number;
    attacks: number;
    /** The lunges, pieces of bark, stamps or lanes of this attack that came so far. */
    fired: number;
    /** The direction of his head (a unit vector): to Seven, or along his charge. */
    aimX: number;
    aimY: number;
    /** The mark of his snap: the place where his antlers close. */
    markX: number;
    markY: number;
    /** True if his last snap caught Seven: then his antlers do not stick. */
    caught: boolean;
    /** The plates of his armor that are left (only in phase 2), and the damage on the next one. */
    plates: number;
    plateDamage: number;
    /** The ticks until the next plate can break off. */
    plateTicks: number;
    /** The waves in the year rings now. They run on while he does other things. */
    rings: YearRing[];
    /** The side of the gap of the next wave: 1 or -1. */
    gapSide: number;
    /** The drops of sap that still fall, and the ticks to the next one. */
    sapLeft: number;
    sapTicks: number;
  };

/** A piece of bark that the stag beetle threw. See `STAG_BRANCH` in `content/stagbeetle.ts`. */
export type StagBranch = EnemyBase & {
  kind: "stagbranch";
  /** It flies from its throw until it leaves the field. */
  state: "flying";
  /** Its speed in field units per second. */
  speedX: number;
  speedY: number;
  /** Its turn in radians, and the side to which it turns (1 or -1). */
  spin: number;
  turnSide: number;
};
