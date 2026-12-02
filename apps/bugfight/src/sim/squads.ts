import { isOneOf } from "@pocket-apps/core/one-of";
import { SQUAD_KINDS, type AntGroup, type SquadKind } from "../content/enemies.ts";
import type { Wave } from "../content/waves.ts";
import { addAnts } from "./ants.ts";
import { addCarpenters } from "./carpenters.ts";
import { addFireAnts } from "./fireants.ts";
import { addLeafcutters } from "./leafcutters.ts";
import type { Enemy, GameState } from "./state.ts";

/**
 * The blocks of ants that the queen of the ants calls in her fight: the flying ants, the fire ants, the leafcutter ants
 * and the carpenter ants of the waves. A block flies in as in a wave and keeps all its moves and attacks. See `squads`
 * in `ANT_QUEEN`.
 */

/** The wave with the block of a kind of ants: the members of the block move with this group (`groupOf`). */
function withSquad(wave: Wave, kind: SquadKind, block: AntGroup): Wave {
  switch (kind) {
    case "ant":
      return { ...wave, ants: block };
    case "fireant":
      return { ...wave, fireants: block };
    case "leafcutter":
      return { ...wave, leafcutters: block };
    case "carpenter":
      return { ...wave, carpenters: block };
  }
}

/** The members of a block of a kind of ants, with ids from 1. */
function membersOf(kind: SquadKind, block: AntGroup): Enemy[] {
  const members: Enemy[] = [];
  switch (kind) {
    case "ant":
      addAnts(block, members);
      break;
    case "fireant":
      addFireAnts(block, members);
      break;
    case "leafcutter":
      addLeafcutters(block, members);
      break;
    case "carpenter":
      addCarpenters(block, members);
      break;
  }
  return members;
}

/**
 * A block of ants of a kind comes: the wave gets its group, and its members fly in from the corners to their places.
 * Call it only while no block lives (`squadAlive`): the members of a block move with the group of the wave.
 */
export function callSquad(state: GameState, kind: SquadKind, block: AntGroup): void {
  state.wave = withSquad(state.wave, kind, block);
  for (const member of membersOf(kind, block)) {
    member.id = state.nextId;
    state.nextId += 1;
    state.enemies.push(member);
  }
}

/** True while an ant of a block that she called lives. */
export function squadAlive(state: GameState): boolean {
  return state.enemies.some((enemy) => isOneOf(SQUAD_KINDS, enemy.kind));
}
