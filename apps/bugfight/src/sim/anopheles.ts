import { ANOPHELES, type MosquitoGroup } from "../content/enemies.ts";
import { aimAt, setState, ticksOf } from "./enemy-helpers.ts";
import { addSquads, diveOn, moveInSquad, startSquadAttacks } from "./mosquitoes.ts";
import type { Anopheles, Attacks, Enemy, GameState } from "./state.ts";
import { aimPointOf } from "./target.ts";

/**
 * The malaria mosquitoes, a variant of the mosquito. Their squads move with the code of the mosquitoes
 * (`moveInSquad()`). Only their sting is their own: a dive with a kink.
 */

/** Adds the squads of malaria mosquitoes of a wave to the list. All wait over the field. */
export function addAnopheles(group: MosquitoGroup, enemies: Enemy[]): void {
  addSquads(group, enemies, "anopheles");
}

/**
 * Moves one malaria mosquito for one tick. Its sting: a short first dive, then it holds still, turns to Seven and
 * blinks, then the second dive.
 */
export function moveAnopheles(state: GameState, mosquito: Anopheles, group: MosquitoGroup): void {
  // `moveInSquad()` calls the attack only in the states "diving", "kinking" and "plunging".
  moveInSquad(state, mosquito, group, (place) => {
    if (mosquito.state === "diving") {
      if (!diveOn(state, mosquito, place)) return;
      if (mosquito.stateTicks >= ticksOf(ANOPHELES.firstDiveSeconds)) {
        setState(mosquito, "kinking");
        // It turns to Seven once: the player sees the new line while it blinks.
        aimAt(mosquito, aimPointOf(state, mosquito));
      }
      return;
    }
    if (mosquito.state === "kinking") {
      if (mosquito.stateTicks >= ticksOf(ANOPHELES.kinkSeconds)) setState(mosquito, "plunging");
      return;
    }
    diveOn(state, mosquito, place);
  });
}

/** The first attack of the malaria mosquitoes: the first squad attacks after a time. */
export function firstAnophelesAttack(): Attacks["anopheles"] {
  return { ticks: ticksOf(ANOPHELES.firstAttackSeconds), squad: 0 };
}

/** The squads of malaria mosquitoes attack one after the other. `free` are the ones that are not wrapped. */
export function startAnophelesAttacks(
  state: GameState,
  free: Anopheles[],
  group: MosquitoGroup,
): void {
  startSquadAttacks(state, free, group, state.attacks.anopheles, ANOPHELES.attackEverySeconds);
}
