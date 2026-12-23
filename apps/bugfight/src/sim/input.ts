import type { Field } from "./field.ts";

/** What the player wants in one tick. The sim does not know if it comes from the mouse or the keys. */
export type Input = {
  /** The move that the player wants for Seven in this tick, in field units. */
  moveX: number;
  moveY: number;
  /** Use the weapon that Seven carries: spray gas or shoot stones. */
  fire: boolean;
  /**
   * Change to the primary weapon (the key 1), to the gas (the key 2), or to the other one (the mouse wheel, the key E).
   * Without the gas, "next" changes the special weapon, if Seven carries more than one. `null` keeps the weapon.
   */
  weapon: "primary" | "spray" | "next" | null;
  /** Fire one charge of the special weapon (the right mouse button or the key F). True only in the tick of the press. */
  special: boolean;
};

/** The input of a player that does nothing. */
export const NO_INPUT: Input = { moveX: 0, moveY: 0, fire: false, weapon: null, special: false };

/**
 * What the player wants in the field. He steers on the screen: in a level from the side, right on the screen is up in the
 * field, and up on the screen is left.
 */
export function turnedInput({ view }: Pick<Field, "view">, input: Input): Input {
  return view === "side" ? { ...input, moveX: -input.moveY, moveY: input.moveX } : input;
}
