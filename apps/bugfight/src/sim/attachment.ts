import { ofStep, SEED_SHOOTER } from "../content/weapons.ts";
import type { Player, Seed } from "./state.ts";

/**
 * The fan, an attachment on the barrel of the "Kernspucker" (`SeedTop`, the fork of chapter 5): it throws two small stones
 * to the sides with each shot. `seeds.ts` calls it. The other attachment, the sight, is in `sight.ts`.
 */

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
