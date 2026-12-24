import type { DrillAttack } from "../content/drillmaster.ts";
import type { BossParts, EnemyBase, FloorWay, Side } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `drillmaster`, the grubs in his holes and the logs that roll.

/** An open hole in the deck of logs. `ticks` counts since he drilled it. `closing` counts while resin fills it (0: open). */
export type DrillHole = { x: number; y: number; ticks: number; closing: number };

/** A place on the way of his drill under the bark. The picture shows the cracks there: `ticks` counts since he passed. */
export type DrillTrack = { x: number; y: number; angle: number; ticks: number };

/** A place of a seam: a splinter flies out to both sides when `ticks` is 0. At a burl, the wood holds. */
export type SeamKnot = { x: number; y: number; ticks: number; burl: boolean };

/** A seam that he cuts across the field: from its start to its end, with its knots. */
export type DrillSeam = {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** The way that he cut so far. */
  cut: number;
  knots: SeamKnot[];
};

/**
 * The Drillmaster: the first mini boss of chapter 9. See `DRILLMASTER` in `content/drillmaster.ts` and
 * `sim/drillmaster.ts`. His front (his head) points along his aim: at rest, down the screen to Seven.
 */
export type Drillmaster = EnemyBase &
  BossParts &
  FloorWay & {
    kind: "drillmaster";
    /**
     * - "waiting": before his start.
     * - "entering": he is in the wood. The ground arrives, then the tip of his drill cuts a lid. Nothing hurts him.
     * - "noticing": he climbs out, shakes off the dust and sees Seven. Nothing hurts him.
     * - "roaring", "raging": his cries. Nothing hurts him.
     * - "hovering": he hangs in the air and waits for his next attack.
     * - "flying": he flies to the place of his next attack, or back.
     *
     * In the wood:
     * - "setting": he drills himself in.
     * - "tunneling": he is under the bark. The tip of his drill hunts Seven or comes to the next hole.
     * - "seaming": he cuts a seam.
     * - "bulging": the bark bulges where he comes out.
     * - "bursting": he bursts out.
     * - "jamming": a stone stopped his drill. The bark shakes.
     * - "stuck": his drill sticks in the wood, and his wings whirr. His weak moment.
     *
     * - "sawing": he saws from side to side.
     * - "loading": he drills a core out of the wood, then he throws the cores.
     * - "knocking": he wakes the grubs.
     * - "breaking": he breaks the pile, and the trunks roll.
     *
     * The dive:
     * - "rising": he goes up, out of reach.
     * - "aiming": his shadow follows Seven.
     * - "diving": he falls.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "roaring"
      | "raging"
      | "hovering"
      | "flying"
      | "setting"
      | "tunneling"
      | "seaming"
      | "bulging"
      | "bursting"
      | "jamming"
      | "stuck"
      | "sawing"
      | "loading"
      | "knocking"
      | "breaking"
      | "rising"
      | "aiming"
      | "diving";
    /** The direction of his head (a unit vector). In the wood: the direction of his way. */
    aimX: number;
    aimY: number;
    /** The attack that runs or that he flies to, or null. */
    attack: DrillAttack | null;
    /** The ticks to his next attack, the number of his attacks in this phase, and the steps of this attack so far. */
    attackTicks: number;
    attacks: number;
    fired: number;
    /** The time of his way now, for `moveOnWay()`. */
    waySeconds: number;
    /** The side of the field where this attack starts. */
    side: Side;
    holes: DrillHole[];
    tracks: DrillTrack[];
    seams: DrillSeam[];
    /** The ticks that his drill still hunts Seven. */
    huntTicks: number;
    /** The place where he comes out. */
    exitX: number;
    exitY: number;
    /** The damage of the stones that flew into his holes in this attack. */
    jam: number;
    /** The middles of the gaps in the curtain of his saw. */
    gaps: number[];
    /** The mark of his dive. */
    markX: number;
    markY: number;
    /** How high he is over the deck, from 0 (at his usual height) to 1 (out of reach). */
    air: number;
    /** The time of his weak moment now, in seconds, and true if he sits in a hole up to his chest. */
    stuckSeconds: number;
    deep: boolean;
    /** True after the top log of the deck rolled away. */
    broken: boolean;
  };

/** A grub in a hole of the Drillmaster (`sim/drillmaster-things.ts`). */
export type DrillGrub = EnemyBase & {
  kind: "drillgrub";
  /**
   * - "waiting": never in the fight. A new enemy of each kind starts with it.
   * - "peeking": it looks out of the hole.
   * - "sitting": it looks at Seven.
   * - "chewing": it swells: it spits soon.
   * - "hiding": it goes back into the wood.
   */
  state: "waiting" | "peeking" | "sitting" | "chewing" | "hiding";
  aimX: number;
  aimY: number;
  /** The ticks since it woke, and to its next spit. */
  age: number;
  spitTicks: number;
};

/** A log that rolls (`sim/drillmaster-things.ts`): it lies across its way. */
export type DrillLog = EnemyBase & {
  kind: "drilllog";
  /**
   * - "waiting": never in the fight.
   * - "rocking": it rocks to and fro. Its lane shows.
   * - "rolling": it rolls out of the field.
   */
  state: "waiting" | "rocking" | "rolling";
  /** A short core of fresh wood, or a solid or a hollow piece of a trunk. */
  piece: "core" | "solid" | "hollow";
  /** The direction of its way (a unit vector). */
  aimX: number;
  aimY: number;
  /** How far it rolled. */
  way: number;
};
