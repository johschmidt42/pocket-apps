import { isOneOf } from "@pocket-apps/core/one-of";
import { ANT_QUEEN, SQUAD_KINDS, type SquadKind } from "../content/enemies.ts";
import type { Wave } from "../content/waves.ts";
import { addAnts } from "./ants.ts";
import { addArmyAnts } from "./armyants.ts";
import { addCarpenters } from "./carpenters.ts";
import { addFireAnts } from "./fireants.ts";
import { addLeafcutters } from "./leafcutters.ts";
import { addWoodAnts } from "./woodants.ts";
import { joinFight } from "./enemy-helpers.ts";
import type { Enemy, GameState } from "./state.ts";

/**
 * The ants that the queen of the ants calls in her fight: the plain ants of the waves. They fly in as in a wave and keep all their moves and attacks. See `squadKinds` in `ANT_QUEEN`.
 */

/** The height of the row number `row` of her ants: the first one is at the top, the next ones are under it. */
function rowTop(row: number): number {
  return ANT_QUEEN.squad.top - row * ANT_QUEEN.squad.spacingY;
}

/** The height of the row of each kind in the wave. The army ants have no row: they march through the field. */
const TOP_OF: Record<SquadKind, (wave: Wave) => number | undefined> = {
  ant: (wave) => wave.ants?.top,
  fireant: (wave) => wave.fireants?.top,
  leafcutter: (wave) => wave.leafcutters?.top,
  carpenter: (wave) => wave.carpenters?.top,
  woodant: (wave) => wave.woodants?.top,
  armyant: () => undefined,
};

/**
 * The first row in which none of her ants lives, or `undefined` while there is none. Thus two rows are never at the same
 * place, one ant on the other (the user's report, 2026-12-26).
 */
function freeRow(state: GameState): number | undefined {
  const taken = SQUAD_KINDS.filter((kind) => squadSize(state, kind) > 0).map((kind) =>
    TOP_OF[kind](state.wave),
  );
  for (let row = 0; row < ANT_QUEEN.squadRows; row++) {
    if (!taken.includes(rowTop(row))) return row;
  }
  return undefined;
}

/**
 * The wave with the group of the ants of a kind that she calls, and their members, with ids from 1. A block is one row
 * of `columns`. The army ants are no block: they come in two columns of `columns + 1`.
 */
function squadOf(
  kind: SquadKind,
  columns: number,
  row: number,
): { wave: Partial<Wave>; members: Enemy[] } {
  const { squad } = ANT_QUEEN;
  const top = rowTop(row);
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
    case "armyant": {
      const army = { columns: 2, length: columns + 1 };
      addArmyAnts(army, members);
      return { wave: { armyants: army }, members };
    }
  }
}

/**
 * The ants of a kind come: the wave gets their group, and they fly in. Call it only while none of this kind lives
 * (`squadSize()`): they move with the group of the wave. They get the first free row. Returns false if no row is free:
 * then they do not come.
 */
export function callSquad(state: GameState, kind: SquadKind, columns: number): boolean {
  const row = kind === "armyant" ? 0 : freeRow(state);
  if (row === undefined) return false;
  const { wave, members } = squadOf(kind, columns, row);
  state.wave = { ...state.wave, ...wave };
  joinFight(state, members);
  return true;
}

/** The number of the living ants that she called: of one kind, or of all kinds. */
export function squadSize(state: GameState, kind?: SquadKind): number {
  return state.enemies.filter((enemy) =>
    kind === undefined ? isOneOf(SQUAD_KINDS, enemy.kind) : enemy.kind === kind,
  ).length;
}
