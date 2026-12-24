import { SPIDERLING } from "../content/enemies.ts";
import {
  COCOON_BROOD,
  COCOON_LARVA,
  FREED_FIREFLY,
  HANGING_COCOON,
  type CocoonPlan,
} from "../content/hanging-cocoons.ts";
import { CHAMPAGNE_CORK, DANDELION, seedsOf } from "../content/weapons.ts";
import { hurtsBoss } from "./boss.ts";
import { isWrapped } from "./cocoons.ts";
import { movesNow } from "./core-effects.ts";
import { clamp, shortestTurn } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { isFriendShot } from "./friend-shots.ts";
import { distanceOf } from "./geometry.ts";
import { damageOf, hurt, targetRadiusOf } from "./hits.ts";
import { dropClumps } from "./loot.ts";
import { isCocoonSpiderling, moveSpiderling } from "./mothers.ts";
import type {
  Enemy,
  FreedFirefly,
  FreedLarva,
  GameState,
  HangingCocoon,
  Spiderling,
} from "./state.ts";
import { hotWhip, distanceToBow } from "./whipspiders.ts";
import { onThing } from "./thing-damage.ts";

// The cocoons that hang in the cave (chapter 8): their way with the ground, their hits, and what comes out of them: a
// firefly that helps Seven, spiderlings, or the larva of a ladybug. The wave says which cocoons there are (`Wave.cocoons`):
// the sim does not know the form of the scene. See `content/hanging-cocoons.ts`. The cocoons of the silk bomb are in
// `cocoons.ts`.

/** A cocoon comes in and goes out this far over the edge. */
const OUTSIDE = FIELD.height / 2 + 120;
/** A cocoon over the top edge or under the bottom edge is out of sight: no stone hits it. */
const SIGHT = FIELD.height / 2 - 6;
const TEAR_TICKS = ticksOf(HANGING_COCOON.tearSeconds);
const THANKS_TICKS = ticksOf(FREED_FIREFLY.thanksSeconds);
/** A freed firefly or spiderling that is this far out of the field is gone. */
const GONE = 90;

/** The cocoon after the last one: in the next lane, `gap` over it. Null for a plan without cocoons. */
function nextCocoon(
  last: HangingCocoon | undefined,
  { first, gap, guests }: CocoonPlan,
): HangingCocoon | null {
  if (first === null) return null;
  const id = (last?.id ?? 0) + 1;
  const { lanes, inset, hitPoints } = HANGING_COCOON;
  const lane = lanes[(id - 1 + first) % lanes.length] ?? lanes[0];
  const guest = guests[(id - 1) % guests.length] ?? "firefly";
  const x = lane.side * (FIELD.width / 2 - inset - lane.reach);
  const y = last === undefined ? -FIELD.height / 2 + 230 : last.y + (gap ?? HANGING_COCOON.gap);
  return {
    ...{ id, guest, x, y, prevX: x, prevY: y, side: lane.side, phase: "closed", ticks: 0 },
    ...{ hitPoints, hitTicks: ticksOf(5), pushX: 0, pushY: 1 },
  };
}

/** The cocoons at the start of a wave with this plan. */
export function firstCocoons(plan: CocoonPlan | undefined): HangingCocoon[] {
  const cocoons: HangingCocoon[] = [];
  while (plan !== undefined && (cocoons.at(-1)?.y ?? -Infinity) < OUTSIDE) {
    const next = nextCocoon(cocoons.at(-1), plan);
    if (next === null) break;
    cocoons.push(next);
  }
  return cocoons;
}

/** True if a stone can open the cocoon now: it is closed, and it is in the field. */
export function isClosed(cocoon: Pick<HangingCocoon, "phase" | "y">): boolean {
  return cocoon.phase === "closed" && Math.abs(cocoon.y) < SIGHT;
}

/** Its spiderlings fly out into the field, to all sides but the edge. */
function freeSpiderlings(state: GameState, { x, y, side }: HangingCocoon): void {
  const { count } = COCOON_BROOD;
  const inward = side === -1 ? 0 : Math.PI;
  for (let index = 0; index < count; index++) {
    const angle = inward + ((index + 0.5) / count - 0.5) * Math.PI * 1.1;
    const way = { x: Math.cos(angle), y: Math.sin(angle) };
    state.enemies.push({
      ...{ kind: "spiderling", id: state.nextId, x, y, prevX: x, prevY: y },
      ...{ hitPoints: SPIDERLING.hitPoints, state: "spreading", stateTicks: 0, delayTicks: 0 },
      ...{ gasTicks: 0, loose: true },
      ...{ speedX: way.x * SPIDERLING.spreadSpeed, speedY: way.y * SPIDERLING.spreadSpeed },
      ...{ aimX: way.x, aimY: way.y },
    });
    state.nextId += 1;
  }
}

/** The silk is open: its guest comes out. */
function free(state: GameState, cocoon: HangingCocoon, events: SimEvent[]): void {
  const { x, y, side, guest } = cocoon;
  events.push({ type: "cocoon-open", x, y, guest });
  // After the end of a game, nothing comes out that hurts or helps.
  if (state.over !== null) return;
  switch (guest) {
    case "firefly":
      state.freedFireflies.push({
        ...{ id: state.nextId, x, y, prevX: x, prevY: y, phase: "thanks", ticks: 0 },
        // Its loop goes up first, and then into the field.
        ...{ turn: Math.PI / 2, side },
      });
      state.nextId += 1;
      return;
    case "spiderlings":
      freeSpiderlings(state, cocoon);
      return;
    case "larva":
      state.freedLarvae.push({
        ...{ id: state.nextId, x, y, prevX: x, prevY: y, side, ticks: 0 },
      });
      state.nextId += 1;
      // In a level, the pollen is a part of its fixed sum (`openGrains()` in `pollen-budget.ts`).
      dropClumps(state, x, y, COCOON_LARVA.grains);
  }
}

/** The phases of one cocoon for one tick. */
function tickCocoon(state: GameState, cocoon: HangingCocoon, events: SimEvent[]): void {
  cocoon.ticks += 1;
  cocoon.hitTicks += 1;
  if (cocoon.phase !== "tearing" || cocoon.ticks < TEAR_TICKS) return;
  cocoon.phase = "open";
  cocoon.ticks = 0;
  free(state, cocoon, events);
}

/** The cocoons, the fireflies, the larvae and the loose spiderlings for one tick. It comes after `moveEnemies()`. */
export function moveHangingCocoons(state: GameState, events: SimEvent[]): void {
  moveFireflies(state, events);
  moveLarvae(state);
  moveLoose(state);
  const plan = state.wave.cocoons;
  if (plan === undefined || plan.first === null) {
    // The next wave has no cocoons (or the journey went on to another place): they are gone.
    state.hangingCocoons.length = 0;
    return;
  }
  if (state.hangingCocoons.length === 0) state.hangingCocoons = firstCocoons(plan);
  for (const cocoon of state.hangingCocoons) {
    cocoon.prevX = cocoon.x;
    cocoon.prevY = cocoon.y;
    cocoon.y -= HANGING_COCOON.groundSpeed * TICK_SECONDS;
    tickCocoon(state, cocoon, events);
  }
  // The last one stays in the list, also under the field: the next one hangs behind it.
  state.hangingCocoons = state.hangingCocoons.filter(({ y }) => y > -OUTSIDE);
  const last = state.hangingCocoons.at(-1);
  if (last !== undefined && last.y >= OUTSIDE - (plan.gap ?? HANGING_COCOON.gap)) return;
  const next = nextCocoon(last, plan);
  if (next !== null) state.hangingCocoons.push(next);
}

/** The loose spiderlings hunt Seven for some seconds. Then, or when they are alone, they flee out of the field. */
function moveLoose(state: GameState): void {
  if (!state.enemies.some(isCocoonSpiderling)) return;
  const alone = state.enemies.every(isCocoonSpiderling);
  const huntTicks = ticksOf(COCOON_BROOD.huntSeconds);
  for (const enemy of state.enemies) {
    if (!isCocoonSpiderling(enemy) || isWrapped(state, enemy) || !movesNow(state, enemy)) continue;
    if (enemy.state === "crawling" && (alone || enemy.stateTicks > huntTicks)) flee(enemy);
    else moveSpiderling(state, enemy);
  }
  state.enemies = state.enemies.filter(
    (enemy) => !isCocoonSpiderling(enemy) || Math.abs(enemy.x) < FIELD.width / 2 + GONE,
  );
}

/** A spiderling runs to the nearer side edge. */
function flee(spider: Spiderling): void {
  const way = spider.x < 0 ? -1 : 1;
  const share = Math.min(5 * TICK_SECONDS, 1);
  spider.speedX += (way * COCOON_BROOD.fleeSpeed - spider.speedX) * share;
  spider.speedY += (-60 - spider.speedY) * share;
  spider.x += spider.speedX * TICK_SECONDS;
  spider.y += spider.speedY * TICK_SECONDS;
  const speed = Math.hypot(spider.speedX, spider.speedY) || 1;
  spider.aimX = spider.speedX / speed;
  spider.aimY = spider.speedY / speed;
}

/** The larvae crawl to their edge and out. */
function moveLarvae(state: GameState): void {
  if (state.freedLarvae.length === 0) return;
  for (const larva of state.freedLarvae) {
    larva.prevX = larva.x;
    larva.prevY = larva.y;
    larva.ticks += 1;
    larva.x += larva.side * COCOON_LARVA.crawlSpeed * TICK_SECONDS;
    larva.y -= HANGING_COCOON.groundSpeed * TICK_SECONDS;
  }
  const most = ticksOf(COCOON_LARVA.crawlSeconds);
  state.freedLarvae = state.freedLarvae.filter(({ ticks }: FreedLarva) => ticks < most);
}

/** The enemies that a firefly can fly to: in the field, and no loose spiderling. */
function crowdOf(state: GameState): Enemy[] {
  return state.enemies.filter(
    (enemy) =>
      isReachable(enemy) &&
      !isCocoonSpiderling(enemy) &&
      Math.abs(enemy.x) < FIELD.width / 2 &&
      Math.abs(enemy.y) < FIELD.height / 2,
  );
}

/** The middle of the densest crowd: the enemy with the most others in the reach of a burst. The nearer one wins a tie. */
export function densestCrowd(state: GameState, from: Point): Point | null {
  const crowd = crowdOf(state);
  let best: Point | null = null;
  let most = -Infinity;
  for (const one of crowd) {
    const others = crowd.filter((other) => distanceOf(one, other) < FREED_FIREFLY.reach).length;
    const worth = others - distanceOf(one, from) / 4000;
    if (worth <= most) continue;
    most = worth;
    best = { x: one.x, y: one.y };
  }
  return best;
}

/** Turns a firefly a part of the way to a place, and flies on. */
function steer(fly: FreedFirefly, to: Point, speed: number, perSecond: number): void {
  const wanted = Math.atan2(to.y - fly.y, to.x - fly.x);
  fly.turn += shortestTurn(fly.turn, wanted) * clamp(perSecond * TICK_SECONDS, 0, 1);
  fly.x += Math.cos(fly.turn) * speed * TICK_SECONDS;
  fly.y += Math.sin(fly.turn) * speed * TICK_SECONDS;
}

function setPhase(fly: FreedFirefly, phase: FreedFirefly["phase"]): void {
  fly.phase = phase;
  fly.ticks = 0;
}

function moveFireflies(state: GameState, events: SimEvent[]): void {
  if (state.freedFireflies.length === 0) return;
  state.freedFireflies = state.freedFireflies.filter((fly) => {
    fly.prevX = fly.x;
    fly.prevY = fly.y;
    fly.ticks += 1;
    return moveFirefly(state, fly, events);
  });
}

/** Moves one firefly for one tick. Returns false when it is gone. */
function moveFirefly(state: GameState, fly: FreedFirefly, events: SimEvent[]): boolean {
  const { loop, speed, steer: turning, near, mostSeconds, waitSeconds, orbit } = FREED_FIREFLY;
  switch (fly.phase) {
    case "thanks": {
      // One whole loop: around it goes at an even speed.
      const round = (2 * Math.PI) / FREED_FIREFLY.thanksSeconds;
      fly.turn += fly.side * round * TICK_SECONDS;
      fly.x += Math.cos(fly.turn) * loop * round * TICK_SECONDS;
      fly.y += Math.sin(fly.turn) * loop * round * TICK_SECONDS;
      if (fly.ticks >= THANKS_TICKS) setPhase(fly, "seeking");
      return true;
    }
    case "seeking": {
      const goal = densestCrowd(state, fly);
      if (goal === null) {
        setPhase(fly, state.over === null ? "waiting" : "leaving");
        return true;
      }
      const seconds = fly.ticks * TICK_SECONDS;
      // It starts slowly, and it turns harder and harder: it never circles around its goal.
      steer(fly, goal, speed * clamp(0.45 + seconds * 1.6, 0, 1), turning * (1 + seconds * 2.5));
      if (distanceOf(fly, goal) > near && seconds < mostSeconds) return true;
      burst(state, fly, events);
      return false;
    }
    case "waiting": {
      if (crowdOf(state).length > 0) setPhase(fly, "seeking");
      else if (state.over !== null || fly.ticks > ticksOf(waitSeconds)) setPhase(fly, "leaving");
      const { player } = state;
      const angle = Math.atan2(fly.y - player.y, fly.x - player.x) + 0.7;
      const goal = { x: player.x + Math.cos(angle) * orbit, y: player.y + Math.sin(angle) * orbit };
      steer(fly, goal, clamp(distanceOf(fly, goal) * 5, 150, speed), 9);
      return true;
    }
    case "leaving":
      steer(fly, { x: fly.x, y: fly.y + 100 }, speed * 0.8, 5);
      return fly.y < FIELD.height / 2 + GONE;
  }
}

/** The damage of a burst on an enemy: as some stones of Seven, and a small part of it on a boss. */
export function fireflyDamage(state: GameState, enemy: Enemy): number {
  const whole = seedsOf(state.player.level).damage * FREED_FIREFLY.damage;
  return damageOf(enemy, "stone", whole * (hurtsBoss(enemy.kind) ? FREED_FIREFLY.bossPart : 1));
}

/** The firefly bursts in sparks. They hurt all enemies near it, and never Seven. */
function burst(state: GameState, { x, y }: Point, events: SimEvent[]): void {
  events.push({ type: "firefly-burst", x, y });
  state.enemies = state.enemies.filter(
    (enemy) =>
      !isReachable(enemy) ||
      distanceOf(enemy, { x, y }) > FREED_FIREFLY.reach + targetRadiusOf(enemy) ||
      !hurt(state, enemy, fireflyDamage(state, enemy), events),
  );
}

/** A hit on a closed cocoon: it swings. Enough damage tears its silk. */
export function hitCocoon(
  cocoon: HangingCocoon,
  damage: number,
  push: Point,
  events: SimEvent[],
): void {
  const far = Math.hypot(push.x, push.y) || 1;
  Object.assign(cocoon, { pushX: push.x / far, pushY: push.y / far, hitTicks: 0 });
  cocoon.hitPoints -= damage;
  const { x, y, guest } = cocoon;
  if (cocoon.hitPoints > 0) {
    events.push({ type: "cocoon-hit", x, y, guest });
    return;
  }
  cocoon.phase = "tearing";
  cocoon.ticks = 0;
  events.push({ type: "cocoon-tear", x, y, guest });
}

/**
 * The stones, the seeds of the dandelion and the champagne corks on the closed cocoons, and the bursts of the special weapons,
 * the beam of the burning glass and the whips of the whip spiders near them. A shot flies over an open cocoon.
 */
export function cocoonHits(state: GameState, events: SimEvent[]): void {
  if (state.hangingCocoons.length === 0) return;
  const stops = (shot: Point, way: Point, size: number, damage: number): boolean => {
    const cocoon = state.hangingCocoons.find(
      (one) => isClosed(one) && distanceOf(one, shot) < HANGING_COCOON.hitRadius + size,
    );
    if (cocoon === undefined) return false;
    hitCocoon(cocoon, onThing(state, damage), way, events);
    return true;
  };
  const UP = { x: 0, y: 1 };
  state.seeds = state.seeds.filter(
    (seed) =>
      isFriendShot(seed) ||
      !stops(seed, { x: seed.speedX, y: seed.speedY }, seed.radius, seed.damage),
  );
  state.fluffs = state.fluffs.filter((fluff) => !stops(fluff, UP, 8, DANDELION.damage));
  state.specials = state.specials.filter(
    (shot) => shot.cork === undefined || !stops(shot, UP, CHAMPAGNE_CORK.radius, Infinity),
  );
  const { beam } = state;
  const whips = state.enemies.flatMap((enemy) => {
    const whip = enemy.kind === "whipspider" ? hotWhip(enemy) : null;
    return whip === null ? [] : [whip];
  });
  for (const cocoon of state.hangingCocoons) {
    if (!isClosed(cocoon)) continue;
    const { hitRadius, burstReach } = HANGING_COCOON;
    const burnt =
      beam !== null &&
      cocoon.y > beam.fromY &&
      cocoon.y < beam.toY &&
      Math.abs(cocoon.x - beam.x) < hitRadius;
    const near = state.specialBursts.find(
      (one) => distanceOf(one, cocoon) < burstReach * one.size + hitRadius,
    );
    // A whip that misses Seven can open a cocoon: a player who is clever uses it.
    const whipped = whips.some((whip) => distanceToBow(whip, cocoon) < hitRadius * 0.8);
    if (near !== undefined)
      hitCocoon(cocoon, Infinity, { x: cocoon.x - near.x, y: cocoon.y - near.y }, events);
    else if (burnt || whipped) hitCocoon(cocoon, Infinity, UP, events);
  }
}
