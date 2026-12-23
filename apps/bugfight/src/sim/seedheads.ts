import { isFriendShot } from "./friend-shots.ts";
import { SEEDHEAD, type SeedheadPlan } from "../content/seedheads.ts";
import { CHAMPAGNE_CORK, seedsOf } from "../content/weapons.ts";
import { hurtsBoss } from "./boss.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import { damageOf, hurt, touchesTarget } from "./hits.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, HeadSeed, Seedhead } from "./state.ts";

// The ripe heads of the sunflower field (chapter 7): their way with the plants, their nods, the fans of their striped seeds
// and what the seeds hit. The wave says which heads there are (`Wave.seedheads`): the sim does not know the form of the
// scene. See `SEEDHEAD` in `content/seedheads.ts`.

/** A head comes in and goes out this far over the edge: with its petals, it is large. */
const OUTSIDE = FIELD.height / 2 + 150;
const NOD_TICKS = ticksOf(SEEDHEAD.nodSeconds);
const RIPEN_TICKS = ticksOf(SEEDHEAD.ripenSeconds);
const SEED_LIFE = ticksOf(SEEDHEAD.life);
/** A head over the top edge or under the bottom edge is out of sight: no stone shakes it. */
const SIGHT = FIELD.height / 2 - 6;

/** The head after the last one: in the next lane, `gap` over it. Null for a plan without heads. */
function nextHead(
  last: Seedhead | undefined,
  { first, gap, look = "sunflower" }: SeedheadPlan,
): Seedhead | null {
  if (first === null) return null;
  const id = (last?.id ?? 0) + 1;
  const lane = SEEDHEAD.lanes[(id - 1 + first) % SEEDHEAD.lanes.length] ?? SEEDHEAD.lanes[0];
  const x = lane.side * (FIELD.width / 2 - SEEDHEAD.inset - lane.reach);
  const y = last === undefined ? -FIELD.height / 2 + 190 : last.y + (gap ?? SEEDHEAD.gap);
  return {
    ...{ id, look, x, y, prevX: x, prevY: y, side: lane.side, slant: lane.slant },
    // It is ripe for long: it does not pop.
    ...{ phase: "ripe", ticks: ticksOf(5), pushX: 0, pushY: 1 },
  };
}

/** The heads at the start of a wave with this plan. */
export function firstSeedheads(plan: SeedheadPlan | undefined): Seedhead[] {
  const heads: Seedhead[] = [];
  while (plan !== undefined && (heads.at(-1)?.y ?? -Infinity) < OUTSIDE) {
    const next = nextHead(heads.at(-1), plan);
    if (next === null) break;
    heads.push(next);
  }
  return heads;
}

/** How ripe the seeds of a head are, from 0 (its cells are empty) to 1 (ripe). A dandelion that lost its seeds stays bare. */
export function ripenessOf({
  look,
  phase,
  ticks,
}: Pick<Seedhead, "look" | "phase" | "ticks">): number {
  if (phase !== "empty") return 1;
  return look === "dandelion" ? 0 : Math.min(ticks / RIPEN_TICKS, 1);
}

/** True if a stone shakes the head now: it is ripe, and it is in the field. */
export function isRipe(head: Pick<Seedhead, "phase" | "y">): boolean {
  return head.phase === "ripe" && Math.abs(head.y) < SIGHT;
}

/** The seeds of a head fly in this direction (radians, 0 is to the right): away from the edge, a little to the nearest crowd. */
export function fanAim(state: GameState, head: Pick<Seedhead, "x" | "y" | "side">): number {
  const inward = head.side === -1 ? 0 : Math.PI;
  let sum = 0;
  let weight = 0;
  for (const enemy of state.enemies) {
    const far = distanceOf(enemy, head);
    if (far > SEEDHEAD.aimReach || !isReachable(enemy)) continue;
    // Its angle from the way straight into the field, up is positive on both sides.
    const angle = Math.atan2(enemy.y - head.y, (enemy.x - head.x) * -head.side);
    // The near enemies count more: the fan turns to the nearest crowd, not to the middle of all.
    const counts = 1 / (120 + far);
    sum += angle * counts;
    weight += counts;
  }
  // With no enemy, a little up: there they come from.
  const wanted = weight === 0 ? 0.2 : sum / weight;
  const lean = clamp(wanted, -SEEDHEAD.lean, SEEDHEAD.lean);
  return inward - head.side * lean;
}

/** The seeds of the head fly out in a fan. */
function throwSeeds(state: GameState, head: Seedhead, events: SimEvent[]): void {
  const aim = fanAim(state, head);
  const { seeds, spread, from, speed, speedRange, pierce } = SEEDHEAD;
  for (let index = 0; index < seeds; index++) {
    const part = index / (seeds - 1) - 0.5;
    const turn = aim + part * spread + (random(state) - 0.5) * 0.05;
    const own = speed * (1 + (random(state) - 0.5) * 2 * speedRange);
    const way = { x: Math.cos(turn), y: Math.sin(turn) };
    const x = head.x + way.x * from;
    const y = head.y + way.y * from;
    state.headSeeds.push({
      ...{ id: state.nextId, look: head.look, x, y, prevX: x, prevY: y },
      ...{ speedX: way.x * own, speedY: way.y * own, ticks: 0, pierce, hit: [] },
    });
    state.nextId += 1;
  }
  events.push({ type: "seedhead-throw", look: head.look, x: head.x, y: head.y, aim });
}

/** The phases of one head for one tick. */
function tickHead(state: GameState, head: Seedhead, events: SimEvent[]): void {
  head.ticks += 1;
  switch (head.phase) {
    case "ripe":
      return;
    case "nodding":
      if (head.ticks < NOD_TICKS) return;
      throwSeeds(state, head, events);
      head.phase = "empty";
      head.ticks = 0;
      return;
    case "empty":
      if (head.look === "dandelion" || head.ticks < RIPEN_TICKS) return;
      head.phase = "ripe";
      head.ticks = 0;
      if (Math.abs(head.y) < SIGHT) {
        events.push({ type: "seedhead-ripe", look: head.look, x: head.x, y: head.y });
      }
  }
}

/** Moves the seeds in the air for one tick. A seed that flew for its time, or out of the field, is gone. */
function moveHeadSeeds(state: GameState): void {
  if (state.headSeeds.length === 0) return;
  const slower = Math.exp(-SEEDHEAD.drag * TICK_SECONDS);
  const out = { x: FIELD.width / 2 + 40, y: FIELD.height / 2 + 40 };
  state.headSeeds = state.headSeeds.filter((seed) => {
    seed.prevX = seed.x;
    seed.prevY = seed.y;
    seed.x += seed.speedX * TICK_SECONDS;
    seed.y += seed.speedY * TICK_SECONDS;
    seed.speedX *= slower;
    seed.speedY *= slower;
    seed.ticks += 1;
    return seed.ticks < SEED_LIFE && Math.abs(seed.x) < out.x && Math.abs(seed.y) < out.y;
  });
}

/** Moves the heads for one tick, with their phases, and the seeds that they threw. */
export function moveSeedheads(state: GameState, events: SimEvent[]): void {
  moveHeadSeeds(state);
  const plan = state.wave.seedheads;
  if (plan === undefined || plan.first === null) {
    // The next wave has no heads (or the journey went on to another place): they are gone.
    state.seedheads.length = 0;
    return;
  }
  if (state.seedheads.length === 0) state.seedheads = firstSeedheads(plan);
  for (const head of state.seedheads) {
    head.prevX = head.x;
    head.prevY = head.y;
    head.y -= SEEDHEAD.groundSpeed * TICK_SECONDS;
    tickHead(state, head, events);
  }
  state.seedheads = state.seedheads.filter((head) => head.y > -OUTSIDE);
  const last = state.seedheads.at(-1);
  if (last !== undefined && last.y >= OUTSIDE - (plan.gap ?? SEEDHEAD.gap)) return;
  const next = nextHead(last, plan);
  if (next !== null) state.seedheads.push(next);
}

/** A stone (or another thing) that comes from this direction shakes the head: it nods, and then its seeds fly. */
export function shake(head: Seedhead, push: Point, events: SimEvent[]): void {
  const far = Math.hypot(push.x, push.y) || 1;
  Object.assign(head, { pushX: push.x / far, pushY: push.y / far });
  head.phase = "nodding";
  head.ticks = 0;
  events.push({ type: "seedhead-shake", look: head.look, x: head.x, y: head.y });
}

/** The damage of a seed on an enemy: as a strong stone of Seven, and a small part of it on a boss. */
export function headSeedDamage(state: GameState, enemy: Enemy): number {
  const whole = seedsOf(state.player.level).damage * SEEDHEAD.damage;
  const part = hurtsBoss(enemy.kind) ? SEEDHEAD.bossPart : 1;
  return damageOf(enemy, "stone", whole * part);
}

/** Each seed in the air hurts the enemies that it touches: the first one, and the next ones that it flies through. */
function headSeedHits(state: GameState, events: SimEvent[]): void {
  if (state.headSeeds.length === 0) return;
  const dead = new Set<number>();
  const hits = (seed: HeadSeed): boolean => {
    const enemy = state.enemies.find(
      (one) =>
        !dead.has(one.id) &&
        !seed.hit.includes(one.id) &&
        isReachable(one) &&
        touchesTarget(one, seed.x, seed.y, SEEDHEAD.radius),
    );
    if (enemy === undefined) return false;
    seed.hit.push(enemy.id);
    events.push({ type: "seedhead-hit", look: seed.look, x: seed.x, y: seed.y });
    if (hurt(state, enemy, headSeedDamage(state, enemy), events)) dead.add(enemy.id);
    seed.pierce -= 1;
    return seed.pierce < 0;
  };
  state.headSeeds = state.headSeeds.filter((seed) => !hits(seed));
  if (dead.size > 0) state.enemies = state.enemies.filter(({ id }) => !dead.has(id));
}

/**
 * The stones, the seeds of the dandelion and the champagne corks on the ripe heads, and the bursts of the special weapons
 * and the beam of the burning glass near them. Then the hits of the seeds that fly. A shot flies over an empty head.
 */
export function seedheadHits(state: GameState, events: SimEvent[]): void {
  headSeedHits(state, events);
  if (state.seedheads.length === 0) return;
  const stops = (shot: Point, way: Point, size: number): boolean => {
    const head = state.seedheads.find(
      (one) => isRipe(one) && distanceOf(one, shot) < SEEDHEAD.hitRadius + size,
    );
    if (head === undefined) return false;
    shake(head, way, events);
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
  for (const head of state.seedheads) {
    if (!isRipe(head)) continue;
    const burnt =
      beam !== null &&
      head.y > beam.fromY &&
      head.y < beam.toY &&
      Math.abs(head.x - beam.x) < SEEDHEAD.hitRadius;
    const burst = state.specialBursts.find(
      (one) => distanceOf(one, head) < SEEDHEAD.burstReach * one.size + SEEDHEAD.hitRadius,
    );
    if (burst !== undefined) shake(head, { x: head.x - burst.x, y: head.y - burst.y }, events);
    else if (burnt) shake(head, UP, events);
  }
}
