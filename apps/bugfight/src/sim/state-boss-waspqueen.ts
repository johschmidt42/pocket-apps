import type { PhaseNumber } from "../content/enemies.ts";
import type { CellPattern } from "../content/waspqueen.ts";
import type { BossParts, EnemyBase, FloorWay } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `waspqueen` and its things.

/**
 * A cell of the board of the wasp queen that bulges or burst (`sim/comb-cells.ts`): its place on the board, the ticks
 * since its warning began, and the tick of its burst.
 */
export type BurstingCell = {
  q: number;
  r: number;
  /** The ticks since its warning began. Negative: the warning begins later (a pattern that runs over the board). */
  ticks: number;
  /** It bursts at this tick. */
  burstAt: number;
  /** It never gets a new cap: in the last phase of the queen, and the cells from which her guard came for a while. */
  broken: boolean;
};

/** A pattern of cells that runs now: its beats follow one after the other. */
export type CellDance = {
  pattern: CellPattern;
  /** The beats that came so far, and all beats. */
  beat: number;
  beats: number;
  /** The ticks to the next beat. */
  ticks: number;
  /** Where the pattern starts: the free color, the axis of the stripes or the side of the wave, from 0 to 2. */
  start: number;
};

/** The formation of the guard of the wasp queen. See `WASP_GUARD` in `content/waspqueen.ts`. */
export type GuardFormation = "ring" | "fan" | "phalanx" | "parade";

/**
 * The wasp queen: the boss of chapter 3. See `WASP_QUEEN` in `content/waspqueen.ts` and `sim/waspqueen.ts`.
 */
export type WaspQueen = EnemyBase &
  BossParts<PhaseNumber> &
  FloorWay & {
    kind: "waspqueen";
    /**
     * - "waiting": over the field, before her start.
     * - "entering": she is under the cap of her big cell, which comes with the ground. It bulges. Nothing hurts her.
     * - "noticing": she cuts the cap open in a circle. Nothing hurts her.
     * - "rising": she climbs out and flies to her line. Nothing hurts her.
     * - "saluting": she salutes with her sting, as a fencer. Nothing hurts her.
     * - "roaring": she cries out. Nothing hurts her.
     * - "raging": her cry of rage at the start of each next phase. Nothing hurts her.
     * - "hovering": she floats over Seven and waits for her next attack.
     * - "aiming": en garde: the lane of her next lunge shows.
     * - "lunging": she shoots along the lane.
     * - "feinting": she only twitches forward.
     * - "recovering": a short stop after a lunge, before the next step of her combo.
     * - "returning": she flies back to her line after the last lunge.
     * - "panting": she is out of breath: her weak moment.
     * - "curling": she curls her back part under her: a fan of stings comes.
     * - "stinging": she shot a fan.
     * - "raising": she raises her sting: her parry comes.
     * - "parrying": she holds the cross: each hit comes back as a sting.
     * - "conducting": she raises her sting as a baton: the cells will bulge.
     * - "building": she flies along the top of the field and lays a wall of paper.
     * - "commanding": she points with her sting: her guard comes, opens as a fan or thrusts.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "saluting"
      | "roaring"
      | "raging"
      | "hovering"
      | "aiming"
      | "lunging"
      | "feinting"
      | "recovering"
      | "returning"
      | "panting"
      | "curling"
      | "stinging"
      | "raising"
      | "parrying"
      | "conducting"
      | "building"
      | "commanding";
    /** The ticks to her next attack, and the number of her attacks in this phase: her next attack follows it. */
    attackTicks: number;
    attacks: number;
    /** The steps of the combo, the fans or the hexagons of the wall of this attack that came so far. */
    fired: number;
    /** The direction of her head and of her sting (a unit vector): to Seven, or along her lane. */
    aimX: number;
    aimY: number;
    /** She is out of breath for this number of ticks. */
    breathTicks: number;
    /** The hits of her parry that came back, and the ticks until the next one can come back. */
    ripostes: number;
    riposteTicks: number;
    /** The time of her sway: it runs only while she hovers. */
    swayTicks: number;
    /** The board: the cells that bulge or burst, the pattern that runs now, and the number of patterns so far. */
    cells: BurstingCell[];
    dance: CellDance | null;
    patterns: number;
    /** The rows of paper of this attack that she built, and the side from which she builds the next one. */
    rows: number;
    buildSide: 1 | -1;
    /** The formation of her guard, the ticks since it began, and the turn of the ring. */
    formation: GuardFormation;
    formationTicks: number;
    ringTurn: number;
  };

/** One hexagon of a wall of paper of the wasp queen. See `PAPER_WALL` and `sim/paper-walls.ts`. */
export type PaperWall = EnemyBase & {
  kind: "paperwall";
  /** - "building": it unfolds and waits for the others. - "sinking": it sinks through the field. */
  state: "waiting" | "building" | "sinking";
  /** It waits for this number of ticks before it sinks: all hexagons of a wall sink together. */
  holdTicks: number;
};

/** One wasp of the guard of the wasp queen. See `WASP_GUARD` and `sim/wasp-guard.ts`. */
export type WaspGuard = EnemyBase & {
  kind: "waspguard";
  /** Its place in the formation, from 0. */
  slot: number;
  /**
   * - "waiting": under the cap of its cell.
   * - "hatching": it climbs out of the cell.
   * - "flying": it glides to its place in the formation and keeps it.
   * - "aiming": the phalanx: its lane shows.
   * - "thrusting": it thrusts down along its lane.
   */
  state: "waiting" | "hatching" | "flying" | "aiming" | "thrusting";
  /** The direction of its head (a unit vector). */
  aimX: number;
  aimY: number;
};
