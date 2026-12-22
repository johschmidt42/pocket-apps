import { STINKBUG, type StinkbugGroup } from "../content/enemies.ts";
import {
  ABOVE_FIELD,
  aimAt,
  RETRY_SECONDS,
  rowX,
  setState,
  ticksOf,
  type Countdown,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import type { Enemy, GameState, Stinkbug } from "./state.ts";
import { aimPointOf } from "./target.ts";

/**
 * The stink bugs. They cruise slowly over the field and lob stink bombs at Seven. The flight of the bombs, the
 * clouds and the stink of a hurt stink bug are in `stink.ts`.
 */

/** While it cruises, its head points in its direction of flight, tilted down to the field by this speed. */
const HEAD_DOWN = 60;

/** Adds the stink bugs of a wave to the list. They wait over the field and come one after the other. */
export function addStinkbugs(group: StinkbugGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const x = rowX(group.count, STINKBUG.rowWidth, slot);
    enemies.push({
      kind: "stinkbug",
      id: enemies.length + 1,
      x,
      y: ABOVE_FIELD,
      prevX: x,
      prevY: ABOVE_FIELD,
      hitPoints: STINKBUG.hitPoints,
      state: "waiting",
      stateTicks: 0,
      slot,
      // Its head looks down, to the field.
      aimX: 0,
      aimY: -1,
      restTicks: 0,
      delayTicks: ticksOf(slot * STINKBUG.entryGapSeconds),
      gasTicks: 0,
    });
  }
}

/**
 * The place of a stink bug at a tick. It moves slowly to the sides and up and down. Every second stink bug has its
 * place lower than the others.
 */
export function stinkbugPlaceOf(group: StinkbugGroup, stinkbug: Stinkbug, tick: number): Point {
  const time = tick * TICK_SECONDS;
  const top = group.top - (stinkbug.slot % 2) * STINKBUG.rowGap;
  return {
    x:
      rowX(group.count, STINKBUG.rowWidth, stinkbug.slot) +
      Math.sin(time * 0.33 + stinkbug.id * 1.1) * STINKBUG.cruiseX,
    y: top + Math.sin(time * 0.6 + stinkbug.id * 1.7) * STINKBUG.cruiseY,
  };
}

/** Flies straight to a point, at most `speed` field units per second. */
function flyTo(stinkbug: Stinkbug, point: Point, speed: number): void {
  const dx = point.x - stinkbug.x;
  const dy = point.y - stinkbug.y;
  const distance = Math.hypot(dx, dy);
  const most = speed * TICK_SECONDS;
  if (distance <= most) {
    stinkbug.x = point.x;
    stinkbug.y = point.y;
    return;
  }
  stinkbug.x += (dx / distance) * most;
  stinkbug.y += (dy / distance) * most;
}

/** Turns its head to its direction of flight, a little down to the field. */
function headToFlight(stinkbug: Stinkbug): void {
  const speedX = (stinkbug.x - stinkbug.prevX) * TICKS_PER_SECOND;
  const speedY = (stinkbug.y - stinkbug.prevY) * TICKS_PER_SECOND - HEAD_DOWN;
  const length = Math.hypot(speedX, speedY);
  if (length < 1) return;
  stinkbug.aimX = speedX / length;
  stinkbug.aimY = speedY / length;
}

/**
 * Lobs a stink bomb at the place of Seven (or of the bark doll). The bomb flies in an arc and reaches its target after
 * `STINKBUG.bombSeconds`. It bursts at least `STINKBUG.lowestDrop` under the stink bug.
 */
function lob(state: GameState, stinkbug: Stinkbug, events: SimEvent[]): void {
  const seconds = STINKBUG.bombSeconds;
  const aim = aimPointOf(state, stinkbug);
  const targetX = aim.x;
  const targetY = Math.min(aim.y, stinkbug.y - STINKBUG.lowestDrop);
  state.stinkBombs.push({
    x: stinkbug.x,
    y: stinkbug.y,
    prevX: stinkbug.x,
    prevY: stinkbug.y,
    speedX: (targetX - stinkbug.x) / seconds,
    speedY: (targetY - stinkbug.y + 0.5 * STINKBUG.bombGravity * seconds * seconds) / seconds,
    targetX,
    targetY,
    ticks: ticksOf(seconds),
  });
  events.push({ type: "stink-bomb", x: stinkbug.x, y: stinkbug.y });
}

/** Moves one stink bug for one tick. */
export function moveStinkbug(
  state: GameState,
  stinkbug: Stinkbug,
  group: StinkbugGroup,
  events: SimEvent[],
): void {
  const place = stinkbugPlaceOf(group, stinkbug, state.tick);
  switch (stinkbug.state) {
    case "waiting":
      if (stinkbug.stateTicks < stinkbug.delayTicks) return;
      setState(stinkbug, "entering");
      return;
    case "entering": {
      // From the top edge down to its place: fast at first, slow at the end.
      const entryTicks = ticksOf(STINKBUG.entrySeconds);
      const rest = 1 - Math.min(stinkbug.stateTicks / entryTicks, 1);
      stinkbug.x = place.x;
      stinkbug.y = ABOVE_FIELD + (place.y - ABOVE_FIELD) * (1 - rest * rest);
      if (stinkbug.stateTicks >= entryTicks) setState(stinkbug, "cruising");
      return;
    }
    case "cruising":
      if (stinkbug.restTicks > 0) stinkbug.restTicks -= 1;
      flyTo(stinkbug, place, STINKBUG.cruiseSpeed);
      headToFlight(stinkbug);
      return;
    case "charging":
      // It holds still and follows Seven with its head.
      aimAt(stinkbug, aimPointOf(state, stinkbug));
      if (stinkbug.stateTicks < ticksOf(STINKBUG.chargeSeconds)) return;
      // After the end of a game, it drops no bomb.
      if (state.over === null) lob(state, stinkbug, events);
      setState(stinkbug, "releasing");
      return;
    case "releasing":
      if (stinkbug.stateTicks < ticksOf(STINKBUG.releaseSeconds)) return;
      stinkbug.restTicks = ticksOf(STINKBUG.restSeconds);
      setState(stinkbug, "cruising");
      return;
  }
}

/** The first stink bomb comes after a time. */
export function firstStinkbugAttack(): Countdown {
  return { ticks: ticksOf(STINKBUG.firstAttackSeconds) };
}

/**
 * The stink bugs drop their bombs in turn. When it is time, the stink bug that cruises nearest to Seven (to the
 * side) and has rested starts to charge. If none can, the stink bugs try again soon. `free` are the stink bugs that
 * are not wrapped.
 */
export function startStinkbugAttacks(
  state: GameState,
  free: Stinkbug[],
  group: StinkbugGroup,
): void {
  const { player } = state;
  const attack = state.attacks.stinkbug;
  if (state.over !== null) return;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  let ready: Stinkbug | undefined;
  for (const enemy of free) {
    if (enemy.state !== "cruising" || enemy.restTicks > 0) continue;
    if (ready === undefined || Math.abs(enemy.x - player.x) < Math.abs(ready.x - player.x)) {
      ready = enemy;
    }
  }
  if (ready === undefined) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  setState(ready, "charging");
  attack.ticks = ticksOf(STINKBUG.bombEverySeconds / group.count);
}
