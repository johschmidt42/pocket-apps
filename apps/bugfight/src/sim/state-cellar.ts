import type { CoalStuff, FossilName, LumpSize } from "../content/coal.ts";
import type { Point } from "./enemy-helpers.ts";
import type { Turn } from "./roll-turn.ts";
import type { EnemyBase, Side, TrailPoint } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the enemies and things of chapter 5 (the vaulted cellar) that the free play does not have.

/** A meal moth: one of the moths of a flock (`MothFlock`). See `MEAL_MOTH` in `content/lightfolk.ts`. */
export type Mealmoth = EnemyBase & {
  kind: "mealmoth";
  /**
   * - "waiting": out of the field, before its start. - "circling": around the light of its flock, or on its way to it.
   * - "lured": a flare draws it into its light; dazzled, it does not hurt. - "lining": its flock winds up tight (the
   *   warning). - "diving": on the winding line through the place of Seven.
   */
  state: "waiting" | "circling" | "lured" | "lining" | "diving";
  /** The number of its flock, and its place in the order of the flock: the first one leads the line. */
  flock: number;
  place: number;
  /** Two numbers from 0 to 1 that never change: its own flutter, and its own ring around the light. */
  phase: number;
  depth: number;
  /** Its place without its flutter, its speed there, and the size of its flutter now. */
  baseX: number;
  baseY: number;
  speedX: number;
  speedY: number;
  flit: number;
  /** The light that draws it: the id of a lamp, or -1 and less for the leader of a flock (`lightOf()`). Null: none. */
  lure: number | null;
  /** The ticks in which it is dizzy after a flare, and in which no flare draws it. */
  dizzyTicks: number;
  fullTicks: number;
  /** True for the leader in a place without lamps: it has the moon in its eyes. */
  moon: boolean;
  /** The start and the direction of its line. */
  lineX: number;
  lineY: number;
  wayX: number;
  wayY: number;
  aimX: number;
  aimY: number;
};

/** A flock of meal moths: the light that it circles now, and its attack. */
export type MothFlock = {
  number: number;
  /** The id of its lamp. Null in a place without lamps: there, its leader is the light. */
  lamp: number | null;
  /** The place of its light. */
  x: number;
  y: number;
  /** The moths circle to the left (1) or to the right (-1). */
  spin: Side;
  phase: "roaming" | "gathering" | "diving";
  ticks: number;
  /** The moon in the eyes of its leader: the ticks of its flare and of its rest. */
  flareTicks: number;
  restTicks: number;
};

/** A puff of dust of the meal moths. `age` in ticks. */
export type MothDust = { id: number; x: number; y: number; age: number };

/** A silverfish: one of the fish of a shoal (`Shoal`). See `SILVERFISH` in `content/lightfolk.ts`. */
export type Silverfish = EnemyBase & {
  kind: "silverfish";
  /** "waiting": out of the field, before its start. "swimming": on the way of its shoal. */
  state: "waiting" | "swimming";
  shoal: number;
  /** Its way behind the head of its shoal, and its place on the way of the shoal (as `crawled`). */
  behind: number;
  at: number;
  /** A number from 0 to 1 that never changes: its own wriggle. */
  phase: number;
  /** True after it lost its silver scales: it is dull, and its shoal is slower. */
  dull: boolean;
  aimX: number;
  aimY: number;
};

/** A column (x) or a row (y, on the ground) of the net of joints, with the direction of a rush on it. */
export type JointLane = { axis: "x" | "y"; at: number; sign: Side };

/**
 * A shoal of silverfish. Its head runs on the net of joints and draws its way (`trail`); each fish is on this way, `behind`
 * the head. All places of a shoal are on the ground: the net goes down with it (`attacks.silverfish.drift`).
 */
export type Shoal = {
  number: number;
  /**
   * - "hidden": out of the field. - "roaming": through the upper rows. - "warning": it stops, and its lane glitters.
   * - "rushing": straight on its lane. - "fleeing": away from a light.
   */
  state: "hidden" | "roaming" | "warning" | "rushing" | "fleeing";
  ticks: number;
  /** The length of this state in ticks: out of the field, the warning, and the least time of its roaming. */
  lastTicks: number;
  /** The way of the head, from its oldest point to its newest, and the points that are next. */
  trail: TrailPoint[];
  ahead: Point[];
  crawled: number;
  /** The next crossing in front of its head (column, row), and the direction of the head. */
  column: number;
  row: number;
  dirX: number;
  dirY: number;
  /** The lane of its rush. */
  lane: JointLane | null;
  /** The number of its rushes so far. */
  rushes: number;
};

/**
 * A woodlouse: it marches in a line, and a hit rolls it up into a ball of billiards. See `WOODLOUSE` in
 * `content/crawlers.ts`.
 */
export type Woodlouse = EnemyBase & {
  kind: "woodlouse";
  /**
   * - "waiting": out of the field, before its start, or after it rolled out at the bottom. - "walking": it marches in its
   *   line. - "winding": it is a ball that shakes and winds up (the warning). - "rolling": a ball that rolls.
   * - "resting": a ball that stands still. - "opening": it unrolls.
   */
  state: "waiting" | "walking" | "winding" | "rolling" | "resting" | "opening";
  /** Its line, and its place in the line: lower numbers walk before it. */
  line: number;
  place: number;
  /** The next point of the march of its line (`laneOf()`). Only the first one of a line looks at it. */
  leg: number;
  /** The speed of the ball. */
  speedX: number;
  speedY: number;
  /** The turn of the ball in space. */
  turn: Turn;
  /** A ball at rest unrolls after this number of ticks. */
  restTicks: number;
  /** It rolls because of Seven: only then a clash hurts, and counts in the chain. */
  struck: boolean;
  /** It rolls at Seven in its attack: nothing slows it down. */
  bowling: boolean;
  /** The other enemies that this ball hit, with the ticks until it can hit them again. */
  hitList: { id: number; ticks: number }[];
  /** The ticks since a weapon or a clash hit it: the view flashes it, and two hits at once make one sound. */
  clinkTicks: number;
  /** A pale one, the cue ball of the way in "break". */
  pale: boolean;
  aimX: number;
  aimY: number;
};

/** A cockroach: it flees the light, and its body runs on without its head. See `COCKROACH` in `content/crawlers.ts`. */
export type Cockroach = EnemyBase & {
  kind: "cockroach";
  /**
   * - "waiting": under the floor, before its start, or after it ran out of the field. - "squeezing": it comes out of its
   *   joint. - "stopping": it stands, and its antennas feel around. - "dashing": a short run. - "panicking": it runs out of
   *   the light. - "shivering": the warning. - "rushing": it runs over the place of Seven. - "headless": the body runs on.
   *
   * Only with a `duty`: - "peeking": its antennas feel out of the pipe or around the corner (the warning). - "marching": it
   *   runs straight on in its file. - "fetching": the servant runs to the ball. - "pulling": he pulls it. - "leaving": it runs
   *   out of the field.
   */
  state:
    | "waiting"
    | "squeezing"
    | "stopping"
    | "dashing"
    | "panicking"
    | "shivering"
    | "rushing"
    | "headless"
    | "peeking"
    | "marching"
    | "fetching"
    | "pulling"
    | "leaving";
  /**
   * Its duty at the court of the Cockroach King (`roachking-court.ts`), or null for a free one: "file" marches in a file through
   * the field, "servant" switches the light off. It drops nothing.
   */
  duty: "file" | "servant" | null;
  /** The end of its run. */
  goalX: number;
  goalY: number;
  /** The ticks that this state lasts (a stop, the run without the head). */
  lastTicks: number;
  /** It comes in out of a side, not through a joint of the floor. */
  fromSide: boolean;
  /** A number from 0 to 1 that never changes: its own curves and its own trembling. */
  phase: number;
  aimX: number;
  aimY: number;
};

/** A cellar spider: it hangs in its loose web and whirls when a stone hits it. See `CELLAR_SPIDER` in `content/longlegs.ts`. */
export type CellarSpider = EnemyBase & {
  kind: "cellarspider";
  /**
   * - "waiting": over the vault, before its start. - "lowering": it comes down on its thread. - "hanging": in its web.
   * - "striding": on its long legs to its next place, or to its post for the rope. - "whirling": its body whirls: stones fly
   * off. - "dizzy": it hangs still, and a hit counts more. - "winding": it whirls a loop of silk over its head (the warning).
   * - "roping": it holds one end of the rope.
   */
  state:
    "waiting" | "lowering" | "hanging" | "striding" | "whirling" | "dizzy" | "winding" | "roping";
  fromX: number;
  fromY: number;
  goalX: number;
  goalY: number;
  /** The middle of its web. */
  webX: number;
  webY: number;
  /** The ticks that this state lasts (hanging). */
  lastTicks: number;
  /** A weapon touched it in this tick: its next hit makes it whirl. A burst or a fire does not. */
  touched: boolean;
  /** It whirls to the left (1) or to the right (-1). */
  spin: Side;
  aimX: number;
  aimY: number;
};

/** A loop of silk of a cellar spider: it flies to its place, lies there open, and closes. */
export type SilkLoop = {
  /** The spider that holds its thread. */
  owner: number;
  fromX: number;
  fromY: number;
  x: number;
  y: number;
  /** How far its flight bends to the side. */
  bend: number;
  /** The ticks since it left the spider. */
  ticks: number;
  /** Its spider lost the thread: the loop falls apart since this number of ticks. Null: it holds. */
  slackTicks: number | null;
};

/** The skipping rope of two cellar spiders. */
export type SilkRope = {
  left: number;
  right: number;
  /** "walking": both go to their posts. "stretching": the thread flies over and trembles. "swinging". "falling": it tore. */
  phase: "walking" | "stretching" | "swinging" | "falling";
  ticks: number;
  /** The turn of the rope in radians: 0 is on the floor, half a turn is high over Seven. */
  turn: number;
  /** The height of both ends in the field. */
  y: number;
};

/** A segment of a millipede, or its head. See `MILLIPEDE` in `content/longlegs.ts`. */
export type Millipede = EnemyBase & {
  kind: "millipede";
  /**
   * - "waiting": out of the field. - "crawling". - "curled": in the spiral. - "bursting": its head is dead, and it breaks
   * after `lastTicks`.
   */
  state: "waiting" | "crawling" | "curled" | "bursting";
  /** The number of its animal, from 0. */
  body: number;
  head: boolean;
  /** Its way behind the head. */
  behind: number;
  lastTicks: number;
  /** Only while it is curled: the middle of its spiral. The stones that fly at it pass over the outer turns. */
  middleX: number;
  aimX: number;
  aimY: number;
};

/** A whole millipede: the way of its head, and its spiral. The segments read their places from it. */
export type MillipedeBody = {
  id: number;
  /** The way of the head, as the trail of a chain (`Chain`). */
  trail: TrailPoint[];
  crawled: number;
  heading: number;
  /** The row of its way, the direction to the next row, and the side to which it crawls. */
  row: number;
  down: Side;
  side: Side;
  /** "crawling", or a step of the spiral: it rolls up, it swells and sprays, and it unrolls. */
  mode: "crawling" | "rolling" | "spraying" | "unrolling";
  modeTicks: number;
  /** The ticks since its last spiral. */
  calmTicks: number;
  /** The segments and the part of the life of its head that it lost since then. */
  lostSegments: number;
  lostHead: number;
  /** The length of its body that is in the spiral, from the head on. */
  wound: number;
  /** The middle of the spiral lies on this side of its way: to the left (1) or to the right (-1). */
  curl: Side;
  /** The turn of the spiral while it sprays, in radians. */
  turn: number;
};

/** A lump out of the coal chute. It rolls over the floor and breaks. See `COAL` in `content/coal.ts` and `coal.ts`. */
export type Lump = EnemyBase & {
  kind: "lump";
  state: "rolling";
  stuff: CoalStuff;
  size: LumpSize;
  speedX: number;
  speedY: number;
  /** The print of a creature in it, or null. */
  fossil: FossilName | null;
  /** A new piece, or a lump in its chute: no stone reaches it, and it does not hurt, until these ticks are over. */
  freshTicks: number;
  /** Only a briquette: the ticks until it bursts by itself. */
  fuseTicks: number;
  /** The way of the last stone that hit it (a unit vector), and how far beside its middle, from -1 to 1 (1: at its left). */
  struck: { x: number; y: number; side: number } | null;
  /** Only the block: how many times it lost lumps at its sides. */
  shed: number;
  /** True for the last lump of its load: it glows and pays. */
  last: boolean;
  /** It breaks to dust: something stronger than a stone hit it. */
  crushed: boolean;
};

/** The burst of a briquette. `wild`: it burst by itself. */
export type CoalBurst = Point & { ticks: number; wild: boolean };

/** The slab of a fossil that is free. It sinks in a bubble until Seven catches it. */
export type FossilSlab = Point & {
  id: number;
  fossil: FossilName;
  prevX: number;
  prevY: number;
  ticks: number;
};

/** A creature of the coal that Seven woke at this place. `side`: the side from which it comes. */
export type FossilWake = Point & { id: number; fossil: FossilName; ticks: number; side: 1 | -1 };

/** A house cricket in the level of the mousetraps: it steals the cheese. See `crickets.ts`. */
export type Cricket = EnemyBase & {
  kind: "cricket";
  /** - "hopping" and "resting": in turns. - "nibbling": it eats the cheese of a trap, which snaps soon. */
  state: "hopping" | "resting" | "nibbling";
  /** It marches straight on for these ticks. */
  march: number;
  /** Its hop, and the direction of its way (in radians). */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  aim: number;
  /** A hungry one wants a trap. It has the id of this trap, or null: then it hops at Seven. */
  hungry: boolean;
  trap: number | null;
};

/** A death's-head hawkmoth in the level of the candles: it fans the flames out. See `candles.ts`. */
export type Hawkmoth = EnemyBase & {
  kind: "hawkmoth";
  state: "flying" | "fanning";
  /** The number of the candle that it wants, or null. */
  candle: number | null;
  phase: number;
};
