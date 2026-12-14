import { TALISMAN } from "../content/talismans.ts";
import { PLAYER } from "../content/tuning.ts";
import { seedsOf } from "../content/weapons.ts";
import { blastEnemies, blastThings } from "./blast-circle.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import type { GameState, Player } from "./state.ts";

/**
 * The diving bell (a talisman): the water spider lives under water in a bubble of air that it spins itself. After a hit, such
 * a bubble wraps Seven. He is safe for a longer time. At its end the bubble bursts: a ring of water hurts the enemies near him
 * and washes their shots away.
 */

/** The time that Seven is safe after the last hit, in ticks: longer in the bubble of the diving bell. */
export function safeTicksOf({ inAirbell }: Pick<Player, "inAirbell">): number {
  return ticksOf(PLAYER.safeSeconds * (inAirbell ? TALISMAN.airbell.safe : 1));
}

/** A hit on Seven: for some time, nothing hurts him. With the diving bell, the bubble wraps him, and the time is longer. */
export function makeSafe(player: Player): void {
  player.inAirbell = player.talismans.includes("airbell");
  player.safeTicks = safeTicksOf(player);
}

/**
 * The bubble bursts when the safe time is over. Call it before `burstWithBoss()`: the ring of water can kill a boss. And call
 * it before `playerHits()`: the ring washes the shots away that would hit Seven in this tick.
 */
export function burstBell(state: GameState, events: SimEvent[]): void {
  const { player } = state;
  if (!player.inAirbell || player.safeTicks > 0) return;
  player.inAirbell = false;
  const { radius, damage } = TALISMAN.airbell;
  const { x, y } = player;
  events.push({ type: "airbell-burst", x, y });
  const strength = seedsOf(player.level).damage * damage;
  blastEnemies(state, { x, y, radius }, () => strength, events);
  blastThings(state, { x, y, radius }, events);
}
