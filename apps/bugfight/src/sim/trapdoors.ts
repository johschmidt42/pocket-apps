import { TRAPDOOR, type TrapdoorGroup } from "../content/cave-jumpers.ts";
import { farFromLine } from "./cavecrickets.ts";
import { clamp, smooth } from "./curves.ts";
import {
  aimAt,
  RETRY_SECONDS,
  setState,
  ticksOf,
  type Heading,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, TrapdoorSpider } from "./state.ts";
import type { Countdown } from "./enemy-helpers.ts";
import { aimPointOf } from "./target.ts";

// The trapdoor spider ("Falltürspinne", chapter 8). Its lid lies on the floor and goes with it. Closed, nothing reaches it. A
// touch of its trip threads lures it out: it leaps at Seven and is weak in the open. By its own time, it comes out a little
// and shoots a burst. A burrow that is too low sinks, and the spider digs a new one: no wave stays open. See `TRAPDOOR` in
// `content/cave-jumpers.ts`.

const { burrow, threads, tremble, own, burst, lure, weak } = TRAPDOOR;
/** A new burrow tries this many places, and takes the one with the most room. */
const TRIES = 9;
/** A lunge stays this far inside the field. */
const EDGE = { x: FIELD.width / 2 - 40, y: FIELD.height / 2 - 40 };

const isTrapdoor = (enemy: Enemy): enemy is TrapdoorSpider => enemy.kind === "trapdoor";

/** Adds the trapdoor spiders of a wave to the list. They have no burrow yet: each one digs it in the field. */
export function addTrapdoors(group: TrapdoorGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const y = FIELD.height / 2 + 80;
    enemies.push({
      kind: "trapdoor",
      id: enemies.length + 1,
      x: 0,
      y,
      prevX: 0,
      prevY: y,
      hitPoints: TRAPDOOR.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(0.15 + slot * TRAPDOOR.entryGapSeconds),
      gasTicks: 0,
      burrowX: 0,
      burrowY: y,
      turn: slot * 2.1,
      restTicks: 0,
      lured: false,
      goalX: 0,
      goalY: 0,
      volleys: 0,
      aimX: 0,
      aimY: -1,
    });
  }
}

/** The start of the attacks of the trapdoor spiders. */
export function firstTrapdoorAttack(): Countdown {
  return { ticks: ticksOf(own.firstSeconds) };
}

/** How far its lid is open, from 0 (closed) to 1. `ticks` can be a part of a tick. */
export function lidOpen(spider: TrapdoorSpider, ticks = spider.stateTicks): number {
  switch (spider.state) {
    case "lunging":
      return smooth(ticks / ticksOf(0.09));
    case "shooting":
    case "dazed":
    case "retreating":
      return 1;
    case "closing":
      return 1 - smooth(ticks / ticksOf(TRAPDOOR.closeSeconds));
    case "waiting":
    case "digging":
    case "lurking":
    case "trembling":
    case "sinking":
      return 0;
  }
}

/** How much of its burrow is there, from 0 to 1: it comes out of the ground, and sinks again. */
export function burrowShown(spider: TrapdoorSpider, ticks = spider.stateTicks): number {
  switch (spider.state) {
    case "waiting":
      return 0;
    case "digging":
      return smooth(ticks / ticksOf(burrow.digSeconds));
    case "sinking":
      return 1 - smooth(ticks / ticksOf(burrow.sinkSeconds));
    case "lurking":
    case "trembling":
    case "lunging":
    case "shooting":
    case "dazed":
    case "retreating":
    case "closing":
      return 1;
  }
}

/** True while it is in its burrow: nothing reaches it, and it does not hurt. */
export function isInBurrow(spider: TrapdoorSpider): boolean {
  switch (spider.state) {
    case "waiting":
    case "digging":
    case "lurking":
    case "trembling":
    case "closing":
    case "sinking":
      return true;
    case "lunging":
    case "shooting":
    case "dazed":
    case "retreating":
      return false;
  }
}

/** The end of a trip thread, from the middle of the lid: each one has another length. */
export function threadEnd(spider: Pick<TrapdoorSpider, "turn">, index: number): Point {
  const angle =
    spider.turn +
    (index / threads.count) * 2 * Math.PI +
    Math.sin(index * 2.7 + spider.turn) * 0.22;
  const part = 0.5 + 0.5 * Math.sin(index * 4.1 + spider.turn * 3);
  const long = threads.shortest + (threads.longest - threads.shortest) * part;
  return { x: Math.cos(angle) * long, y: Math.sin(angle) * long };
}

/** True if the point touches a trip thread or the lid. */
export function touchesThread(spider: TrapdoorSpider, point: Point): boolean {
  const at = { x: point.x - spider.burrowX, y: point.y - spider.burrowY };
  const far = Math.hypot(at.x, at.y);
  if (far > threads.longest + threads.reach) return false;
  if (far < burrow.lid) return true;
  return Array.from({ length: threads.count }, (_, index) => threadEnd(spider, index)).some(
    (end) => farFromLine(at, { x: 0, y: 0 }, end) < threads.reach,
  );
}

/** A place for a new burrow: as far as possible from the other ones. */
function dig(state: GameState, spider: TrapdoorSpider, group: TrapdoorGroup, events: SimEvent[]) {
  const others = state.enemies
    .filter(isTrapdoor)
    .filter(({ id, state: now }) => id !== spider.id && now !== "waiting");
  let most = -1;
  for (let tried = 0; tried < TRIES; tried++) {
    const x = (random(state) * 2 - 1) * burrow.x;
    const y = burrow.bottom + random(state) * (group.top - burrow.bottom);
    const room = Math.min(
      burrow.apart,
      ...others.map(({ burrowX, burrowY }) => Math.hypot(burrowX - x, burrowY - y)),
    );
    if (room <= most) continue;
    most = room;
    spider.burrowX = x;
    spider.burrowY = y;
  }
  spider.turn = random(state) * 2 * Math.PI;
  sitInBurrow(spider);
  spider.prevX = spider.x;
  spider.prevY = spider.y;
  setState(spider, "digging");
  events.push({ type: "trapdoor-dig", x: spider.x, y: spider.y });
}

function sitInBurrow(spider: TrapdoorSpider): void {
  spider.x = spider.burrowX;
  spider.y = spider.burrowY;
}

/** The place to which it lunges now: far at Seven when he lured it, else only out of its lid. */
function setGoal(spider: TrapdoorSpider, target: Point): void {
  aimAt(spider, target);
  const way = Math.hypot(target.x - spider.x, target.y - spider.y) + lure.past;
  const far = spider.lured ? clamp(way, burst.reach, lure.reach) : burst.reach;
  spider.goalX = clamp(spider.x + spider.aimX * far, -EDGE.x, EDGE.x);
  spider.goalY = clamp(spider.y + spider.aimY * far, -EDGE.y, EDGE.y);
}

/** Its lid trembles: the warning. */
function trembleNow(
  state: GameState,
  spider: TrapdoorSpider,
  lured: boolean,
  events: SimEvent[],
): void {
  spider.lured = lured;
  spider.volleys = 0;
  setGoal(spider, aimPointOf(state, spider));
  setState(spider, "trembling");
  events.push({
    type: lured ? "trapdoor-trip" : "trapdoor-tremble",
    x: spider.burrowX,
    y: spider.burrowY,
  });
}

/** Moves it to a place with this speed. Returns true when it is there. */
function goTo(spider: TrapdoorSpider, goal: Point, speed: number): boolean {
  const dx = goal.x - spider.x;
  const dy = goal.y - spider.y;
  const far = Math.hypot(dx, dy);
  const most = speed * TICK_SECONDS;
  const part = far <= most ? 1 : most / far;
  spider.x += dx * part;
  spider.y += dy * part;
  return part >= 1;
}

/** One fan of its burst, at the place where Seven is now. */
function shoot(state: GameState, spider: TrapdoorSpider, events: SimEvent[]): void {
  aimAt(spider, aimPointOf(state, spider));
  const middle = Math.atan2(spider.aimY, spider.aimX);
  // Each second fan goes between the shots of the one before it.
  const shots = spider.volleys % 2 === 0 ? burst.shots : burst.shots - 1;
  for (let index = 0; index < shots; index++) {
    const angle = middle + (index - (shots - 1) / 2) * burst.spread;
    state.drops.push({
      x: spider.x + Math.cos(angle) * 26,
      y: spider.y + Math.sin(angle) * 26,
      prevX: spider.x,
      prevY: spider.y,
      speedX: Math.cos(angle) * burst.shotSpeed,
      speedY: Math.sin(angle) * burst.shotSpeed,
      radius: burst.radius,
    });
  }
  spider.volleys += 1;
  events.push({ type: "trapdoor-shoot", x: spider.x, y: spider.y });
}

/** Moves one trapdoor spider for one tick. Its burrow moves in `startTrapdoorAttacks()`. */
export function moveTrapdoor(
  state: GameState,
  spider: TrapdoorSpider,
  group: TrapdoorGroup,
  events: SimEvent[],
): void {
  spider.restTicks = Math.max(spider.restTicks - 1, 0);
  switch (spider.state) {
    case "waiting":
      if (spider.stateTicks >= spider.delayTicks) dig(state, spider, group, events);
      return;
    case "digging":
      sitInBurrow(spider);
      if (spider.stateTicks >= ticksOf(burrow.digSeconds)) setState(spider, "lurking");
      return;
    case "lurking":
      sitInBurrow(spider);
      if (spider.burrowY < burrow.lowest) {
        setState(spider, "sinking");
        return;
      }
      if (spider.restTicks <= 0 && touchesThread(spider, state.player))
        trembleNow(state, spider, true, events);
      return;
    case "trembling":
      sitInBurrow(spider);
      if (spider.stateTicks < ticksOf(tremble.seconds * tremble.aimPart))
        setGoal(spider, aimPointOf(state, spider));
      if (spider.stateTicks < ticksOf(tremble.seconds)) return;
      setState(spider, "lunging");
      events.push({ type: "trapdoor-open", x: spider.burrowX, y: spider.burrowY });
      return;
    case "lunging":
      if (
        !goTo(spider, { x: spider.goalX, y: spider.goalY }, spider.lured ? lure.speed : burst.speed)
      )
        return;
      if (!spider.lured) {
        setState(spider, "shooting");
        return;
      }
      setState(spider, "dazed");
      events.push({ type: "trapdoor-snap", x: spider.x, y: spider.y });
      return;
    case "shooting": {
      const next = spider.volleys * ticksOf(burst.gapSeconds);
      if (spider.volleys < burst.volleys) {
        if (spider.stateTicks > next) shoot(state, spider, events);
        return;
      }
      if (spider.stateTicks >= next + ticksOf(burst.staySeconds)) setState(spider, "retreating");
      return;
    }
    case "dazed":
      if (spider.stateTicks >= ticksOf(lure.dazedSeconds)) setState(spider, "retreating");
      return;
    case "retreating":
      if (!goTo(spider, { x: spider.burrowX, y: spider.burrowY }, TRAPDOOR.backSpeed)) return;
      setState(spider, "closing");
      events.push({ type: "trapdoor-close", x: spider.x, y: spider.y });
      return;
    case "closing":
      sitInBurrow(spider);
      if (spider.stateTicks < ticksOf(TRAPDOOR.closeSeconds)) return;
      spider.restTicks = ticksOf(TRAPDOOR.restSeconds);
      setState(spider, "lurking");
      return;
    case "sinking":
      sitInBurrow(spider);
      if (spider.stateTicks >= ticksOf(burrow.sinkSeconds)) dig(state, spider, group, events);
      return;
  }
}

/** The burrows go with the ground, also the one of a wrapped spider. Then the next spider comes out by its own time. */
export function startTrapdoorAttacks(
  state: GameState,
  free: TrapdoorSpider[],
  _group: TrapdoorGroup,
  events: SimEvent[],
): void {
  for (const enemy of state.enemies)
    if (isTrapdoor(enemy) && enemy.state !== "waiting")
      enemy.burrowY -= TRAPDOOR.groundSpeed * TICK_SECONDS;
  const attack = state.attacks.trapdoor;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const few = free.length <= own.fewFrom;
  const busy = free.filter((spider) => spider.state === "trembling" || !isInBurrow(spider));
  const next = free
    .filter(({ state: now, restTicks }) => now === "lurking" && restTicks <= 0)
    .toSorted((one, other) => other.stateTicks - one.stateTicks)[0];
  if (next === undefined || busy.length >= own.most) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  attack.ticks = ticksOf(few ? own.fewSeconds : own.everySeconds);
  trembleNow(state, next, false, events);
}

/** The damage of a hit: in the open, it is weak, and most of all when it is dazed. */
export function trapdoorDamage(spider: TrapdoorSpider, damage: number): number {
  return damage * (spider.state === "dazed" ? weak.dazed : weak.open);
}

/** The line of a leap at Seven, in its warning and in the air: the bot gets out of it. */
export function lineOfTrapdoor(spider: TrapdoorSpider): Heading | null {
  return spider.lured && (spider.state === "trembling" || spider.state === "lunging")
    ? spider
    : null;
}
