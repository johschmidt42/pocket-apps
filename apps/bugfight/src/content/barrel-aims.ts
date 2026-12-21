/**
 * The aim of the barrels of the "Kernspucker", a setting (the user, 2026-12-21): "straight" shoots straight up, as
 * always. "swivel" turns the barrels a little to the side to which Seven flies, up to `SWIVEL_DEGREES`: then a stone
 * flies at a slant. When Seven stops, the barrels turn back. The user wants to play a chapter with it first, and then
 * decide if it stays.
 */
export const BARREL_AIMS = ["straight", "swivel"] as const;
export type BarrelAim = (typeof BARREL_AIMS)[number];

/** The aim of a new save game, and of an old one from before the setting. */
export const DEFAULT_BARREL_AIM: BarrelAim = "straight";

/** The largest angle of the swivel barrels, at full speed to one side, in degrees. */
export const SWIVEL_DEGREES = 20;

/** The largest angle of the barrels for an aim, in radians. */
export function swivelLimitOf(aim: BarrelAim): number {
  return aim === "swivel" ? (SWIVEL_DEGREES * Math.PI) / 180 : 0;
}
