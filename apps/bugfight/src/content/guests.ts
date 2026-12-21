import type { Wave } from "./waves.ts";

// The guests of a hazard level of the greenhouse (2026-12-21): small waves of known enemies that come into the level on
// time, while its hazard runs. See `sim/guests.ts`.

/**
 * A small wave of known enemies that comes into a hazard level at the second `at`. Its enemies share `grains` of pollen.
 * A guest that the hazard kills gives two times its share. A wave waits while an enemy of one of its kinds still lives:
 * two groups of one kind cannot share the field.
 */
export type GuestWave = { at: number; wave: Wave; grains: number };

/** The most pollen that the guests of a level can give: each one killed by its hazard. */
export function mostGuestGrains(guests: readonly GuestWave[]): number {
  return guests.reduce((sum, { grains }) => sum + grains * 2, 0);
}
