import { STINK, STINKBUG, type CloudKind } from "../content/enemies.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type Cloud, type GameState, type Stinkbug } from "./state.ts";

/**
 * The stink of the stink bugs: the bombs in their flight, the clouds, and the time that Seven spends in the clouds.
 * The clouds hurt only Seven. They are the only danger of the game that stays at a place.
 */

/** A new cloud starts with this part of its full radius. */
const FIRST_PART = 1 / 3;

/** Makes a new stink cloud here. */
export function releaseCloud(
  state: GameState,
  x: number,
  y: number,
  kind: CloudKind,
  events: SimEvent[],
): void {
  state.clouds.push({
    x,
    y,
    prevX: x,
    prevY: y,
    pushX: 0,
    pushY: 0,
    radius: kind.radius * FIRST_PART,
    size: kind.radius,
    age: 0,
    life: ticksOf(kind.seconds),
    look: random(state),
  });
  events.push({ type: "stink-cloud", x, y, radius: kind.radius });
}

/**
 * A stink bug took damage. At each third of its hit points that it loses, it puffs a small cloud. A dead stink bug
 * leaves a big cloud. `before` is its hit points before the damage.
 */
export function stinkOfHurtBug(
  state: GameState,
  stinkbug: Stinkbug,
  before: number,
  events: SimEvent[],
): void {
  if (stinkbug.hitPoints <= 0) {
    releaseCloud(state, stinkbug.x, stinkbug.y, STINK.death, events);
    return;
  }
  const part = STINKBUG.hitPoints / STINKBUG.puffs;
  if (Math.ceil(stinkbug.hitPoints / part) < Math.ceil(before / part)) {
    releaseCloud(state, stinkbug.x, stinkbug.y, STINK.puff, events);
  }
}

/**
 * The radius of a cloud at its age: it grows fast at first, swells slowly over its life, and shrinks to nothing
 * at the end.
 */
export function cloudRadiusOf(cloud: Cloud): number {
  const seconds = cloud.age * TICK_SECONDS;
  const lifeSeconds = cloud.life * TICK_SECONDS;
  const grown = Math.min(seconds / STINK.growSeconds, 1);
  const grow = FIRST_PART + (1 - FIRST_PART) * (1 - (1 - grown) ** 2);
  const swell = 1 + (STINK.swell * seconds) / lifeSeconds;
  const left = Math.min(Math.max((lifeSeconds - seconds) / STINK.fadeSeconds, 0), 1);
  return cloud.size * grow * swell * (1 - (1 - left) ** 2);
}

/**
 * The distance from the middle of a cloud at which it hurts Seven: his middle is in the cloud. `margin` makes the
 * area larger (the bot keeps away from the clouds by it).
 */
export function harmDistanceOf(radius: number, margin = 0): number {
  return radius * STINK.harmPart + PLAYER_HIT_RADIUS + margin;
}

/** True if this point is in a cloud. */
export function inCloud(clouds: Cloud[], x: number, y: number): boolean {
  return clouds.some(
    (cloud) => Math.hypot(cloud.x - x, cloud.y - y) < harmDistanceOf(cloud.radius),
  );
}

/** Moves each stink bomb for one tick. A bomb bursts into a cloud at its target, or when it touches Seven. */
function moveBombs(state: GameState, events: SimEvent[]): void {
  const { player } = state;
  let kept = 0;
  for (const bomb of state.stinkBombs) {
    bomb.prevX = bomb.x;
    bomb.prevY = bomb.y;
    bomb.speedY -= STINKBUG.bombGravity * TICK_SECONDS;
    bomb.x += bomb.speedX * TICK_SECONDS;
    bomb.y += bomb.speedY * TICK_SECONDS;
    bomb.ticks -= 1;
    const onSeven =
      state.over !== "lost" &&
      Math.hypot(bomb.x - player.x, bomb.y - player.y) < STINKBUG.bombRadius + PLAYER_HIT_RADIUS;
    if (bomb.ticks <= 0) {
      releaseCloud(state, bomb.targetX, bomb.targetY, STINK.bomb, events);
      continue;
    }
    if (onSeven) {
      releaseCloud(state, bomb.x, bomb.y, STINK.bomb, events);
      continue;
    }
    state.stinkBombs[kept] = bomb;
    kept += 1;
  }
  state.stinkBombs.length = kept;
}

/**
 * The gas of Seven in a cloud: each puff in it pushes the cloud in its own direction, and the citronella breaks the
 * stink (the cloud ages faster). Returns the extra age in ticks.
 */
function blow(state: GameState, cloud: Cloud): number {
  let sumX = 0;
  let sumY = 0;
  for (const puff of state.puffs) {
    const reach = puff.radius + cloud.radius;
    const dx = puff.x - cloud.x;
    const dy = puff.y - cloud.y;
    if (dx * dx + dy * dy >= reach * reach) continue;
    const speed = Math.hypot(puff.speedX, puff.speedY);
    if (speed === 0) continue;
    sumX += puff.speedX / speed;
    sumY += puff.speedY / speed;
  }
  const length = Math.hypot(sumX, sumY);
  if (length === 0) return 0;
  const accel = STINK.pushAccel * TICK_SECONDS;
  cloud.pushX += (sumX / length) * accel;
  cloud.pushY += (sumY / length) * accel;
  const push = Math.hypot(cloud.pushX, cloud.pushY);
  if (push > STINK.pushMost) {
    cloud.pushX *= STINK.pushMost / push;
    cloud.pushY *= STINK.pushMost / push;
  }
  return STINK.gasAging - 1;
}

/** Moves each cloud for one tick: it sinks, wanders, swells and fades. A cloud at its end or out of the field goes. */
function moveClouds(state: GameState): void {
  const slower = Math.exp(-STINK.pushDrag * TICK_SECONDS);
  let kept = 0;
  for (const cloud of state.clouds) {
    cloud.age += 1 + blow(state, cloud);
    if (cloud.age >= cloud.life) continue;
    cloud.prevX = cloud.x;
    cloud.prevY = cloud.y;
    const wander =
      Math.sin(cloud.look * 2 * Math.PI + cloud.age * TICK_SECONDS * 0.6) * STINK.wanderSpeed;
    cloud.x += (wander + cloud.pushX) * TICK_SECONDS;
    cloud.y += (cloud.pushY - STINK.sinkSpeed) * TICK_SECONDS;
    cloud.pushX *= slower;
    cloud.pushY *= slower;
    cloud.radius = cloudRadiusOf(cloud);
    const out =
      cloud.y + cloud.radius < -FIELD.height / 2 ||
      cloud.y - cloud.radius > FIELD.height / 2 ||
      Math.abs(cloud.x) - cloud.radius > FIELD.width / 2;
    if (out) continue;
    state.clouds[kept] = cloud;
    kept += 1;
  }
  state.clouds.length = kept;
}

/**
 * The time of Seven in the clouds. In a cloud, it grows. Out of the clouds, it goes back slowly. When it reaches
 * `STINK.hurtSeconds`, `playerHits()` takes a spot. While nothing can hurt Seven, it stays at 0.
 */
function breathe(state: GameState): void {
  const { player } = state;
  if (state.over !== null || player.safeTicks > 0) {
    player.stink = 0;
    return;
  }
  player.stink = inCloud(state.clouds, player.x, player.y)
    ? Math.min(player.stink + TICK_SECONDS, STINK.hurtSeconds)
    : Math.max(player.stink - TICK_SECONDS * STINK.recoverPart, 0);
}

/** True if Seven was in the clouds for so long that he loses a spot now. */
export function stinkHurts(state: GameState): boolean {
  return state.player.stink >= STINK.hurtSeconds;
}

/** The stink for one tick: the bombs, the clouds, and the time of Seven in the clouds. */
export function moveStink(state: GameState, events: SimEvent[]): void {
  moveBombs(state, events);
  moveClouds(state);
  breathe(state);
}
