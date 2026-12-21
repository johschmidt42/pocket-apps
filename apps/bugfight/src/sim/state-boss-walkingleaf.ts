import type { BossParts, EnemyBase, FloorWay } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `walkingleaf` and its things.

/**
 * A place in her game of hide and seek: a leaf (or she) lies there, drifts down and sways in the wind. `homeX` and
 * `homeY` are the place without the sway. `fromX` and `fromY` are the start of its way to the place, and `bend` bends
 * that way to the side.
 */
export type HidePlace = {
  homeX: number;
  homeY: number;
  fromX: number;
  fromY: number;
  bend: number;
  /** Its turn in radians without the sway (0 points its front up), and its turn now, with the sway. */
  spin: number;
  turn: number;
};

/**
 * The Walking Leaf: the first mini boss of chapter 6. See `WALKING_LEAF` in `content/walkingleaf.ts` and
 * `sim/walkingleaf.ts`.
 */
export type WalkingLeaf = EnemyBase &
  BossParts &
  FloorWay &
  HidePlace & {
    kind: "walkingleaf";
    /**
     * - "waiting": over the field, before her start.
     * - "entering": she lies as a leaf among fallen leaves, which come with the ground. Nothing hurts her.
     * - "noticing": her feelers come out, she opens her eyes and sees Seven. Nothing hurts her.
     * - "rising": she stands up and walks to her line. Nothing hurts her.
     * - "roaring": she cries out. Nothing hurts her.
     * - "raging": her cry of rage at the start of phase 2 and 3. Nothing hurts her.
     * - "walking": she walks on her line and sways: the next attack comes.
     * - "gathering": a gust blows the leaves in, and she runs to her place among them. She folds up as a leaf.
     * - "hiding": she lies as a leaf among the leaves, drifts and sways in the wind.
     * - "shuffling": a gust moves all leaves and her to new places.
     * - "startled": a shot found her: she jumps up, angry. Her weak moment.
     * - "winding": she lifts the lobes of her legs: a gust of dry leaves comes.
     * - "throwing": the dry leaves fly. The next fan, or the end of the gust.
     * - "curling": she curls her abdomen: eggs come.
     * - "flicking": she flicks her eggs, one by one.
     * - "lifting": she spreads her lobes and rises: the mark of her glide shows at the place of Seven.
     * - "gliding": she glides down to the mark in swings.
     * - "landed": she lies flat where she landed. Her weak moment.
     * - "returning": she walks back to her line.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "walking"
      | "gathering"
      | "hiding"
      | "shuffling"
      | "startled"
      | "winding"
      | "throwing"
      | "curling"
      | "flicking"
      | "lifting"
      | "gliding"
      | "landed"
      | "returning";
    /** The direction of her head (a unit vector). */
    aimX: number;
    aimY: number;
    /** The number of her attacks in this phase: her next attack follows it. */
    attacks: number;
    /** The fans, the eggs or the glides of this attack that came so far. */
    fired: number;
    /** The mark of her glide: the place where she lands. */
    markX: number;
    markY: number;
    /** How high she is in her glide, from 0 (on the floor) to 1 (at the top). */
    lift: number;
    /** The ticks that she hid in this hide so far, and the shuffles of this hide so far. */
    hideTicks: number;
    shuffles: number;
  };

/**
 * A fallen leaf of the orchids: she hides among them. See `FALLEN_LEAF` and `sim/walkingleaf-brood.ts`.
 * - "resting": it lies on the floor in her entrance and comes with the ground. It sways, but it does not drift.
 * - "blowing": a gust blows it in from the top edge to its place.
 * - "lying": it lies at its place, drifts down and sways in the wind.
 * - "shuffling": a gust moves it to a new place.
 * - "away": a gust blows it out of the field. Nothing hits it.
 */
export type FallenLeaf = EnemyBase &
  HidePlace & {
    kind: "fallenleaf";
    state: "resting" | "blowing" | "lying" | "shuffling" | "away";
    /** Its look: a number that picks its size, its bites and its dry spots. */
    look: number;
    /** Its size, as a factor: 1 is as large as her abdomen. */
    size: number;
  };

/**
 * An egg of the Walking Leaf and the nymph in it. See `LEAF_NYMPH` and `sim/walkingleaf-brood.ts`.
 * - "flying": she flicked it: it flies in an arc to its place. Nothing hits it.
 * - "lying": it lies on the floor. It wobbles and cracks before the nymph comes out.
 * - "running": the nymph runs at Seven, then straight on, out of the field.
 */
export type LeafNymph = EnemyBase & {
  kind: "leafnymph";
  state: "flying" | "lying" | "running";
  /** The start and the end of its flight. */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** The direction of its run (a unit vector). */
  aimX: number;
  aimY: number;
};
