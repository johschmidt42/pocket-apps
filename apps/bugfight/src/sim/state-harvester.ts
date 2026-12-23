import type { GuestBook } from "./greenhouse-hazards-state.ts";

// The state of "The Harvester", the first hazard level of chapter 7 (`harvester.ts`). The machine is no enemy. `Attacks`
// in `state.ts` holds it, at the name "harvester".

/** A clod of earth with a field stone in it. It lies on the ground. */
export type HarvesterClod = {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  hitPoints: number;
  /** True when the clod broke: the stone rolls down to the reel. */
  rolling: boolean;
  /** Its speed down, in units per second. */
  speed: number;
  /** The enemies that the stone hit already. */
  hit: number[];
};

/** A head of a sunflower that the reel throws up. */
export type HarvesterHead = {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  hitPoints: number;
  /** The ticks since its warning started. */
  ticks: number;
  /** The height of the reel when it flew off. */
  fromY: number;
  /** The ids of the insects that cling to it. */
  riders: number[];
};

/** A guest that flees out of the reel. `order`: its number in its wave. `x`: where it comes out of the reel. */
export type HarvesterRunner = { id: number; order: number; x: number; ticks: number };

/** The rhythm of a part of the machine: it rests, it warns, it works. */
export type HarvesterBeat = { phase: "rest" | "warn" | "work"; ticks: number; count: number };

export type Harvester = {
  /**
   * - "coming": the ground shakes, and the machine is not in the field yet. - "chasing": the reel turns and comes up.
   * - "jammed": a stone blocks a gear, and the machine stands on the ground. - "breaking": the reel is broken.
   * - "passing": the machine goes on under Seven to its next part. - "holding": a part fights. - "coughing": the last fuse
   * is gone. - "standing": the machine stands, and Seven flies back to its tank. - "raining": the seeds fly out of it.
   * - "done": the level is over.
   */
  act:
    | "coming"
    | "chasing"
    | "jammed"
    | "breaking"
    | "passing"
    | "holding"
    | "coughing"
    | "standing"
    | "raining"
    | "done";
  actTicks: number;
  /** The height of the axis of the reel. */
  front: number;
  prevFront: number;
  /** Where a pass started. */
  passFrom: number;
  /** The turn of the reel in radians, and its speed as a part of the full one. */
  turn: number;
  prevTurn: number;
  spin: number;
  /** The gears that are jammed, as numbers in `HARVESTER.gears`, in their order. */
  jammed: number[];
  clods: HarvesterClod[];
  clodTicks: number;
  clodCount: number;
  heads: HarvesterHead[];
  headTicks: number;
  headsPaid: number;
  runners: HarvesterRunner[];
  /** The ids of the enemies that were over the reel: it takes them when they come into it. */
  ahead: number[];
  /** The number of the part under Seven now, in `HARVESTER.stations`. */
  station: number;
  beat: HarvesterBeat;
  /** The ticks to the next drop of the part. */
  dropTicks: number;
  /** The angle of the wiper, of the pipe and of the arms of the spreaders. The aim of the stream of seeds. */
  angle: number;
  prevAngle: number;
  aim: number;
  /** The side at which the wiper rests. */
  side: -1 | 1;
  /** The hit points of the fuses and of the bolts: 0 for one that is gone. */
  fuses: number[];
  bolts: number[];
  flight: GuestBook;
  aboard: GuestBook;
  /** The ticks since the machine came over its tank, for the guests out of it. */
  aboardTicks: number;
  /** The enemies that the reel took. */
  taken: number;
  /** The ground: how far it went in all, and its speed (`Rush` in `render/background.ts`). */
  travelled: number;
  speed: number;
  /** True in a tick in which the machine hurts Seven. */
  bitten: boolean;
};
