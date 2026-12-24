import type { WatchmanFeeler } from "../content/watchman.ts";
import type { BossParts, EnemyBase } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `watchman` and the crystals of his hall.

/** What the Watchman hears now: Seven, or a crystal that rings (its number). */
export type WatchmanNoise = { x: number; y: number; crystal: number | null };

/** A ring of sound of his echo: it runs over the floor. `met`: it found Seven, or it ran past him in the shade.
 * `answered`: the crystals that it hit. */
export type WatchmanRing = {
  x: number;
  y: number;
  radius: number;
  met: boolean;
  answered: number[];
};

/** A place where a ring found Seven: crystals burst out of the floor there after `ticks`. Below 0, they stand. */
export type WatchmanBurst = { x: number; y: number; ticks: number };

/**
 * The Blind Watchman: the first mini boss of chapter 8. See `WATCHMAN` in `content/watchman.ts` and `sim/watchman.ts`. His
 * front (his head) points along his aim: at rest, down the screen to Seven.
 */
export type Watchman = EnemyBase &
  BossParts & {
    kind: "watchman";
    /**
     * - "waiting": before his start.
     * - "entering": he comes with the ground and sits on his post. He hears nothing. Nothing hurts him.
     * - "noticing": he hears the wings of Seven, and taps on a crystal. Nothing hurts him.
     * - "roaring", "raging": his cries. Nothing hurts him.
     * - "standing": he stands on his post and waits for his next attack.
     * - "listening": his feelers point at the noise. At the end, the aim is fixed.
     * - "charging": he runs at the noise.
     * - "braking": he brakes after his run.
     * - "bumped": a silent crystal stopped him: he is dizzy for a moment.
     * - "stunned": a crystal broke on his head: he lies on his back. His weak moment.
     * - "returning": he walks back to his post.
     * - "stomping": he stomps, and stones fly at the noise.
     * - "groping": he walks through the field and searches with his feelers.
     * - "echoing": he stomps, and rings of sound run over the floor.
     * - "toppling": he screams until all crystals ring.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "roaring"
      | "raging"
      | "standing"
      | "listening"
      | "charging"
      | "braking"
      | "bumped"
      | "stunned"
      | "returning"
      | "stomping"
      | "groping"
      | "echoing"
      | "toppling";
    /** The direction of his head (a unit vector). */
    aimX: number;
    aimY: number;
    /** The ticks to his next attack, the number of his attacks in this phase, and the repeats of this attack so far. */
    attackTicks: number;
    attacks: number;
    fired: number;
    /** The attack that he listens for. */
    next: "charge" | "stomp";
    /** The noise of the shots of Seven, from 0 (silent) to 1. */
    noise: number;
    /** What he hears now, or null. While he runs or stomps, it is the aim of the attack. */
    heard: WatchmanNoise | null;
    /** The time that he listens this time, and that he lies on his back or is dizzy, in seconds. */
    listenSeconds: number;
    openSeconds: number;
    /** True in his rampage: he runs from one crystal to the next. */
    rampage: boolean;
    /** True after the feint of this attack: his next run is real. */
    feinted: boolean;
    /** The turn of the first star of stones that his legs kick, in radians. */
    kickTurn: number;
    /** The number of the crystals that broke in the rampage. */
    broken: number;
    /** The start and the end of his way now, for `moveOnWay()`, and his speed in a charge. */
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    speed: number;
    /** The steps of his legs so far, in full steps. */
    gait: number;
    /** His feelers now: they follow the wanted pose softly. */
    right: WatchmanFeeler;
    left: WatchmanFeeler;
    /** The rings of his echo, and the places where crystals burst out of the floor. */
    rings: WatchmanRing[];
    bursts: WatchmanBurst[];
  };

/** A large crystal of the hall of the Watchman (`sim/watch-crystals.ts`). */
export type WatchCrystal = EnemyBase & {
  kind: "watchcrystal";
  /**
   * - "waiting": before its start.
   * - "standing": it stands on the floor (in the arrival, it comes with the ground).
   * - "gone": it is broken. Only its stump is there. Nothing hits it.
   * - "growing": a new crystal grows. Nothing hits it.
   */
  state: "waiting" | "standing" | "gone" | "growing";
  /** The number of its place in `WATCH_CRYSTAL.places`. */
  place: number;
  /** How near the stones are to make it ring, from 0 to 1. */
  load: number;
  /** The ticks that it still rings: 0 is silent. `rang`: the tick of the game in which it began to ring last. */
  ringTicks: number;
  rang: number;
  /** The rings of splinters that its stump still throws, and the splinters of each one. */
  pulses: number;
  pulse: number;
};
