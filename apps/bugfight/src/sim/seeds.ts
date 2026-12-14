import { isRushing, roundsUsed, rushed } from "./drops.ts";
import { TALISMAN } from "../content/talismans.ts";
import { MUZZLE_Y } from "../content/tuning.ts";
import { barrelOf, ofStep, seedsOf, SEED_SHOOTER, type SeedCore } from "../content/weapons.ts";
import { isBossKind } from "./boss.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { clearShots } from "./blast-circle.ts";
import { cranked, sideStones, turnCrank } from "./attachment.ts";
import { cycleMagazine } from "./magazine.ts";
import { bounceBack, canBounce } from "./rubber.ts";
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
  const { seeds: magazine } = player.gauges;
  turnCrank(player, wanted && !magazine.locked && magazine.rounds > 0);
  // The rush and the crank do not add up: together, the gun fired twice as fast (the user, 2026-12-14).
  const bought = magazineOfPlayer("seeds", player);
  const { spec, rest } = isRushing(player)
    ? { spec: rushed(bought, player), rest: 0 }
    : cranked(bought, player);
  const result = cycleMagazine(magazine, spec, wanted, (left) => {
    const plain = seedsOf(player.level);
    const { count, damage, radius, speed, gap } = barrelOf(player.barrel, plain, player.barrelStep);
    const used = roundsUsed(player, 1);
    const drum = drumShot(player, used, left);
    const pearl = !drum.finale && shootsPearl(player);
    if (pearl) events.push({ type: "pearl-shot" });
    const { damage: harder, size } = pearl ? TALISMAN.pearl : { damage: 1, size: 1 };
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
        radius: drum.finale ? radius * SEED_SHOOTER.drums.finale.size : radius * size,
        damage: damage * hornFactor(player) * drum.damage * harder,
        kind: KIND_OF_CORE[player.core],
        ...(player.coat === "none" ? {} : { coat: player.coat }),
        pierce: player.core === "pierce" ? ofStep(weapon.pierceThrough, player.coreStep) : 0,
        finale: drum.finale,
        ...(drum.glow === null ? {} : { glow: drum.glow }),
        ...(pearl ? { pearl } : {}),
        hit: [],
      });
    }
    state.seeds.push(
      ...sideStones(player, {
        y: player.y + MUZZLE_Y,
        speed,
        radius: plain.radius,
        damage: plain.damage * hornFactor(player),
        kind: KIND_OF_CORE[player.core],
        ...(player.coat === "none" ? {} : { coat: player.coat }),
      }),
    );
    return used;
  });
  if (result !== null) {
    player.crankRest = rest;
    events.push({ type: "seed-shot" });
  }
  // The last stones of the finale drum tick higher and higher; when only blast stones are left, the player hears and
  // sees it.
  if (result === "used" && player.drum === "finale") {
    const toBlast = toFirstBlast(player, player.gauges.seeds.rounds);
    if (toBlast === 1) events.push({ type: "finale-ready" });
    else if (toBlast > 1 && toBlast <= FINALE_TICK_STONES) {
      events.push({ type: "finale-tick", left: toBlast });
    }
  }
  if (result === "emptied") events.push({ type: "drum-empty" });
}

/** What the drum does with a shot of the "Kernspucker" (`SeedDrum`). */
type DrumShot = { finale: boolean; damage: number; glow: NonNullable<Seed["glow"]> | null };

/** The number of the first blast stone of the finale drum, counted from the next shot (1). 0 or less: one is gone. */
export function toFirstBlast(player: Pick<Player, "drumStep">, rounds: number): number {
  return rounds - ofStep(SEED_SHOOTER.drums.finale.blasts, player.drumStep) + 1;
}

/**
 * The shot of a drum with `left` rounds. The last shots of the finale drum are blast stones, and the stones before them
 * glow more and more. The refill drum shoots the stones that came back first: from the step 2 on, they hit harder.
 */
function drumShot(player: Player, used: number, left: number): DrumShot {
  const plain = { finale: false, damage: 1, glow: null };
  // In the rush of sugar, the drum gives no round.
  if (used === 0) return plain;
  if (player.drum === "finale") {
    const toBlast = toFirstBlast(player, left);
    if (toBlast <= 1) return { ...plain, finale: true };
    const heat = 1 - (toBlast - 1) / FINALE_TICK_STONES;
    return heat <= 0 ? plain : { ...plain, glow: { kind: "ember", heat } };
  }
  if (player.freshStones <= 0) return plain;
  player.freshStones -= 1;
  const damage = ofStep(SEED_SHOOTER.drums.refill.damage, player.drumStep);
  return damage === 1 ? plain : { ...plain, damage, glow: { kind: "fresh" } };
}

/** The horn of the rhino beetle (a talisman): with few spots, the stones of Seven hit harder. */
function hornFactor({ talismans, spots }: Player): number {
  const { horn } = TALISMAN;
  return talismans.includes("horn") && spots <= horn.spots ? horn.damage : 1;
}

/**
 * The river pearl (a talisman): true if this shot is a pearl. The two stones of a double barrel are one shot. A blast stone
 * of the finale drum is never a pearl: the pearl waits for the next shot.
 */
function shootsPearl(player: Player): boolean {
  if (!player.talismans.includes("pearl")) return false;
  player.pearlShots += 1;
  if (player.pearlShots < TALISMAN.pearl.every) return false;
  player.pearlShots = 0;
  return true;
}

/** The finale drum ticks from this number on before its first blast stone (its glow starts there too). */
export const FINALE_TICK_STONES = 6;

/**
 * A stone hit an enemy: with the refill drum (`SeedDrum` "refill"), the enemy keeps the stone until its death. The
 * count of a dead enemy goes away. The small stones of the fan cost no round: they do not count. A boss does not die in between: it gives back each `boss`-th shot that hits it.
 */
export function countStone(state: GameState, seed: Seed, enemy: Enemy, events: SimEvent[]): void {
  const { player } = state;
  if (player.drum !== "refill" || seed.side === true) return;
  let counted = state.stoneHits.find((candidate) => candidate.id === enemy.id);
  if (counted === undefined) {
    // Before the list grows, it forgets the enemies that died in another way (the gas, a burst).
    state.stoneHits = state.stoneHits.filter((hits) =>
      state.enemies.some((candidate) => candidate.id === hits.id),
    );
    counted = { id: enemy.id, hits: 0 };
    state.stoneHits.push(counted);
  }
  counted.hits += 1;
  if (!isBossKind(enemy.kind)) return;
  if (counted.hits < SEED_SHOOTER.drums.refill.boss * stonesOfShot(player)) return;
  counted.hits = 0;
  giveBack(player, 1, seed, events);
}

/**
 * A stone killed this enemy. The refill drum (`SeedDrum` "refill") gets back the stones in it: 1 for a kill with one
 * stone, at most `most` for a tough enemy, and not more than its full size. The two stones of a double barrel are one
 * round of the drum. An enemy that only small stones of the fan hit (`seed` is the one that killed it) gives none back.
 */
export function refundStones(
  state: GameState,
  seed: Pick<Seed, "side">,
  enemy: Enemy,
  events: SimEvent[],
): void {
  const { player } = state;
  if (player.drum !== "refill") return;
  const index = state.stoneHits.findIndex((candidate) => candidate.id === enemy.id);
  const hits = state.stoneHits[index]?.hits ?? (seed.side === true ? 0 : 1);
  if (index >= 0) state.stoneHits.splice(index, 1);
  const rounds = Math.ceil(hits / stonesOfShot(player));
  giveBack(player, Math.min(rounds, SEED_SHOOTER.drums.refill.most), enemy, events);
}

/** The stones of one shot: two with the double barrel. */
function stonesOfShot({ barrel }: Player): number {
  return barrel === "double" ? 2 : 1;
}

/** These stones fly back from this place into the drum, but not more than it can hold. They are fresh. */
function giveBack(
  player: Player,
  wanted: number,
  { x, y }: { x: number; y: number },
  events: SimEvent[],
): void {
  const magazine = player.gauges.seeds;
  const stones = Math.min(wanted, magazineOfPlayer("seeds", player).rounds - magazine.rounds);
  if (stones <= 0) return;
  magazine.rounds += stones;
  player.freshStones += stones;
  events.push({ type: "stones-back", x, y, stones });
}

/** The kind of a new stone for each kind of the stones of the player. */
const KIND_OF_CORE: Record<SeedCore, Seed["kind"]> = {
  plain: "stone",
  pierce: "piercer",
  split: "splitter",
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
      ...(seed.coat === undefined ? {} : { coat: seed.coat }),
      pierce: 0,
      finale: false,
      ...(seed.side === true ? { side: true } : {}),
      hit: [hit.id],
    };
  });
}

/**
 * Moves each stone for one tick. A stone out of the field goes away. With the rubber ring (a talisman), one that hit nothing
 * bounces back from the edge (`rubber.ts`).
 */
export function moveSeeds(state: GameState, events: SimEvent[] = []): void {
  const top = FIELD.height / 2 + 40;
  const side = FIELD.width / 2 + 40;
  let kept = 0;
  for (const seed of state.seeds) {
    seed.prevX = seed.x;
    seed.prevY = seed.y;
    seed.x += seed.speedX * TICK_SECONDS;
    seed.y += seed.speedY * TICK_SECONDS;
    if (canBounce(state, seed)) bounceBack(state, seed, events);
    // A pearl takes the enemy shots on its way with it.
    if (seed.pearl === true) {
      clearShots(state, { x: seed.x, y: seed.y, radius: TALISMAN.pearl.wash });
    }
    if (Math.abs(seed.y) > top || Math.abs(seed.x) > side) continue;
    state.seeds[kept] = seed;
    kept += 1;
  }
  state.seeds.length = kept;
}
