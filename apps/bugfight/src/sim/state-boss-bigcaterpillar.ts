import type { BossParts, EnemyBase } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `bigcaterpillar` and its things.

/**
 * The big caterpillar: a boss. See `BIG_CATERPILLAR` in `content/enemies.ts` and `sim/bigcaterpillar.ts`.
 */
export type BigCaterpillar = EnemyBase &
  BossParts & {
    kind: "bigcaterpillar";
    /**
     * - "waiting": over the field, before its start.
     * - "entering": the tree comes, then its leaf comes down to its place, and it eats on. Nothing hurts it.
     * - "noticing": it sees Seven: it stops, stares, and gets furious. Nothing hurts it.
     * - "roaring": it rears up and cries out. Nothing hurts it.
     * - "eating": it eats its leaf: its head is down, and its skin takes little damage.
     * - "rearing": it lifts its head: a spit comes. Its head is up: the weak spot.
     * - "spitting": it spat a fan of drops, and its head is still up.
     * - "raging": its short cry of rage at the start of phase 2 and 3. Nothing hurts it.
     * - "calling": it calls small caterpillars (from phase 2 on). Its head is up: the weak spot.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "roaring"
      | "eating"
      | "rearing"
      | "spitting"
      | "raging"
      | "calling";
    /** The ticks to its next spit, and to its next ball of frass (only in phase 3). */
    spitTicks: number;
    frassTicks: number;
    /** The phase of its rocking to and fro, in radians: it starts at its place, at 0. */
    rock: number;
    /** The angle of its twig now, in radians: 0 hangs straight down, more than 0 swings to the right. */
    swing: number;
    /** The ticks to its next call, and the number of its calls (the places of the small caterpillars follow it). */
    callTicks: number;
    calls: number;
    /** The ticks to the next lightning of the storm of its fight (`storm` in `BIG_CATERPILLAR`). */
    lightningTicks: number;
  };
