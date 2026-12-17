import { COCKROACH, type CockroachEntry, type CockroachGroup } from "../content/crawlers.ts";
import { clamp } from "./curves.ts";
import {
  aimAt,
  RETRY_SECONDS,
  setState,
  ticksOf,
  type Countdown,
  type Heading,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { distanceToLine } from "./geometry.ts";
import { lampLightAt } from "./lamps.ts";
import { dropLoot, dropPollen } from "./loot.ts";
import { lootersLeft, openGrains } from "./pollen-budget.ts";
import { random } from "./random.ts";
import { moveCourtRoach } from "./roachking-court.ts";
import type { Cockroach, Enemy, GameState } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The cockroach ("Küchenschabe", chapter 5): short fast runs in the dark, a rush at Seven, panic in the light, and a body
// that runs on without its head. See `COCKROACH` in `content/crawlers.ts`.

const { dash: DASH, lurk: LURK, light: LIGHT, attack: ATTACK, headless: HEADLESS } = COCKROACH;
const TOP = FIELD.height / 2;
const SIDE = FIELD.width / 2;
/** One out of the field waits this far behind its edge. */
const OUTSIDE = 50;
/** It stops and turns this far from an edge. */
const MARGIN = 55;
/** The places that it looks at before a run. It takes the best one. */
const LOOKS = 12;
/** Just after its head popped off, nothing hurts the body: the two stones of one shot do not end it at once. */
const SAFE_TICKS = ticksOf(0.28);

const isFromSide = (entry: CockroachEntry, index: number): boolean =>
  entry === "sides" || (entry === "mixed" && index % 2 === 1);

/** Adds the cockroaches of a wave to the list. They wait under the floor or behind the sides. */
export function addCockroaches(group: CockroachGroup, enemies: Enemy[]): void {
  for (let index = 0; index < group.count; index++) {
    const side = index % 4 < 2 ? -1 : 1;
    const x = side * (SIDE + OUTSIDE);
    // The places at the sides are in an order that looks like chance.
    const y = 40 + ((index * 137) % 320);
    enemies.push({
      kind: "cockroach",
      id: enemies.length + 1,
      ...{ x, y, prevX: x, prevY: y },
      hitPoints: COCKROACH.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(0.2 + index * COCKROACH.entryGapSeconds),
      gasTicks: 0,
      ...{ goalX: 0, goalY: 0, lastTicks: 0, duty: null },
      fromSide: isFromSide(group.entry ?? "mixed", index),
      phase: (index * 0.618) % 1,
      ...{ aimX: -side, aimY: 0 },
    });
  }
}

const isAlive = ({ state }: Cockroach): boolean => state !== "headless";

/** True if the body runs on without its head: this enemy is beaten. */
export function isHeadless(enemy: Enemy): boolean {
  return enemy.kind === "cockroach" && enemy.state === "headless";
}

/** How bad a place is to lurk at: bright, too near to Seven or too far from him, or next to another cockroach. */
function badness(state: GameState, roach: Cockroach, place: Point): number {
  const { player } = state;
  const far = Math.hypot(place.x - player.x, place.y - player.y);
  let bad = lampLightAt(state, place) * 900 + Math.abs(far - LURK.far) * 0.8;
  if (place.y < player.y + LURK.above) bad += 600;
  if (distanceToLine({ from: roach, to: place }, player) < LURK.keep) bad += 2000;
  for (const other of state.enemies) {
    if (other.kind !== "cockroach" || other.id === roach.id || other.state === "waiting") continue;
    if (Math.hypot(other.x - place.x, other.y - place.y) < 80) bad += 220;
  }
  return bad;
}

const clampToField = ({ x, y }: Point): Point => ({
  x: clamp(x, -SIDE + MARGIN, SIDE - MARGIN),
  y: clamp(y, -TOP + MARGIN, TOP - MARGIN),
});

function runTo(roach: Cockroach, goal: Point, to: Cockroach["state"]): void {
  roach.goalX = goal.x;
  roach.goalY = goal.y;
  setState(roach, to);
}

/** When it is out of the field, it waits, and then it comes in again through a joint. */
function leaveField(roach: Cockroach): void {
  if (Math.abs(roach.x) <= SIDE + OUTSIDE && Math.abs(roach.y) <= TOP + OUTSIDE) return;
  setState(roach, "waiting");
  roach.fromSide = false;
  roach.delayTicks = ticksOf(ATTACK.backSeconds);
}

/**
 * The next short run: to the best one of some places around it. Behind Seven, no stone reaches it: from there, it runs out
 * of the field and comes in again over him.
 */
function dashOn(state: GameState, roach: Cockroach): void {
  if (roach.y < state.player.y) {
    runTo(roach, { x: roach.x, y: -TOP - 2 * OUTSIDE }, "dashing");
    return;
  }
  let best: Point = roach;
  let least = Infinity;
  for (let look = 0; look < LOOKS; look++) {
    const angle = random(state) * 2 * Math.PI;
    const far = DASH.shortest + random(state) * (DASH.longest - DASH.shortest);
    const place = clampToField({
      x: roach.x + Math.cos(angle) * far,
      y: roach.y + Math.sin(angle) * far,
    });
    const bad = badness(state, roach, place) + random(state) * 140;
    if (bad >= least) continue;
    least = bad;
    best = place;
  }
  runTo(roach, best, "dashing");
}

/** The nearest dark place, not through Seven. */
function darkPlace(state: GameState, roach: Cockroach): Point {
  let best: Point = roach;
  let least = Infinity;
  for (let far = 70; far <= 560; far += 70) {
    for (let turn = 0; turn < 16; turn++) {
      const angle = ((turn + roach.phase) / 16) * 2 * Math.PI;
      const place = clampToField({
        x: roach.x + Math.cos(angle) * far,
        y: roach.y + Math.sin(angle) * far,
      });
      const light = lampLightAt(state, place);
      const near = distanceToLine({ from: roach, to: place }, state.player) < LURK.keep ? 500 : 0;
      const bad = far + near + (light > LIGHT.to ? 700 * light : 0);
      if (bad >= least) continue;
      least = bad;
      best = place;
    }
    // Each farther place is worse than this one.
    if (least <= far) break;
  }
  return best;
}

/** It runs to its goal: it turns fast, and then it is fast at once. Returns true when it is there. */
function run(roach: Cockroach, speed: number): boolean {
  const dx = roach.goalX - roach.x;
  const dy = roach.goalY - roach.y;
  const far = Math.hypot(dx, dy);
  const step = speed * TICK_SECONDS;
  if (far <= step + 2) return true;
  const gap = turnTo(roach, Math.atan2(dy, dx));
  // While it still looks the other way, it only turns on the spot.
  if (Math.abs(gap) > 0.5) return false;
  roach.x += (dx / far) * step;
  roach.y += (dy / far) * step;
  return false;
}

/** Turns it to an angle, as far as it can in one tick. Returns the angle that was missing. */
function turnTo(roach: Cockroach, wanted: number): number {
  const now = Math.atan2(roach.aimY, roach.aimX);
  const gap = Math.atan2(Math.sin(wanted - now), Math.cos(wanted - now));
  const most = COCKROACH.turn * TICK_SECONDS;
  const next = now + clamp(gap, -most, most);
  roach.aimX = Math.cos(next);
  roach.aimY = Math.sin(next);
  return gap;
}

function stop(state: GameState, roach: Cockroach): void {
  setState(roach, "stopping");
  const [least, most] = DASH.stop;
  roach.lastTicks = ticksOf((least ?? 0) + random(state) * ((most ?? 0) - (least ?? 0)));
}

/** It comes in: it runs out of a side, or squeezes out of a joint of the floor at a dark place. */
function comeIn(state: GameState, roach: Cockroach, events: SimEvent[]): void {
  if (roach.fromSide) {
    runTo(
      roach,
      { x: Math.sign(roach.x) * (SIDE - 90 - 260 * roach.phase), y: roach.y },
      "dashing",
    );
    return;
  }
  let best: Point = { x: 0, y: 200 };
  let least = Infinity;
  for (let look = 0; look < LOOKS; look++) {
    const place = { x: (random(state) - 0.5) * 2 * (SIDE - 110), y: 20 + random(state) * 360 };
    const bad = badness(state, { ...roach, ...place }, place) + random(state) * 400;
    if (bad >= least) continue;
    least = bad;
    best = place;
  }
  roach.x = best.x;
  roach.y = best.y;
  roach.prevX = best.x;
  roach.prevY = best.y;
  aimAt(roach, aimPointOf(state, roach));
  setState(roach, "squeezing");
  events.push({ type: "cockroach-squeeze", x: roach.x, y: roach.y });
}

/** It is in the light: it drops everything and runs out of it the shortest way. */
function panics(state: GameState, roach: Cockroach, events: SimEvent[]): boolean {
  if (lampLightAt(state, roach) <= LIGHT.from) return false;
  runTo(roach, darkPlace(state, roach), "panicking");
  events.push({ type: "cockroach-panic", x: roach.x, y: roach.y });
  return true;
}

/** Moves one cockroach for one tick. */
export function moveCockroach(
  state: GameState,
  roach: Cockroach,
  _group: CockroachGroup,
  events: SimEvent[],
): void {
  // The court of the Cockroach King goes its own ways, until its head is off.
  if (isOnDuty(roach)) {
    moveCourtRoach(state, roach, events);
    return;
  }
  switch (roach.state) {
    case "waiting":
      if (roach.stateTicks >= roach.delayTicks) comeIn(state, roach, events);
      return;
    case "squeezing":
      if (roach.stateTicks >= ticksOf(COCKROACH.squeezeSeconds)) stop(state, roach);
      return;
    case "stopping":
      if (panics(state, roach, events)) return;
      if (roach.stateTicks >= roach.lastTicks) dashOn(state, roach);
      return;
    case "dashing":
      if (panics(state, roach, events)) return;
      if (run(roach, DASH.speed)) stop(state, roach);
      // It comes in from a side: only the way out of the bottom counts.
      else if (roach.y < -TOP) leaveField(roach);
      return;
    case "panicking":
      if (!run(roach, LIGHT.speed)) return;
      // The light came after it: it runs on at once.
      if (lampLightAt(state, roach) > LIGHT.from)
        runTo(roach, darkPlace(state, roach), "panicking");
      else stop(state, roach);
      return;
    case "shivering":
      if (panics(state, roach, events)) return;
      if (roach.stateTicks < roach.lastTicks - ticksOf(ATTACK.lockSeconds))
        aimAt(roach, aimPointOf(state, roach));
      if (roach.stateTicks < roach.lastTicks) return;
      setState(roach, "rushing");
      events.push({ type: "cockroach-rush", x: roach.x, y: roach.y });
      return;
    case "rushing":
      if (panics(state, roach, events)) return;
      roach.x += roach.aimX * ATTACK.speed * TICK_SECONDS;
      roach.y += roach.aimY * ATTACK.speed * TICK_SECONDS;
      leaveField(roach);
      return;
    case "headless":
      runWild(state, roach, events);
      return;
    // Only the court has these states.
    case "peeking":
    case "marching":
    case "fetching":
    case "pulling":
    case "leaving":
      return;
  }
}

/** The body without a head runs in wild curves. It bumps off the edges and off the others. */
function runWild(state: GameState, roach: Cockroach, events: SimEvent[]): void {
  const time = roach.stateTicks * TICK_SECONDS;
  const wave = Math.sin(time * 7 + roach.phase * 20) + 0.7 * Math.sin(time * 3.1 + roach.phase * 9);
  const angle = Math.atan2(roach.aimY, roach.aimX) + wave * HEADLESS.turn * TICK_SECONDS;
  roach.aimX = Math.cos(angle);
  roach.aimY = Math.sin(angle);
  // At the end it gets slower, and then it falls over.
  const left = 1 - roach.stateTicks / roach.lastTicks;
  const speed = HEADLESS.speed * Math.min(1, 0.25 + left * 2.5);
  roach.x += roach.aimX * speed * TICK_SECONDS;
  roach.y += roach.aimY * speed * TICK_SECONDS;
  const inside = clampToField(roach);
  // It does not stay beside Seven at the bottom, where no stone can reach it.
  const low = roach.y < state.player.y + 60 && roach.aimY < 0;
  if (
    (inside.x !== roach.x && roach.aimX * roach.x > 0) ||
    (inside.y !== roach.y && roach.aimY * roach.y > 0)
  ) {
    if (inside.x !== roach.x) roach.aimX *= -1;
    if (inside.y !== roach.y) roach.aimY *= -1;
    events.push({ type: "cockroach-bump", x: roach.x, y: roach.y });
  } else if (low) {
    turnTo(roach, Math.PI / 2);
  }
  if (Math.abs(roach.x) < SIDE) roach.x = inside.x;
  if (Math.abs(roach.y) < TOP) roach.y = inside.y;
  for (const other of state.enemies) {
    if (other.id === roach.id || other.kind !== "cockroach" || other.state === "waiting") continue;
    const dx = roach.x - other.x;
    const dy = roach.y - other.y;
    const far = Math.hypot(dx, dy);
    if (far >= 2 * COCKROACH.radius - 6 || far < 1 || roach.aimX * dx + roach.aimY * dy >= 0)
      continue;
    roach.aimX = dx / far;
    roach.aimY = dy / far;
    events.push({ type: "cockroach-bump", x: (roach.x + other.x) / 2, y: (roach.y + other.y) / 2 });
  }
}

/** True when the body without a head falls over. */
export function isRunOver(roach: Cockroach): boolean {
  return roach.state === "headless" && roach.stateTicks >= roach.lastTicks;
}

/**
 * A hit that would kill it: its head pops off, and its body runs on. It drops its loot now. Returns true if the hit does
 * nothing more.
 */
export function popHead(
  state: GameState,
  roach: Cockroach,
  damage: number,
  events: SimEvent[],
): boolean {
  if (roach.state === "headless") return roach.stateTicks < SAFE_TICKS;
  if (damage < roach.hitPoints) return false;
  events.push({
    type: "cockroach-headless",
    ...{ id: roach.id, x: roach.x, y: roach.y, aimX: roach.aimX, aimY: roach.aimY },
  });
  // Without its head, it does not count any more for the rest of the pollen of the wave.
  setState(roach, "headless");
  if (roach.duty === null) dropLoot(state, roach.x, roach.y, events);
  const [least, most] = HEADLESS.seconds;
  roach.lastTicks = ticksOf((least ?? 0) + random(state) * ((most ?? 0) - (least ?? 0)));
  roach.hitPoints = HEADLESS.hitPoints;
  // The fire goes out: it killed the head already.
  for (const burn of state.burns) {
    if (burn.id !== roach.id) continue;
    burn.damage = 0;
    burn.ticks = 0;
  }
  return true;
}

/** A hit on the body that still runs: a little more pollen, if the level has some left. */
export function endRun(state: GameState, roach: Cockroach): void {
  // It fell over by itself.
  if (isRunOver(roach) || roach.duty !== null) return;
  const spare = openGrains(state) - lootersLeft(state);
  if (spare > 0) dropPollen(state, roach.x, roach.y, Math.min(HEADLESS.pollen, spare));
}

/** In its panic, it shows its soft back: a hit does more. */
export function roachDamage(roach: Cockroach, damage: number): number {
  return roach.state === "panicking" ? damage * LIGHT.damage : damage;
}

/** True for one of the court of the Cockroach King that still has its head. */
const isOnDuty = (roach: Cockroach): boolean => roach.duty !== null && roach.state !== "headless";

/** The line of its rush, in the warning and while it runs. */
export function roachLine(roach: Cockroach): Heading | null {
  return roach.state === "shivering" || roach.state === "rushing" || isOnDuty(roach) ? roach : null;
}

export function firstCockroachAttack(): Countdown {
  return { ticks: ticksOf(ATTACK.firstSeconds) };
}

/** Some of the cockroaches that lurk in the dark near Seven rush at him at the same time. */
export function startCockroachAttacks(state: GameState, free: Cockroach[]): void {
  if (state.over !== null) return;
  const attack = state.attacks.cockroach;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const { player } = state;
  const farOf = ({ x, y }: Point) => Math.hypot(x - player.x, y - player.y);
  const ready = free
    .filter(
      (roach) =>
        (roach.state === "stopping" || roach.state === "dashing") &&
        Math.abs(roach.x) < SIDE - 20 &&
        roach.y > player.y + LURK.above * 0.6 &&
        farOf(roach) < ATTACK.reach &&
        farOf(roach) > LURK.keep,
    )
    .sort((one, other) => farOf(one) - farOf(other));
  if (ready.length === 0) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  const living = free.filter(isAlive).length;
  attack.ticks = ticksOf(
    state.enemies.length <= ATTACK.few ? ATTACK.fewSeconds : ATTACK.everySeconds,
  );
  ready.slice(0, Math.min(1 + Math.floor(living / 3), ATTACK.together)).forEach((roach, index) => {
    setState(roach, "shivering");
    roach.lastTicks = ticksOf(ATTACK.warnSeconds + index * ATTACK.staggerSeconds);
    aimAt(roach, player);
  });
}
