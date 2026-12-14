import type { WeaponName } from "../content/weapons.ts";
import { blow, moveFluffs } from "./dandelion.ts";
import type { SimEvent } from "./events.ts";
import { movePuffs, spray } from "./gas.ts";
import { beamHits, fluffHits, gasHits, seedHits } from "./hits.ts";
import { heatLens } from "./lens.ts";
import { moveSeeds, shoot } from "./seeds.ts";
import type { GameState } from "./state.ts";

/**
 * The sim logic of each weapon, in one record. Each weapon has its own file: `gas.ts` (the gas), `seeds.ts` (the
 * "Kernspucker"), `dandelion.ts` (the "Pusteblume") and `lens.ts` (the heat of the "Brennglas"). Their hits are in
 * `hits.ts`. `step()` runs them through the functions of this file.
 *
 * A new weapon needs: its name in `WeaponName` and its gauge in `GAUGE_KINDS` (both in `content/weapons.ts`), its
 * numbers, its own file, its entry here and its place in `FIRE_ORDER` and `HIT_ORDER`. The compiler shows each missing
 * part, also in the views and in the cockpit.
 */
export type WeaponSim = {
  /**
   * The weapon for one tick. If `wanted`, it fires (when its gauge lets it). Else its gauge fills again or cools. It
   * runs for each weapon in each tick: the weapon that Seven does not carry fills again in the background.
   */
  fire: (state: GameState, wanted: boolean, events: SimEvent[]) => void;
  /** Moves the shots of the weapon in the air for one tick. `null` for a weapon with no shots in the air. */
  move: ((state: GameState, events: SimEvent[]) => void) | null;
  /** The hits of the weapon on the enemies in this tick. */
  hits: (state: GameState, events: SimEvent[]) => void;
};

const WEAPON_SIMS: Record<WeaponName, WeaponSim> = {
  lens: { fire: heatLens, move: null, hits: beamHits },
  seeds: { fire: shoot, move: moveSeeds, hits: seedHits },
  dandelion: { fire: blow, move: moveFluffs, hits: fluffHits },
  spray: { fire: spray, move: movePuffs, hits: gasHits },
};

/** An order of all weapons. The type is `never` when a weapon is missing: then the compiler shows the order. */
type AllWeapons<T extends readonly WeaponName[]> = [Exclude<WeaponName, T[number]>] extends [never]
  ? T
  : never;

/** Returns the order. The compiler refuses an order that does not have all weapons. */
function allWeapons<const T extends readonly WeaponName[]>(order: T & AllWeapons<T>): T {
  return order;
}

/** The order in which the weapons fire in a tick. Only the weapon that Seven carries fires. */
const FIRE_ORDER = allWeapons(["spray", "seeds", "lens", "dandelion"]);

/**
 * The order in which the shots move and hit in a tick. The order of the hits is important: an enemy that the gas
 * kills is gone for the stones.
 */
const HIT_ORDER = allWeapons(["spray", "seeds", "dandelion", "lens"]);

/** Moves the shots of all weapons in the air for one tick. */
export function moveShots(state: GameState, events: SimEvent[]): void {
  for (const name of HIT_ORDER) WEAPON_SIMS[name].move?.(state, events);
}

/** All weapons for one tick. If `fires`, the weapon that Seven carries fires. The others fill again. */
export function fireWeapons(state: GameState, fires: boolean, events: SimEvent[]): void {
  for (const name of FIRE_ORDER) {
    WEAPON_SIMS[name].fire(state, fires && state.player.weapon === name, events);
  }
}

/** The hits of all weapons on the enemies in this tick. */
export function weaponHits(state: GameState, events: SimEvent[]): void {
  for (const name of HIT_ORDER) WEAPON_SIMS[name].hits(state, events);
}
