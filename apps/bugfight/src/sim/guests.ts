import type { GuestWave } from "../content/guests.ts";
import { GROUP_OF, type Wave } from "../content/waves.ts";
import { createEnemies } from "./enemies.ts";
import type { SimEvent } from "./events.ts";
import type { GuestBook } from "./greenhouse-hazards-state.ts";
import { dropPollen, sendPollen } from "./loot.ts";
import { openGrains } from "./pollen-budget.ts";
import type { GameState } from "./state.ts";
import { sideWave } from "./side-view.ts";

// The guests of a hazard level of the greenhouse: small waves of known enemies that come on time (`GuestWave` in
// `content/guests.ts`). Their groups go into the wave of the level: each enemy moves with the group of its kind. A guest
// drops no share of the pollen of the level (`isLootless()`): the hazard pays it, and two times as much when the hazard
// killed it.

/** An empty book: no guest came yet. */
export function firstBook(): GuestBook {
  return { next: 0, guests: [], carry: 0 };
}

/** True if an enemy of a kind of this wave still lives: then a new group of the kind cannot come yet. */
function isTaken(state: GameState, wave: Wave): boolean {
  return state.enemies.some((enemy) => wave[GROUP_OF[enemy.kind]] !== undefined);
}

/** The next waves of guests come when their time is there, and their kinds are free. */
export function bringGuests(
  state: GameState,
  waves: readonly GuestWave[],
  book: GuestBook,
  seconds: number,
): void {
  const next = waves[book.next];
  if (next === undefined || next.at > seconds || isTaken(state, next.wave)) return;
  book.next += 1;
  // In a level from the side, a wave of guests is fitted into its field, as each wave.
  const wave = state.field.view === "side" ? sideWave(next.wave) : next.wave;
  const coming = createEnemies(wave, state.nextId, state.field);
  const share = coming.length === 0 ? 0 : next.grains / coming.length;
  for (const enemy of coming) {
    enemy.guest = true;
    book.guests.push({ id: enemy.id, share });
  }
  state.enemies.push(...coming);
  state.nextId += coming.length;
  state.wave = { ...state.wave, ...wave };
}

/** True when all waves of guests came and none of them lives. */
export function areGuestsGone(
  state: GameState,
  waves: readonly GuestWave[],
  book: GuestBook,
): boolean {
  return book.next >= waves.length && !state.enemies.some((enemy) => enemy.guest === true);
}

/**
 * A guest died at this place: it pays its share. `hazard`: the hazard killed it, and it pays two times its share. Its
 * grains fly to Seven then: he cannot fetch them out of the hazard.
 */
export function payGuest(
  state: GameState,
  book: GuestBook,
  id: number,
  at: { x: number; y: number },
  hazard: boolean,
): void {
  const index = book.guests.findIndex((guest) => guest.id === id);
  const guest = book.guests[index];
  if (guest === undefined) return;
  book.guests.splice(index, 1);
  book.carry += guest.share * (hazard ? 2 : 1);
  const grains = Math.min(Math.floor(book.carry + 1e-9), Math.floor(openGrains(state)));
  if (grains <= 0) return;
  book.carry -= grains;
  if (hazard) sendPollen(state, at.x, at.y, grains);
  else dropPollen(state, at.x, at.y, grains);
}

/** Sends this many grains to Seven, but not more than the level still has open. */
export function sendGrains(state: GameState, at: { x: number; y: number }, grains: number): void {
  const open = Math.min(grains, Math.floor(openGrains(state)));
  if (open > 0) sendPollen(state, at.x, at.y, open);
}

/** The guests that died in this tick by other means (for example a stone) pay their shares. */
export function payDeadGuests(
  state: GameState,
  book: GuestBook,
  events: readonly SimEvent[],
): void {
  for (const event of events)
    if (event.type === "enemy-died") payGuest(state, book, event.id, event, false);
}
