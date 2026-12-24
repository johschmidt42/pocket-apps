import type { CrowThingName } from "../content/fogcrow.ts";
import type { BossParts, EnemyBase, Side } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `fogcrow` and her shiny things.

/** One crow of her flock: its lane (a start and a direction), and the ticks since the lane shows. */
export type CrowBird = { x: number; y: number; aimX: number; aimY: number; ticks: number };

/** The part of her that the last hit found. */
export type CrowPart = "head" | "body" | "wing";

/**
 * The Fog Crow: the second mini boss of chapter 9. See `FOG_CROW` in `content/fogcrow.ts` and `sim/fogcrow.ts`. Her head
 * points along her aim.
 */
export type FogCrow = EnemyBase &
  BossParts & {
    kind: "fogcrow";
    /**
     * - "waiting": before her start.
     * - "entering": only her shade glides over the field. Nothing hurts her.
     * - "noticing": she landed, picks up the bottle cap and sees Seven. Nothing hurts her.
     * - "roaring": she cries out. Nothing hurts her.
     * - "raging": her cry of rage at a new phase. Nothing hurts her.
     * - "watching": she sits at her place and watches Seven.
     * - "hopping": she hops to a place, or after Seven in her hunt.
     *
     * The shade:
     * - "leaving": she flies up.
     * - "gliding": only her shade is in the field.
     * - "falling": she falls on Seven.
     * - "landed": she sits where she landed.
     *
     * The beak:
     * - "aiming": her mark follows Seven, then it is fixed.
     * - "pecking": her beak strikes, and stays down for a moment.
     * - "lifting": she pulls her beak out.
     *
     * The shiny things:
     * - "picking": she picks a thing up.
     * - "tossing": she throws it.
     *
     * The gale:
     * - "spreading": she opens her wings.
     * - "beating": she beats them.
     * - "folding": she folds them again.
     *
     * - "calling": she calls her flock.
     * - "craving": a shiny thing draws her: her neck is bare. Her weak moment.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "roaring"
      | "raging"
      | "watching"
      | "hopping"
      | "leaving"
      | "gliding"
      | "falling"
      | "landed"
      | "aiming"
      | "pecking"
      | "lifting"
      | "picking"
      | "tossing"
      | "spreading"
      | "beating"
      | "folding"
      | "calling"
      | "craving";
    /** The direction of her head (a unit vector). */
    aimX: number;
    aimY: number;
    /** How far her neck is stretched (more than 0) or pulled back (less than 0), in field units. */
    neck: number;
    /** How high she flies: 0 on the ground, 1 so high that only her shade shows. */
    air: number;
    /** The number of her place: 0 is the middle of the top edge, the others are the places in `FOG_CROW.stations`. */
    station: number;
    /** The ticks to her next attack, and the number of her attacks in this phase. */
    attackTicks: number;
    attacks: number;
    /** The blows, throws, rows or jumps of this attack that came so far. */
    fired: number;
    /** The attack that waits until she is at her place, or null. */
    planned: "gale" | null;
    /** True during her hunt: she jumps after Seven, with one blow after each jump. */
    hunting: boolean;
    /** The number of things that she threw so far. */
    thrown: number;
    /** Her way: its start and its end. */
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    /** The place of the mark of her beak or of her shade. */
    markX: number;
    markY: number;
    /** The place of Seven one tick before, and his speed (smoothed): her marks go ahead of him. */
    sevenX: number;
    sevenY: number;
    leadX: number;
    leadY: number;
    /** The shade that is only a feint, or null. */
    feint: {
      x: number;
      y: number;
      prevX: number;
      prevY: number;
      speedX: number;
      speedY: number;
    } | null;
    /** The side from which her shade comes, and the side of the next one. */
    side: Side;
    /** The middle of the gap of the last row of feathers. */
    gapX: number;
    /** The crows of her flock in their lanes. */
    flock: CrowBird[];
    /** The thing that draws her (its id), and the ticks of the rest after it. */
    lure: number;
    lureTicks: number;
    /** The part that the last hit found (`crowDamage()` reads it). */
    struck: CrowPart;
  };

/** A shiny thing of the Fog Crow. See `CROW_THING` in `content/fogcrow.ts` and `sim/fogcrow-things.ts`. */
export type CrowThing = EnemyBase & {
  kind: "crowthing";
  /**
   * - "waiting": before its start.
   * - "arriving": the bottle cap comes with the ground.
   * - "sliding": it flies, spins and slides over the ground.
   * - "lying": it lies still.
   * - "fading": it fades away.
   */
  state: "waiting" | "arriving" | "sliding" | "lying" | "fading";
  thing: CrowThingName;
  speedX: number;
  speedY: number;
  /** Its turn now, in radians. */
  angle: number;
  /** The side to which its curve goes. */
  way: Side;
  /** The times that it can still bounce off the edge. */
  bounces: number;
  /** The damage of the stones that shoved it so far. */
  shoved: number;
  /** True after a stone of Seven shoved it: it does not hurt him any more. */
  mine: boolean;
};
