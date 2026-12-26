import type { EnemyKindName } from "./enemies.ts";
import { mostGuestGrains, type GuestWave } from "./guests.ts";
import { FIRST_ANTS, type Wave } from "./waves.ts";

// The numbers of "Pest Control" ("Schädlingsbekämpfung"): the first hazard level of chapter 6, in the tomato house. Since
// 104.0, Seven himself is the pest control (the user, 2026-12-26: "macht gar keinen Spaß. Gas können wir gerne einsetzen aber
// vielleicht das ganze Level überarbeiten"). He carries the sprayer of the gardener. A pest that his gas touches gets sick,
// and after a moment it bursts into a small cloud, which makes the pests near it sick: one puff can take a whole swarm.
// The pests come in crowds. Cans of gas float down: one that bursts takes all pests in a large circle. See `sim/poison.ts`.
// All lengths are in field units, all times in seconds.

/** The kinds that get sick. Only these kinds come as guests in the level. */
export const POISON_PESTS = [
  "ant",
  "leafcutter",
  "fireant",
  "aphid",
  "fruitfly",
  "mosquito",
] as const satisfies readonly EnemyKindName[];

/** A can of gas: it floats down from over the top edge at `x`. */
export type CanStart = { at: number; x: number };

export type PoisonGroup = { guests: readonly GuestWave[]; cans: readonly CanStart[] };

/** A row of aphids at this height. */
const aphids = (count: number, top: number): Wave => ({ aphids: { count, top, width: 0.86 } });

export const POISON = {
  /**
   * The crowds, each with its share of the pollen. The clock of the level runs `rush` times as fast while no pest is left: a
   * player who is quick waits for nothing.
   */
  guests: [
    // The lesson: a simple row.
    { at: 0.4, wave: aphids(14, 90), grains: 4 },
    {
      at: 6,
      wave: { ants: { ...FIRST_ANTS, formation: "daisy", entry: "heart", motion: "breathe" } },
      grains: 4,
    },
    { at: 13, wave: { fruitflies: { count: 60, top: 190 } }, grains: 4 },
    {
      at: 18,
      wave: {
        leafcutters: {
          ...{ ...FIRST_ANTS, columns: 10, rows: 5, top: 350 },
          ...{ formation: "coil", entry: "whirlpool", motion: "orbit" },
        },
      },
      grains: 5,
    },
    { at: 24, wave: { ...aphids(16, 60), mosquitoes: { squads: 6, top: 330 } }, grains: 5 },
    {
      at: 31,
      wave: {
        fireants: {
          ...{ ...FIRST_ANTS, columns: 12, rows: 5, spacingX: 110, top: 360 },
          ...{ formation: "windmill", entry: "spiral", motion: "orbit" },
        },
      },
      grains: 6,
    },
    { at: 37, wave: { fruitflies: { count: 80, top: 190 } }, grains: 4 },
    {
      at: 42,
      wave: {
        leafcutters: {
          ...{ ...FIRST_ANTS, columns: 12, rows: 4, top: 350 },
          ...{ formation: "wheels", entry: "corners", motion: "breathe" },
        },
        ...aphids(16, 60),
      },
      grains: 6,
    },
    { at: 49, wave: { mosquitoes: { squads: 6, top: 330 } }, grains: 2 },
    // The finale: the largest crowd of the game, wall to wall.
    {
      at: 53,
      wave: {
        ants: {
          ...{ ...FIRST_ANTS, columns: 14, rows: 6, spacingX: 104, spacingY: 82, top: 370 },
          ...{ formation: "checker", entry: "cascade", motion: "tide", swayDistance: 60 },
        },
      },
      grains: 5,
    },
  ] satisfies GuestWave[],
  cans: [
    { at: 14, x: -260 },
    { at: 20, x: 180 },
    { at: 26, x: -420 },
    { at: 33, x: 340 },
    { at: 34.5, x: -340 },
    { at: 39, x: 60 },
    { at: 44, x: 300 },
    { at: 55, x: -480 },
    { at: 56.5, x: 480 },
    { at: 58, x: 0 },
  ] satisfies CanStart[],
  /** The clock runs this much faster while no pest lives. */
  rush: 3,

  /**
   * A sick pest bursts after `seconds` (each one a little earlier or later, by `spread`). Its cloud makes each pest in `reach`
   * sick. The cloud is only a picture after that: it is gone in `cloudSeconds`.
   */
  sick: { seconds: 0.34, spread: 0.1, reach: 86, cloudSeconds: 0.95 },
  /**
   * The chain: all pests that make each other sick, without a pause of `pauseSeconds`. From the pest number `double` on, each
   * one gives two times its share. A chain of `good` or `great` pests gets its words for `wordSeconds`.
   */
  chain: { pauseSeconds: 0.45, double: 6, good: 25, great: 60, wordSeconds: 1.8 },
  /**
   * The can: it floats down with `fall` and swings `sway` to each side. The gas, a burst or another can sets it off after
   * `fuseSeconds`: all pests in `reach` get sick, and the enemy shots there are gone.
   */
  can: { radius: 27, fall: 74, sway: 46, swaySeconds: 3.4, fuseSeconds: 0.12, reach: 270 },

  /** The last picture lasts this long. */
  endSeconds: 2.4,
  /** The grains when the last pest is gone. */
  pollen: { end: 10 },
  /** The hint at the start. */
  hintSeconds: 6,
};

/** All pollen of the level: two times the share of each guest (a pest late in a chain), and the end. */
export const POISON_POLLEN = mostGuestGrains(POISON.guests) + POISON.pollen.end;
