import type { BottleThing } from "../content/bottles.ts";
import type { SwarmAttack, SwarmShape } from "../content/flies.ts";
import type { KernelSize } from "../content/popcorn.ts";
import type { Swat } from "../content/swatter.ts";
import type { Point } from "./enemy-helpers.ts";
import type { EnemyBase, Side } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the enemies and things of chapter 3 (the picnic) that the free play does not have.

/** A house fly: it dashes, lands, rubs its front legs and jumps aside from a stone. */
export type Housefly = EnemyBase & {
  kind: "housefly";
  /**
   * - "waiting": out of the field, before its start.
   * - "flying": it dashes to its next place. - "hanging": it hangs in the air between two dashes.
   * - "landing": it comes down on the ground. - "rubbing": it sits and rubs its front legs.
   * - "jumping": it jumps aside from a stone. - "winded": it hangs without breath and cannot jump.
   * - "warning": it turns to Seven and buzzes. - "charging": it dashes through the place of Seven.
   * - "leaving": after its dash, it flies low to the side, away from Seven. Then it flies up and lands.
   */
  state:
    | "waiting"
    | "flying"
    | "hanging"
    | "landing"
    | "rubbing"
    | "jumping"
    | "winded"
    | "warning"
    | "charging"
    | "leaving";
  /** The place to which it dashes, jumps or charges. */
  goalX: number;
  goalY: number;
  /** The dashes until it lands. */
  dashes: number;
  /** The ticks that this state lasts (hanging, rubbing). */
  lastTicks: number;
  /** The direction of its head: a vector of length 1. */
  aimX: number;
  aimY: number;
};

/** A fruit fly: one of the many flies of a cloud (`FlySwarm`). */
export type Fruitfly = EnemyBase & {
  kind: "fruitfly";
  /** "waiting": out of the field. "swarming": in the cloud. */
  state: "waiting" | "swarming";
  /** The number of its cloud. */
  swarm: number;
  /** Its place in the order of the cloud, from 0 (first) to 1 (last). It glides when a fly dies: the shape closes. */
  part: number;
  /** Two numbers from 0 to 1 that never change: its place in the whirl, and its own trembling. */
  phase: number;
  depth: number;
  speedX: number;
  speedY: number;
  /** Its place in the shape in the last tick: the fly follows the motion of the shape. */
  goalX: number;
  goalY: number;
  /** True if it carries pollen. */
  loaded: boolean;
  aimX: number;
  aimY: number;
};

/** A cloud of fruit flies: it moves as one living thing. Its shape tells its attack. */
export type FlySwarm = {
  number: number;
  shape: SwarmShape;
  /** "resting": no attack. "gathering": the flies make the shape. "warning": it blinks. "striking": the attack. */
  phase: "resting" | "gathering" | "warning" | "striking";
  ticks: number;
  /** The ticks of this rest. */
  restTicks: number;
  /** The middle of the shape: the cloud, the tip of the arrow, the middle of the ring, the middle of the wall. */
  x: number;
  y: number;
  /** The side of the attack: the arrow flies to this side, the gap of the ring and the open end of the wave are there. */
  side: Side;
  /** The way of the cloud while it rests, in seconds. */
  clock: number;
  /** The last attack: the next one is another one. */
  last: SwarmAttack | null;
  /** The flies of the cloud now, and at its start. */
  flies: number;
  startCount: number;
  frightened: boolean;
};

/** A greenbottle: a bomber in a line of bombers. */
export type Greenbottle = EnemyBase & {
  kind: "greenbottle";
  /**
   * - "waiting": out of the field, before its start. - "entering": it dives in from the top and turns to the side.
   * - "turning": a short time over the edge, before its next run. - "running": it crosses the field.
   * - "opening": it crosses the field with an open bomb bay: the next cluster falls soon.
   */
  state: "waiting" | "entering" | "turning" | "running" | "opening";
  /** Its place in the line, from 0. */
  slot: number;
  /** The side to which it flies: to the right (1) or to the left (-1). */
  side: Side;
  /** The number of its run, from 0. */
  run: number;
  /** The height of its run. */
  height: number;
  /** The ticks that it waits longer before its first run: the flies of a line start one after the other. */
  lineTicks: number;
  /** The places of its next clusters in this run, the next one first. */
  targets: number[];
  aimX: number;
  aimY: number;
};

/**
 * A thing on the table in the bottle run: a bottle, a jar, a glass or a wind light. See `BOTTLES` in `content/bottles.ts`
 * and `bottles.ts`.
 */
export type Bottle = EnemyBase & {
  kind: "bottle";
  /**
   * - "standing": it stands on the table. - "rolling": it lies on its side and rolls across. - "knocked": Seven flew into
   * it, it falls over and does no harm. - "flying": its cork popped, it flies up the field and breaks all in its lane.
   */
  state: "standing" | "rolling" | "knocked" | "flying";
  thing: BottleThing;
  /** It goes this far to the side on each unit of the way. */
  slant: number;
  /** The direction of its neck when it lies, falls or flies. */
  aimX: number;
  aimY: number;
  /** The damage that shook a bottle of sparkling wine. At `BOTTLES.fizz`, its cork pops. */
  fizz: number;
  /** True for the bottles at the finish: their corks pop by themselves. */
  party: boolean;
  /** True after its cork popped. */
  popped: boolean;
  /** Its own speed while it slides ("knocked") or flies. */
  speedX: number;
  speedY: number;
};

/** A wasp that chases Seven in the bottle run. `aimX` and `aimY` are the direction of its head. */
export type Chaser = EnemyBase & {
  kind: "chaser";
  /**
   * - "coming": under the bottom edge, only its mark shows. - "hunting": it follows Seven. - "buzzing": it holds its line
   * (the warning). - "dashing": it shoots up the field. - "leaving": the run ends, it turns back.
   */
  state: "coming" | "hunting" | "buzzing" | "dashing" | "leaving";
  /** Its place in the troop. */
  seat: number;
  aimX: number;
  aimY: number;
};

/** An egg cluster of a greenbottle: it falls. */
export type Eggcluster = EnemyBase & {
  kind: "eggcluster";
  state: "falling";
  fallSpeed: number;
};

/** The burst of an egg cluster that Seven shot: it hurts the enemies near it, after `ticks`. */
export type EggBurst = { x: number; y: number; ticks: number };

/**
 * A lazy fly of the picnic: it sits on the food, and the fly swatter hits it. See `SWATTER` in `content/swatter.ts` and
 * `swatter.ts`. `aimX` and `aimY` are the direction of its head.
 */
export type LazyFly = EnemyBase & {
  kind: "lazyfly";
  /** - "flying": to its place on a food. - "sitting": it sits there. - "leaving": it flies away at the end. */
  state: "flying" | "sitting" | "leaving";
  aimX: number;
  aimY: number;
  /** The number of its food, and its place there. */
  food: number;
  seatX: number;
  seatY: number;
  /** It sits for this number of ticks. */
  sitTicks: number;
};

/** A stroke of the fly swatter or the newspaper over the field. It is no enemy. */
export type SwatNow = {
  /** Its number in the list of the level. */
  index: number;
  swat: Swat;
  /** The place of the flies that it wants, if it does not want Seven. */
  aim: Point;
  /** The middle of the head. */
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /**
   * - "follow": only its shadow moves over the cloth. - "lock": the shadow stands still and gets dark: the mark.
   * - "down": it hit, and it lies on the cloth. - "lift": it goes up again. - "sweep": it goes through the field.
   */
  phase: "follow" | "lock" | "down" | "lift" | "sweep";
  /** The ticks since the phase began. */
  ticks: number;
  /** The flies that it squashed. */
  hits: number;
};

/**
 * A hot kernel of corn that flies out of the pan to a muffin. See `POPCORN` in `content/popcorn.ts` and `popcorn.ts`. Its
 * way is a curve with one bend.
 */
export type Kernel = EnemyBase & {
  kind: "kernel";
  state: "flying";
  size: KernelSize;
  from: Point;
  bend: Point;
  goal: Point;
  /** The number of the muffin to which it falls. Null: to Seven, or to the cloth. */
  muffin: number | null;
  /** The part of its flight that is over, from 0 to 1, and the length of the flight. */
  way: number;
  flyTicks: number;
  /** The chain of the burst that popped it. Null: a weapon popped it, and it starts a new chain. */
  chain: PopChain | null;
};

/** A chain of kernels that pop each other: the number of its kernels so far. */
export type PopChain = { id: number; length: number };

/** The burst of a popped kernel: it grows and pops the kernels in its reach. */
export type PopBurst = {
  x: number;
  y: number;
  size: KernelSize;
  chain: PopChain;
  /** The number of its kernel in the chain, from 1. */
  number: number;
  ticks: number;
  /** The ids of the kernels that it reached already. */
  hit: number[];
};

/** A muffin: fresh, burnt by a kernel, or saved: at the end, it gave its pollen. */
export type Muffin = "fresh" | "burnt" | "saved";
