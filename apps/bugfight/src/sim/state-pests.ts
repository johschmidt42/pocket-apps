import type { EnemyBase } from "./state-enemy-base.ts";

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

/** A potato beetle: a player of a team of three (`PotatoTeam`). See `POTATO_BEETLE` in `content/pests.ts`. */
export type PotatoBeetle = EnemyBase & {
  kind: "potatobeetle";
  /**
   * - "waiting": over the top edge. - "entering": on its way to its place. - "playing": at its place, its eyes on the ball.
   * - "holding": it holds a new tomato. - "touching": it passes the tomato on. - "winding": it rises for the smash (the
   * warning). - "smashing": it hits the tomato. - "dazed": full of tomato juice, it does not play.
   */
  state:
    "waiting" | "entering" | "playing" | "holding" | "touching" | "winding" | "smashing" | "dazed";
  /** The number of its team, and its place in it. */
  team: number;
  place: number;
  aimX: number;
  aimY: number;
};

/** A team of potato beetles: the ticks to its next tomato. */
export type PotatoTeam = { id: number; pauseTicks: number };

/** A tomato in the game of a team. */
export type Tomato = {
  id: number;
  team: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /**
   * - "held": a beetle holds it. - "passed": in the air to the next beetle. - "set": high in the air to the spiker.
   * - "smashed": on its way to Seven. - "returned": Seven threw it back.
   */
  state: "held" | "passed" | "set" | "smashed" | "returned";
  ticks: number;
  /** The place where its flight started, and the beetle that it flies to (or the one that holds it). */
  fromX: number;
  fromY: number;
  to: number;
  /** The place of its smash: it follows Seven until it is fixed. */
  goalX: number;
  goalY: number;
  touches: number;
  /** True after a smashed tomato touched Seven: it bursts in the next tick. */
  touched: boolean;
  /** The damage that it still takes: then it bursts, or it flies back. */
  hitPoints: number;
};

/** A stain of tomato juice on the floor: only a picture. */
export type JuiceStain = { id: number; x: number; y: number; ticks: number };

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
