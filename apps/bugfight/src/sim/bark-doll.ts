import { BARK_DOLL } from "../content/weapons.ts";
import { blastEnemies, blastThings } from "./blast-circle.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { isReachable, simOf } from "./enemy-kinds.ts";
import { takeShots } from "./enemy-shots.ts";
import type { Doll, Drop, Enemy, GameState, SpecialBurst } from "./state.ts";
import { hasFeature } from "./upgrades.ts";

// The bark doll, a special weapon (`BARK_DOLL` in `content/weapons.ts`): a decoy just above Seven. While it stands, the
// enemies aim at it (`aimPointOf()` in `target.ts`), and it catches the enemy shots that touch it.

/** The doll bursts: it hurts the enemies around it and destroys their shots. */
function breakDoll(state: GameState, { x, y, size }: Doll, events: SimEvent[]): void {
  const { radius, damage } = BARK_DOLL.blast;
  const circle = { x, y, radius: radius * size };
  events.push({ type: "doll-broken", x, y, size });
  blastEnemies(state, circle, () => damage, events);
  blastThings(state, circle, events);
}

/** The doll lands: it stands at the place of its burst. The old one bursts at once. */
export function placeDoll(
  state: GameState,
  { x, y, size, power }: SpecialBurst,
  events: SimEvent[],
): void {
  if (state.doll !== null) breakDoll(state, state.doll, events);
  state.doll = { x, y, age: 0, standTicks: ticksOf(BARK_DOLL.standSeconds * power), size };
}

/** The enemy that is nearest to the doll and that a stone can hit. A rock is no goal. */
function nearestTo(state: GameState, doll: Doll): Enemy | null {
  let best: Enemy | null = null;
  let least = Infinity;
  for (const enemy of state.enemies) {
    const distance = Math.hypot(enemy.x - doll.x, enemy.y - doll.y);
    if (distance >= least || !isReachable(enemy)) continue;
    if (simOf(enemy.kind).solid?.(enemy) === true) continue;
    best = enemy;
    least = distance;
  }
  return best;
}

/**
 * The last step of the doll: a shot that it catches flies back to the nearest enemy, as a stone that costs no round. Without an
 * enemy, it flies back to where it came from.
 */
function throwBack(state: GameState, doll: Doll, drop: Drop, events: SimEvent[]): void {
  const target = nearestTo(state, doll);
  const wayX = target === null ? -drop.speedX : target.x - doll.x;
  const wayY = target === null ? -drop.speedY : target.y - doll.y;
  const far = Math.max(Math.hypot(wayX, wayY), 1);
  const { damage, speed, radius } = BARK_DOLL.back;
  state.seeds.push({
    x: doll.x,
    y: doll.y,
    prevX: doll.x,
    prevY: doll.y,
    speedX: (wayX / far) * speed,
    speedY: (wayY / far) * speed,
    radius,
    damage,
    kind: "stone",
    pierce: 0,
    finale: false,
    side: true,
    back: true,
    hit: [],
  });
  events.push({ type: "doll-threw", x: doll.x, y: doll.y });
}

/**
 * The bark doll for one tick: it catches the enemy shots that touch it (`enemy-shots.ts`), and it bursts at
 * the end of its time. With the last step of its power, it throws them back.
 */
export function moveDoll(state: GameState, events: SimEvent[]): void {
  const { doll } = state;
  if (doll === null) return;
  const reach = BARK_DOLL.catchRadius * doll.size;
  const throws = hasFeature(state.player, "doll");
  for (const drop of takeShots(state, { x: doll.x, y: doll.y, radius: reach })) {
    if (throws) throwBack(state, doll, drop, events);
  }
  doll.age += 1;
  if (doll.age < doll.standTicks) return;
  breakDoll(state, doll, events);
  state.doll = null;
}
