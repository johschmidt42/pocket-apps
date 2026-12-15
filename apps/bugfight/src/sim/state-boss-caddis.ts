import type { CaddisAttack, CaddisLook } from "../content/caddis.ts";
import type { Circle, Point } from "./enemy-helpers.ts";
import type { BossParts, EnemyBase } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `caddis` and its things.

/** A place in the house of the Master Builder: the look of its piece (null: a hole), its life, and the ticks since it sits there. */
export type CaddisPiece = { look: CaddisLook | null; hitPoints: number; fitTicks: number };

/**
 * The Master Builder: the second mini boss of chapter 4, a giant caddisfly larva. This is its head. The columns of its
 * house are enemies of their own (`CaddisPart`). See `CADDIS` in `content/caddis.ts` and `sim/caddis.ts`.
 */
export type Caddis = EnemyBase &
  BossParts & {
    kind: "caddis";
    /**
     * - "waiting": over the field, before its start.
     * - "entering": its house lies on the gravel. Its head comes out, and it fits one more piece. Nothing hurts it.
     * - "noticing": it sees Seven. Nothing hurts it.
     * - "rising": it pulls its head in and crawls to its line. Nothing hurts it.
     * - "roaring": it cries out. Nothing hurts it.
     * - "raging": its cry of rage at the start of phase 2 (it builds its house again) and 3 (its house bursts).
     * - "crawling": it crawls along its line with its house.
     * - "turning": it turns round with its house.
     * - "mending": it pulls pieces out of the water and puts them on its house.
     * - "winding": it lifts a thing over its head: a throw comes.
     * - "throwing": it throws.
     * - "tucking": it pulled its head in: the lane of its roll shows.
     * - "rolling": it rolls as a log.
     * - "knocking": it knocked against the edge of the field and swings round into its next way.
     * - "dizzy": its weak moment after its roll, and after its whirl.
     * - "spinning": it spins its net.
     * - "building": it builds behind its net.
     * - "wrecking": it swings the lead on its thread through the field.
     * - "swimming": without a house: it swims and waits for its next attack.
     * - "coiling": the wave of its next dart shows.
     * - "darting": it darts along the wave.
     * - "panting": its weak moment after its darts.
     * - "backing": it turns its back to Seven.
     * - "kicking": it kicks up gravel.
     * - "capping": it crawls under a bottle cap.
     * - "hiding": it sits in the cap and throws pebbles.
     * - "dazed": the fire knocked the cap off: its weak moment.
     * - "shelling": it puts a snail shell on.
     * - "whirling": it spins across the field as a top.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "crawling"
      | "turning"
      | "mending"
      | "winding"
      | "throwing"
      | "tucking"
      | "rolling"
      | "knocking"
      | "dizzy"
      | "spinning"
      | "building"
      | "wrecking"
      | "swimming"
      | "coiling"
      | "darting"
      | "panting"
      | "backing"
      | "kicking"
      | "capping"
      | "hiding"
      | "dazed"
      | "shelling"
      | "whirling";
    /** The direction from the end of its house to its head (a unit vector). `x` and `y` are the place of its head. */
    aimX: number;
    aimY: number;
    /** How far its head is out of its house, from 0 to 1. */
    out: number;
    /** The turn of its house around its length, and the turn that it goes to (radians). */
    roll: number;
    rollTo: number;
    /** The places of its house: row after row, each one from its head to its end. */
    pieces: CaddisPiece[];
    /** The pieces that a shot broke off in this tick: they fall into the water in the next one. */
    fallen: { look: CaddisLook; x: number; y: number }[];
    /** The damage through the holes of the row in front, and the ticks since the first one. */
    openDamage: number;
    openTicks: number;
    /** The ticks to its next attack, the number of its attacks in this phase, and its attack now. */
    attackTicks: number;
    attacks: number;
    attack: CaddisAttack | null;
    /** True if it mended its house since its last attack. */
    mended: boolean;
    /** The stones, darts or fans of this attack that came so far. */
    fired: number;
    /** The thing that it holds over its head, or null. */
    holds: CaddisLook | null;
    /** The place of Seven that its throw aims at. It is fixed at the end of the warning. */
    markX: number;
    markY: number;
    /** Its way: of its roll (the middle of its house), of its marble, or of its dart. And the next point of it. */
    path: Point[];
    leg: number;
    /** The direction of its head at the start of a turn, in radians. */
    turnFrom: number;
    /** Without its house: what it wears, and the hit points of it. */
    hat: "cap" | "shell" | null;
    hatLife: number;
    /** Its speed while it whirls, and its turn as a top (radians). */
    speedX: number;
    speedY: number;
    spin: number;
  };

/** A column of the house of the Master Builder, or a part of its soft body: a target. See `sim/caddis-parts.ts`. */
export type CaddisPart = EnemyBase & {
  kind: "caddispart";
  /**
   * - "waiting": before the start.
   * - "calm": it hurts nobody, and nothing hurts it: in the entrance and the cries.
   * - "piece": the piece in front catches the shots.
   * - "hole": the piece in front is gone: the soft body shows.
   * - "body": it has no house.
   * - "hidden": it sits in its snail shell.
   */
  state: "waiting" | "calm" | "piece" | "hole" | "body" | "hidden";
  /** Its column: 0 is at the head. */
  column: number;
  /** True in the weak moments of its boss. */
  open: boolean;
  /** True while a touch of it does not hurt Seven. */
  harmless: boolean;
  /** The middle of the tube in its column: a circle that hurts Seven too. Null without a house. */
  tube: Circle | null;
  /** Without a house: the direction from the part before it (the head first) to it, in radians. The body follows as a chain. */
  angle: number;
};

/** A thing in the water, or in the air, in the fight with the Master Builder. See `sim/caddis-things.ts`. */
export type CaddisThing = EnemyBase & {
  kind: "caddisthing";
  look: CaddisLook;
  /**
   * - "flying": a shot broke it off the house: it flies in an arc into the water. It hurts nobody.
   * - "drifting": it lies in the water, and the brook takes it along. It hurts nobody.
   * - "reeling": a thread of silk pulls it to the house. It hurts nobody.
   * - "hopping": a skipping stone. It hurts where it lands.
   * - "looping": a button flies its loop and comes back.
   * - "bouncing": the marble.
   * - "hanging": the lead hangs at the end of its swing, on its thread. The thread gets longer or shorter.
   * - "sweeping": the lead sweeps through its arc.
   * - "flung": the lead flies off its thread at Seven.
   */
  state:
    | "flying"
    | "drifting"
    | "reeling"
    | "hopping"
    | "looping"
    | "bouncing"
    | "hanging"
    | "sweeping"
    | "flung";
  /** Its start and the end of its way. For a loop, the end is its farthest point. */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** The points of its way (a stone: its landings; the marble: its bounces), and the next one of them. */
  path: Point[];
  leg: number;
  /** How high it is: 0 in the water, 1 high in the air. */
  high: number;
  /** Its turn, and its turn in a second (radians). */
  spin: number;
  turning: number;
  /** The side of its loop: 1 or -1. */
  side: number;
  /** The place in the house that it is for (`Caddis.pieces`). */
  slot: number;
  /** The speed of the brook for it, in units per second. */
  drift: number;
  /** The swing of the lead on its thread, or null. */
  swing: LeadSwing | null;
};

/**
 * A swing of the lead of the Master Builder (`sim/caddis-wreck.ts`): the length of its thread now and in the sweep, and the
 * angles of its arc in radians, from straight down to the right.
 */
export type LeadSwing = { long: number; goal: number; from: number; to: number };

/** A piece of a net of the Master Builder. See `CADDIS_NET` and `sim/caddis-nets.ts`. */
export type CaddisNet = EnemyBase & {
  kind: "caddisnet";
  /**
   * - "spinning": the threads run across: it stops nothing.
   * - "hanging": it stops shots and Seven. It hurts nobody.
   */
  state: "spinning" | "hanging";
  /** Its place in the net, from the left. */
  place: number;
};
