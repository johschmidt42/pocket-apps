import { ofStep, SEED_SHOOTER } from "../content/weapons.ts";
import type { GameState, Player, Seed } from "./state.ts";

/**
 * The fan, an attachment on the barrel of the "Kernspucker" (`SeedTop`, the fork of chapter 4): it throws two small stones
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
  const { angle, damage, size, bank } = SEED_SHOOTER.fan;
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
    ...(topStep >= bank.step ? { bank: true } : {}),
    hit: [],
  }));
}

/**
 * The step 4 of the fan: a small stone that reaches the top or a side of the field bounces off it as from a mirror, one time. It
 * keeps its damage. The rubber ring (`rubber.ts`) does not send it back again.
 */
export function bounceOffEdge({ field }: Pick<GameState, "field">, seed: Seed): void {
  if (seed.bank !== true) return;
  const { right, top } = field;
  const side = Math.abs(seed.x) > right;
  const over = seed.y > top;
  if (!side && !over) return;
  if (side) seed.speedX *= -1;
  if (over) seed.speedY *= -1;
  seed.x = Math.min(Math.max(seed.x, -right), right);
  seed.y = Math.min(seed.y, top);
  // The picture shows no jump from the place behind the edge.
  seed.prevX = seed.x;
  seed.prevY = seed.y;
  delete seed.bank;
  seed.back = true;
}
