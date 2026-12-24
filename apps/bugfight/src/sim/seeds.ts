import { isRushing, roundsUsed, rushed } from "./drops.ts";
import { TALISMAN } from "../content/talismans.ts";
import { MUZZLE_Y } from "../content/tuning.ts";
import { barrelOf, ofStep, seedsOf, SEED_SHOOTER, type SeedCore } from "../content/weapons.ts";
import { isBossKind } from "./boss.ts";
import type { SimEvent } from "./events.ts";
import { isOutside, TICK_SECONDS } from "./field.ts";
import { bounceOffEdge, sideStones } from "./attachment.ts";
import { cycleMagazine } from "./magazine.ts";
import { bounceBack, canBounce } from "./rubber.ts";
import { isReachable, simOf } from "./enemy-kinds.ts";
import { steerToMarks } from "./sight.ts";
import { isDrawn, pullTrigger, withRapidFire } from "./trigger.ts";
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
  const bought = magazineOfPlayer("seeds", player);
  const filled = magazine.locked && magazine.rounds >= bought.rounds;
  const fires = wanted && magazine.rounds > 0 && (!magazine.locked || filled);
  pullTrigger(player, { fires, filled }, events);
  const spec = withRapidFire(player, bought, isRushing(player) ? rushed(bought, player) : bought);
  const result = cycleMagazine(magazine, spec, wanted, (left) => {
    const plain = seedsOf(player.level);
    const { count, damage, radius, speed, gap } = barrelOf(player.barrel, plain, player.barrelStep);
    const used = roundsUsed(player, 1);
    const drum = drumShot(player, used, left);
    // The big stone is never a power shot too, and the count of the power shots waits for it.
    const drawn = isDrawn(player) && !drum.finale;
    const power = !drawn && isPowerShot(player);
    if (power) events.push({ type: "power-shot" });
    if (drawn) events.push({ type: "drawn-shot" });
    if (player.trigger === "drawn") player.triggerPull = 0;
    const big = weapon.triggers.drawn;
    const glow = power ? ({ kind: "power" } as const) : (drum.glow ?? warmGlow(player));
    const { damage: harder, size: larger } = weapon.barrels.long.power;
    for (let index = 0; index < count; index++) {
      const x = player.x + (index - (count - 1) / 2) * gap;
      const y = player.y + MUZZLE_Y;
      state.seeds.push({
        x,
        y,
        prevX: x,
        prevY: y,
        speedX: Math.sin(player.swivel) * speed,
        speedY: Math.cos(player.swivel) * speed,
        radius: drum.finale
          ? radius * SEED_SHOOTER.drums.finale.size
          : radius * (power ? larger : 1) * (drawn ? big.size : 1),
        damage:
          damage *
          hornFactor(player) *
          drum.damage *
          (power ? harder : 1) *
          (drawn ? ofStep(big.damage, player.triggerStep) : 1),
        kind: KIND_OF_CORE[player.core],
        ...(player.coat === "none" ? {} : { coat: player.coat }),
        pierce: player.core === "pierce" ? ofStep(weapon.pierceThrough, player.coreStep) : 0,
        finale: drum.finale,
        ...(glow === null ? {} : { glow }),
        ...(drawn ? { drawn } : {}),
        hit: [],
      });
    }
    state.seeds.push(
      ...sideStones(player, {
        y: player.y + MUZZLE_Y,
        speed,
        radius: plain.radius,
        damage: plain.damage * hornFactor(player),
      }),
    );
    return used;
  });
  if (result !== null) {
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

/** The glow of a stone of the rapid fire: the warmer the gun, the more it glows. Null while the gun is cold. */
function warmGlow({ trigger, triggerPull }: Player): NonNullable<Seed["glow"]> | null {
  return trigger === "rapid" && triggerPull > WARM_GLOW_FROM
    ? { kind: "warm", heat: (triggerPull - WARM_GLOW_FROM) / (1 - WARM_GLOW_FROM) }
    : null;
}
/** The stones of the rapid fire glow from this pull of the trigger on. */
const WARM_GLOW_FROM = 0.4;

/** Counts a shot of the long barrel with its last step. True for each sixth one: the power shot. */
function isPowerShot(player: Player): boolean {
  const { step, every } = SEED_SHOOTER.barrels.long.power;
  if (player.barrel !== "long" || player.barrelStep < step) return false;
  player.powerCount = (player.powerCount + 1) % every;
  return player.powerCount === 0;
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
export function hornFactor({ talismans, spots }: Player): number {
  const { horn } = TALISMAN;
  return talismans.includes("horn") && spots <= horn.spots ? horn.damage : 1;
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

/** The stones of one shot: two with the double barrel, three with its last step. */
function stonesOfShot({ barrel, barrelStep }: Player): number {
  return barrel === "double" ? ofStep(SEED_SHOOTER.barrels.double.count, barrelStep) : 1;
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
 * weaker. They do not hit this enemy again. They have no coating: no resin and no fire (the user, 2026-12-16: with
 * them, splitting stones were much too strong). Each step of the way gives one more splinter. The outer two fly to the
 * neighbors of the enemy in its formation, if there are any (the user, 2026-12-13).
 */
export function splintersOf(
  seed: Seed,
  hit: Enemy,
  step = 1,
  enemies: readonly Enemy[] = [],
): Seed[] {
  const { angle, speed, radius } = SEED_SHOOTER.split;
  const damage = ofStep(SEED_SHOOTER.split.damage, step);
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

/**
 * Moves each stone for one tick. A stone out of the field goes away. With the rubber ring (a talisman), one that hit nothing
 * bounces back from the edge (`rubber.ts`).
 */
export function moveSeeds(state: GameState, events: SimEvent[] = []): void {
  steerToMarks(state);
  let kept = 0;
  for (const seed of state.seeds) {
    seed.prevX = seed.x;
    seed.prevY = seed.y;
    seed.x += seed.speedX * TICK_SECONDS;
    seed.y += seed.speedY * TICK_SECONDS;
    bounceOffEdge(state, seed);
    if (canBounce(state, seed)) bounceBack(state, seed, events);
    if (isOutside(state.field, seed, 40)) continue;
    state.seeds[kept] = seed;
    kept += 1;
  }
  state.seeds.length = kept;
}
