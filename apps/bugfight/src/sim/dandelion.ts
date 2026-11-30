import { CLOCK } from "../content/tuning.ts";
import { DANDELION, dandelionOf } from "../content/weapons.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { random } from "./random.ts";
import type { Enemy, Fluff, GameState } from "./state.ts";

/** A seed that flies this far out of the field is gone. */
const OUT = 60;

/**
 * The "Pusteblume" for one tick. A puff blows some seeds from the clock in a fan. Without puffs, the clock grows
 * again, seed by seed. An empty clock locks the weapon until it has grown back, as the drum does.
 */
export function blow(state: GameState, wanted: boolean, events: SimEvent[]): void {
  const { player } = state;
  if (player.blowTicks > 0) player.blowTicks -= 1;
  if (player.clockLocked && player.clock >= DANDELION.seeds) player.clockLocked = false;

  if (wanted && !player.clockLocked && player.clock > 0) {
    player.clockIdleTicks = 0;
    // The player holds the button, but the last puff was a moment ago.
    if (player.blowTicks > 0) return;
    const { count, damage, turnRate } = dandelionOf(player.level);
    const blown = Math.min(count, player.clock);
    for (let index = 0; index < blown; index++) {
      const angle =
        (index - (blown - 1) / 2) * DANDELION.fanAngle +
        (random(state) * 2 - 1) * DANDELION.angleSpread;
      const speed = DANDELION.blowSpeed * (1 + (random(state) * 2 - 1) * DANDELION.speedSpread);
      const x = player.x;
      const y = player.y + CLOCK.y;
      state.fluffs.push({
        x,
        y,
        prevX: x,
        prevY: y,
        speedX: Math.sin(angle) * speed,
        speedY: Math.cos(angle) * speed,
        age: 0,
        life: Math.round(DANDELION.seconds * TICKS_PER_SECOND),
        damage,
        turnRate,
        target: null,
        look: random(state),
      });
    }
    player.clock -= blown;
    player.blowTicks = Math.round(TICKS_PER_SECOND / DANDELION.puffsPerSecond);
    events.push({ type: "fluff-blown" });
    if (player.clock === 0) {
      player.clockLocked = true;
      events.push({ type: "clock-empty" });
    }
    return;
  }

  player.clockIdleTicks += 1;
  if (player.clock >= DANDELION.seeds) return;
  // An empty clock grows at once. A clock with seeds waits a moment first.
  const delay = player.clockLocked ? 0 : Math.round(DANDELION.growDelaySeconds * TICKS_PER_SECOND);
  const perSeed = Math.round((DANDELION.growSeconds / DANDELION.seeds) * TICKS_PER_SECOND);
  const waited = player.clockIdleTicks - delay;
  if (waited > 0 && waited % perSeed === 0) player.clock += 1;
}

/** The angle between two directions, from -PI to PI. */
function angleBetween(a: number, b: number): number {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

/** The distance from a seed to an enemy, or undefined if the enemy is out of its reach: too far, or not in front. */
function reachOf(fluff: Fluff, enemy: Enemy, heading: number): number | undefined {
  if (enemy.state === "waiting") return undefined;
  const distance = Math.hypot(enemy.x - fluff.x, enemy.y - fluff.y);
  const away = Math.abs(angleBetween(Math.atan2(enemy.y - fluff.y, enemy.x - fluff.x), heading));
  return distance < DANDELION.seekRange && away <= DANDELION.seekAngle ? distance : undefined;
}

/**
 * The target of a seed: the nearest enemy in its reach. A seed keeps its target while the target stays in its reach.
 * A target that goes to the side or behind the seed is lost: the seed does not make a U-turn. Each seed has its own
 * place, so the seeds of a puff often find different enemies.
 */
function targetOf(fluff: Fluff, enemies: Enemy[], heading: number): Enemy | undefined {
  const kept = enemies.find((enemy) => enemy.id === fluff.target);
  if (kept !== undefined && reachOf(fluff, kept, heading) !== undefined) return kept;
  let best: Enemy | undefined;
  let bestDistance = Infinity;
  for (const enemy of enemies) {
    const distance = reachOf(fluff, enemy, heading);
    if (distance !== undefined && distance < bestDistance) {
      best = enemy;
      bestDistance = distance;
    }
  }
  return best;
}

/**
 * Moves each seed for one tick. In the first part of its flight, a seed with a target turns to it, but only by its
 * turn rate, and gets to its seek speed. A seed with no target slows down to a drift. Each seed flutters a little to the side, as fluff in the air.
 * A seed at the end of its life, or far out of the field, is gone.
 */
export function moveFluffs(state: GameState): void {
  let kept = 0;
  for (const fluff of state.fluffs) {
    fluff.prevX = fluff.x;
    fluff.prevY = fluff.y;
    fluff.age += 1;
    const speed = Math.hypot(fluff.speedX, fluff.speedY);
    let heading = Math.atan2(fluff.speedY, fluff.speedX);
    // A seed steers only in the first part of its flight. Then it drifts: the player must aim roughly.
    const seeking = fluff.age <= DANDELION.seekSeconds * TICKS_PER_SECOND;
    const target = seeking ? targetOf(fluff, state.enemies, heading) : undefined;
    fluff.target = target?.id ?? null;
    if (target !== undefined) {
      const wanted = Math.atan2(target.y - fluff.y, target.x - fluff.x);
      const most = fluff.turnRate * TICK_SECONDS;
      heading += Math.min(Math.max(angleBetween(wanted, heading), -most), most);
    }
    const goal = target === undefined ? DANDELION.driftSpeed : DANDELION.seekSpeed;
    const next = speed + (goal - speed) * Math.min(DANDELION.drag * TICK_SECONDS, 1);
    // The flutter: a sideways sway in the rhythm of the seed.
    const sway =
      Math.sin(
        (fluff.age / TICKS_PER_SECOND) * DANDELION.flutterPerSecond * 2 * Math.PI +
          fluff.look * 6.3,
      ) * DANDELION.flutter;
    fluff.speedX = Math.cos(heading) * next;
    fluff.speedY = Math.sin(heading) * next;
    fluff.x += (fluff.speedX - Math.sin(heading) * sway) * TICK_SECONDS;
    fluff.y += (fluff.speedY + Math.cos(heading) * sway) * TICK_SECONDS;
    const out =
      Math.abs(fluff.x) > FIELD.width / 2 + OUT || Math.abs(fluff.y) > FIELD.height / 2 + OUT;
    if (fluff.age >= fluff.life || out) continue;
    state.fluffs[kept] = fluff;
    kept += 1;
  }
  state.fluffs.length = kept;
}
