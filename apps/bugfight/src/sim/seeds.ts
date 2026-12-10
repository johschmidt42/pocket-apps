import { roundsUsed, rushed } from "./drops.ts";
import { MUZZLE_Y } from "../content/tuning.ts";
import { barrelOf, seedsOf, SEED_SHOOTER, type SeedCore } from "../content/weapons.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { cycleMagazine } from "./magazine.ts";
import { ticksOf } from "./enemy-helpers.ts";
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
  chargePulse(state, events);
  const result = cycleMagazine(player.gauges.seeds, spec, wanted, () => {
    const { count, damage, radius, speed, gap } = barrelOf(player.barrel, seedsOf(player.level));
    // A charged shot of the rest pulse: stronger and larger stones.
    const charged = player.charged > 0;
    if (charged) player.charged -= 1;
    const { pulse } = SEED_SHOOTER.drums;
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
        radius: charged ? radius * pulse.radius : radius,
        damage: damage * DAMAGE_OF_CORE[player.core] * (charged ? pulse.damage : 1),
        kind: KIND_OF_CORE[player.core],
        pierce: player.core === "pierce" ? weapon.pierceThrough : 0,
        charged,
        hit: [],
      });
    }
    return roundsUsed(player, 1);
  });
  if (result !== null) events.push({ type: "seed-shot" });
  if (result === "emptied") events.push({ type: "drum-empty" });
}

/** The ticks without a shot after which the drum of the rest pulse is charged. */
const PULSE_REST_TICKS = ticksOf(SEED_SHOOTER.drums.pulse.restSeconds);

/**
 * The drum of the rest pulse (`SeedDrum` "pulse"): after a rest without a shot (also while the drum fills again), its
 * next shots are charged.
 */
function chargePulse(state: GameState, events: SimEvent[]): void {
  const { player } = state;
  if (player.drum !== "pulse" || player.charged > 0) return;
  if (player.gauges.seeds.idleTicks < PULSE_REST_TICKS) return;
  player.charged = SEED_SHOOTER.drums.pulse.stones;
  events.push({ type: "pulse-ready" });
}

/**
 * A stone killed an enemy. The refill drum (`SeedDrum` "refill") gets stones back, up to its full size.
 */
export function refundStones(state: GameState, events: SimEvent[]): void {
  const { player } = state;
  if (player.drum !== "refill") return;
  const magazine = player.gauges.seeds;
  const full = magazineOfPlayer("seeds", player).rounds;
  if (magazine.rounds >= full) return;
  magazine.rounds = Math.min(magazine.rounds + SEED_SHOOTER.drums.refill.rounds, full);
  events.push({ type: "stones-back" });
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
      charged: false,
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
