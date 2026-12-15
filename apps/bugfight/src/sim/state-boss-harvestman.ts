import type { BossParts, EnemyBase } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `harvestman` and its things.

/** A step of a leg of the harvestman: its foot lifts, hangs over its next place, and drops there. */
export type HarvestmanStep = {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  ticks: number;
  /** The foot drops after this number of ticks: until then, the mark shows its place. */
  warnTicks: number;
  /** The mark follows Seven until this tick. 0: its place is fixed from the start. */
  followTicks: number;
  /** A following mark stays this far to the side of Seven. */
  aside: number;
  /** The foot hurts in this radius when it comes down. */
  reach: number;
};

/** A leg that broke off: it lies on the ground, twitches, and then lies still. `x`, `y` are its middle. */
export type HarvestmanLostLeg = {
  x: number;
  y: number;
  /** The direction of the leg on the ground, from its broken end to its foot. */
  angle: number;
  /** Its next place: it trembles, then it jerks there from its place before. */
  fromX: number;
  fromY: number;
  fromAngle: number;
  toX: number;
  toY: number;
  toAngle: number;
  ticks: number;
};

/** One of the eight legs of the harvestman (`sim/harvestman-legs.ts`). */
export type HarvestmanLeg = {
  /** Its pair, from the front (0) to the back (3), and its side: 1 is the right one in the picture. */
  row: number;
  side: 1 | -1;
  /** The place of its foot on the ground, or the place under its foot in the air. */
  x: number;
  y: number;
  /** The height of its foot: 0 on the ground, 1 high in the air. */
  lift: number;
  step: HarvestmanStep | null;
  /** The ticks since its foot came down, and the radius in which it hurt then. */
  landedTicks: number;
  reach: number;
  /** The damage that its foot took: the leg that took the most breaks off first. */
  hurt: number;
  lost: HarvestmanLostLeg | null;
};

/** A sweep of the harvestman: a leg swings low around its body, from one angle to another one. */
export type HarvestmanSweep = {
  /** The number of its leg. */
  leg: number;
  /** The middle of the circle: the place of its body at the start. */
  x: number;
  y: number;
  fromAngle: number;
  toAngle: number;
  /** The low end of the leg covers the band between these two distances from the middle. */
  inner: number;
  outer: number;
  ticks: number;
};

/**
 * The harvestman: the second mini boss of chapter 3. This is its body: it hangs high over the field. Its feet are enemies
 * of their own (`HarvestmanFoot`). See `HARVESTMAN` in `content/harvestman.ts` and `sim/harvestman.ts`.
 */
export type Harvestman = EnemyBase &
  BossParts & {
    kind: "harvestman";
    /**
     * - "waiting": before its start.
     * - "entering": its legs stand at the sides as grass stems. They come with the ground. Nothing hurts it.
     * - "noticing": the stems tremble and get brown. Nothing hurts it.
     * - "descending": its body sinks down from over the camera, its feet step to their places. Nothing hurts it.
     * - "roaring": it cries out. Nothing hurts it.
     * - "raging": its cry of rage at the start of phase 2 and 3. Nothing hurts it.
     * - "strolling": it walks to its place over Seven: an attack comes.
     * - "stamping": one foot after the other stamps at the place of Seven.
     * - "sweeping": a long leg swings low across the field, after its mark.
     * - "walking": it walks over the field, its feet come down in a rhythm.
     * - "hunting": its body follows Seven, high over him.
     * - "plunging": its body drops.
     * - "springing": it jumps up again after its first drop.
     * - "sitting": its body sits low: its weak moment.
     * - "rising": its body gets up.
     * - "swelling": its stink glands swell.
     * - "squirting": drops of stink fly from its glands.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "descending"
      | "roaring"
      | "raging"
      | "strolling"
      | "stamping"
      | "sweeping"
      | "walking"
      | "hunting"
      | "plunging"
      | "springing"
      | "sitting"
      | "rising"
      | "swelling"
      | "squirting";
    /** The number of its attacks in this phase: its next attack follows it. */
    attacks: number;
    /** The stamps, sweeps, beats, drops or plunges of this attack that came so far. */
    fired: number;
    /** The height of its body over the ground. */
    height: number;
    /** Its next place. */
    targetX: number;
    targetY: number;
    legs: HarvestmanLeg[];
    sweeps: HarvestmanSweep[];
    /** The side from which its next sweep comes: 1 is the right one. */
    side: 1 | -1;
    /** Its walk: the way that it goes, point by point, and the ticks to its next beat. */
    way: { x: number; y: number }[];
    beatTicks: number;
    /** The way of the ground that still comes in its entrance: its feet are this much higher. */
    arrival: number;
    /** How much its body covers Seven, from 0 to 1: then the player sees through it. */
    over: number;
    /** The swelling of its stink glands, from 0 to 1. */
    glands: number;
  };

/**
 * A foot of the harvestman: a target in the field. It follows its leg (`Harvestman.legs`). See `HARVESTMAN_FOOT` and
 * `sim/harvestman-feet.ts`.
 */
export type HarvestmanFoot = EnemyBase & {
  kind: "harvestmanfoot";
  /** The number of its leg. */
  leg: number;
  /**
   * - "waiting": before the start.
   * - "calm": it hurts nobody, and no shot hurts it: in the entrance and in a cry.
   * - "air": high in the air: nothing touches it.
   * - "standing": it stands in the field. It hurts Seven, and shots at it count.
   * - "landing": it came down just now: it hurts in a wider circle.
   * - "sweeping": the low end of its leg runs across the field. It hurts Seven, and shots at it count.
   * - "falling": the leg broke off and falls.
   * - "twitching": the lost leg jerks on the ground. It hurts Seven. Shots fly over it.
   * - "still": the lost leg lies still and fades.
   */
  state:
    | "waiting"
    | "calm"
    | "air"
    | "standing"
    | "landing"
    | "sweeping"
    | "falling"
    | "twitching"
    | "still";
  /** The radius in which it hurts when it comes down. */
  reach: number;
  /** The direction of the low part of its leg, and the circles on it that hurt Seven. */
  aimX: number;
  aimY: number;
  line: { x: number; y: number; radius: number }[];
};
