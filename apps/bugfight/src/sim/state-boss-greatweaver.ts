import type { PhaseNumber } from "../content/enemies.ts";
import type { WeaverAttack } from "../content/greatweaver.ts";
import type { BossParts, EnemyBase, FloorWay, Side } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `greatweaver`, her web, her nets, her cocoons and her young.

/** A panel of her web. */
export type WeaverPanel = {
  /** The damage that it still takes before it tears. */
  strength: number;
  /** - "whole": she can run on it. - "open": a hole that she can mend. - "gone": it tore for good. */
  state: "whole" | "open" | "gone";
  /** The ticks since it tore or since she mended it. */
  ticks: number;
  /** It trembles after a hit: the ticks that are left. */
  shakeTicks: number;
};

/** A thread that she plucked: a wave runs along it, then it strikes. `ticks` below 0: it waits. */
export type WeaverString = {
  spoke: number;
  ticks: number;
  /** The length of the wave in ticks. */
  waveTicks: number;
  /** The pearls that it throws to each side when it strikes. */
  spray: number;
};

/** A ring that she plucked: two pulses run around it to `angle`, the angle of the place of Seven. */
export type WeaverRing = { part: number; angle: number; ticks: number; star: number };

/** The knot of a panel that answers a landing: it shines, then it throws pearls at `angle`. `ticks` below 0: it waits. */
export type WeaverAnswer = { panel: number; ticks: number; angle: number };

/** One of her feet. While `step` is not null, it is on its way to another thread. */
export type WeaverFoot = {
  x: number;
  y: number;
  /** How high it is, from 0 (it stands on a thread) to 1. */
  lift: number;
  step: {
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    ticks: number;
    all: number;
  } | null;
};

/** The lane of a rush: where it starts, its fixed direction, and its length. */
export type WeaverLane = { x: number; y: number; aimX: number; aimY: number; long: number };

/** The Great Weaver: the boss of chapter 8. See `GREAT_WEAVER` in `content/greatweaver.ts` and `sim/greatweaver.ts`. */
export type GreatWeaver = EnemyBase &
  BossParts<PhaseNumber> &
  FloorWay & {
    kind: "greatweaver";
    /**
     * - "waiting": before her start.
     * - "entering": the empty web comes with the ground and trembles, and she climbs up out of the shaft. Nothing hurts her.
     * - "noticing": she sees Seven. Nothing hurts her.
     * - "roaring": her first cry. Nothing hurts her.
     * - "raging": her cry of rage at the start of each next phase. Nothing hurts her.
     * - "standing": she waits on her thread, her head to Seven.
     * - "walking": she walks along the threads to another place. `next` tells what comes there.
     * - "plucking": she plays her harp.
     * - "ringing": she plucks the rings of her web.
     * - "bracing": the lane of her rush shows: the warning.
     * - "rushing": she runs along her lane.
     * - "braking": she slides to a stop.
     * - "panting": tired after her hunt: a weak moment.
     * - "hanging": she broke into a hole of her web: her weakest moment.
     * - "throwing": she throws nets or cocoons.
     * - "mending": she spins a new panel.
     * - "crouching": she gathers for her climb.
     * - "soaring": she hangs near the camera, her shadow hunts Seven, it stops, and she falls.
     * - "landed": she sits where she landed. Then she climbs again, or she stands.
     * - "pouring": her young leave her back.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "roaring"
      | "raging"
      | "standing"
      | "walking"
      | "plucking"
      | "ringing"
      | "bracing"
      | "rushing"
      | "braking"
      | "panting"
      | "hanging"
      | "throwing"
      | "mending"
      | "crouching"
      | "soaring"
      | "landed"
      | "pouring";
    /** The height of the hub of her web. */
    hub: number;
    /** The direction of her head: a unit vector. */
    aimX: number;
    aimY: number;
    /** How near she is to the camera, from 0 (on the web) to 1. */
    air: number;
    /** The number of her attacks so far in this phase: it chooses the next one. */
    attacks: number;
    next: WeaverAttack | "mend" | null;
    /** The places that she still walks to: along the strong threads, over the hub. */
    path: { x: number; y: number }[];
    /** What is left of her attack: the strokes, the rings, the rushes, the throws or the drops. */
    left: number;
    /** The number of the next stroke of her harp. */
    stroke: number;
    lane: WeaverLane | null;
    /** The panel that she mends. */
    mended: number;
    /** The hole that caught her last: it does not catch her again before she left it. -1: none. */
    caught: number;
    panels: WeaverPanel[];
    strings: WeaverString[];
    rings: WeaverRing[];
    answers: WeaverAnswer[];
    feet: WeaverFoot[];
    /** The ticks until her young sit on her back again. 0: they are there (from phase 4 on). */
    youngTicks: number;
    side: Side;
  };

/** A net of silk of the Great Weaver. */
export type WeaverNet = EnemyBase & {
  kind: "weavernet";
  /** - "flying": it flies in a bow to its place. - "lying": it hangs open on the web. - "fading": it goes. */
  state: "waiting" | "flying" | "lying" | "fading";
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
};

/** A cocoon of the Great Weaver. */
export type WeaverCocoon = EnemyBase & {
  kind: "weavercocoon";
  /** - "flying": it flies in a bow to its place. - "ripening": it hangs on the web and trembles. */
  state: "waiting" | "flying" | "ripening";
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
};

/** One of her young. */
export type Weaverling = EnemyBase & {
  kind: "weaverling";
  /**
   * - "running": in a pattern along the threads, out of the field.
   * - "scattering": it bursts out of a cocoon.
   * - "hunting": it runs at Seven.
   * - "leaving": it runs straight out of the field.
   */
  state: "waiting" | "running" | "scattering" | "hunting" | "leaving";
  aimX: number;
  aimY: number;
  /** In a pattern: its angle around the hub, the part of the way to the edge, and how fast it runs around, in radians a second. */
  angle: number;
  part: number;
  around: number;
  hub: number;
};
