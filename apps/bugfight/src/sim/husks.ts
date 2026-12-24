import { CHESTNUT, HUSK, type HuskPlan } from "../content/husks.ts";
import { CHAMPAGNE_CORK, seedsOf } from "../content/weapons.ts";
import { hurtsBoss } from "./boss.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { isFriendShot } from "./friend-shots.ts";
import { distanceOf } from "./geometry.ts";
import { damageOf, hurt, targetRadiusOf, touchesTarget } from "./hits.ts";
import { random } from "./random.ts";
import type { Chestnut, Enemy, GameState, Husk } from "./state.ts";

// The chestnut husks of the autumn garden (chapter 9): their way with the ground, their cracks, and the chestnuts that shoot
// out and bounce through the crowd. The wave says which husks there are (`Wave.husks`): the sim does not know the form of the
// scene. See `HUSK` and `CHESTNUT` in `content/husks.ts`.

/** A husk comes in and goes out this far over the edge: its leaf is large. */
const OUTSIDE = FIELD.height / 2 + 130;
/** A husk over the top edge or under the bottom edge is out of sight: no stone cracks it. */
const SIGHT = FIELD.height / 2 - 10;
const OPEN_TICKS = ticksOf(HUSK.openSeconds);
const WALL = { x: FIELD.width / 2 - CHESTNUT.radius, top: FIELD.height / 2 - CHESTNUT.radius };

/** The husk after the last one: in the next lane, `gap` over it. Null for a plan without husks. */
function nextHusk(last: Husk | undefined, { first, gap }: HuskPlan): Husk | null {
  if (first === null) return null;
  const id = (last?.id ?? 0) + 1;
  const lane = HUSK.lanes[(id - 1 + first) % HUSK.lanes.length] ?? HUSK.lanes[0];
  const x = lane.side * (FIELD.width / 2 - HUSK.inset - lane.reach);
  const y = last === undefined ? -FIELD.height / 2 + 230 : last.y + (gap ?? HUSK.gap);
  return {
    ...{ id, x, y, prevX: x, prevY: y, side: lane.side, slant: lane.slant, nuts: lane.nuts },
    ...{ phase: "closed", ticks: 0, stones: 0, cracks: 0 },
    // Nothing pushed it for long: it hangs still.
    ...{ pushX: 0, pushY: 1, pushTicks: ticksOf(5) },
  };
}

/** The husks at the start of a wave with this plan. */
export function firstHusks(plan: HuskPlan | undefined): Husk[] {
  const husks: Husk[] = [];
  while (plan !== undefined && (husks.at(-1)?.y ?? -Infinity) < OUTSIDE) {
    const next = nextHusk(husks.at(-1), plan);
    if (next === null) break;
    husks.push(next);
  }
  return husks;
}

/** True if a stone cracks the husk now: it is closed, and it is in the field. */
export function isClosedHusk(husk: Pick<Husk, "phase" | "y">): boolean {
  return husk.phase === "closed" && Math.abs(husk.y) < SIGHT;
}

/** True while a chestnut hurts the enemies. */
export const isAwakeNut = ({ bounces }: Pick<Chestnut, "bounces">) => bounces > 0;

/** The nearest enemy that a chestnut at this place can fly to, or undefined. It `leaves` out some of them. */
function goalOf(
  state: GameState,
  from: Point,
  reach: number,
  leaves: (enemy: Enemy) => boolean = () => false,
): Enemy | undefined {
  let best: Enemy | undefined;
  let least = reach;
  for (const enemy of state.enemies) {
    if (!isReachable(enemy) || leaves(enemy) || enemy.y > FIELD.height / 2) continue;
    const far = distanceOf(enemy, from);
    if (far >= least) continue;
    least = far;
    best = enemy;
  }
  return best;
}

/** The chestnuts shoot out of the husk: at the nearest enemy, else up into the field. */
function throwNuts(state: GameState, husk: Husk, events: SimEvent[]): void {
  const goal = goalOf(state, husk, 1100);
  const aim =
    goal === undefined
      ? Math.PI / 2 + husk.side * 0.9
      : Math.atan2(goal.y - husk.y, goal.x - husk.x);
  for (let index = 0; index < husk.nuts; index++) {
    const angle = aim + (index - (husk.nuts - 1) / 2) * CHESTNUT.apart;
    const way = { x: Math.cos(angle), y: Math.sin(angle) };
    state.huskNuts.push({
      id: state.nextId,
      ...{ x: husk.x, y: husk.y, prevX: husk.x, prevY: husk.y },
      ...{ speedX: way.x * CHESTNUT.speed, speedY: way.y * CHESTNUT.speed },
      man: state.nutsThrown === 0,
      ...{ spotX: 0.3, spotY: -0.5, spotZ: 0.81 },
      ...{ bounces: CHESTNUT.bounces, hits: 0, ticks: 0 },
      ...{ knockTicks: 0, knockX: way.x, knockY: way.y, struck: [] },
    });
    state.nextId += 1;
    state.nutsThrown += 1;
    const man = state.huskNuts.at(-1)?.man === true;
    events.push({ type: "husk-open", x: husk.x, y: husk.y, aim: angle, man });
  }
}

/** The chestnut rolls on: its pale spot turns around it. */
function rollNut(nut: Chestnut): void {
  const dx = nut.x - nut.prevX;
  const dy = nut.y - nut.prevY;
  const way = Math.hypot(dx, dy);
  if (way < 0.001) return;
  const ux = dx / way;
  const uy = dy / way;
  // A little slower than a ball on the floor: the eye can follow the spot.
  const angle = (way / CHESTNUT.radius) * 0.5;
  const along = nut.spotX * ux + nut.spotY * uy;
  const moved = along * Math.cos(angle) + nut.spotZ * Math.sin(angle) - along;
  nut.spotZ = nut.spotZ * Math.cos(angle) - along * Math.sin(angle);
  nut.spotX += ux * moved;
  nut.spotY += uy * moved;
}

/** A knock: it costs one bounce, and the chestnut squashes in this direction. */
function knock(nut: Chestnut, x: number, y: number): void {
  nut.bounces = Math.max(nut.bounces - 1, 0);
  Object.assign(nut, { knockTicks: 0, knockX: x, knockY: y });
}

/** Moves one chestnut for one tick, with its bounces off the edges. */
function moveNut(nut: Chestnut, events: SimEvent[]): void {
  nut.prevX = nut.x;
  nut.prevY = nut.y;
  nut.ticks += 1;
  nut.knockTicks += 1;
  nut.speedY -= CHESTNUT.gravity * (isAwakeNut(nut) ? 1 : 2.2) * TICK_SECONDS;
  const slower = Math.exp(-CHESTNUT.drag * (isAwakeNut(nut) ? 1 : 8) * TICK_SECONDS);
  nut.speedX *= slower;
  nut.x += nut.speedX * TICK_SECONDS;
  nut.y += nut.speedY * TICK_SECONDS;
  rollNut(nut);
  const side = Math.sign(nut.x);
  const atSide = Math.abs(nut.x) > WALL.x && nut.speedX * side > 0;
  const atTop = nut.y > WALL.top && nut.speedY > 0;
  if (atSide) nut.speedX *= -0.94;
  if (atTop) nut.speedY *= -0.94;
  const atBottom = nut.y < -WALL.top && nut.speedY < 0 && nut.ticks < ticksOf(CHESTNUT.saveSeconds);
  if (atBottom) nut.speedY = Math.max(-nut.speedY, CHESTNUT.again);
  if (atSide || atTop || atBottom) {
    knock(nut, atSide ? side : 0, atTop ? 1 : atBottom ? -1 : 0);
    events.push({ type: "chestnut-bounce", x: nut.x, y: nut.y });
  }
  for (const one of nut.struck) one.ticks -= 1;
  if (nut.struck[0] !== undefined && nut.struck[0].ticks <= 0) nut.struck.shift();
}

/** The phases of one husk for one tick. */
function tickHusk(state: GameState, husk: Husk, events: SimEvent[]): void {
  husk.prevX = husk.x;
  husk.prevY = husk.y;
  husk.y -= HUSK.groundSpeed * TICK_SECONDS;
  husk.ticks += 1;
  husk.pushTicks += 1;
  if (husk.phase !== "opening" || husk.ticks < OPEN_TICKS) return;
  throwNuts(state, husk, events);
  husk.phase = "open";
  husk.ticks = 0;
}

/** Moves the husks and the chestnuts for one tick. */
export function moveHusks(state: GameState, events: SimEvent[]): void {
  for (const nut of state.huskNuts) moveNut(nut, events);
  state.huskNuts = state.huskNuts.filter((nut) => {
    if (nut.y > -FIELD.height / 2 - 60) return true;
    events.push({ type: "chestnut-out", x: nut.x, y: -FIELD.height / 2 + 10, man: nut.man });
    return false;
  });
  const plan = state.wave.husks;
  if (plan === undefined || plan.first === null) {
    // The next wave has no husks (or the journey went on to another place): they are gone.
    state.husks.length = 0;
    return;
  }
  if (state.husks.length === 0) state.husks = firstHusks(plan);
  for (const husk of state.husks) tickHusk(state, husk, events);
  state.husks = state.husks.filter((husk) => husk.y > -OUTSIDE);
  const last = state.husks.at(-1);
  if (last !== undefined && last.y >= OUTSIDE - (plan.gap ?? HUSK.gap)) return;
  const next = nextHusk(last, plan);
  if (next !== null) state.husks.push(next);
}

/** Hits on a husk: `stones` of them, from this direction. At some of them, it cracks; at the last one, it opens. */
export function crackHusk(husk: Husk, push: Point, stones: number, events: SimEvent[]): void {
  const far = Math.hypot(push.x, push.y) || 1;
  Object.assign(husk, { pushX: push.x / far, pushY: push.y / far, pushTicks: 0 });
  husk.stones += stones;
  const cracks = HUSK.cracks.filter((at) => husk.stones >= at).length;
  events.push({ type: "husk-hit", x: husk.x, y: husk.y });
  if (cracks === husk.cracks) return;
  husk.cracks = cracks;
  events.push({ type: "husk-crack", x: husk.x, y: husk.y, step: cracks });
  if (cracks < HUSK.cracks.length) return;
  husk.phase = "opening";
  husk.ticks = 0;
}

/** A stone gives the chestnut a new push: up, and away from the stone. */
export function pushNut(nut: Chestnut, from: Point, events: SimEvent[]): void {
  const dx = nut.x - from.x;
  const dy = nut.y - from.y;
  const far = Math.hypot(dx, dy) || 1;
  // The stones come from below: a hit at its side also sends it to the other side.
  const way = { x: (dx / far) * 0.8, y: Math.max(dy / far, 0) + 0.7 };
  const long = Math.hypot(way.x, way.y);
  nut.speedX = nut.speedX * CHESTNUT.keep + (way.x / long) * CHESTNUT.push;
  nut.speedY = Math.max(nut.speedY, 0) * CHESTNUT.keep + (way.y / long) * CHESTNUT.push;
  limitNut(nut);
  nut.bounces = Math.min(nut.bounces + CHESTNUT.more, CHESTNUT.bounces);
  Object.assign(nut, { knockTicks: 0, knockX: -dx / far, knockY: -dy / far });
  events.push({ type: "chestnut-push", x: nut.x, y: nut.y });
}

function limitNut(nut: Chestnut): void {
  const speed = Math.hypot(nut.speedX, nut.speedY);
  if (speed <= CHESTNUT.most) return;
  nut.speedX *= CHESTNUT.most / speed;
  nut.speedY *= CHESTNUT.most / speed;
}

/** The damage of a chestnut on an enemy: a strong knock, and a small part of it on a boss. */
export function chestnutDamage(state: GameState, enemy: Enemy): number {
  const whole = seedsOf(state.player.level).damage * CHESTNUT.damage;
  const part = hurtsBoss(enemy.kind) ? CHESTNUT.bossPart : 1;
  return damageOf(enemy, "stone", whole * part);
}

/** After its knock on an enemy, the chestnut flies on to the next one near it, else it bounces off. */
function flyOn(state: GameState, nut: Chestnut, enemy: Enemy): void {
  const dx = nut.x - enemy.x;
  const dy = nut.y - enemy.y;
  const far = Math.hypot(dx, dy) || 1;
  const speed = Math.max(Math.hypot(nut.speedX, nut.speedY), CHESTNUT.again);
  const next = goalOf(state, nut, CHESTNUT.aimReach, ({ id }) =>
    nut.struck.some((one) => one.id === id),
  );
  const angle =
    next === undefined
      ? Math.atan2(dy / far + 0.35, dx / far)
      : Math.atan2(next.y - nut.y, next.x - nut.x) + (random(state) - 0.5) * 2 * CHESTNUT.aimError;
  nut.speedX = Math.cos(angle) * speed;
  nut.speedY = Math.sin(angle) * speed;
  limitNut(nut);
  knock(nut, -dx / far, -dy / far);
}

/** Each chestnut knocks the enemies that it touches. */
function chestnutHits(state: GameState, events: SimEvent[]): void {
  for (const nut of state.huskNuts) {
    if (!isAwakeNut(nut)) continue;
    const enemy = state.enemies.find(
      (one) =>
        isReachable(one) &&
        !nut.struck.some(({ id }) => id === one.id) &&
        touchesTarget(one, nut.x, nut.y, CHESTNUT.radius),
    );
    if (enemy === undefined) continue;
    nut.struck.push({ id: enemy.id, ticks: ticksOf(CHESTNUT.againSeconds) });
    nut.hits += 1;
    const reach = targetRadiusOf(enemy) / (targetRadiusOf(enemy) + CHESTNUT.radius);
    events.push({
      type: "chestnut-knock",
      x: enemy.x + (nut.x - enemy.x) * reach,
      y: enemy.y + (nut.y - enemy.y) * reach,
      hits: nut.hits,
      man: nut.man,
    });
    if (hurt(state, enemy, chestnutDamage(state, enemy), events))
      state.enemies = state.enemies.filter((one) => one !== enemy);
    flyOn(state, nut, enemy);
  }
}

/**
 * The knocks of the chestnuts. Then the stones, the seeds of the dandelion and the champagne corks on the chestnuts and on
 * the closed husks, and the bursts of the special weapons and the beam of the burning glass near a husk.
 */
export function huskHits(state: GameState, events: SimEvent[]): void {
  chestnutHits(state, events);
  if (state.husks.length === 0 && state.huskNuts.length === 0) return;
  const stops = (shot: Point, way: Point, size: number): boolean => {
    const nut = state.huskNuts.find((one) => distanceOf(one, shot) < CHESTNUT.radius + 6 + size);
    if (nut !== undefined) {
      pushNut(nut, shot, events);
      return true;
    }
    const husk = state.husks.find(
      (one) => isClosedHusk(one) && distanceOf(one, shot) < HUSK.hitRadius + size,
    );
    if (husk === undefined) return false;
    crackHusk(husk, way, 1, events);
    return true;
  };
  const UP = { x: 0, y: 1 };
  state.seeds = state.seeds.filter(
    (seed) => isFriendShot(seed) || !stops(seed, { x: seed.speedX, y: seed.speedY }, seed.radius),
  );
  state.fluffs = state.fluffs.filter((fluff) => !stops(fluff, UP, 8));
  state.specials = state.specials.filter(
    (shot) => shot.cork === undefined || !stops(shot, UP, CHAMPAGNE_CORK.radius),
  );
  const { beam } = state;
  const all = HUSK.cracks.at(-1) ?? 1;
  for (const husk of state.husks) {
    if (!isClosedHusk(husk)) continue;
    const burst = state.specialBursts.find(
      (one) => distanceOf(one, husk) < HUSK.burstReach * one.size + HUSK.hitRadius,
    );
    if (burst !== undefined) {
      crackHusk(husk, { x: husk.x - burst.x, y: husk.y - burst.y }, all, events);
      continue;
    }
    const burnt =
      beam !== null &&
      husk.y > beam.fromY &&
      husk.y < beam.toY &&
      Math.abs(husk.x - beam.x) < HUSK.hitRadius;
    // The beam burns it step by step: about as fast as the stones.
    if (burnt && state.tick % ticksOf(0.12) === 0) crackHusk(husk, UP, 1, events);
  }
}
