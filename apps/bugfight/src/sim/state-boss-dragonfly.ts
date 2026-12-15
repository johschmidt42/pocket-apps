import type { BossParts, EnemyBase } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `dragonfly` and its things.

/**
 * The empty skin of the larva of the Emperor Dragonfly: it drifts over the field and catches the drops of the dragonfly.
 * See `DRAGONFLY.skin`.
 */
export type DragonflySkin = {
  x: number;
  y: number;
  /** The place where it lay on the lily pad, and its turn in radians: 0 as the larva lay there. */
  homeX: number;
  turn: number;
  /** The ticks since it slipped off the lily pad: 0 before that. */
  ticks: number;
  /** The drops that it caught. */
  caught: number;
};

/**
 * The Emperor Dragonfly: the first mini boss of chapter 4. First it is a larva in the water, then a dragonfly. See
 * `DRAGONFLY` in `content/dragonfly.ts` and `sim/dragonfly.ts`.
 */
export type Dragonfly = EnemyBase &
  BossParts & {
    kind: "dragonfly";
    /**
     * - "waiting": before its start.
     * - "entering": a shade that swims in under the water. Nothing hurts it.
     * - "noticing": the water boils over it, and it comes up. Nothing hurts it.
     * - "roaring": it cries out. Nothing hurts it.
     * - "raging": its cry of rage at the start of phase 2 (the larva) and 3 (the dragonfly). Nothing hurts it.
     *
     * The larva:
     * - "floating": it swims on its line and waits for its next attack.
     * - "masking": it aims its mask: the line shows.
     * - "shooting": the arm shoots out.
     * - "snapping": the hooks clap. The arm folds back soon.
     * - "stuck": the last shot missed: the arm lies on the water. Its weak moment.
     * - "reeling": the arm folds back.
     * - "sucking": it turns its tail to Seven and sucks in water: the fan shows.
     * - "jetting": the jet shoots out of the tail and pushes the larva.
     * - "diving": it goes down.
     * - "stalking": it follows Seven, deep in the water.
     * - "boiling": the water boils over it: here it comes up.
     * - "surging": it burst out of the water.
     * - "swimming": it swims back to its line.
     *
     * The hatching, a reward for fire:
     * - "climbing": it climbs on the lily pad in the middle.
     * - "cracking": its skin cracks.
     * - "hatching": the dragonfly comes out.
     * - "unfolding": its wings unfold and shine.
     *
     * The dragonfly:
     * - "starting": it flies up to its line.
     * - "hovering": it flies on its line and waits for its next attack.
     * - "tracking": the mark runs ahead of Seven.
     * - "locked": the mark is closed and fixed: it pulls back.
     * - "striking": it shoots through the mark.
     * - "stopping": it stops dead in the air: the next mark comes.
     * - "settling": it flies to a lily pad. It hurts nobody.
     * - "basking": it cools down on the lily pad. Its weak moment.
     * - "darting": it darts to a place in front of Seven.
     * - "glaring": it glares at him.
     * - "backing": it flies backwards and throws fans of drops.
     * - "going": it flies to the middle of its line.
     * - "beating": it stands in the air and beats its wings: the wind blows.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "roaring"
      | "raging"
      | "floating"
      | "masking"
      | "shooting"
      | "snapping"
      | "stuck"
      | "reeling"
      | "sucking"
      | "jetting"
      | "diving"
      | "stalking"
      | "boiling"
      | "surging"
      | "swimming"
      | "climbing"
      | "cracking"
      | "hatching"
      | "unfolding"
      | "starting"
      | "hovering"
      | "tracking"
      | "locked"
      | "striking"
      | "stopping"
      | "settling"
      | "basking"
      | "darting"
      | "glaring"
      | "backing"
      | "going"
      | "beating";
    /** The direction of its head (a unit vector). */
    aimX: number;
    aimY: number;
    /** The start and the end of its way now. */
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    /** The ticks to its next attack, and the number of its attacks in this phase. */
    attackTicks: number;
    attacks: number;
    /** The number of its hunts and of its shots of the mask so far: the next ones are longer. */
    hunts: number;
    masks: number;
    /** The surges so far. */
    surges: number;
    /** The shots, the jets, the flights or the fans of this attack that came so far. */
    fired: number;
    /** How deep the larva is in the water: 0 on it, 1 deep. */
    deep: number;
    /** The length of its arm now, and its full length in this shot. */
    arm: number;
    armReach: number;
    /** The speed of the larva after a jet, in field units per second. */
    speedX: number;
    speedY: number;
    /** The mark of the hunt, or the place of the surge. */
    markX: number;
    markY: number;
    /** The place of Seven in the last tick, and his mean speed: the mark runs ahead of him with it. */
    sevenX: number;
    sevenY: number;
    leadX: number;
    leadY: number;
    /** The jerk of its hover to the side, and the ticks to the next one. */
    jerkX: number;
    jerkTicks: number;
    /** The strength of its wind now, from 0 to 1. */
    wind: number;
    skin: DragonflySkin | null;
  };
