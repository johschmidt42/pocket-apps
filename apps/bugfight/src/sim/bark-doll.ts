import { BARK_DOLL } from "../content/weapons.ts";
import { isBoss } from "./boss.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import type { Enemy, GameState, SpecialBurst } from "./state.ts";

// The bark doll, a special weapon (`BARK_DOLL` in `content/weapons.ts`): a decoy just above Seven. While it stands, the
// enemies aim at it (`aimOf()`), and it catches the enemy shots that touch it.

/** The doll lands: it stands at the place of its burst. A new doll takes the place of the old one. */
export function placeDoll(state: GameState, { x, y, size, power }: SpecialBurst): void {
  state.doll = { x, y, age: 0, standTicks: ticksOf(BARK_DOLL.standSeconds * power), size };
}

/**
 * The point at which an enemy aims: the bark doll while it stands, else Seven. A boss always aims at Seven. `null` for a
 * group of enemies that aims as one (a flock of moths, a spout of the water striders): no boss.
 */
export function aimOf(state: GameState, enemy: Enemy | null): Point {
  const { doll } = state;
  return doll === null || (enemy !== null && isBoss(enemy)) ? state.player : doll;
}

/**
 * The bark doll for one tick: it catches the enemy shots that touch it (not the rain or the honey of a hazard), and it
 * breaks at the end of its time.
 */
export function moveDoll(state: GameState, events: SimEvent[]): void {
  const { doll } = state;
  if (doll === null) return;
  const reach = BARK_DOLL.catchRadius * doll.size;
  state.drops = state.drops.filter(
    (drop) =>
      drop.look !== undefined ||
      Math.hypot(drop.x - doll.x, drop.y - doll.y) >= reach + drop.radius,
  );
  doll.age += 1;
  if (doll.age < doll.standTicks) return;
  events.push({ type: "doll-broken", x: doll.x, y: doll.y });
  state.doll = null;
}
