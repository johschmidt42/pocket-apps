import { COMPANION, type CompanionKind } from "../content/gifts.ts";
import { seedsOf } from "../content/weapons.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { isOutside } from "./field.ts";
import { isSpared, nearestTarget } from "./friend-shots.ts";
import type { Companion, GameState, Player } from "./state.ts";

/**
 * The companion of Seven, the gift of chapter 3 (`content/gifts.ts`): the little firefly or the little butterfly. Both do the same. It flies beside Seven, a little behind him, and shoots a
 * weak stone of light at the nearest enemy from time to time. Nothing hurts it, and nothing aims at it.
 */

/** Near the left edge of the field, it flies at the right side of Seven. */
const EDGE = 130;
/** Its place sways by this much: up and down, and to the side. Each value is the way and the ticks of one sway. */
const SWAY = { x: { way: 9, ticks: 310 }, y: { way: 11, ticks: 190 } } as const;

const SHOT_TICKS = ticksOf(COMPANION.seconds);

/** The companion at the start of a level: at its place beside Seven. */
export function createCompanion(
  { x, y }: Pick<Player, "x" | "y">,
  kind: CompanionKind = "firefly",
): Companion {
  const at = { x: x - COMPANION.beside, y: y - COMPANION.behind };
  return { kind, ...at, prevX: at.x, prevY: at.y, waitTicks: SHOT_TICKS };
}

/** The place where the companion wants to be now. */
function placeOf({ player, field, tick }: GameState): { x: number; y: number } {
  const side = player.x < field.left + EDGE ? 1 : -1;
  const sway = ({ way, ticks }: { way: number; ticks: number }) =>
    way * Math.sin((2 * Math.PI * tick) / ticks);
  return {
    x: player.x + side * COMPANION.beside + sway(SWAY.x),
    y: player.y - COMPANION.behind + sway(SWAY.y),
  };
}

/** The companion for one tick: it follows Seven, and shoots when its light is full. Call it after `fireWeapons()`. */
export function moveCompanion(state: GameState, events: SimEvent[]): void {
  const { companion, level } = state.player;
  if (companion === null) return;
  const place = placeOf(state);
  companion.prevX = companion.x;
  companion.prevY = companion.y;
  companion.x += (place.x - companion.x) * COMPANION.follow;
  companion.y += (place.y - companion.y) * COMPANION.follow;
  if (companion.waitTicks > 0) companion.waitTicks -= 1;
  if (companion.waitTicks > 0 || state.over === "lost") return;
  const enemy = nearestTarget(
    state,
    companion,
    COMPANION.reach,
    (one) => isSpared(one) || isOutside(state.field, one, 0),
  );
  if (enemy === null) return;
  companion.waitTicks = SHOT_TICKS;
  const { x, y } = companion;
  const angle = Math.atan2(enemy.x - x, enemy.y - y);
  state.seeds.push({
    x,
    y,
    prevX: x,
    prevY: y,
    speedX: Math.sin(angle) * COMPANION.speed,
    speedY: Math.cos(angle) * COMPANION.speed,
    radius: COMPANION.radius,
    damage: seedsOf(level).damage * COMPANION.damage,
    kind: "stone",
    pierce: 0,
    finale: false,
    side: true,
    glow: { kind: "friend" },
    hit: [],
  });
  events.push({ type: "companion-shot", x, y, angle });
}
