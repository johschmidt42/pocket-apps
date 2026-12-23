import type { FlightPath } from "../content/enemies.ts";
import type { EnemyBase, Side } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the enemies and things of the tutorial and of chapter 1 (the ant nest) that the free play does not have.

/** An aphid: the target of the first lesson of the tutorial. See `APHID` in `content/enemies.ts` and `sim/aphids.ts`. */
export type Aphid = EnemyBase & {
  kind: "aphid";
  /**
   * - "waiting": over the field, before its start.
   * - "entering": on the way from the top edge to its place in the row.
   * - "floating": at its place.
   */
  state: "waiting" | "entering" | "floating";
  /** Its place in the row, from 0 at the left. */
  slot: number;
  /** True if only the gas hurts it (see `AphidGroup`). */
  gasOnly: boolean;
};

/** A big raindrop of a shower of rain: it falls from the top. See `RAINDROP` in `content/enemies.ts` and `sim/rain.ts`. */
export type Raindrop = EnemyBase & {
  kind: "raindrop";
  /** It falls from its start until it bursts or leaves the field at the bottom. */
  state: "falling";
  /** The middle of its sway. */
  startX: number;
  /** A number from 0 to 1 that differs for each drop: the phase of its sway. */
  look: number;
};

/** A rock of the crumbling roof. See `cavein.ts`. */
export type Clod = EnemyBase & {
  kind: "clod";
  /** "loose": it waits over the top edge, and sand trickles there. "falling": it falls through the field. */
  state: "loose" | "falling";
  /** Its speed in field units per second. */
  speed: number;
  /** True if it has veins of pollen: it drops more pollen (`CLOD.richPollen`). */
  rich: boolean;
  /** A number from 0 to 1 that differs for each rock: its picture and its turn. */
  look: number;
  /** Its size: a factor for its radius, its hit points, its picture and its damage (`CLOD.small`, `CLOD.big`). */
  size: number;
  /** The enemies that it hit already. */
  hit: number[];
};

/**
 * A brick of the vault that the Iron Woodlouse shakes loose: no enemy. It falls from the roof to its place on the floor for
 * `fallTicks`, and its shadow lies there. When it lands (`ticks` reaches `fallTicks`), it hurts Seven in its shadow, a
 * circle of `radius`. Then it lies as rubble for a time. See `iron-things.ts`.
 */
export type Fall = {
  x: number;
  y: number;
  radius: number;
  /** The ticks since its fall started. */
  ticks: number;
  fallTicks: number;
  /** A number from 0 to 1 that differs for each fall: its shape. */
  look: number;
};

/** One enemy of the wave. */
/**
 * An enemy that flies a path through the field (`flight-paths.ts`): it waits out of the field until its start
 * (`delayTicks`), then it flies the path at its speed, and at the end of the path it is gone.
 */
export type PathFlier = EnemyBase & {
  /** "waiting": before its start, with no picture. "flying": on the path. */
  state: "waiting" | "flying";
  path: FlightPath;
  /** 1: it flies the path from the left. -1: the mirror picture, from the right. */
  side: Side;
  /** Its speed on the path, in field units per second. */
  speed: number;
  /** Its path is this far to the right: a column that falls by Seven (`aim` of its swarm). Else 0. */
  shift: number;
  /** The way that it flew on the path. */
  flown: number;
};

/** A member of a swarm of the nuptial flight: a winged male or a young queen. See `NUPTIAL` and `nuptial.ts`. */
export type SwarmMember = PathFlier & {
  /** The number of its swarm in the list of the swarms. The members of a swarm have the same number. */
  swarm: number;
  /** True when a member of its swarm got away: the swarm can no longer be perfect. */
  spoiled: boolean;
  /** The grains of pollen that it drops when it dies. */
  pollen: number;
};

/** A winged male of the nuptial flight. */
export type Drone = SwarmMember & { kind: "drone" };

/** A young queen of the nuptial flight: at the end of a chain. */
export type Princess = SwarmMember & { kind: "princess" };

/** A member of a swarm of the nuptial flight: a winged male or a young queen. */
export type Swarmer = Drone | Princess;

/**
 * A honeypot ant of the honey chamber. See `HONEY` in `content/enemies.ts` and `honey.ts`. It flies the path of its
 * pass, and in the field it lays clutches of honey.
 */
export type Honeypot = PathFlier & {
  kind: "honeypot";
  /** The ticks until it starts its next clutch. They count down only while it is in the field. */
  layTicks: number;
  /** The drops of its clutch that are still to come, and the ticks until the next one. */
  laying: number;
  dropTicks: number;
};

/**
 * A living raft of fire ants in the flood. See `FLOOD` in `content/flood.ts` and `flood.ts`. It drifts down and sways
 * around `homeX`.
 */
export type Raft = EnemyBase & {
  kind: "raft";
  state: "drifting";
  homeX: number;
  /** The ticks until its ants spit. */
  spitTicks: number;
};
