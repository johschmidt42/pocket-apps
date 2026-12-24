import { SPRINGTAIL, type SpringtailGroup } from "../content/cave-jumpers.ts";
import { clamp } from "./curves.ts";
import {
  aimAt,
  OUT_OF_FIELD,
  RETRY_SECONDS,
  setState,
  ticksOf,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, Springtail } from "./state.ts";
import type { SpringtailAttack, SpringtailCrowd } from "./state-cave-jumpers.ts";
import { aimPointOf } from "./target.ts";

// The springtail ("Springschwanz", chapter 8): a crowd that is a bowl of popcorn. One flip scares the next ones. A flip
// bounces off the edges and off other springtails, and each landing scatters pink drops. A hit starts a wild chain: then
// their bumps hurt (`springtail-bumps.ts`). See `SPRINGTAIL` in `content/cave-jumpers.ts`.

const { crowd: CROWD, walk, flip, chain, scatter, attack: ATTACK } = SPRINGTAIL;
/** The angle between two places of a crowd: the places are even, but they make no pattern that the eye sees. */
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
/** In the air, they bounce off these edges. */
const EDGE = { x: FIELD.width / 2 - 22, y: FIELD.height / 2 - 22 };
const TINTS = [0, 1, 2, 3] as const;

export const isSpringtail = (enemy: Enemy): enemy is Springtail => enemy.kind === "springtail";

const between = ([from = 0, to = 0]: readonly number[], part: number) => from + (to - from) * part;

/** The number of crowds of a wave. */
const crowdsOf = (count: number) => Math.max(Math.ceil(count / CROWD.most), 1);

/** The start of a crowd: over the top edge, each crowd at another side. */
const startOf = (crowd: number, crowds: number): Point => ({
  x: crowds === 1 ? 0 : ((crowd + 0.5) / crowds - 0.5) * 2 * CROWD.area.x * 0.8,
  y: FIELD.height / 2 + CROWD.spread + OUT_OF_FIELD,
});

/** Adds the springtails of a wave to the list. They wait over the top edge, each one at its place in its crowd. */
export function addSpringtails(group: SpringtailGroup, enemies: Enemy[]): void {
  const crowds = crowdsOf(group.count);
  for (let index = 0; index < group.count; index++) {
    const crowd = index % crowds;
    const slot = Math.floor(index / crowds);
    const size = Math.ceil(group.count / crowds);
    const far = CROWD.spread * Math.sqrt((slot + 0.5) / size);
    const angle = slot * GOLDEN + crowd;
    const start = startOf(crowd, crowds);
    const placeX = Math.cos(angle) * far * 1.25;
    const placeY = Math.sin(angle) * far * 0.8;
    const x = start.x + placeX;
    const y = start.y + placeY;
    enemies.push({
      kind: "springtail",
      id: enemies.length + 1,
      x,
      y,
      prevX: x,
      prevY: y,
      hitPoints: SPRINGTAIL.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(0.2 + slot * SPRINGTAIL.entryGapSeconds),
      gasTicks: 0,
      crowd,
      placeX,
      placeY,
      phase: (index * 0.618) % 1,
      tint: TINTS[(slot * 5 + (slot >> 2) + crowd) % TINTS.length] ?? 0,
      fuseTicks: 0,
      restTicks: 0,
      speedX: 0,
      speedY: 0,
      hopTicks: 1,
      hops: 0,
      wild: false,
      link: 0,
      bumped: null,
      scareX: 0,
      scareY: 0,
      at: false,
      aimX: 0,
      aimY: -1,
    });
  }
}

/** The start of the attacks of the springtails: no crowd yet. */
export function firstSpringtailAttack(): SpringtailAttack {
  return { crowds: [], ticks: ticksOf(ATTACK.firstSeconds) };
}

/** How high it is over the floor, from 0 to 1. `ticks` can be a part of a tick. */
export function heightOfSpringtail(tail: Springtail, ticks = tail.stateTicks): number {
  if (tail.state !== "flying") return 0;
  return Math.sin(clamp(ticks / tail.hopTicks, 0, 1) * Math.PI);
}

/** True high in a hop: it is over Seven, and its body does not hurt. */
export function isSpringtailHigh(tail: Springtail): boolean {
  return heightOfSpringtail(tail) > flip.over;
}

/** True if a flip next to it can scare it now. */
const isCalm = (tail: Springtail) => tail.state === "walking" && tail.restTicks <= 0;

/** It puts its fork under tension: after `seconds`, it flips away from `from`, or at it (`at`). */
function crouch(
  tail: Springtail,
  from: Point,
  seconds: number,
  how: Pick<Springtail, "wild" | "link" | "at">,
): void {
  Object.assign(tail, how);
  tail.scareX = from.x;
  tail.scareY = from.y;
  tail.fuseTicks = ticksOf(seconds);
  aimAt(tail, how.at ? from : { x: 2 * tail.x - from.x, y: 2 * tail.y - from.y });
  setState(tail, "crouching");
}

/** Something at `from` scares the calm springtails around it: a hit (`wild`), or a flip of the chain. */
export function scareSpringtails(state: GameState, from: Point, wild: boolean, link: number): void {
  if (link > (wild ? chain.wild : chain.own)) return;
  for (const tail of state.enemies) {
    if (!isSpringtail(tail) || !isCalm(tail)) continue;
    if (Math.hypot(tail.x - from.x, tail.y - from.y) > chain.radius) continue;
    crouch(tail, from, between(chain.fuse, random(state)), { wild, link, at: false });
  }
}

/** The fork snaps: it flies off. */
function takeOff(state: GameState, tail: Springtail, events: SimEvent[]): void {
  let angle: number;
  let speed: number;
  if (tail.at) {
    // At Seven: its first landing is at his place.
    const seven = aimPointOf(state, tail);
    angle = Math.atan2(seven.y - tail.y, seven.x - tail.x) + (random(state) - 0.5) * 0.2;
    const far = Math.hypot(seven.x - tail.x, seven.y - tail.y);
    speed = clamp(far / flip.hopSeconds, between(flip.speed, 0), ATTACK.fastest);
  } else {
    angle =
      Math.atan2(tail.y - tail.scareY, tail.x - tail.scareX) + (random(state) * 2 - 1) * flip.aside;
    speed = between(flip.speed, random(state));
  }
  tail.speedX = Math.cos(angle) * speed;
  tail.speedY = Math.sin(angle) * speed;
  tail.hops = flip.hops - 1;
  tail.hopTicks = ticksOf(flip.hopSeconds);
  tail.bumped = null;
  setState(tail, "flying");
  events.push({ type: "springtail-flip", x: tail.x, y: tail.y, wild: tail.wild });
  scareSpringtails(state, tail, tail.wild, tail.link + 1);
}

/** A few pink drops all around its landing. */
function scatterDrops(state: GameState, tail: Springtail): void {
  if (state.drops.length >= scatter.most) return;
  const count = tail.wild ? scatter.wildDrops : scatter.drops;
  const first = random(state) * 2 * Math.PI;
  for (let index = 0; index < count; index++) {
    const angle = first + (index / count) * 2 * Math.PI;
    const speed = between(scatter.speed, random(state));
    state.drops.push({
      x: tail.x,
      y: tail.y,
      prevX: tail.x,
      prevY: tail.y,
      speedX: Math.cos(angle) * speed,
      speedY: Math.sin(angle) * speed,
      radius: scatter.radius,
    });
  }
}

/** The end of a hop: drops, and the next hop or the rest on its back. */
function land(state: GameState, tail: Springtail, events: SimEvent[]): void {
  scatterDrops(state, tail);
  events.push({ type: "springtail-land", x: tail.x, y: tail.y });
  tail.bumped = null;
  if (tail.hops <= 0) {
    setState(tail, "dizzy");
    return;
  }
  tail.hops -= 1;
  tail.hopTicks = Math.round(tail.hopTicks * flip.shorter);
  tail.speedX *= flip.shorter;
  tail.speedY *= flip.shorter;
  tail.stateTicks = 0;
}

/** It flies on for one tick, and bounces off the edges of the field. */
function fly(tail: Springtail): void {
  tail.x += tail.speedX * TICK_SECONDS;
  tail.y += tail.speedY * TICK_SECONDS;
  if (Math.abs(tail.x) > EDGE.x && tail.speedX * tail.x > 0) tail.speedX *= -1;
  if (Math.abs(tail.y) > EDGE.y && tail.speedY * tail.y > 0) tail.speedY *= -1;
  aimAt(tail, { x: tail.x + tail.speedX, y: tail.y + tail.speedY });
}

/** It walks to its place in the crowd, with a small dance of its own. */
function stroll(state: GameState, tail: Springtail, crowd: SpringtailCrowd): void {
  const time = (state.tick * TICK_SECONDS * walk.perSecond + tail.phase) * 2 * Math.PI;
  const goal = {
    x: crowd.x + tail.placeX + Math.sin(time) * walk.dance,
    y: crowd.y + tail.placeY + Math.cos(time * 1.3) * walk.dance,
  };
  const dx = clamp(goal.x, -EDGE.x, EDGE.x) - tail.x;
  const dy = goal.y - tail.y;
  const far = Math.hypot(dx, dy);
  // In its first way down into the field, the crowd runs.
  const speed = tail.y > EDGE.y ? CROWD.enterSpeed * 1.3 : walk.speed;
  const step = Math.min(far * 4, speed) * TICK_SECONDS;
  if (far < 1) return;
  tail.x += (dx / far) * step;
  tail.y += (dy / far) * step;
  if (far > 5) aimAt(tail, { x: tail.x + dx, y: tail.y + dy });
}

/** Moves one springtail for one tick. */
export function moveSpringtail(
  state: GameState,
  tail: Springtail,
  _group: SpringtailGroup,
  events: SimEvent[],
): void {
  tail.restTicks = Math.max(tail.restTicks - 1, 0);
  const crowd = state.attacks.springtail.crowds[tail.crowd];
  switch (tail.state) {
    case "waiting":
      if (tail.stateTicks >= tail.delayTicks && crowd !== undefined) setState(tail, "walking");
      return;
    case "walking":
      if (crowd !== undefined) stroll(state, tail, crowd);
      return;
    case "crouching":
      if (tail.at) aimAt(tail, aimPointOf(state, tail));
      if (tail.stateTicks >= tail.fuseTicks) takeOff(state, tail, events);
      return;
    case "flying":
      fly(tail);
      if (tail.stateTicks >= tail.hopTicks) land(state, tail, events);
      return;
    case "dizzy":
      if (tail.stateTicks < ticksOf(SPRINGTAIL.dizzySeconds)) return;
      tail.restTicks = ticksOf(SPRINGTAIL.restSeconds);
      setState(tail, "walking");
      return;
  }
}

/** The crowds stroll on, each one from goal to goal. */
function moveCrowds(state: GameState, crowds: SpringtailCrowd[]): void {
  const { area } = CROWD;
  for (const crowd of crowds) {
    crowd.ticks -= 1;
    if (crowd.ticks <= 0) {
      crowd.ticks = ticksOf(CROWD.goalSeconds);
      crowd.goalX = (random(state) * 2 - 1) * area.x;
      crowd.goalY = area.bottom + random(state) * (area.top - area.bottom);
    }
    const dx = crowd.goalX - crowd.x;
    const dy = crowd.goalY - crowd.y;
    const far = Math.hypot(dx, dy);
    const speed = crowd.y > area.top + 30 ? CROWD.enterSpeed : CROWD.speed;
    const step = Math.min(speed * TICK_SECONDS, far);
    if (far < 1) continue;
    crowd.x += (dx / far) * step;
    crowd.y += (dy / far) * step;
  }
}

/** Moves the crowds. When it is time, the springtail nearest to Seven flips at him: the start of a chain. */
export function startSpringtailAttacks(
  state: GameState,
  free: Springtail[],
  group: SpringtailGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.springtail;
  if (attack.crowds.length === 0) {
    const count = crowdsOf(group.count);
    attack.crowds = Array.from({ length: count }, (_, index) => {
      const start = startOf(index, count);
      return {
        ...start,
        goalX: start.x,
        goalY: CROWD.area.top - 40,
        ticks: ticksOf(CROWD.goalSeconds),
      };
    });
  }
  moveCrowds(state, attack.crowds);
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const seven = aimPointOf(state, null);
  const farOf = (tail: Springtail) => Math.hypot(tail.x - seven.x, tail.y - seven.y);
  const next = free
    .filter((tail) => isCalm(tail) && tail.y < EDGE.y)
    .toSorted((one, other) => farOf(one) - farOf(other))[0];
  if (next === undefined) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  attack.ticks = ticksOf(free.length <= ATTACK.fewFrom ? ATTACK.fewSeconds : ATTACK.everySeconds);
  crouch(next, seven, flip.crouchSeconds, { wild: false, link: 0, at: true });
  events.push({ type: "springtail-crouch", x: next.x, y: next.y });
}

/** A hit on a springtail on the floor scares the ones next to it: the player starts a wild chain. */
export function hurtSpringtail(state: GameState, tail: Springtail): void {
  if (tail.state === "flying") return;
  scareSpringtails(state, tail, true, 0);
}
