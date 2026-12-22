import { CELLAR_SPIDER, type CellarSpiderGroup } from "../content/longlegs.ts";
import { isWrapped } from "./cocoons.ts";
import { clamp, smooth } from "./curves.ts";
import { aimAt, RETRY_SECONDS, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { HitBy } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { lightAt } from "./lamps.ts";
import { random } from "./random.ts";
import { inField, LOOP_TICKS, moveLoops, moveRope } from "./silk-loops.ts";
import type { Attacks, CellarSpider, Enemy, GameState, Side } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The cellar spider ("Zitterspinne", chapter 5). It hangs in a loose web on eight very long legs. A stone makes it whirl: the
// next stones fly off to the sides. Then it is dizzy. It throws loops of silk from far, and two of them swing a thread as a
// skipping rope through the field (`silk-loops.ts`). See `CELLAR_SPIDER` in `content/longlegs.ts`.

const { whirl, lasso, rope: ROPE, area } = CELLAR_SPIDER;
/** It tries this many places for its next stride, and takes the best one. */
const TRIES = 8;
/** How much of its way Seven keeps in the next tick (a smooth mean of his speed). */
const PACE = 0.06;
/** With resin on it, its time in the whirl runs this much faster: it lasts only half as long (it moves in each second tick). */
const STICKY_WHIRL = 4;

/** True with resin on it: it moves only in each second tick. */
const isSticky = (state: GameState, { id }: CellarSpider) =>
  state.sticky.some((one) => one.id === id);

const between = ([from = 0, to = 0]: number[], part: number) => from + (to - from) * part;

const isSpider = (enemy: Enemy): enemy is CellarSpider => enemy.kind === "cellarspider";

/** The places at the start: a loose arc, the outer ones higher. */
function homeOf(group: CellarSpiderGroup, slot: number): Point {
  const part = group.count === 1 ? 0 : (slot / (group.count - 1)) * 2 - 1;
  return {
    x: part * area.x * 0.92,
    y: group.top - area.down * (slot % 2 === 0 ? 0.2 : 0.72),
  };
}

/** Adds the cellar spiders of a wave to the list. They wait over the vault. The ones in the middle come first. */
export function addCellarSpiders(group: CellarSpiderGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const { x, y } = homeOf(group, slot);
    const order = Math.abs(slot - (group.count - 1) / 2) * 2;
    enemies.push({
      kind: "cellarspider",
      id: enemies.length + 1,
      x,
      y,
      prevX: x,
      prevY: y,
      hitPoints: CELLAR_SPIDER.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(0.35 + order * CELLAR_SPIDER.entryGapSeconds),
      gasTicks: 0,
      fromX: x,
      fromY: y,
      goalX: x,
      goalY: y,
      webX: x,
      webY: y,
      lastTicks: 0,
      touched: false,
      spin: slot % 2 === 0 ? 1 : -1,
      aimX: 0,
      aimY: -1,
    });
  }
}

/** It hangs in its web at this place, and spins a new one if it is a new place. */
function hang(state: GameState, spider: CellarSpider): void {
  setState(spider, "hanging");
  spider.lastTicks = ticksOf(between(CELLAR_SPIDER.hangSeconds, random(state)));
  if (Math.hypot(spider.x - spider.webX, spider.y - spider.webY) < 30) return;
  spider.webX = spider.x;
  spider.webY = spider.y;
}

/** It walks to a place on its long legs. */
function stride(spider: CellarSpider, goal: Point): void {
  spider.fromX = spider.x;
  spider.fromY = spider.y;
  spider.goalX = goal.x;
  spider.goalY = goal.y;
  setState(spider, "striding");
}

/** A place inside the area of the cellar spiders. */
function inArea(group: CellarSpiderGroup, { x, y }: Point): Point {
  return { x: clamp(x, -area.x, area.x), y: clamp(y, group.top - area.down, group.top) };
}

/** Its next place: a random one, far from the other spiders, and better in the dark. */
function nextPlace(state: GameState, spider: CellarSpider, group: CellarSpiderGroup): Point {
  const { least, most } = CELLAR_SPIDER.stride;
  const others = state.enemies.filter(isSpider).filter(({ id }) => id !== spider.id);
  let best: Point = { x: spider.x, y: spider.y };
  let bestScore = -Infinity;
  for (let tried = 0; tried < TRIES; tried++) {
    const angle = random(state) * 2 * Math.PI;
    const far = least + (most - least) * random(state);
    const place = inArea(group, {
      x: spider.x + Math.cos(angle) * far,
      y: spider.y + Math.sin(angle) * far * 0.7,
    });
    const way = Math.hypot(place.x - spider.x, place.y - spider.y);
    const room = Math.min(
      area.apart,
      ...others.map((other) =>
        Math.min(
          Math.hypot(place.x - other.goalX, place.y - other.goalY),
          Math.hypot(place.x - other.x, place.y - other.y),
        ),
      ),
    );
    const light = lightAt(state, place.x, place.y) * CELLAR_SPIDER.shyOfLight;
    const score = room + Math.min(way, least) - light;
    if (score > bestScore) {
      best = place;
      bestScore = score;
    }
  }
  return best;
}

/** How high over the floor it is on its way down, from 1 to 0. `ticks` can be a part of a tick, for the picture. */
export function heightOfSpider(spider: CellarSpider, ticks = spider.stateTicks): number {
  if (spider.state !== "lowering") return 0;
  const part = clamp(ticks / ticksOf(CELLAR_SPIDER.lowerSeconds), 0, 1);
  return (1 - part) ** 1.7;
}

/** The end of the rope in its feet, or null: "left" is the end at the left side of the field. */
function endOf(state: GameState, spider: CellarSpider): Side | null {
  const { rope } = state.attacks.cellarspider;
  if (rope === null || rope.phase === "falling") return null;
  if (rope.left === spider.id) return -1;
  return rope.right === spider.id ? 1 : null;
}

/** Moves one cellar spider for one tick. */
export function moveCellarSpider(
  state: GameState,
  spider: CellarSpider,
  group: CellarSpiderGroup,
  events: SimEvent[],
): void {
  spider.touched = false;
  switch (spider.state) {
    case "waiting":
      if (spider.stateTicks >= spider.delayTicks) setState(spider, "lowering");
      return;
    case "lowering":
      aimAt(spider, aimPointOf(state, spider));
      if (spider.stateTicks >= ticksOf(CELLAR_SPIDER.lowerSeconds)) hang(state, spider);
      return;
    case "hanging":
      aimAt(spider, aimPointOf(state, spider));
      if (spider.stateTicks >= spider.lastTicks) stride(spider, nextPlace(state, spider, group));
      return;
    case "striding": {
      const part = smooth(spider.stateTicks / ticksOf(CELLAR_SPIDER.stride.seconds));
      spider.x = spider.fromX + (spider.goalX - spider.fromX) * part;
      spider.y = spider.fromY + (spider.goalY - spider.fromY) * part;
      aimAt(spider, { x: spider.goalX, y: spider.goalY });
      if (part < 1) return;
      if (endOf(state, spider) === null) hang(state, spider);
      else setState(spider, "roping");
      return;
    }
    case "roping": {
      const { rope } = state.attacks.cellarspider;
      if (rope === null || endOf(state, spider) === null) {
        stride(spider, nextPlace(state, spider, group));
        return;
      }
      aimAt(spider, { x: 0, y: spider.y });
      spider.y = rope.y;
      return;
    }
    case "winding":
      aimAt(spider, aimPointOf(state, spider));
      if (spider.stateTicks === ticksOf(lasso.windSeconds)) throwLoop(state, spider, events);
      // Then it holds the thread until the loop is back.
      if (spider.stateTicks < ticksOf(lasso.windSeconds) + LOOP_TICKS) return;
      hang(state, spider);
      return;
    case "whirling":
      if (isSticky(state, spider)) spider.stateTicks += STICKY_WHIRL - 1;
      if (spider.stateTicks >= ticksOf(whirl.seconds)) setState(spider, "dizzy");
      return;
    case "dizzy":
      // The resin does not make it dizzy for longer.
      if (isSticky(state, spider)) spider.stateTicks += 1;
      if (spider.stateTicks < ticksOf(whirl.dizzySeconds)) return;
      // From the side of the field, where it held the rope, it goes back to the others.
      if (Math.abs(spider.x) > area.x + 10 || spider.y < group.top - area.down - 10)
        stride(spider, nextPlace(state, spider, group));
      else hang(state, spider);
      return;
  }
}

/** The state of the attack of the cellar spiders at the start of a wave. */
export function firstSilk(): Attacks["cellarspider"] {
  return {
    ticks: ticksOf(lasso.firstSeconds),
    ropeTicks: ticksOf(ROPE.firstSeconds),
    throws: 0,
    loops: [],
    rope: null,
    seven: { x: 0, y: 0, paceX: 0, paceY: 0 },
  };
}

/** Where the next loop goes: the first one of a throw to Seven (or the bark doll), the second one beside him, where he flies to. */
function targetOf(state: GameState, second: boolean): Point {
  const aim = aimPointOf(state, null);
  const { seven } = state.attacks.cellarspider;
  if (!second) return inField(aim);
  const pace = state.doll === null ? Math.hypot(seven.paceX, seven.paceY) : 0;
  // He stands still (as the doll does): it lies to the side with more room.
  const way =
    pace < 0.4 ? { x: aim.x > 0 ? -1 : 1, y: 0 } : { x: seven.paceX / pace, y: seven.paceY / pace };
  return inField({ x: aim.x + way.x * lasso.beside, y: aim.y + way.y * lasso.beside });
}

/** A loop that left its spider less than this time ago belongs to the same throw. */
const SAME_THROW = ticksOf(0.3);

/** A spider lets its loop fly. */
function throwLoop(state: GameState, spider: CellarSpider, events: SimEvent[]): void {
  const { loops } = state.attacks.cellarspider;
  const target = targetOf(
    state,
    loops.some(({ ticks }) => ticks < SAME_THROW),
  );
  state.attacks.cellarspider.loops.push({
    owner: spider.id,
    fromX: spider.x,
    fromY: spider.y,
    x: target.x,
    y: target.y,
    bend: lasso.bend * (spider.x < target.x ? -1 : 1),
    ticks: 0,
    slackTicks: null,
  });
  events.push({ type: "loop-throw", x: spider.x, y: spider.y });
}

/** The next spiders raise their loops: the ones that hang there for the longest time. */
function startThrow(state: GameState, free: CellarSpider[]): void {
  const attack = state.attacks.cellarspider;
  // One thing at a time: while two of them swing the rope, the others watch.
  if (attack.rope !== null && attack.rope.phase !== "falling") return;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  // It throws only from its web, and not right after it came.
  const ready = free
    .filter(({ state: now, stateTicks }) => now === "hanging" && stateTicks > ticksOf(0.3))
    .sort((one, other) => other.stateTicks - one.stateTicks);
  if (ready.length === 0) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  for (const spider of ready.slice(0, free.length >= lasso.pairFrom ? 2 : 1))
    setState(spider, "winding");
  attack.throws += 1;
  attack.ticks = ticksOf(lasso.windSeconds + lasso.everySeconds);
}

/** Two spiders go to the sides of the field for the rope. */
function startRope(state: GameState, free: CellarSpider[]): void {
  const attack = state.attacks.cellarspider;
  if (attack.rope !== null) return;
  attack.ropeTicks -= 1;
  if (attack.ropeTicks > 0) return;
  const ready = free
    .filter(({ state: now }) => now === "hanging")
    .sort((one, other) => one.x - other.x);
  const [left, right] = [ready[0], ready.at(-1)];
  if (free.length < ROPE.leastSpiders || left === undefined || right === undefined) return;
  if (left.id === right.id) return;
  const { x, y } = ROPE.post;
  attack.rope = { left: left.id, right: right.id, phase: "walking", ticks: 0, turn: 0, y };
  stride(left, { x: -x, y });
  stride(right, { x, y });
  attack.ropeTicks = ticksOf(ROPE.everySeconds);
}

/** The silk of the cellar spiders for one tick: the throws, the loops in the field and the rope. */
export function startSilk(
  state: GameState,
  free: CellarSpider[],
  _group: CellarSpiderGroup,
  events: SimEvent[],
): void {
  const { seven } = state.attacks.cellarspider;
  const { player } = state;
  seven.paceX += (player.x - seven.x - seven.paceX) * PACE;
  seven.paceY += (player.y - seven.y - seven.paceY) * PACE;
  seven.x = player.x;
  seven.y = player.y;
  if (state.over === null && free.length > 0) {
    startRope(state, free);
    startThrow(state, free);
  }
  const holds = (owner: number) =>
    free.some(
      ({ id, state: now }) =>
        id === owner && (now === "winding" || now === "roping" || now === "striding"),
    );
  moveLoops(state, holds, events);
  moveRope(state, holds, events);
}

/** True while it can whirl after a hit: it is down from the vault, and it does not whirl and is not dizzy. */
function canWhirl({ state: now }: CellarSpider): boolean {
  return now === "hanging" || now === "striding" || now === "winding" || now === "roping";
}

/** A weapon touches it: the next hit makes it whirl. */
export function touchSpider(spider: CellarSpider): void {
  spider.touched = true;
}

/**
 * A hit of a weapon makes it whirl, if not too many of them whirl already. The two at the rope always do: then the rope
 * tears.
 */
export function startleSpider(state: GameState, spider: CellarSpider, events: SimEvent[]): void {
  if (!spider.touched || !canWhirl(spider) || spider.hitPoints <= 0) return;
  spider.touched = false;
  const whirling = state.enemies.filter(
    (enemy) => isSpider(enemy) && enemy.state === "whirling" && !isWrapped(state, enemy),
  ).length;
  if (whirling >= whirl.most && spider.state !== "roping") return;
  setState(spider, "whirling");
  spider.goalX = spider.x;
  spider.goalY = spider.y;
  events.push({ type: "whirl-start", x: spider.x, y: spider.y });
}

/** The damage of a hit: nothing of a stone in the whirl, and more while it is dizzy. */
export function spiderDamage(spider: CellarSpider, by: HitBy, damage: number): number {
  if (spider.state === "whirling" && by !== "blast") return 0;
  return spider.state === "dizzy" ? damage * whirl.dizzyDamage : damage;
}

/**
 * The stones that come into a whirl fly off to the side, with the turn of the whirl. They can still hit another enemy.
 * `seedHits()` calls it before the stones hit.
 */
export function whirlOff(state: GameState, events: SimEvent[]): void {
  for (const spider of state.enemies) {
    if (!isSpider(spider) || spider.state !== "whirling") continue;
    for (const seed of state.seeds) {
      const dx = seed.x - spider.x;
      const dy = seed.y - spider.y;
      if (Math.hypot(dx, dy) >= whirl.reach + seed.radius || seed.hit.includes(spider.id)) continue;
      seed.hit.push(spider.id);
      // To the side where it came in, and a little with the turn: never straight back to Seven.
      const side = dx === 0 ? -spider.spin : Math.sign(dx);
      const angle = Math.PI / 2 - side * (0.95 + 0.45 * random(state));
      const speed = Math.hypot(seed.speedX, seed.speedY) * whirl.keeps;
      seed.speedX = Math.cos(angle) * speed;
      seed.speedY = Math.sin(angle) * speed;
      events.push({ type: "whirl-ping", x: seed.x, y: seed.y, angle });
    }
  }
}

/** True in the first half of its whirl: a stone that starts now comes too early. */
export function isWhirling(spider: CellarSpider): boolean {
  return spider.state === "whirling" && spider.stateTicks < ticksOf(whirl.seconds) / 2;
}
