import { TALISMAN } from "../content/talismans.ts";
import { seedsOf } from "../content/weapons.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { isReachable, simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { damageOf, hurt, targetRadiusOf, touch } from "./hits.ts";
import type { GameState, Maple, Player } from "./state.ts";

/**
 * The maple seed (the talisman "maple"): a winged seed that flies in circles around Seven. It catches the first enemy
 * shot that it touches, or hits the first enemy. Then it spins away, and comes back after a short time.
 */

/** The angle that the seed flies in one tick, in radians. */
const TURN = ((2 * Math.PI) / TALISMAN.maple.seconds) * TICK_SECONDS;

/** The place of the seed in the field. */
export function placeOfMaple(
  { x, y }: Pick<Player, "x" | "y">,
  { angle }: Pick<Maple, "angle">,
): { x: number; y: number } {
  const { orbit } = TALISMAN.maple;
  return { x: x + Math.cos(angle) * orbit, y: y + Math.sin(angle) * orbit };
}

/** The maple seed for one tick. Call it after all enemies and their shots moved, and before `burstWithBoss()`. */
export function circleMaple(state: GameState, events: SimEvent[]): void {
  const { maple } = state.player;
  if (maple === null || state.over === "lost") return;
  maple.angle = (maple.angle + TURN) % (2 * Math.PI);
  if (maple.restTicks > 0) {
    maple.restTicks -= 1;
    return;
  }
  const { radius } = TALISMAN.maple;
  const { x, y } = placeOfMaple(state.player, maple);
  const drop = state.drops.findIndex((shot) => touch(shot.x, shot.y, x, y, radius + shot.radius));
  if (drop !== -1) state.drops.splice(drop, 1);
  else if (!hitEnemy(state, x, y, events)) return;
  maple.restTicks = ticksOf(TALISMAN.maple.restSeconds);
  events.push({ type: "maple-strike", x, y });
}

/** The seed hits the first enemy that it touches, as a stone does. A solid thing is no enemy: it flies over it. */
function hitEnemy(state: GameState, x: number, y: number, events: SimEvent[]): boolean {
  const index = state.enemies.findIndex(
    (enemy) =>
      isReachable(enemy) &&
      simOf(enemy.kind).solid?.(enemy) !== true &&
      touch(enemy.x, enemy.y, x, y, TALISMAN.maple.radius + targetRadiusOf(enemy)),
  );
  const enemy = state.enemies[index];
  if (enemy === undefined) return false;
  const damage = seedsOf(state.player.level).damage * TALISMAN.maple.damage;
  simOf(enemy.kind).push?.(enemy, { x, y }, damage, events);
  if (hurt(state, enemy, damageOf(enemy, "stone", damage), events)) state.enemies.splice(index, 1);
  return true;
}
