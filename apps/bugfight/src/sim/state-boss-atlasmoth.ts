import type { BossParts, EnemyBase, FloorWay, Side } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `atlasmoth`.

/**
 * The Atlas Moth: the second mini boss of chapter 6. See `ATLAS_MOTH` in `content/atlasmoth.ts` and `sim/atlasmoth.ts`.
 * Its front (its head) points along its aim: at rest, down the screen to Seven.
 */
export type AtlasMoth = EnemyBase &
  BossParts &
  FloorWay & {
    kind: "atlasmoth";
    /**
     * - "waiting": before its start.
     * - "entering": it rests flat on the floor and comes with the ground. Nothing hurts it.
     * - "noticing": it wakes up and sees Seven. Nothing hurts it.
     * - "rising": it flies up to its line. Nothing hurts it.
     * - "roaring": it cries out. Nothing hurts it.
     * - "raging": its cry of rage at a new phase. Nothing hurts it.
     * - "hovering": it flies on its line and waits for its next attack.
     *
     * The gust:
     * - "lifting": its wings go up high, and the wind gathers.
     * - "beating": it beats its wings: the wind blows.
     *
     * The snake heads:
     * - "rearing": the head at the tip of a wing rears up and hisses. It aims at Seven.
     * - "striking": the wing strikes at Seven.
     * - "recoiling": the head is out, then it goes back.
     *
     * The scales:
     * - "shivering": its wings tremble, and the scales come off.
     *
     * The threat display (phase 2):
     * - "shadowing": it flies up, and its shadow follows Seven on the floor.
     * - "falling": it falls on the shadow.
     * - "displaying": it lies on the floor and shows its snakes. Its weak moment.
     *
     * The spiral (phase 3):
     * - "circling": it flies around a lamp in a spiral that gets smaller.
     * - "aiming": it stops and aims at Seven.
     * - "diving": it dives at Seven.
     * - "grounded": it hit the floor and lies dazed. Its weak moment.
     *
     * The light:
     * - "lured": a lamp flares, and it flies to the light.
     * - "fluttering": it flutters around the lamp.
     * - "dazed": it bumped against the hot glass and lies under the lamp. Its weak moment.
     *
     * - "returning": it flies back to its line.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "hovering"
      | "lifting"
      | "beating"
      | "rearing"
      | "striking"
      | "recoiling"
      | "shivering"
      | "shadowing"
      | "falling"
      | "displaying"
      | "circling"
      | "aiming"
      | "diving"
      | "grounded"
      | "lured"
      | "fluttering"
      | "dazed"
      | "returning";
    /** The direction of its head (a unit vector). */
    aimX: number;
    aimY: number;
    /** The ticks to its next attack, and the number of its attacks in this phase. */
    attackTicks: number;
    attacks: number;
    /** The beats, the snake heads or the waves of scales of this attack that came so far. */
    fired: number;
    /** The side of the snake head that rears or strikes now, or of the wind: 1 blows to the right. */
    side: Side;
    /** The side of the next gust. */
    nextWind: Side;
    /** The turn of the wing in the strike of its snake head (`cobraPose()` in `atlasmoth-body.ts`). */
    turn: number;
    /** The place where the head strikes, or where its shadow lies, or where it dives. */
    markX: number;
    markY: number;
    /** The wind now, from -1 (to the left) to 1 (to the right). */
    wind: number;
    /** The ticks that Seven is under one of its wings now, and the ticks of the rest of its reflex. */
    underTicks: number;
    reflexTicks: number;
    /** The lamp of its spiral or of its lure (its id), and the angle of the moth around it, in radians. */
    lamp: number;
    angle: number;
    /** Its distance from the lamp at the start of its spiral. */
    spiralFrom: number;
    /** True if it fell out of its spiral into the light: then it lies dazed longer. */
    fell: boolean;
    /** True for a snake head that strikes by itself (its reflex): then only one head comes. */
    reflex: boolean;
    /** The ticks of the rest after a lure: a lamp that flares does not draw it in again before. */
    lureTicks: number;
    /** True if the last hit was on a wing (`atlasMothDamage()` reads it). */
    wingHit: boolean;
  };
