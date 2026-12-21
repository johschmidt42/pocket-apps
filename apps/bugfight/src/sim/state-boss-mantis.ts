import type { PhaseNumber } from "../content/enemies.ts";
import type { MantisAttack } from "../content/mantis.ts";
import type { BossParts, EnemyBase, FloorWay } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `mantis` and her brood.

/** The lane of a strike: where it starts (in front of her head), its fixed direction and its length. */
export type MantisLane = { x: number; y: number; aimX: number; aimY: number; length: number };

/**
 * The praying mantis: the boss of chapter 6. See `MANTIS` in `content/mantis.ts` and `sim/mantis.ts`.
 */
export type Mantis = EnemyBase &
  BossParts<PhaseNumber> &
  FloorWay & {
    kind: "mantis";
    /**
     * - "waiting": over the field, before her start.
     * - "entering": she sits on the middle stem as one more stem, and comes with the ground. Nothing hurts her.
     * - "noticing": her head turns to Seven. Nothing hurts her.
     * - "rising": she unfolds from the stem. Nothing hurts her.
     * - "roaring": her first cry. Nothing hurts her.
     * - "raging": her cry of rage at the start of each next phase. Nothing hurts her.
     * - "lurking": she prays on her stem and waits. Her folded forelegs cover her. Only her head moves: it follows Seven.
     * - "walking": she walks over the leaves to a stem.
     * - "aligning": she turns along her new stem.
     * - "cocking": her arms open, and the lane of her strike shows: the warning.
     * - "striking": her arms shoot out along the lane, and her body lunges after them.
     * - "recovering": her arms stay out: her weak moment.
     * - "leaping": she leaps to a new place. In the air her body does not hurt.
     * - "rearing": she rears up and spreads her wings: her display.
     * - "rattling": she rattles her wings: fans of shots fly from her eye spots.
     * - "closing": she folds her wings again.
     * - "laying": she lays an egg case on her stem.
     * - "grooming": she cleans her forelegs: a weak moment.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "lurking"
      | "walking"
      | "aligning"
      | "cocking"
      | "striking"
      | "recovering"
      | "leaping"
      | "rearing"
      | "rattling"
      | "closing"
      | "laying"
      | "grooming";
    /** The number of her attacks in this phase, and the attack that runs now. */
    attacks: number;
    next: MantisAttack | null;
    /** The strikes of this attack that are still to come after the one that runs now. */
    strikesLeft: number;
    /** The fans of her display that flew so far. */
    fired: number;
    /** The stem on which she sits, or to which she walks. */
    perch: number;
    /** The direction of her body (a unit vector): her head is there. */
    aimX: number;
    aimY: number;
    /** The turn of her head from her axis (radians, more: to her left): it follows Seven. */
    head: number;
    /** The direction of her body at the start of a turn. */
    turnFromX: number;
    turnFromY: number;
    /** The lane of her strike, while she cocks, strikes and recovers. Null at other times. */
    lane: MantisLane | null;
    /** How far her arms are out, from 0 (folded) to 1 (her full reach). */
    reach: number;
    /** How high she is in a leap, from 0 to 1. */
    air: number;
    /** The side of the gap in the next fan of her display, around Seven: 1 or -1. */
    gapSide: number;
  };

/** Her egg case. See `OOTHECA` and `sim/mantis-brood.ts`. */
export type Ootheca = EnemyBase & {
  kind: "ootheca";
  /** - "growing": the foam comes out of her and gets hard. - "ripening": it waits, and it trembles at the end. */
  state: "waiting" | "growing" | "ripening";
  /** The direction of the stem on which it sits. */
  aimX: number;
  aimY: number;
  /** The nymphs that come out of it. */
  nymphs: number;
};

/** One of her nymphs. See `MANTIS_NYMPH` and `sim/mantis-brood.ts`. */
export type MantisNymph = EnemyBase & {
  kind: "mantisnymph";
  /** - "hunting": it hops to Seven. - "running": it runs straight on, out of the field. */
  state: "waiting" | "hunting" | "running";
  aimX: number;
  aimY: number;
};
