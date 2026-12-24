import type { BossParts, EnemyBase, FloorWay, Side } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `count`, the herald moths and the small bats of his fight.

/** A part of a ring of sound that a living moth swallowed: its direction from the middle, and its half width in radians. */
export type SoundGap = { angle: number; half: number };

/** A ring of sound of the Count: it grows from the place of his cry. */
export type SoundRing = {
  x: number;
  y: number;
  radius: number;
  gaps: SoundGap[];
  /** The ids of the moths that the ring passed. */
  passed: number[];
  /** True after it met Seven or the dust: its echo is on the way. */
  echoed: boolean;
};

/** The dust of a dead moth: it hangs in the air. */
export type CountDust = { x: number; y: number; ticks: number };

/** A lane of the colony: across the field (at the height `at`) or down (at the place `at`). */
export type BatLane = {
  axis: "across" | "down";
  at: number;
  /** The side from which the bats come: 1 is the right side. A lane down comes from the top. */
  side: Side;
  /** The ticks since its mark came. */
  ticks: number;
  /** True after its bats came. */
  sent: boolean;
};

/**
 * The Count: the second mini boss of chapter 8. See `THE_COUNT` in `content/count.ts` and `sim/count.ts`. His front (his
 * head) points along his aim: at rest, down the screen to Seven.
 */
export type Count = EnemyBase &
  BossParts &
  FloorWay & {
    kind: "count";
    /**
     * - "waiting": before his start.
     * - "entering": he hangs from the bridge of stone, wrapped in his cape. Nothing hurts him.
     * - "noticing": an ear turns, an eye opens. Nothing hurts him.
     * - "rising": he throws his cape open. Nothing hurts him.
     * - "roaring", "raging": his cries. Nothing hurts him.
     * - "hovering": he flies on his line and waits for his next attack.
     *
     * The echo:
     * - "inhaling": he breathes in and turns his ears.
     * - "crying": the ring runs. He listens.
     * - "pointing": he heard an echo. The mark is fixed.
     * - "striking": he dives at the mark.
     * - "landing": the short rest after a strike or a lunge.
     * - "puzzled": no echo came back. A weak moment.
     *
     * The cape:
     * - "wrapping", "closed": he is wrapped in his cape. Nothing hurts him.
     * - "sweeping": he throws his cape open, and the drops fly.
     * - "bared": his chest is bare.
     *
     * The swoop:
     * - "leaving": he flies out over the top edge.
     * - "shadowing": only his shadow is in the field.
     * - "swooping": he comes along the curve.
     *
     * The hunt (phase 2):
     * - "tracking": he aims at Seven.
     * - "lunging": he darts through the place of Seven.
     * - "panting": he is out of breath. A weak moment.
     *
     * The colony (phase 2):
     * - "calling": he calls his family.
     *
     * The roof (phase 3):
     * - "climbing": he flies up to the roof.
     * - "hanging": he hangs near the camera, and listens to his ring.
     * - "loosening": he heard an echo. His shadow lies on the mark.
     * - "falling": he falls on the mark.
     * - "kneeling": he landed. A weak moment.
     *
     * The dust of a moth:
     * - "reeling": he has the dust in his nose and loses his way.
     * - "stunned": he hit a pillar. His great weak moment.
     *
     * - "returning": he flies back to his line.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "hovering"
      | "inhaling"
      | "crying"
      | "pointing"
      | "striking"
      | "landing"
      | "puzzled"
      | "wrapping"
      | "closed"
      | "sweeping"
      | "bared"
      | "leaving"
      | "shadowing"
      | "swooping"
      | "tracking"
      | "lunging"
      | "panting"
      | "calling"
      | "climbing"
      | "hanging"
      | "loosening"
      | "falling"
      | "kneeling"
      | "reeling"
      | "stunned"
      | "returning";
    /** The direction of his head (a unit vector). */
    aimX: number;
    aimY: number;
    /** The ticks to his next attack, and the number of his attacks in this phase. */
    attackTicks: number;
    attacks: number;
    /** The cries, the sweeps, the swoops or the lunges of this attack that came so far. */
    fired: number;
    /** The side of the sweep or of the swoop now. */
    side: Side;
    /** The place that he heard, or at which he aims, or where he falls. */
    markX: number;
    markY: number;
    /** True if the echo came from the dust of a moth. */
    fooled: boolean;
    rings: SoundRing[];
    dust: CountDust[];
    lanes: BatLane[];
    /** The hits that each pillar took (`THE_COUNT.pillars`), and the pillar of his crash now. */
    pillars: number[];
    pillar: number;
    /** The ticks to the next herald moth. */
    mothTicks: number;
    /** True if the last hit was on a wing (`countDamage()` reads it). */
    wingHit: boolean;
  };

/** A herald moth: it flutters across the field. See `COUNT_MOTH` in `content/count.ts` and `sim/count-guests.ts`. */
export type CountMoth = EnemyBase & {
  kind: "countmoth";
  state: "waiting" | "fluttering";
  /** The side to which it flies, the height of its way, and a number of its own for its sway. */
  side: Side;
  line: number;
  own: number;
  /** True after the Count ate it: it is gone without its dust. */
  eaten: boolean;
};

/** A small bat of the colony. See `COUNT_BAT` in `content/count.ts` and `sim/count-guests.ts`. */
export type CountBat = EnemyBase & {
  kind: "countbat";
  state: "waiting" | "streaming";
  axis: BatLane["axis"];
  /** The middle of its lane, its place beside it, and the side from which it comes. */
  lane: number;
  aside: number;
  side: Side;
  /** Its way along the lane so far. It starts under 0: out of the field. */
  along: number;
  aimX: number;
  aimY: number;
};
