import type { GuestBook } from "./greenhouse-hazards-state.ts";

// The state of the level "The Kite" (`kite.ts`). The kite, its tail and its moths are things, no enemies.

/** A knot of the tail: the first one is at the lower corner of the kite. */
export type TailKnot = { x: number; y: number; prevX: number; prevY: number };

/** A moth that eats the bows. `bow`: the number of the bow that it wants or eats, or null: it flies away. */
export type KiteMoth = {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  bow: number | null;
  sits: boolean;
  /** The ticks at its bow. */
  ticks: number;
  age: number;
  hitPoints: number;
  hitTicks: number;
};

export type Kite = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  speedX: number;
  /** Its turn: it leans to the side to which it flies. In a looping, it turns once around. */
  turn: number;
  prevTurn: number;
  /** How the stones charged it for a looping, and the looping now. */
  charge: number;
  loop: { ticks: number; side: -1 | 1; x: number; y: number } | null;
  loopWait: number;
  /** The ticks since the last stone hit it, and the side that it hit. */
  hitTicks: number;
  hitSide: -1 | 1;
  /** All knots of a whole tail. Only the first ones are there: see `bows`. */
  tail: TailKnot[];
  bows: number;
  moths: KiteMoth[];
  /** The clock of the lists, in ticks. */
  clock: number;
  nextGust: number;
  nextMoths: number;
  /** The gust now: below 0, its ticks count the warning down. */
  gust: { side: -1 | 1; ticks: number } | null;
  struck: { id: number; ticks: number }[];
  /** The number of pests in the sweep now, and the ticks since the last one. */
  chain: { count: number; ticks: number; key: number };
  book: GuestBook;
  /** All swept pests, and those since the last new bow. */
  swept: number;
  sewn: number;
  sewTicks: number;
  bitten: boolean;
  /** The ticks since the last pest was gone, or null. `paid`: the bows that gave their pollen. */
  endTicks: number | null;
  paid: number;
};

/**
 * The events of the level: a stone hits the kite, it starts a looping, its tail cracks as a whip, it hits a pest (`count`: in
 * this sweep), a gust warns and blows, a moth sits down, is hit, dies or ate its bow, a new bow is sewn on, a bow pays its
 * pollen, and the string breaks.
 */
export type KiteEvent =
  | {
      type: "kite-push" | "kite-loop" | "kite-warn" | "kite-gust";
      x: number;
      y: number;
      side: -1 | 1;
    }
  | { type: "kite-hit"; x: number; y: number; killed: boolean; count: number; key: number }
  | {
      type:
        | "kite-crack"
        | "kite-moth-sits"
        | "kite-moth-hit"
        | "kite-moth-dies"
        | "kite-bow-eaten"
        | "kite-bow-sewn"
        | "kite-bow-pays"
        | "kite-breaks";
      x: number;
      y: number;
    };
