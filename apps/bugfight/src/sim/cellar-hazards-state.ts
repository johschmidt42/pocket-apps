import type { CricketGroup, Toward, TrapKind } from "../content/mousetraps.ts";
import type { Point } from "./enemy-helpers.ts";

// The state of the two hazard levels of the cellar: the mousetraps (`mousetraps.ts`) and the candles (`candles.ts`). The
// traps and the candles are things, no enemies. `Attacks` in `state.ts` holds them at the kinds of the two levels.

/** The chain that runs now: each thing that snaps or that a trap knocks out makes it longer. */
export type TrapChain = {
  id: number;
  length: number;
  /** It ends after these ticks, if nothing more happens. */
  left: number;
};

export type Trap = {
  id: number;
  kind: TrapKind;
  /** The direction of its board: there its bait flies. */
  toward: Toward;
  /** It wakes up in the field and hops after Seven. */
  awake: boolean;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /**
   * - "falling": it comes from above, after `delay` ticks. - "lying": it lies there with open jaws. - "clicking": Seven flew
   *   over it, it snaps in a moment. - "rattling": it wakes up. - "hopping": it hops to the place `to` and rests there.
   * - "snapped": its bar is shut, and it flies in a moment. - "spinning": the lid turns and throws. - "flying": it flies
   *   with its speed, and it takes along what it meets. - "spent": it lies there and fades.
   */
  phase:
    | "falling"
    | "lying"
    | "clicking"
    | "rattling"
    | "hopping"
    | "snapped"
    | "spinning"
    | "flying"
    | "spent";
  ticks: number;
  delay: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** Its flight after the snap, in field units per second, and its turn in the air in radians. */
  speedX: number;
  speedY: number;
  turn: number;
  /** A cricket is in its bar. */
  caught: boolean;
};

/** A jam jar on the floor: the baits and the traps bounce off it. */
export type Jar = { id: number; x: number; y: number; prevX: number; prevY: number };

/** The paw of the mouse over the field. */
export type Paw = {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** What it wants: Seven, or a place with traps or with the cheese. */
  aim: "seven" | Point;
  /** The direction to its arm: 0 is down, a quarter turn is to the right. */
  turn: number;
  follow: number;
  lock: number;
  /**
   * - "follow": only its shadow moves over the floor. - "lock": the mark: here it hits. - "down": it lies on the floor.
   * - "lift": it goes up again. - "caught": the giant trap has it.
   */
  phase: "follow" | "lock" | "down" | "lift" | "caught";
  ticks: number;
};

/** The level of the mousetraps. */
export type TrapFloor = {
  /** - "run": the floor runs, and one stretch comes after the other. - "finale": it stands still. - "end": it is over. */
  phase: "run" | "finale" | "end";
  /** The number of the stretch now. -1 before the first one. */
  stretch: number;
  /** The ticks since the start of the stretch or of the phase. */
  ticks: number;
  /** The speed of the floor, its whole way, and its way in this stretch. */
  speed: number;
  travelled: number;
  way: number;
  /** The rows of the stretch that came already, and its strokes and crickets that came. */
  rows: number;
  strokes: number;
  thieves: readonly CricketGroup[];
  traps: Trap[];
  jars: Jar[];
  paws: Paw[];
  /** The ticks until the next stroke of the finale. */
  pause: number;
  chain: TrapChain | null;
  /** The number of all chains, and the longest one. */
  chains: number;
  longest: number;
  /** The ticks in which the words of a great chain still show. */
  wordTicks: number;
  /** True in a tick in which a trap caught Seven. */
  bitten: boolean;
};

/** A candle on the wheel. */
export type Candle = {
  /** Its number on the wheel, from 0. */
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The size of its flame, from 0 (it is out) to 1. */
  flame: number;
  /** Nothing puts it out in these ticks. */
  safeTicks: number;
  /** How far the flame leans in the air, as a vector of at most the length 1. */
  leanX: number;
  leanY: number;
};

/** A draft out of a crack in a wall. */
export type Draft = { id: number; side: -1 | 1; y: number; ticks: number };

/** A drop of water that falls from the vault to this place. */
export type VaultDrop = { id: number; x: number; y: number; ticks: number; hitPoints: number };

/** The level of the candles. */
export type Chandelier = {
  /** The turn of the wheel, in radians. */
  angle: number;
  candles: Candle[];
  /** The numbers of the next things in their lists. */
  nextMoths: number;
  nextDraft: number;
  nextDrop: number;
  nextChime: number;
  drafts: Draft[];
  drops: VaultDrop[];
  /** The ticks with no flame: the dark comes. */
  darkTicks: number;
  /** True in a tick in which the dark bites, or a drop falls on Seven. */
  bitten: boolean;
  /**
   * The end of the level. - null: before the great gust. - "gust": it comes and blows. - "again": the player lights the
   * candles again. - "blaze": the last picture.
   */
  finale: { phase: "gust" | "again" | "blaze"; ticks: number } | null;
};
