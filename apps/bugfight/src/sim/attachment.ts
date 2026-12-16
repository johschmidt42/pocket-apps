import { ofStep, SEED_SHOOTER, type MagazineSpec } from "../content/weapons.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import type { Player, Seed } from "./state.ts";

/**
 * The attachment on the barrel of the "Kernspucker" (`SeedTop`, the fork of chapter 5): the fan throws two small stones to
 * the sides with each shot, and the crank makes the gun faster while Seven holds the fire. `seeds.ts` calls both.
 */

/**
 * The crank for one tick. While the gun fires, it gets to its full speed. In a pause or
 * with an empty drum, it slowly runs down, as a flywheel does: after a reload, it still has a part of its speed.
 * Without the crank, nothing changes.
 */
export function turnCrank(player: Player, fires: boolean): void {
  if (player.top !== "crank") return;
  const { seconds, stopSeconds } = SEED_SHOOTER.crank;
  player.crank = fires
    ? Math.min(player.crank + TICK_SECONDS / seconds, 1)
    : Math.max(player.crank - TICK_SECONDS / stopSeconds, 0);
}

/**
 * The magazine with the speed of the crank now: more shots per second. A shot can come only in a whole tick: `rest` is what
 * the wait for the next shot lost or won by that, and the shot after it gets it back (`player.crankRest`). Without it, 30 % more
 * shots were only 25 % more.
 */
export function cranked(
  spec: MagazineSpec,
  { top, topStep, crank, crankRest }: Pick<Player, "top" | "topStep" | "crank" | "crankRest">,
): { spec: MagazineSpec; rest: number } {
  if (top !== "crank") return { spec, rest: 0 };
  const faster = 1 + ofStep(SEED_SHOOTER.crank.faster, topStep) * crank;
  const wait = TICKS_PER_SECOND / (spec.usesPerSecond * faster) + crankRest;
  const ticks = Math.round(wait);
  return { spec: { ...spec, usesPerSecond: TICKS_PER_SECOND / ticks }, rest: wait - ticks };
}

/**
 * The two small stones that the fan throws with one shot. `stone` is a plain stone of Seven: the stones of the fan are the
 * same behind each barrel. They are always plain stones: no kind, no coating, no blast, no pearl and no glow. (Until 77.1,
 * they had the kind and the coating of his stones: with splitting stones and resin, chapter 5 was much too easy, the
 * user, 2026-12-16.)
 */
export function sideStones(
  { top, topStep, x }: Pick<Player, "top" | "topStep" | "x">,
  stone: Pick<Seed, "damage" | "radius" | "y"> & { speed: number },
): Seed[] {
  if (top !== "fan") return [];
  const { angle, damage, size } = SEED_SHOOTER.fan;
  const { speed, y } = stone;
  return [-1, 1].map((side) => ({
    x,
    y,
    prevX: x,
    prevY: y,
    speedX: Math.sin(angle) * speed * side,
    speedY: Math.cos(angle) * speed,
    radius: stone.radius * size,
    damage: stone.damage * ofStep(damage, topStep),
    kind: "stone",
    pierce: 0,
    finale: false,
    side: true,
    hit: [],
  }));
}
