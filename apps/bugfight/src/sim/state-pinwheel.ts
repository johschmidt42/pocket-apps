import type { GuestBook } from "./greenhouse-hazards-state.ts";

// The state of the level "The Pinwheel" (`pinwheel.ts`). The wheel is a thing, no enemy.

/** A wind that comes or blows. `ticks` is negative while it warns: at 0, it blows. */
export type PinwheelGale = { side: -1 | 1; storm: boolean; ticks: number };

export type Pinwheel = {
  /** The clock of the crowds and of the winds, in ticks: it runs faster while the field is empty. */
  clock: number;
  /** The turn of the wheel in radians (more is to the left), and its speed in radians per second. */
  turn: number;
  prevTurn: number;
  speed: number;
  /** A sail that a stone hits bends for a moment: the number of the sail, and the ticks since then. */
  bent: { sail: number; ticks: number } | null;
  /** The rings of air: the ticks of each one. And the ticks until the next one. */
  gusts: number[];
  gustTicks: number;
  /** The number of the next wind, and the wind now. The storm is the last wind. */
  nextWind: number;
  gale: PinwheelGale | null;
  book: GuestBook;
  /** The enemies that a sail hit in the last moment, with the ticks since then. */
  struck: { id: number; ticks: number }[];
  /** The enemies that the wheel mowed, and the ticks since the count reached the goal (null before). */
  mown: number;
  goalTicks: number | null;
  /** True if a sail hits Seven in this tick. */
  bitten: boolean;
  /** The ticks since the last crowd is gone, or null before. */
  endTicks: number | null;
};
