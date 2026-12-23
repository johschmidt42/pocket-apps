import type { BaleSize } from "../content/bales.ts";
import type { GuestBook } from "./greenhouse-hazards-state.ts";

// The state of the hazard level "Rolling Bales" (`bales.ts`). The bales are no enemies: `Attacks` in `state.ts` holds them.

/** A bale of straw that the storm rolls down the field. */
export type Bale = {
  id: number;
  size: BaleSize;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  speedX: number;
  speedY: number;
  hitPoints: number;
  /** How far it rolled, as an angle in radians: its straw goes round with it. */
  turn: number;
  prevTurn: number;
  /** Its turn to a side on the ground, in radians: it points where it rolls. */
  yaw: number;
  prevYaw: number;
  /** The enemies that ride on it (`BALE_RIDERS`), by their ids. */
  riders: number[];
  /** The enemies that it rolled over. */
  flattened: number;
  /** The ticks since the last stone hit it. */
  hitTicks: number;
};

/** The lines of dust in a lane, before its bale comes. */
export type BaleLane = {
  id: number;
  x: number;
  size: BaleSize;
  riders: number;
  ticks: number;
};

/** The level of the bales. */
export type BaleStorm = {
  bales: Bale[];
  lanes: BaleLane[];
  /** The number of the next bale of the list. */
  next: number;
  book: GuestBook;
  /** True in a tick in which a bale rolls over Seven. */
  bitten: boolean;
  /** The bales that burst, and the enemies that bales rolled over. */
  burst: number;
  flattened: number;
  strikeTicks: number;
  /** The ticks since the last bale and the last guest are gone, or null before. */
  endTicks: number | null;
};
