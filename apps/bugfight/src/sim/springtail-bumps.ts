import { SPRINGTAIL } from "../content/cave-jumpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { hurt, targetRadiusOf } from "./hits.ts";
import { isSpringtail } from "./springtails.ts";
import type { Enemy, GameState, Springtail } from "./state.ts";

// The bumps of the springtails in the air (`springtails.ts`): two of them bounce off each other. In a chain that the player
// started, a bump hurts both, and a springtail that flies into another enemy hurts it.

const { bump } = SPRINGTAIL;

/** Turns the speed of a springtail away from a point, if it flies at it. */
function bounce(tail: Springtail, from: { x: number; y: number }): void {
  const dx = tail.x - from.x;
  const dy = tail.y - from.y;
  const far = Math.max(Math.hypot(dx, dy), 1);
  const into = (tail.speedX * dx + tail.speedY * dy) / far;
  if (into >= 0) return;
  tail.speedX -= (2 * into * dx) / far;
  tail.speedY -= (2 * into * dy) / far;
}

/** The bumps of this tick. The dead ones leave the list. */
export function springtailBumps(state: GameState, events: SimEvent[]): void {
  const flying = state.enemies.filter(isSpringtail).filter((tail) => tail.state === "flying");
  if (flying.length === 0) return;
  const dead = new Set<Enemy>();
  const strike = (enemy: Enemy, damage: number) => {
    if (!dead.has(enemy) && hurt(state, enemy, damage, events)) dead.add(enemy);
  };
  flying.forEach((one, index) => {
    for (const other of flying.slice(index + 1)) {
      if (one.bumped === other.id || other.bumped === one.id) continue;
      if (Math.hypot(one.x - other.x, one.y - other.y) > bump.reach) continue;
      bounce(one, other);
      bounce(other, one);
      one.bumped = other.id;
      other.bumped = one.id;
      events.push({
        type: "springtail-bump",
        x: (one.x + other.x) / 2,
        y: (one.y + other.y) / 2,
      });
      if (!one.wild && !other.wild) continue;
      strike(one, bump.damage);
      strike(other, bump.damage);
    }
    if (!one.wild || one.bumped !== null || dead.has(one)) return;
    const hit = state.enemies.find(
      (enemy) =>
        !isSpringtail(enemy) &&
        isReachable(enemy) &&
        Math.hypot(one.x - enemy.x, one.y - enemy.y) < bump.reach / 2 + targetRadiusOf(enemy),
    );
    if (hit === undefined) return;
    bounce(one, hit);
    one.bumped = hit.id;
    events.push({ type: "springtail-bump", x: one.x, y: one.y });
    strike(hit, bump.others);
  });
  if (dead.size > 0) state.enemies = state.enemies.filter((enemy) => !dead.has(enemy));
}
