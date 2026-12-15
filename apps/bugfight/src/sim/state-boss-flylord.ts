import type { Point } from "./enemy-helpers.ts";
import type { BossParts, EnemyBase, FloorWay } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `flylord` and its things.

/** A blob of cream in its arc: from its start to the place where it bursts, and its ticks since the start. */
export type CreamGlob = { fromX: number; fromY: number; toX: number; toY: number; ticks: number };

/**
 * The Lord of the Flies: the first mini boss of chapter 3. See `FLYLORD` in `content/flylord.ts` and `sim/flylord.ts`.
 */
export type Flylord = EnemyBase &
  BossParts &
  FloorWay & {
    kind: "flylord";
    /**
     * - "waiting": over the field, before his start.
     * - "entering": he sits on his cake, which comes with the ground, his back to Seven, and eats. Nothing hurts him.
     * - "noticing": he sees Seven and turns round. Nothing hurts him.
     * - "rising": he flies up to his line. Nothing hurts him.
     * - "roaring": he cries out. Nothing hurts him.
     * - "raging": his cry of rage at the start of phase 2 and 3: he sucks in a piece of the cake and is fat again.
     *   Nothing hurts him.
     * - "hovering": he flies over Seven and waits for his next attack.
     * - "returning": he flies back to his line.
     * - "landing": he turns over in the flight and lands on his cake.
     * - "eating": he sucks up cream and gets fatter. Fire spoils his meal.
     * - "burping": nobody spoiled it: he burps.
     * - "choking": the fire spoiled it: the cream sticks in his throat.
     * - "sick": he throws up all the cream: his weak moment.
     * - "squatting": he crouches for his belly flop: the mark shows.
     * - "leaping": he is high in the air. His body hurts nobody.
     * - "flat": he lies on his belly: his weak moment.
     * - "tucking": he tucks in his legs: his whole way shows.
     * - "rolling": he rolls along his way.
     * - "dizzy": he rolled enough: his weak moment.
     * - "gulping": he pumps himself up.
     * - "lobbing": he spits his blobs of cream, one after the other.
     * - "twitching": he trembles: the zigzag of his dash shows.
     * - "dashing": he darts along it.
     * - "aiming": he jerks to a new place and blinks: an aimed drop comes.
     * - "spitting": he spat the last one.
     * - "knocking": he knocks on the cake: his pupae come.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "hovering"
      | "returning"
      | "landing"
      | "eating"
      | "burping"
      | "choking"
      | "sick"
      | "squatting"
      | "leaping"
      | "flat"
      | "tucking"
      | "rolling"
      | "dizzy"
      | "gulping"
      | "lobbing"
      | "twitching"
      | "dashing"
      | "aiming"
      | "spitting"
      | "knocking";
    /** His fat: 0 is thin, 1 is fat. Fire takes it off him, a meal puts it on. */
    fat: number;
    /** The direction of his head (a unit vector). */
    aimX: number;
    aimY: number;
    /** The ticks to his next attack, and the number of his attacks since his last meal. */
    attackTicks: number;
    courses: number;
    /** The number of his heavy and of his fast attacks in this phase: the next one of each kind follows it. */
    heavy: number;
    fast: number;
    /** The jumps, the blobs or the spits of this attack that came so far. */
    fired: number;
    /** The place where his belly flop lands. */
    markX: number;
    markY: number;
    /** The corners of his roll or his dash, and the next one of them. The last one is the end of the way. */
    path: Point[];
    leg: number;
    /** The ticks that he still stops at a corner of his dash. */
    stopTicks: number;
    /** The turn of his roll in radians. */
    spin: number;
    /** The place over Seven to which he jerks while he is thin (beside Seven), and the ticks to the next one. */
    jerkX: number;
    jerkTicks: number;
    /** The ticks that the last hit still counts as fire on his meal, and the ticks of fire in this meal. */
    fireTicks: number;
    choke: number;
    /** The ticks to the next drop of cream that falls off his mouth. */
    crumbTicks: number;
    /** His meals so far: the cake has so many bites. */
    meals: number;
    /** His blobs of cream in the air. They fly on while he does other things. */
    globs: CreamGlob[];
  };

/** A small fly at the court of the Lord of the Flies. See `COURTIER` and `sim/courtiers.ts`. */
export type Courtier = EnemyBase & {
  kind: "courtier";
  /**
   * - "circling": it comes out of the cake and flies around its king. It catches shots.
   * - "hatching": it came out of a pupa and stretches its wings.
   * - "blinking": it blinks: its dart comes.
   * - "darting": it darts in a straight line, out of the field.
   */
  state: "circling" | "hatching" | "blinking" | "darting";
  /** The direction of its head (a unit vector). */
  aimX: number;
  aimY: number;
  /** The middle of its circle, and its angle on it at its start (radians). */
  homeX: number;
  homeY: number;
  angle: number;
  /** Its dart comes after this many ticks of its circle. */
  dartTicks: number;
};

/** A pupa of the Lord of the Flies: a brown barrel with a fly in it. See `PUPA` and `sim/pupae.ts`. */
export type Pupa = EnemyBase & {
  kind: "pupa";
  /**
   * - "rolling": it rolls down over the field.
   * - "trembling": the fly in it moves: it hatches soon.
   */
  state: "rolling" | "trembling";
  /** The column of its way: first its place at the cake, then its own one. The side of its first swing (1 or -1), and its age in ticks. */
  fromX: number;
  homeX: number;
  side: number;
  age: number;
  /** Its turn in radians. */
  spin: number;
};
