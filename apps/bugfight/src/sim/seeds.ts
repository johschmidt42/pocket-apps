import { roundsUsed, rushed } from "./drops.ts";
import { TALISMAN } from "../content/talismans.ts";
import { MUZZLE_Y } from "../content/tuning.ts";
import { barrelOf, ofStep, seedsOf, SEED_SHOOTER, type SeedCore } from "../content/weapons.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { cycleMagazine } from "./magazine.ts";
import { isReachable, simOf } from "./enemy-kinds.ts";
import type { Enemy, GameState, Player, Seed } from "./state.ts";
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
    const { count, damage, radius, speed, gap } = barrelOf(
      player.barrel,
      seedsOf(player.level),
      player.barrelStep,
    );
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
        damage: damage * DAMAGE_OF_CORE[player.core] * hornFactor(player),
        kind: KIND_OF_CORE[player.core],
        pierce: player.core === "pierce" ? ofStep(weapon.pierceThrough, player.coreStep) : 0,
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

/** The horn of the rhino beetle (a talisman): with few spots, the stones of Seven hit harder. */
function hornFactor({ talismans, spots }: Player): number {
  const { horn } = TALISMAN;
  return talismans.includes("horn") && spots <= horn.spots ? horn.damage : 1;
}

/** The finale drum ticks from this number of stones left (the glow of `render/finale-view.ts` starts there too). */
export const FINALE_TICK_STONES = 6;

/**
 * A stone hit an enemy: with the refill drum (`SeedDrum` "refill"), the enemy keeps the stone until its death. The
 * count of a dead enemy goes away.
 */
export function countStone(state: GameState, enemy: Enemy): void {
  if (state.player.drum !== "refill") return;
  const counted = state.stoneHits.find((candidate) => candidate.id === enemy.id);
  if (counted !== undefined) {
    counted.hits += 1;
    return;
  }
  // Before the list grows, it forgets the enemies that died in another way (the gas, a burst).
  state.stoneHits = state.stoneHits.filter((hits) =>
    state.enemies.some((candidate) => candidate.id === hits.id),
  );
  state.stoneHits.push({ id: enemy.id, hits: 1 });
}

/**
 * A stone killed this enemy. The refill drum (`SeedDrum` "refill") gets back the stones in it: 1 for a kill with one
 * stone, at most `most` for a tough enemy, and not more than its full size.
 */
export function refundStones(state: GameState, enemy: Enemy, events: SimEvent[]): void {
  const { player } = state;
  if (player.drum !== "refill") return;
  const index = state.stoneHits.findIndex((candidate) => candidate.id === enemy.id);
  const hits = state.stoneHits[index]?.hits ?? 1;
  if (index >= 0) state.stoneHits.splice(index, 1);
  const magazine = player.gauges.seeds;
  const full = magazineOfPlayer("seeds", player).rounds;
  const stones = Math.min(hits, SEED_SHOOTER.drums.refill.most, full - magazine.rounds);
  if (stones <= 0) return;
  magazine.rounds += stones;
  events.push({ type: "stones-back", x: enemy.x, y: enemy.y, stones });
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
 * The turn of a splinter from straight up to the neighbor of a hit enemy on one side (1: the right), or null: the enemy
 * that stands next to it at a slant, or, with none there, the one beside it. The place of the neighbor counts from the
 * hit enemy, not from the stone: else a stone that hits its left half takes the enemy right above it for a neighbor on
 * the right.
 */
function turnToNeighbor(
  seed: Seed,
  hit: Enemy,
  enemies: readonly Enemy[],
  side: 1 | -1,
): number | null {
  const { reach, least, slanted, most } = SEED_SHOOTER.split.aim;
  let best: { turn: number; score: number } | null = null;
  for (const enemy of enemies) {
    if (enemy.id === hit.id || enemy.hitPoints <= 0) continue;
    if (!isReachable(enemy) || simOf(enemy.kind).solid?.(enemy) === true) continue;
    const across = (enemy.x - hit.x) * side;
    const up = enemy.y - hit.y;
    const turn = Math.atan2(across, up);
    const distance = Math.hypot(across, up);
    if (distance > reach || turn < least || turn > most) continue;
    // A neighbor at a slant is always better than one beside it.
    const score = distance + (turn > slanted ? reach : 0);
    if (best !== null && score >= best.score) continue;
    best = { turn: Math.atan2(enemy.x - seed.x, enemy.y - seed.y), score };
  }
  return best?.turn ?? null;
}

/**
 * The splinters of a splitting stone at its hit on an enemy: they fly on up, to the left and to the right, smaller and
 * weaker. They do not hit this enemy again. Each step of the way gives one more splinter. The outer two fly to the
 * neighbors of the enemy in its formation, if there are any (the user, 2026-12-13).
 */
export function splintersOf(
  seed: Seed,
  hit: Enemy,
  step = 1,
  enemies: readonly Enemy[] = [],
): Seed[] {
  const { angle, speed, damage, radius } = SEED_SHOOTER.split;
  const count = ofStep(SEED_SHOOTER.split.count, step);
  const along = Math.hypot(seed.speedX, seed.speedY) * speed;
  return Array.from({ length: count }, (_, index) => {
    const aimed =
      index === 0
        ? turnToNeighbor(seed, hit, enemies, -1)
        : index === count - 1
          ? turnToNeighbor(seed, hit, enemies, 1)
          : null;
    const turn = aimed ?? angle * (2 * (index / (count - 1)) - 1);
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
      hit: [hit.id],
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
