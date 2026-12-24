import { ofStep, SEED_SHOOTER } from "../content/weapons.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { isReachable, simOf } from "./enemy-kinds.ts";
import { isFriendShot, isSpared } from "./friend-shots.ts";
import type { Enemy, GameState, Seed } from "./state.ts";

// The sight ("Visier", an attachment, the other way of the fork of chapter 4) on the barrel of the "Kernspucker". Each
// stone that hits the same enemy makes the next stones a little stronger on it. It works on a boss too (the user, 2026-12-22).

/**
 * The kinds that slip out of the sight: the silverfish (quick, with slippery scales), the meal moth (its dust of scales
 * blurs it) and the firefly (its light blinds the sight).
 */
const UNSIGHTED: readonly Enemy["kind"][] = ["silverfish", "mealmoth", "firefly"];

/** A kind that slips out of the sight shows the slip again after this time. */
export const SLIP_SECONDS = 0.6;

/** The damage of a stone on an enemy, as a factor: more with each mark of the sight on it. */
export function sightFactor(state: GameState, enemy: Enemy): number {
  const sighted = state.sighted.find((one) => one.id === enemy.id);
  return sighted === undefined
    ? 1
    : 1 + sighted.hits * ofStep(SEED_SHOOTER.sight.more, state.player.topStep);
}

/** A stone hit an enemy: the sight puts one more mark on it, up to the most. */
export function markSight(state: GameState, enemy: Enemy, events: SimEvent[]): void {
  if (state.player.top !== "sight") return;
  const sighted = state.sighted.find((one) => one.id === enemy.id);
  if (UNSIGHTED.includes(enemy.kind)) {
    if (sighted !== undefined) return;
    state.sighted.push({
      id: enemy.id,
      hits: 0,
      ticks: SLIP_SECONDS * TICKS_PER_SECOND,
      slips: true,
    });
    events.push({ type: "sight-slip", x: enemy.x, y: enemy.y });
    return;
  }
  const ticks = SEED_SHOOTER.sight.seconds * TICKS_PER_SECOND;
  if (sighted === undefined) {
    state.sighted.push({ id: enemy.id, hits: 1, ticks, slips: false });
    return;
  }
  sighted.ticks = ticks;
  if (sighted.hits >= SEED_SHOOTER.sight.most) return;
  sighted.hits += 1;
  if (sighted.hits === SEED_SHOOTER.sight.most) {
    events.push({ type: "sight-full", x: enemy.x, y: enemy.y });
  }
}

/** The marks fade for one tick. The marks of a dead enemy are gone. */
export function fadeSights(state: GameState): void {
  let kept = 0;
  for (const sighted of state.sighted) {
    sighted.ticks -= 1;
    if (sighted.ticks <= 0) continue;
    if (!state.enemies.some((enemy) => enemy.id === sighted.id)) continue;
    state.sighted[kept] = sighted;
    kept += 1;
  }
  state.sighted.length = kept;
}

/** The turn from the way of a stone to an enemy, from -π to π. Positive: to the right. */
function turnTo({ x, y, speedX, speedY }: Seed, enemy: Enemy): number {
  const turn = Math.atan2(enemy.x - x, enemy.y - y) - Math.atan2(speedX, speedY);
  return Math.atan2(Math.sin(turn), Math.cos(turn));
}

/**
 * The step 4 of the sight: for one tick, each stone of Seven bends a little to the marked enemy that is nearest to its way. A
 * splinter has its own goal. An enemy that punishes a hit (`isSpared()`) does not pull the stones: only the player decides that.
 */
export function steerToMarks(state: GameState): void {
  const { step, marks, turn: most, cone } = SEED_SHOOTER.sight.home;
  if (state.player.top !== "sight" || state.player.topStep < step) return;
  const goals = state.enemies.filter(
    (enemy) =>
      state.sighted.some(({ id, hits }) => id === enemy.id && hits >= marks) &&
      isReachable(enemy) &&
      simOf(enemy.kind).solid?.(enemy) !== true &&
      !isSpared(enemy),
  );
  if (goals.length === 0) return;
  for (const seed of state.seeds) {
    if (isFriendShot(seed) || seed.kind === "splinter") continue;
    let best: number | null = null;
    for (const goal of goals) {
      if (seed.hit.includes(goal.id)) continue;
      const turn = turnTo(seed, goal);
      if (Math.abs(turn) <= Math.abs(best ?? cone)) best = turn;
    }
    if (best === null) continue;
    const limit = most * TICK_SECONDS;
    const direction =
      Math.atan2(seed.speedX, seed.speedY) + Math.min(Math.max(best, -limit), limit);
    const speed = Math.hypot(seed.speedX, seed.speedY);
    seed.speedX = Math.sin(direction) * speed;
    seed.speedY = Math.cos(direction) * speed;
  }
}
