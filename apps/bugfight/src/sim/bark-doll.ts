import { BARK_DOLL } from "../content/weapons.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import type { DropLook, GameState, SpecialBurst } from "./state.ts";

// The bark doll, a special weapon (`BARK_DOLL` in `content/weapons.ts`): a decoy just above Seven. While it stands, the
// enemies aim at it (`aimPointOf()` in `target.ts`), and it catches the enemy shots that touch it.

/** The doll lands: it stands at the place of its burst. A new doll takes the place of the old one. */
export function placeDoll(state: GameState, { x, y, size, power }: SpecialBurst): void {
  state.doll = { x, y, age: 0, standTicks: ticksOf(BARK_DOLL.standSeconds * power), size };
}

/**
 * The drops that are not shots, and that the doll does not catch: the rain of a shower and of the seed cracker, the honey
 * of a honeypot ant, the petals in the wind of the dragonfly, and the bait of a mousetrap.
 */
export const NO_SHOTS: readonly DropLook[] = ["water", "grain", "honey", "petal", "cheese", "nut"];

/**
 * The bark doll for one tick: it catches the enemy shots that touch it (not the drops in `NO_SHOTS`), and it breaks at
 * the end of its time.
 */
export function moveDoll(state: GameState, events: SimEvent[]): void {
  const { doll } = state;
  if (doll === null) return;
  const reach = BARK_DOLL.catchRadius * doll.size;
  state.drops = state.drops.filter(
    (drop) =>
      (drop.look !== undefined && NO_SHOTS.includes(drop.look)) ||
      Math.hypot(drop.x - doll.x, drop.y - doll.y) >= reach + drop.radius,
  );
  doll.age += 1;
  if (doll.age < doll.standTicks) return;
  events.push({ type: "doll-broken", x: doll.x, y: doll.y });
  state.doll = null;
}
