import type { BossParts, EnemyBase } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `centipede` and its things.

/** A point of a way of the giant centipede: `up` is the height there, 1 on the floor and 0 under the leaves. */
export type WayPoint = { x: number; y: number; up: number };

/**
 * The way of the head of the giant centipede (`sim/centipede-ways.ts`), from its oldest point to its newest. `at` is the
 * way from the start. Its body lies on the part behind its head, its next way is in front of it.
 */
export type Track = (WayPoint & { at: number })[];

/** A hole in the leaves where the giant centipede dug in or burst out, and the ticks since then. */
export type LeafHole = { x: number; y: number; ticks: number };

/**
 * The giant centipede: the second mini boss of chapter 2. This is its head. Its segments are enemies of their own
 * (`CentipedeSegment`). See `CENTIPEDE` in `content/centipede.ts` and `sim/centipede.ts`.
 */
export type Centipede = EnemyBase &
  BossParts & {
    kind: "centipede";
    /**
     * - "waiting": over the field, before its start.
     * - "entering": it lies curled up in a heap of dead leaves, which comes with the ground, and gnaws at a leaf. Nothing
     *   hurts it.
     * - "noticing": it sees Seven. Nothing hurts it.
     * - "rising": it uncurls and runs out of the heap to its place. Nothing hurts it.
     * - "roaring": it rises and cries out. Nothing hurts it.
     * - "raging": its cry of rage at the start of phase 2 and 3. Nothing hurts it.
     * - "returning": after a cry of rage, it crawls back to its place. Its body does not hurt Seven.
     * - "crawling": it crawls to its place over Seven: an attack comes.
     * - "tensing": it trembles before its run: the mark shows its way.
     * - "running": it winds across the field.
     * - "rearing": its front part rises, its claws open: its weak moment until the end of the venom.
     * - "spitting": it spits its fans and its whip of venom.
     * - "gaping": it is out of breath after the venom.
     * - "eyeing": the mark of its ring follows Seven.
     * - "circling": it runs the ring.
     * - "closing": the ring gets tight.
     * - "biting": its claws clash in the middle of the ring.
     * - "reeling": it missed: it crawls up to its place, dizzy from its circles. Its body does not hurt Seven.
     * - "dizzy": it sways at its place: its weak moment.
     * - "digging": its head goes down into the leaves.
     * - "hunting": under the leaves, it follows Seven.
     * - "lurking": it is under the mark.
     * - "bursting": it bursts out of the leaves.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "returning"
      | "crawling"
      | "tensing"
      | "running"
      | "rearing"
      | "spitting"
      | "gaping"
      | "eyeing"
      | "circling"
      | "closing"
      | "biting"
      | "reeling"
      | "dizzy"
      | "digging"
      | "hunting"
      | "lurking"
      | "bursting";
    /** The number of its attacks in this phase: its next attack follows it. */
    attacks: number;
    /** The fans, the drops of its whip or the bursts of this attack that came so far. */
    fired: number;
    /** Its way, and the place of its head on it. */
    track: Track;
    crawled: number;
    /** Its speed now, in field units per second. */
    speed: number;
    /** The way of the ground that still comes in its entrance: its whole body is this much higher. */
    lift: number;
    /** The direction of its head (a unit vector). */
    aimX: number;
    aimY: number;
    /** The height of its head: 1 on the floor, 0 under the leaves. */
    up: number;
    /** How far its front part is raised to the camera, from 0 to 1. */
    raised: number;
    /** The segments of its body that it has now. */
    segments: number;
    /** The mark of its burst, or the middle of its ring. */
    markX: number;
    markY: number;
    /** The ring of its coil: its radius, the side to which it runs, the angle of its head, and of its gap. */
    ring: { radius: number; turn: number; angle: number; gap: number } | null;
    /** True if its coil hurt Seven: then it is not dizzy. */
    caught: boolean;
    /** The wave of its spines in its run: the ticks since its start, or -1. */
    spineTicks: number;
    /** The holes in the leaves. */
    holes: LeafHole[];
  };

/**
 * A segment of the body of the giant centipede. Its back is armor. See `CENTIPEDE_SEGMENT` and `sim/centipede-body.ts`.
 */
export type CentipedeSegment = EnemyBase & {
  kind: "centipedesegment";
  /**
   * - "waiting": out of sight: before the start, or under the leaves. Nothing touches it.
   * - "calm": it does not hurt Seven: in the entrance, in a cry, and on the way back up.
   * - "crawling": it hurts Seven.
   */
  state: "waiting" | "calm" | "crawling";
  /** Its place in the body: 0 is the first one behind the head. */
  place: number;
  /** True for the last segment: it has the two long tail legs. They grow when it becomes the last one. */
  tail: boolean;
  aimX: number;
  aimY: number;
  /** Its height: 1 on the floor, 0 under the leaves. And how far it is raised with the front part. */
  up: number;
  raised: number;
  /** The glow of its legs before they shed their spines, from 0 to 1. */
  glow: number;
  /** The steps of its legs so far, in turns. They come from the way that it went: its feet do not slide. */
  gait: number;
};
