import type { EnemyBase, Side } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): two spiders of the cave (chapter 8). See `content/spinners.ts`.

/**
 * A long front leg of a whip spider: the direction of its first half (radians, 0 is to the right), how far its tip is
 * turned from it, and its length.
 */
export type WhipLeg = { turn: number; bend: number; long: number };

/** A whip spider. See `WHIP_SPIDER` in `content/spinners.ts` and `sim/whipspiders.ts`. */
export type WhipSpider = EnemyBase & {
  kind: "whipspider";
  /**
   * - "waiting": out of the field. - "coming": down on its slab. - "feeling": the legs feel over the field. - "coiling":
   * one leg draws back, the warning. - "cracking": the whip sweeps. - "limp": the leg lies limp, the spider is weak.
   */
  state: "waiting" | "coming" | "feeling" | "coiling" | "cracking" | "limp";
  slot: number;
  /** The place of its slab, without its swing. */
  homeX: number;
  homeY: number;
  /** A number from 0 to 1 that never changes: its own swing. */
  phase: number;
  /** The ticks since it came: for its swing. */
  hangTicks: number;
  /** How far its slab comes down for a strike, and how much of this way it is down now (0 to 1). */
  lower: number;
  down: number;
  /** True if a leg touched Seven: it strikes next. */
  touched: boolean;
  /** The leg of the next strike: 1 is the right one, -1 the left one (seen by the player). */
  side: Side;
  /** The middle of the arc of the strike, in radians. */
  arc: number;
  /** The drops that the tip threw in this crack. */
  thrown: number;
  left: WhipLeg;
  right: WhipLeg;
  aimX: number;
  aimY: number;
};

/** A spitting spider. See `SPITTER` in `content/spinners.ts` and `sim/spitters.ts`. */
export type Spitter = EnemyBase & {
  kind: "spitter";
  /**
   * - "waiting": out of the field. - "walking": on its rope. - "swelling": its dome swells, the warning. - "spitting": its
   * head shakes, the ribbon flies. - "resting".
   */
  state: "waiting" | "walking" | "swelling" | "spitting" | "resting";
  slot: number;
  /** The number of its rope. */
  rope: number;
  /** Its way on the rope: 1 to the right, -1 to the left. */
  way: Side;
  /** Its next ribbon goes this far to a side of Seven. */
  aside: number;
  /** The end of its next ribbon. */
  goalX: number;
  goalY: number;
  aimX: number;
  aimY: number;
};

/** A rope of the spitting spiders: its two ends at the side edges, and how much of it shows (0 to 1). */
export type SpitterRope = { leftY: number; rightY: number; strength: number };

/** A sticky ribbon in the air: a zigzag from its start in the direction `turn`. */
export type GlueRibbon = {
  id: number;
  /** The spider that spat it. With its death, the ribbon dries. */
  spider: number;
  x: number;
  y: number;
  prevY: number;
  turn: number;
  /** The side of its first corner. */
  side: Side;
  /** Its whole length, and how far it flew. */
  long: number;
  flown: number;
  ticks: number;
  /** The hit points of each piece between two corners. A piece with none is cut. */
  pieces: number[];
};

/** The attacks of the whip spiders: the ticks to the next strike. */
export type WhipSpiderAttack = { ticks: number };

/** The attacks of the spitting spiders: the ticks to the next spit, whose turn it is, the ropes and the ribbons. */
export type SpitterAttack = {
  ticks: number;
  next: number;
  spat: number;
  ropes: SpitterRope[];
  ribbons: GlueRibbon[];
};
