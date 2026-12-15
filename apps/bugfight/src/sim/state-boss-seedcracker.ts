import type { BossParts, EnemyBase } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `seedcracker` and its things.

/**
 * The seed cracker: the mini boss of chapter 1. See `SEED_CRACKER` in `content/enemies.ts` and `sim/seedcracker.ts`.
 */
export type SeedCracker = EnemyBase &
  BossParts & {
    kind: "seedcracker";
    /**
     * - "waiting": over the field, before its start.
     * - "entering": it sits on its pile of grains, which comes with the ground, and cracks grains: it has not seen
     *   Seven. Nothing hurts it.
     * - "noticing": it sees Seven: it stares, drops its grain and gets furious. Nothing hurts it.
     * - "rising": it lifts off its pile and flies up to its line. Nothing hurts it.
     * - "roaring": it cries out. Nothing hurts it.
     * - "raging": its cry of rage at the start of phase 2 and 3. Nothing hurts it.
     * - "hovering": on its line, it follows Seven and waits for its next attack.
     * - "squeezing": it squeezes the seed in its jaws: a crack comes. Its head is down: the weak spot.
     * - "cracked": the seed cracked: its shards fly (a second fan in phase 3).
     * - "winding": it swings its head back: a toss comes.
     * - "tossed": its big seeds fly.
     * - "slamming": it rears up and slams its head against the roof: grains come.
     * - "shaking": the grains fall (a second row in phase 3).
     * - "crouching": it crouches and aims its leap: the mark shows where it lands.
     * - "leaping": it jumps to the mark. Its body does not hurt Seven in the air.
     * - "dazed": it landed with a ring of shards and is dazed: the weak spot.
     * - "returning": it flies back up to its line.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "hovering"
      | "squeezing"
      | "cracked"
      | "winding"
      | "tossed"
      | "slamming"
      | "shaking"
      | "crouching"
      | "leaping"
      | "dazed"
      | "returning";
    /** The ticks to its next attack, and the number of its attacks in this phase: its next attack follows it. */
    attackTicks: number;
    attacks: number;
    /** The fans or the rows of this attack that came so far. */
    fired: number;
    /** Its leap: where it started, and where it lands (the mark). Its way back goes from the mark to its line. */
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    /** How high it is in its leap: 0 on its line and on the floor, 1 at the top of its leap. */
    lift: number;
    /** How far it flew up from its pile in its entrance: 0 on the pile (it looks smaller), 1 on its line. */
    up: number;
  };

/** A big seed that the seed cracker tossed. See `BIG_SEED` in `content/enemies.ts` and `sim/bigseeds.ts`. */
export type BigSeed = EnemyBase & {
  kind: "bigseed";
  /** It flies from its toss until it leaves the field at the bottom. */
  state: "flying";
  /** Its speed in field units per second. */
  speedX: number;
  speedY: number;
  /** Its turn in radians: it spins. */
  spin: number;
};
