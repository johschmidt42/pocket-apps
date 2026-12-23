import type { ChanceDrop } from "../content/drops.ts";
import type { LessonStep, ShopStand, Stunt } from "../content/campaign.ts";

// The state of the game (`sim/state.ts`): the lessons of the tutorial and the visits of the workshops.

/** A flower of a lesson: Seven flies to it. */
export type LessonFlower = { id: number; x: number; y: number };

/**
 * A lesson of the tutorial (see `sim/lesson.ts`).
 * - `steps`: its steps, and `step`: the number of the step now, from 0. After the last step, its waves come.
 * - `stepTicks`: the ticks since the step began. A step lasts at least a moment, so that the player sees its hint.
 * - `flowers`: the flowers of the step "fly" that Seven has not reached yet.
 * - `drum`: in the step "empty", the magazine of the primary weapon: "filling" (it was empty at the start of the step:
 *   the step waits until it is full), "full" (Seven must empty it now), "emptied" (it fills again: the end is near).
 * - `shop`: the shop of the mechanic of the step "visit", or its mark.
 */
export type LessonState = {
  steps: LessonStep[];
  step: number;
  stepTicks: number;
  flowers: LessonFlower[];
  drum: "filling" | "full" | "emptied";
  /**
   * The shop of the mechanic, from the first step "visit" on: she stays at her shop. Null before. Its `stand` (the tree,
   * or only a mark) and the `trick` of Seven on his flight (null: none). `mentor`: the old scarab waits there with a gift. The mechanic takes
   * his place when Seven has it.
   */
  shop: {
    x: number;
    y: number;
    stand: ShopStand;
    trick: Stunt | null;
    mentor: boolean;
  } | null;
  /** The tick at which Seven left the shop in the journey (`leaveShop()`), or null. */
  leftAt: number | null;
  /** True after Seven caught the drop of the step "catch". */
  caught: boolean;
  /**
   * The drops that Seven caught in the game at the start of the step "catch", or when the bubble of a wave came: one
   * more is a catch.
   */
  caughtBefore: number;
  /** The bubbles of the waves after the lesson (`bubbles` of the level). */
  bubbles: ChanceDrop[];
  /** The waves after the lesson whose bubble Seven caught, from the first one on. */
  bubblesCaught: number;
  /** The wave after the lesson (0 for the first) whose bubble came, or -1 before. */
  bubbleWave: number;
  /** The rocket kills of the game at the start of the step "rocket": a rocket that kills more is a hit. */
  rocketKillsBefore: number;
  /** True after a silk bomb wrapped an enemy in the step "silk". */
  wrapped: boolean;
};
