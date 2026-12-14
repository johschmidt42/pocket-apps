import { TALISMAN } from "../content/talismans.ts";
import { seedsOf } from "../content/weapons.ts";
import { blastEnemies, blastThings } from "./blast-circle.ts";
import type { SimEvent } from "./events.ts";
import type { GameState } from "./state.ts";

/**
 * The leaf of a stinging nettle (a talisman): what hurts Seven burns itself. A hit on him sets `player.nettleStings`
 * (`playerHits()`). In the next tick, a burst around him hurts the enemies near him and destroys the enemy shots in a
 * larger circle. Call it before `burstWithBoss()`: the burst can kill a boss.
 */
export function stingBack(state: GameState, events: SimEvent[]): void {
  const { player } = state;
  if (!player.nettleStings) return;
  player.nettleStings = false;
  const { radius, clear, damage } = TALISMAN.nettle;
  const { x, y } = player;
  events.push({ type: "nettle-burst", x, y });
  const strength = seedsOf(player.level).damage * damage;
  blastEnemies(state, { x, y, radius }, () => strength, events);
  blastThings(state, { x, y, radius: clear }, events);
}
