import type { NutFall, NutKind } from "../content/chestnuts.ts";
import type { GuestBook } from "./greenhouse-hazards-state.ts";

// The state of the level "Chestnut Rain" (`chestnuts.ts`). The nuts are things, no enemies. The pests are known enemies.

/** A thing in the air. `x`, `y`: the place on the ground under it, where its shade is. */
export type Nut = {
  id: number;
  kind: NutKind;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  speedX: number;
  speedY: number;
  /** Its height, from 1 (it leaves the tree) to 0 (on the ground). */
  height: number;
  prevHeight: number;
  hitPoints: number;
  turn: number;
  spin: number;
  /** The ticks since it left the tree, and since the last stone hit it. */
  age: number;
  hitTicks: number;
  /** True after a stone knocked it. */
  knocked: boolean;
};

/** A chestnut on the ground. */
export type NutBall = {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  speedX: number;
  speedY: number;
  radius: number;
  /** The length of its way: it shows how far it rolled. */
  rolled: number;
  restTicks: number;
  hitTicks: number;
  /** The ticks in which it does not get slower (a chestnut of the giant). */
  spreeTicks: number;
  /** The enemies that it hit, and their number since the last push. */
  hit: number[];
  bowled: number;
};

/** A spine of a husk that burst: it hurts only the enemies. */
export type NutSpine = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  speedX: number;
  speedY: number;
  ticks: number;
};

/** A thing that falls soon. */
export type ComingNut = { ticks: number; kind: NutKind; aim: NutFall["aim"] };

/** A half of a husk that lies on the ground. */
export type NutShell = { x: number; y: number; turn: number; ticks: number };

/** A pest that eats on the ground. */
export type Feaster = {
  id: number;
  /** The middle of its feast, and its place in the rings. */
  homeX: number;
  homeY: number;
  ring: number;
  angle: number;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  /** How soon it sees a shade: from 0 (at once) to 1 (never in time). */
  nerve: number;
  scaredTicks: number;
  /** The ticks since it came. */
  ticks: number;
};

/** The giant husk. `height`: as of a nut. `ticks`: the time since he landed, or null in the air. */
export type GiantHusk = {
  height: number;
  prevHeight: number;
  hitPoints: number;
  ticks: number | null;
  hitTicks: number;
  /** True after the last crowds came. */
  smelled: boolean;
  cracked: boolean;
};

export type Chestnuts = {
  /** The clock of the lists, in ticks: it runs faster while the field is empty. */
  clock: number;
  nextGust: number;
  nextFeast: number;
  /** The gust now, and its ticks. */
  gust: { side: -1 | 1; force: number; ticks: number } | null;
  coming: ComingNut[];
  nuts: Nut[];
  balls: NutBall[];
  spines: NutSpine[];
  shells: NutShell[];
  feasters: Feaster[];
  giant: GiantHusk | null;
  book: GuestBook;
  /** The pests that the nuts hit, and the ticks since the count reached the goal (null before). */
  struck: number;
  goalTicks: number | null;
  /** True if a nut hits Seven in this tick. */
  bitten: boolean;
  /** The ticks since the last pest after the giant is gone, or null before. */
  endTicks: number | null;
};

/**
 * The events of the level: a gust, a thing leaves the tree, a stone hits a thing in the air, it bursts, it lands, a husk
 * springs open, a stone pushes a chestnut on the ground, two chestnuts clash, and a nut kills a pest (`count`: so many in a
 * row by the nut `key`). The giant falls, lands, shoots, is hit and cracks. The goal, and the end.
 */
export type ChestnutEvent =
  | { type: "chestnuts-gust"; x: number; y: number; force: number }
  | {
      type: "chestnuts-hit" | "chestnuts-burst" | "chestnuts-land";
      x: number;
      y: number;
      nut: NutKind;
    }
  | { type: "chestnuts-struck"; x: number; y: number; count: number; key: number }
  | {
      type:
        | "chestnuts-fall"
        | "chestnuts-spring"
        | "chestnuts-push"
        | "chestnuts-knock"
        | "chestnuts-giant"
        | "chestnuts-giant-lands"
        | "chestnuts-giant-shoots"
        | "chestnuts-giant-hit"
        | "chestnuts-giant-cracks"
        | "chestnuts-goal"
        | "chestnuts-calm";
      x: number;
      y: number;
    };
