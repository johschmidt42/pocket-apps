import type { EnemyBase, Side } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): three pests of the greenhouse (chapter 6). See `content/pests.ts`.

/** A fungus gnat. See `FUNGUS_GNAT` in `content/pests.ts` and `sim/fungusgnats.ts`. */
export type Fungusgnat = EnemyBase & {
  kind: "fungusgnat";
  /**
   * - "waiting": in the soil, until a column takes it.
   * - "warning": still in the soil: the crumbs jump over it. It rises after `delayTicks`.
   * - "rising": up through the field in its column, with a dance from side to side.
   * - "turning": at the top, in a curve to its place.
   * - "hovering": it dances at its place.
   * - "quivering": the warning of its dive.
   * - "diving": in a straight line at Seven, and on into the soil.
   */
  state: "waiting" | "warning" | "rising" | "turning" | "hovering" | "quivering" | "diving";
  /** Its place at the top: a number from 0 that never changes. */
  slot: number;
  /** A number from 0 to 1 that never changes: its own dance. */
  phase: number;
  /** The middle of its column (the x of its rise), and where its curve to its place started. */
  columnX: number;
  fromX: number;
  fromY: number;
  aimX: number;
  aimY: number;
};

/** A column of fungus gnats that comes out of the soil: the place of its warning, and the ticks since it started. */
export type GnatColumn = { id: number; x: number; ticks: number };

/** A whitefly: one of the flies of a cloud (`WhiteflyCloud`). See `WHITEFLY` in `content/pests.ts`. */
export type Whitefly = EnemyBase & {
  kind: "whitefly";
  /** "waiting": over the top edge, before its cloud comes. "flying": with its cloud. */
  state: "waiting" | "flying";
  /** The id of its cloud, and its place in the order of the cloud (from the middle out). */
  cloud: number;
  place: number;
  /** A number from 0 to 1 that never changes: its own flutter. */
  phase: number;
  /** True while its cloud gathers for a sink or sinks: the bot gets out from under it. */
  sinking: boolean;
  aimX: number;
  aimY: number;
};

/** A cloud of whiteflies: the middle of the flies, and what it does now. */
export type WhiteflyCloud = {
  id: number;
  x: number;
  y: number;
  /**
   * - "drifting": slowly to its goal. - "fleeing": after a split, fast to its side. - "joining": to another cloud.
   * - "gathering": tight, the warning of its sink. - "sinking": down onto the place of Seven. - "rising": back up.
   */
  state: "drifting" | "fleeing" | "joining" | "gathering" | "sinking" | "rising";
  ticks: number;
  goalX: number;
  goalY: number;
  /** Its height before a sink: there it rises back. */
  homeY: number;
  /** The way of a flight to the side after a split. */
  side: Side;
  /** It joins no other cloud for this many ticks. */
  calmTicks: number;
  /** The id of the cloud that it flies to, in "joining". */
  partner: number | null;
  /** How tight the flies are, from 0 (as usual) to 1 (`WHITEFLY.sink.tight`). */
  tight: number;
  /** Its flies now (the sim counts them in each tick), the ticks to its next drop, and to its start over the top edge. */
  size: number;
  dropTicks: number;
  waitTicks: number;
};

/** A froghopper. See `FROGHOPPER` in `content/pests.ts` and `sim/froghoppers.ts`. */
export type Froghopper = EnemyBase & {
  kind: "froghopper";
  /**
   * - "waiting": out of the field, before its first leap. - "sitting": still on a leaf. - "crouching": the warning of
   * its leap. - "leaping": in its arc (also into the field). - "landing": a short squash.
   */
  state: "waiting" | "sitting" | "crouching" | "leaping" | "landing";
  /** The start and the end of its leap, and the ticks of the arc. */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  leapTicks: number;
  /** The ticks of this sit. */
  sitTicks: number;
  /** True if this leap goes at Seven. True if it spat in this sit. */
  pounce: boolean;
  spat: boolean;
  aimX: number;
  aimY: number;
};

/** A ball of foam of a froghopper: it stops each stone, then it bursts. `ticks` since it came. */
export type Foam = { id: number; x: number; y: number; ticks: number };
