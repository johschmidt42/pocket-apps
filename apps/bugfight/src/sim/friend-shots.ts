import { isCaddisMirror } from "./caddis.ts";
import { isReachable, simOf } from "./enemy-kinds.ts";
import type { Enemy, GameState, Seed } from "./state.ts";
import { isAsleep } from "./waterscorpions.ts";
import { isParrying } from "./waspqueen.ts";

// The shots of the little firefly fly with the stones of Seven, but they are not his: the player does not aim them. Thus they
// only hurt enemies. They set off nothing that he wants to use at the right moment (a flytrap, a ripe head, a lamp), and no
// enemy that punishes a hit is hit by them.

/** True for a shot of the little firefly (`sim/companion.ts`). */
export function isFriendShot({ glow }: Pick<Seed, "glow">): boolean {
  return glow?.kind === "friend";
}

/** The stones that Seven shot himself. */
export function ownStones({ seeds }: Pick<GameState, "seeds">): Seed[] {
  return seeds.filter((seed) => !isFriendShot(seed));
}

/**
 * True if a friend leaves this enemy alone now: the sleeping water scorpion (the first hit is a surprise for Seven to use), and
 * the wasp queen in her parry and the Master Builder in its cap or its spinning shell (each hit comes back, and the player has to
 * hold his fire).
 */
export function isSpared(enemy: Enemy): boolean {
  if (enemy.kind === "waterscorpion") return isAsleep(enemy);
  if (enemy.kind === "caddis") return isCaddisMirror(enemy);
  return enemy.kind === "waspqueen" && isParrying(enemy);
}

/** The enemy nearest to this place that a stone can hurt, or null: none is nearer than `reach`. A rock is no goal, and
 * neither is an enemy that the shooter `leaves` alone. */
export function nearestTarget(
  state: GameState,
  { x, y }: { x: number; y: number },
  reach = Infinity,
  leaves: (enemy: Enemy) => boolean = () => false,
): Enemy | null {
  let nearest: Enemy | null = null;
  let least = reach;
  for (const enemy of state.enemies) {
    if (!isReachable(enemy) || simOf(enemy.kind).solid?.(enemy) === true) continue;
    if (leaves(enemy)) continue;
    const distance = Math.hypot(enemy.x - x, enemy.y - y);
    if (distance >= least) continue;
    nearest = enemy;
    least = distance;
  }
  return nearest;
}
