import { WATERING_CAN } from "../content/weapons.ts";
import { NO_SHOTS } from "./bark-doll.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { damageOf, hurt, targetRadiusOf } from "./hits.ts";
import type { GameState, SpecialBurst } from "./state.ts";

// PROTOTYPE (2026-12-21): the watering can, a special weapon (`WATERING_CAN` in `content/weapons.ts`). A wave of water runs
// from Seven up over the whole width of the field. It washes away the enemy shots in its band (not the drops in
// `NO_SHOTS`: the rain and the bait are no shots), and it hurts each enemy that it passes one time.

/** The can tips over: the wave starts at the place of the burst. A new wave takes the place of the old one. */
export function startWave(state: GameState, { y, size, power }: SpecialBurst): void {
  state.waterWave = { y, prevY: y, hurt: [], size, power };
}

/** The wave for one tick: it runs up, washes the shots away and hurts the enemies in its band. */
export function moveWave(state: GameState, events: SimEvent[]): void {
  const wave = state.waterWave;
  if (wave === null) return;
  wave.prevY = wave.y;
  wave.y += WATERING_CAN.waveSpeed * TICK_SECONDS;
  const low = wave.prevY - WATERING_CAN.band * wave.size;
  const high = wave.y;
  const inBand = (y: number, radius: number) => y + radius >= low && y - radius <= high;
  state.drops = state.drops.filter(
    (drop) =>
      (drop.look !== undefined && NO_SHOTS.includes(drop.look)) || !inBand(drop.y, drop.radius),
  );
  state.stinkBombs = state.stinkBombs.filter((bomb) => !inBand(bomb.y, 0));
  let kept = 0;
  for (const enemy of state.enemies) {
    if (
      isReachable(enemy) &&
      !wave.hurt.includes(enemy.id) &&
      inBand(enemy.y, targetRadiusOf(enemy))
    ) {
      wave.hurt.push(enemy.id);
      const damage = damageOf(enemy, "blast", WATERING_CAN.damage * wave.power);
      if (hurt(state, enemy, damage, events)) continue;
    }
    state.enemies[kept] = enemy;
    kept += 1;
  }
  state.enemies.length = kept;
  if (low > FIELD.height / 2) state.waterWave = null;
}
