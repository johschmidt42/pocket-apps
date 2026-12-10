import { roundsUsed, rushed } from "./drops.ts";
import { MUZZLE_Y } from "../content/tuning.ts";
import { barrelOf, seedsOf, SEED_SHOOTER, type SeedCore } from "../content/weapons.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { cycleMagazine } from "./magazine.ts";
import type { GameState, Seed } from "./state.ts";
import { magazineOfPlayer } from "./upgrades.ts";

/**
 * The "Kernspucker" for one tick. A shot takes one stone from the drum. Without shots, the drum
 * fills again, stone by stone. An empty drum locks the weapon until the drum is full, as the tank does.
 */
export function shoot(state: GameState, wanted: boolean, events: SimEvent[]): void {
  const { player } = state;
  const weapon = SEED_SHOOTER;
  // In the rush of sugar, it fires faster and does not empty.
  const spec = rushed(magazineOfPlayer("seeds", player), player);
  const result = cycleMagazine(player.gauges.seeds, spec, wanted, (left) => {
    const { count, damage, radius, speed, gap } = barrelOf(player.barrel, seedsOf(player.level));
    const used = roundsUsed(player, 1);
    // The last shot of the finale drum: blast stones, larger.
    const finale = player.drum === "finale" && used > 0 && left <= used;
    for (let index = 0; index < count; index++) {
      const x = player.x + (index - (count - 1) / 2) * gap;
      const y = player.y + MUZZLE_Y;
      state.seeds.push({
        x,
        y,
        prevX: x,
        prevY: y,
        speedX: 0,
        speedY: speed,
        radius: finale ? radius * SEED_SHOOTER.drums.finale.size : radius,
        damage: damage * DAMAGE_OF_CORE[player.core],
        kind: KIND_OF_CORE[player.core],
        pierce: player.core === "pierce" ? weapon.pierceThrough : 0,
        finale,
        hit: [],
      });
    }
    return used;
  });
  if (result !== null) events.push({ type: "seed-shot" });
  // The last stones of the finale drum tick higher and higher; when only the blast stone is left, the player hears
  // and sees it.
  const left = player.gauges.seeds.rounds;
  if (result === "used" && player.drum === "finale" && left <= FINALE_TICK_STONES) {
    events.push(left === 1 ? { type: "finale-ready" } : { type: "finale-tick", left });
  }
  if (result === "emptied") events.push({ type: "drum-empty" });
}

/** The finale drum ticks from this number of stones left (the glow of `render/finale-view.ts` starts there too). */
export const FINALE_TICK_STONES = 6;

/**
 * A stone killed an enemy. The refill drum (`SeedDrum` "refill") gets stones back, up to its full size.
 */
export function refundStones(state: GameState, x: number, y: number, events: SimEvent[]): void {
  const { player } = state;
  if (player.drum !== "refill") return;
  const magazine = player.gauges.seeds;
  const full = magazineOfPlayer("seeds", player).rounds;
  if (magazine.rounds >= full) return;
  const stones = Math.min(SEED_SHOOTER.drums.refill.rounds, full - magazine.rounds);
  magazine.rounds += stones;
  events.push({ type: "stones-back", x, y, stones });
}

/** The kind of a new stone for each kind of the stones of the player. */
const KIND_OF_CORE: Record<SeedCore, Seed["kind"]> = {
  plain: "stone",
  pierce: "piercer",
  split: "splitter",
  chili: "chili",
  resin: "resin",
};

/** The damage of a stone of each kind, as a part of the damage of a plain stone. */
const DAMAGE_OF_CORE: Record<SeedCore, number> = {
  plain: 1,
  pierce: 1,
  split: 1,
  chili: SEED_SHOOTER.chili.damage,
  resin: SEED_SHOOTER.resin.damage,
};

/**
 * The splinters of a splitting stone at its hit on an enemy: they fly on up, to the left and to the right, smaller and
 * weaker. They do not hit this enemy again.
 */
export function splintersOf(seed: Seed, enemyId: number): Seed[] {
  const { count, angle, speed, damage, radius } = SEED_SHOOTER.split;
  const along = Math.hypot(seed.speedX, seed.speedY) * speed;
  return Array.from({ length: count }, (_, index) => {
    const turn = count > 1 ? angle * (2 * (index / (count - 1)) - 1) : 0;
    return {
      x: seed.x,
      y: seed.y,
      prevX: seed.x,
      prevY: seed.y,
      speedX: Math.sin(turn) * along,
      speedY: Math.cos(turn) * along,
      radius: seed.radius * radius,
      damage: seed.damage * damage,
      kind: "splinter",
      pierce: 0,
      finale: false,
      hit: [enemyId],
    };
  });
}

/** Moves each stone for one tick. A stone out of the field goes away. */
export function moveSeeds(state: GameState): void {
  const top = FIELD.height / 2 + 40;
  const side = FIELD.width / 2 + 40;
  let kept = 0;
  for (const seed of state.seeds) {
    seed.prevX = seed.x;
    seed.prevY = seed.y;
    seed.x += seed.speedX * TICK_SECONDS;
    seed.y += seed.speedY * TICK_SECONDS;
    if (seed.y > top || Math.abs(seed.x) > side) continue;
    state.seeds[kept] = seed;
    kept += 1;
  }
  state.seeds.length = kept;
}
