import type { ClockMove, DeathwatchAttack } from "../content/deathwatch.ts";
import type { Point } from "./enemy-helpers.ts";
import type { BossParts, EnemyBase } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `deathwatch` and its things.

/** The barrel of the Deathwatch. See `sim/deathwatch-barrel.ts`. */
export type DeathwatchBarrel = {
  x: number;
  y: number;
  /** Its turn on the floor, in radians: 0 is along x. */
  turn: number;
  /** The time of its slow turns, in ticks. */
  swayTicks: number;
  /** The hit points of its staves, piece by piece. A piece with 0 is gone: there is a hole. */
  staves: number[];
  /** How hard it jolts now, from 1 (a knock) to 0. */
  jolt: number;
  /** False after the cork flew out. */
  bung: boolean;
};

/** The clock of the Deathwatch: its two hands, in hours (0 is up, 3 is to the right). See `sim/deathwatch-clock.ts`. */
export type DeathwatchClock = {
  long: number;
  short: number;
  /** The hours of the hands, and of the front of the beetle, at the start of the move now. */
  longFrom: number;
  shortFrom: number;
  bodyFrom: number;
  /** The move now, and the ticks since its start. */
  move: ClockMove;
  ticks: number;
  /** The moves that come after it. */
  next: ClockMove[];
  /** The rounds so far, and the beats in this round. */
  round: number;
  beats: number;
  /** The strikes of this round that are still to come, and the direction in which the gaps move on. */
  strikes: number;
  gap: number;
  shift: number;
};

/** A ring of shock of a strike of the clock. Its gaps are at the hour `gap`, and `DEATHWATCH.clock.ring.gaps` in all. */
export type StrikeRing = { radius: number; prevRadius: number; gap: number };

/**
 * The Deathwatch: the first mini boss of chapter 5, a giant deathwatch beetle. See `DEATHWATCH` in `content/deathwatch.ts` and
 * `sim/deathwatch.ts`. Its barrel, the hands of its clock, its cork and its pendulum are enemies of their own
 * (`DeathwatchPart`).
 */
export type Deathwatch = EnemyBase &
  BossParts & {
    kind: "deathwatch";
    /**
     * - "waiting": before its start.
     * - "entering": its barrel comes with the ground and lies still. Nothing hurts it.
     * - "noticing": it knocks from the inside. Nothing hurts it.
     * - "roaring": its head broke through the staves, and it cries out. Nothing hurts it.
     * - "raging": its cry of rage at the start of phase 2 and 3. Nothing hurts it.
     *
     * In the barrel:
     * - "inside": it waits for its next attack.
     * - "knocking": it knocks at the place where it comes out.
     * - "peeking": its head is out. It spits splinters, then it stays: its weak moment.
     * - "lovesick": Seven called it. It is in love: its long weak moment.
     * - "ducking": it goes back into the barrel.
     * - "listening": its feelers listen at the bung.
     * - "corking": the barrel turns its bung to Seven.
     * - "spouting": the wine spouts out, and the barrel turns.
     *
     * On the clock:
     * - "bursting": the barrel bursts, and the clock falls together. Nothing hurts it.
     * - "ticking": the hands go.
     * - "striking": the hands stand at the hour, and it strikes.
     *
     * In its flight:
     * - "tearing": it pulls itself off the clock. Nothing hurts it.
     * - "rising": it flies up to its line.
     * - "hovering": it waits for its next attack.
     * - "humming": it aims its ram.
     * - "ramming": it flies at Seven.
     * - "stuck": it is stuck in the floor. Its weak moment.
     * - "centering": it flies to the middle for its chime.
     * - "chiming": it throws its splinters as a clock.
     * - "boarding": it flies to the pendulum.
     * - "riding": it sits on the pendulum.
     * - "dizzy": its weak moment after the ride.
     * - "falling": it plays dead: it falls on its back. Nothing hurts it.
     * - "feigning": it lies still. A shot wakes it.
     * - "exposed": its leg twitched. Its longest weak moment.
     * - "waking": it jumps up and throws its rings.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "roaring"
      | "raging"
      | "inside"
      | "knocking"
      | "peeking"
      | "lovesick"
      | "ducking"
      | "listening"
      | "corking"
      | "spouting"
      | "bursting"
      | "ticking"
      | "striking"
      | "tearing"
      | "rising"
      | "hovering"
      | "humming"
      | "ramming"
      | "stuck"
      | "centering"
      | "chiming"
      | "boarding"
      | "riding"
      | "dizzy"
      | "falling"
      | "feigning"
      | "exposed"
      | "waking";
    /** The direction of its head (a unit vector). */
    aimX: number;
    aimY: number;
    /** The start and the end of its way now. */
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    /** The ticks to its next attack, the number of its attacks in this phase, and its attack now. */
    attackTicks: number;
    attacks: number;
    attack: DeathwatchAttack | null;
    /** The shots or the looks of its attack now so far. */
    fired: number;
    /** The place of the barrel where it knocks and comes out (`PLACES`), and how far its head is out (0 to 1). */
    place: number;
    out: number;
    /** True while it answers to Seven. */
    called: boolean;
    /** The hits of Seven at each place of the barrel while it listens. */
    knocks: number[];
    /** The turn of the barrel at the start of its attack, and the way of its turn. */
    turnFrom: number;
    turnBy: number;
    barrel: DeathwatchBarrel | null;
    clock: DeathwatchClock | null;
    rings: StrikeRing[];
    /** True after it played dead. */
    feigned: boolean;
  };

/** A thing in the fight with the Deathwatch that a stone can hit. See `sim/deathwatch-parts.ts`. */
export type DeathwatchPart = EnemyBase & {
  kind: "deathwatchpart";
  /** "waiting" before the start of the fight, "ready" while it does not hurt, "there" while it does. */
  state: "waiting" | "ready" | "there";
  /** The barrel, the long hand and the short hand of the clock, the cork, or the disc of the pendulum. */
  role: "barrel" | "long" | "short" | "cork" | "disc";
  /** The place of the last hit on it. */
  struck: Point | null;
  /** Its turn: the angle of a hand or of the chain, or the spin of the cork. */
  turn: number;
  /** Only the cork: its speed, and the edges that it hit. */
  speedX: number;
  speedY: number;
  bounces: number;
  /**
   * Only the disc: the side from which it swings now, the length of its chain, the number of the next length, and how wide
   * it swings (0 to 1).
   */
  side: number;
  length: number;
  swings: number;
  wide: number;
};
