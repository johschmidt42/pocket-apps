import type { FrostSide, FrostWarm } from "../content/frost.ts";
import type { GuestBook } from "./greenhouse-hazards-state.ts";

// The state of the level "The First Frost" (`frost.ts`). The ice and the warm things are things, no enemies. A frozen pest is
// a known enemy in a cocoon of ice (`cocoons.ts`, `ice`).

/** The ice on one plate of the field (`frost-plates.ts`). */
export type IcePlate = {
  /** From 0 (no ice) to 1 (full). */
  growth: number;
  hitPoints: number;
  hitTicks: number;
  /** The direction in which the ice grows over it, in radians. */
  way: number;
  /** No ice grows here for this time. */
  bareTicks: number;
  /** Greater than 0 while a cold breath runs over it: it grows at once. */
  breath: number;
};

/** A pest over the ice. `ticks`: how long it is over it. `frozen`: how long it is in it, or null. */
export type FrozenPest = { id: number; ticks: number; frozen: number | null; warmTicks: number };

export type IceShard = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  speedX: number;
  speedY: number;
  ticks: number;
};

/** A lantern or a glowing ember that sinks through the field. */
export type WarmThing = {
  id: number;
  kind: FrostWarm["kind"];
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  homeX: number;
  age: number;
  hitPoints: number;
  hitTicks: number;
};

export type Frost = {
  plates: IcePlate[];
  pests: FrozenPest[];
  shards: IceShard[];
  warm: WarmThing[];
  /** The clock of the lists, in ticks. */
  clock: number;
  nextWave: number;
  nextWarm: number;
  /** The cold breath now: below 0, its ticks count the warning down. `at`: the place on its side. */
  breath: { side: FrostSide; at: number; ticks: number } | null;
  /** How cold Seven is, from 0 to 1. */
  chill: number;
  bitten: boolean;
  chain: { count: number; ticks: number; key: number };
  /** All frozen pests that burst. */
  burst: number;
  book: GuestBook;
  /** The ticks since the first light of the sun, or null. `broken`: true after all ice broke. */
  sunTicks: number | null;
  broken: boolean;
  endTicks: number | null;
};

/**
 * The events of the level: a stone cracks a plate, plates break (`count` of them in one piece), a pest freezes, gets free or
 * bursts (`count`: in this chain), a cold breath warns and blows, a warm thing comes, is hit and bursts, Seven gets cold, and
 * the sun comes up and breaks the ice.
 */
export type FrostEvent =
  | { type: "frost-break"; x: number; y: number; count: number }
  | { type: "frost-shatter"; x: number; y: number; count: number; key: number }
  | { type: "frost-warn" | "frost-breath"; x: number; y: number; side: FrostSide }
  | {
      type:
        | "frost-crack"
        | "frost-freeze"
        | "frost-free"
        | "frost-warm"
        | "frost-warm-hit"
        | "frost-warm-bursts"
        | "frost-bite"
        | "frost-sun"
        | "frost-thaw";
      x: number;
      y: number;
    };
