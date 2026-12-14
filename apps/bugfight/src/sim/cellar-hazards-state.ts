import type { Toward, TrapKind } from "../content/mousetraps.ts";
import type { CricketGroup } from "../content/mousetraps.ts";

// The state of the two hazard levels of the cellar: the mousetraps (`mousetraps.ts`) and the candles (`candles.ts`). The
// traps and the candles are things, no enemies. `Attacks` in `state.ts` holds them at the kinds of the two levels.

/** A chain of traps: each trap sets off the next ones. */
export type TrapChain = {
  id: number;
  /** All traps and crickets of it. */
  length: number;
  /** The number of its picture, and how many traps of this picture are in it. */
  picture: number;
  traps: number;
  /** True if a weapon of Seven started it: only then it can be a full chain. */
  shot: boolean;
};

export type Trap = {
  id: number;
  kind: TrapKind;
  /** The direction of its throw as it lands. The one of a lid turns (`towardNow()`). */
  toward: Toward;
  picture: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /**
   * - "falling": it comes from above, after `delay` ticks. - "lying": it lies there with open jaws. - "rattling": it wakes
   *   up, after `delay` ticks it hops. - "hopping": it hops to the place `to` and rests there.
   * - "snapped": its bar is shut, and its bait flies in a moment. - "spent": it jumps, turns and lies there.
   */
  phase: "falling" | "lying" | "rattling" | "hopping" | "snapped" | "spent";
  ticks: number;
  delay: number;
  /** The ticks since it landed, until it snaps. */
  floorTicks: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  chain: TrapChain | null;
};

/** A jam jar on the floor: a wall for the baits and for the stones. */
export type Jar = {
  id: number;
  x: number;
  y: number;
  /** The ticks since it began to fall, and since it left (null before). */
  ticks: number;
  delay: number;
  leaving: number | null;
};

/** The level of the mousetraps. */
export type TrapFloor = {
  /** The number of the picture now. -1 before the first one. */
  picture: number;
  /**
   * - "rest": the floor is clear, and the next picture comes after `left` ticks. - "set": the traps lie there. - "loose":
   *   the traps that are left wake up and hop. - "end": after the last picture.
   */
  phase: "rest" | "set" | "loose" | "end";
  ticks: number;
  left: number;
  traps: Trap[];
  jars: Jar[];
  /** The number of the last chain. */
  chains: number;
  /** The crickets that come: each group after its ticks. The hungry ones want the cheese of the traps. */
  thieves: { left: number; group: CricketGroup; hungry: boolean }[];
  /** The ticks in which the words of a full chain still show, and the number of the full chains. */
  wordTicks: number;
  full: number;
  /** The last chain of a weapon of Seven, and the tick in which it started. */
  burst: { chain: TrapChain; tick: number } | null;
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
