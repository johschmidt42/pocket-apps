import { isOneOf } from "@pocket-apps/core/one-of";
import { ANT_QUEEN, SQUAD_KINDS, type SquadKind } from "../content/enemies.ts";
import type { Wave } from "../content/waves.ts";
import { addAnts } from "./ants.ts";
import { addArmyAnts } from "./armyants.ts";
import { addCarpenters } from "./carpenters.ts";
import { addFireAnts } from "./fireants.ts";
import { addKamikazes } from "./kamikazes.ts";
import { addLeafcutters } from "./leafcutters.ts";
import { addTrapjaws } from "./trapjaws.ts";
import { addWoodAnts } from "./woodants.ts";
import type { Enemy, GameState } from "./state.ts";

/**
 * The ants that the queen of the ants calls in her fight: each kind of ant of the waves but the guard ant. They fly
 * in as in a wave and keep all their moves and attacks. See `squadKinds` in `ANT_QUEEN`.
 */

/**
 * The wave with the group of the ants of a kind that she calls, and their members, with ids from 1. A block is one row
 * of `columns`. The army ants come in two columns of `columns + 2`, the trap-jaw ants in a row of `columns - 2`: they
 * are not blocks.
 */
function squadOf(
  kind: SquadKind,
  columns: number,
  below: boolean,
): { wave: Partial<Wave>; members: Enemy[] } {
  const { squad } = ANT_QUEEN;
  const top = below ? squad.top - squad.spacingY : squad.top;
  const block = { ...squad, top, columns };
  const members: Enemy[] = [];
  switch (kind) {
    case "ant":
      addAnts(block, members);
      return { wave: { ants: block }, members };
    case "fireant":
      addFireAnts(block, members);
      return { wave: { fireants: block }, members };
    case "leafcutter":
      addLeafcutters(block, members);
      return { wave: { leafcutters: block }, members };
    case "carpenter":
      addCarpenters(block, members);
      return { wave: { carpenters: block }, members };
    case "woodant":
      addWoodAnts(block, members);
      return { wave: { woodants: block }, members };
    case "kamikaze":
      addKamikazes(block, members);
      return { wave: { kamikazes: block }, members };
    case "armyant": {
      const army = { columns: 2, length: columns + 2 };
      addArmyAnts(army, members);
      return { wave: { armyants: army }, members };
    }
    case "trapjaw": {
      const row = { count: columns - 2, top };
      addTrapjaws(row, members);
      return { wave: { trapjaws: row }, members };
    }
  }
}

/**
 * The ants of a kind come: the wave gets their group, and they fly in. Call it only while none of this kind lives
 * (`squadSize()`): they move with the group of the wave. `below`: their row is one row lower, under the ants that live.
 */
export function callSquad(state: GameState, kind: SquadKind, columns: number, below = false): void {
  const { wave, members } = squadOf(kind, columns, below);
  state.wave = { ...state.wave, ...wave };
  for (const member of members) {
    member.id = state.nextId;
    state.nextId += 1;
    state.enemies.push(member);
  }
}

/** The number of the living ants that she called: of one kind, or of all kinds. */
export function squadSize(state: GameState, kind?: SquadKind): number {
  return state.enemies.filter((enemy) =>
    kind === undefined ? isOneOf(SQUAD_KINDS, enemy.kind) : enemy.kind === kind,
  ).length;
}
