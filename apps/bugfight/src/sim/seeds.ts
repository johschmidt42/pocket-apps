import { isRushing, rushed } from "./drops.ts";
import { MUZZLE_Y } from "../content/tuning.ts";
import { seedsOf, SEED_SHOOTER } from "../content/weapons.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { magazineOf } from "../content/upgrades.ts";
import { cycleMagazine } from "./magazine.ts";
import type { GameState } from "./state.ts";

/**
 * The "Kernspucker" for one tick. A shot takes one stone from the drum. Without shots, the drum
 * fills again, stone by stone. An empty drum locks the weapon until the drum is full, as the tank does.
 */
export function shoot(state: GameState, wanted: boolean, events: SimEvent[]): void {
  const { player } = state;
  const weapon = SEED_SHOOTER;
  // In the rush of sugar, it fires faster and does not empty.
  const spec = rushed(magazineOf(weapon.magazine, player.upgrades), player);
  const rushing = isRushing(player);
  const result = cycleMagazine(player.gauges.seeds, spec, wanted, () => {
    const { count, damage, radius } = seedsOf(player.level);
    for (let index = 0; index < count; index++) {
      const x = player.x + (index - (count - 1) / 2) * weapon.gap;
      const y = player.y + MUZZLE_Y;
      state.seeds.push({
        x,
        y,
        prevX: x,
        prevY: y,
        speedY: weapon.speed,
        radius,
        damage,
      });
    }
    return rushing ? 0 : 1;
  });
  if (result !== null) events.push({ type: "seed-shot" });
  if (result === "emptied") events.push({ type: "drum-empty" });
}

/** Moves each stone for one tick. A stone over the field goes away. */
export function moveSeeds(state: GameState): void {
  const top = FIELD.height / 2 + 40;
  let kept = 0;
  for (const seed of state.seeds) {
    seed.prevX = seed.x;
    seed.prevY = seed.y;
    seed.y += seed.speedY * TICK_SECONDS;
    if (seed.y > top) continue;
    state.seeds[kept] = seed;
    kept += 1;
  }
  state.seeds.length = kept;
}
