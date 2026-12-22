import {
  beetleCount,
  ROLLER,
  ROLLERS,
  type RollBody,
  type RollerGroup,
  type RollPins,
  type RollSize,
  type RollStart,
} from "../content/rollers.ts";
import { isWrapped } from "./cocoons.ts";
import { clamp } from "./curves.ts";
import { aimAt, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { dropPollen } from "./loot.ts";
import { openGrains } from "./pollen-budget.ts";
import { NO_TURN, rolled } from "./roll-turn.ts";
import { PLAYER_HIT_RADIUS, type GameState, type RollBall, type Roller } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The ball rollers ("Die Pillenwälzer"): a hazard level of the forest floor. Beetles roll balls of earth and leaves down to
// Seven. No weapon breaks a ball: each hit pushes it away from the point of the hit (`pushBall()`). A ball that rolls back
// runs over its beetles and over others, and the balls knock into each other. The level is won when no beetle
// is left and no more come: the last balls roll out by themselves. See `ROLLERS` in `content/rollers.ts`.
//
// `rollersRoll()` does all of it once in each tick: the starts, the pushes, the knocks. Then each ball and each beetle
// moves by itself (`moveBall()`, `moveRoller()`).

const TOP = FIELD.height / 2;
const BOTTOM = -FIELD.height / 2;
const SIDE = FIELD.width / 2;

/** The seconds since the level started. */
function rollSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** The numbers of a ball of its size. */
export function rollBodyOf(size: RollSize): RollBody {
  return ROLLERS.sizes[size];
}

/** A wave of the ball rollers has no enemies at its start: they come on time. */
export function addRollers(): void {
  // Nothing to add.
}

/** The first state of the level: the first ball is next. */
export function firstRollAttack(): GameState["attacks"]["roller"] {
  return { next: 0, pinsCame: false, toCome: 0, chain: 0, chainTicks: 0, strikeTicks: 0 };
}

/** The time of the start of the finale, or of the last ball. */
function lastStart({ balls, pins }: RollerGroup): number {
  return pins?.at ?? Math.max(0, ...balls.map(({ at }) => at));
}

/** True while balls are still to come: the level is not won before. */
export function areRollersComing(state: GameState): boolean {
  const { rollers } = state.wave;
  if (rollers === undefined) return false;
  const { next, pinsCame } = state.attacks.roller;
  return next < rollers.balls.length || (rollers.pins !== null && !pinsCame);
}

/** The part of the level that is over, from 0 to 1, by its time. 0 without ball rollers. */
export function rollPart(state: GameState): number {
  const { rollers } = state.wave;
  if (rollers === undefined) return 0;
  return Math.min(rollSeconds(state) / (lastStart(rollers) + ROLLERS.lastSeconds), 1);
}

/** True in the first seconds of the level: its hint shows. */
export function showsRollHint(state: GameState): boolean {
  return state.wave.rollers !== undefined && rollSeconds(state) < ROLLERS.hintSeconds;
}

/** True for a moment after a strike: its words show. */
export function showsStrikeHint(state: GameState): boolean {
  return state.attacks.roller.strikeTicks > 0;
}

const isBall = (enemy: GameState["enemies"][number]): enemy is RollBall =>
  enemy.kind === "rollball";
const isRoller = (enemy: GameState["enemies"][number]): enemy is Roller => enemy.kind === "roller";

function newId(state: GameState): number {
  const id = state.nextId;
  state.nextId += 1;
  return id;
}

/** Where a ball starts, where it rolls to, and how fast its beetles roll it. */
type BallStart = {
  size: RollSize;
  at: Point;
  aim: Point;
  to: number | null;
  cruise: number;
  /** It comes in faster than its cruise by this much. */
  run: number;
  /** It is hard to push until it is under this height (`rush`). Null: never. */
  rushTo: number | null;
};

/** Puts a ball with its beetles into the game. */
function addBall(state: GameState, { size, at, aim, to, cruise, run, rushTo }: BallStart): void {
  const id = newId(state);
  const speed = cruise + run;
  const ball: RollBall = {
    id,
    kind: "rollball",
    ...{ x: at.x, y: at.y, prevX: at.x, prevY: at.y },
    hitPoints: 1,
    state: "rolling",
    ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    size,
    ...{ aimX: aim.x, aimY: aim.y, speedX: aim.x * speed, speedY: aim.y * speed },
    to,
    cruise,
    struck: false,
    rushTo,
    shakenTicks: 0,
    touchTicks: 0,
    // Each ball starts with another side up.
    turn: rolled(rolled(NO_TURN, id * 1.9, 0, 1), 0, id * 1.1, 1),
  };
  state.enemies.push(ball);
  for (const seat of rollBodyOf(size).beetles === 1 ? ([0] as const) : ([-1, 1] as const)) {
    const place = placeBehind(ball, seat);
    const beetle: Roller = {
      id: newId(state),
      kind: "roller",
      ...{ ...place, prevX: place.x, prevY: place.y },
      hitPoints: ROLLER.hitPoints,
      state: "pushing",
      ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
      ball: id,
      seat,
      ...{ aimX: -aim.x, aimY: -aim.y },
      fetched: false,
    };
    state.enemies.push(beetle);
  }
}

/** Where a beetle stands behind its ball: it pushes it along its aim. */
export function placeBehind(ball: RollBall, seat: Roller["seat"]): Point {
  const turn = seat * ROLLERS.beetle.apart;
  const far = rollBodyOf(ball.size).radius + ROLLERS.beetle.reach;
  return {
    x: ball.x - (ball.aimX * Math.cos(turn) - ball.aimY * Math.sin(turn)) * far,
    y: ball.y - (ball.aimX * Math.sin(turn) + ball.aimY * Math.cos(turn)) * far,
  };
}

/** The start of a ball of the list. */
function startOf(start: RollStart): BallStart {
  const { radius, speed } = rollBodyOf(start.size);
  const to = start.to === "seven" ? null : start.to;
  if ("side" in start) {
    return {
      ...{ size: start.size, to, cruise: speed, run: ROLLERS.entry.speed, rushTo: null },
      at: { x: start.side * (SIDE + radius + 12), y: start.y },
      aim: { x: -start.side * 0.995, y: -0.1 },
    };
  }
  return {
    ...{ size: start.size, to, cruise: speed, run: ROLLERS.entry.speed, rushTo: ROLLERS.rush.line },
    at: { x: start.x, y: TOP + radius + 12 },
    aim: { x: 0, y: -1 },
  };
}

/** The balls of the finale, as the pins of a bowling alley: the tip is over Seven. They all roll straight down. */
function addPins(state: GameState, { size, rows }: RollPins): void {
  const { radius } = rollBodyOf(size);
  const half = ((rows - 1) * ROLLERS.pinGap) / 2 + radius;
  const middle = clamp(state.player.x, -(SIDE - half - 60), SIDE - half - 60);
  for (let row = 0; row < rows; row++) {
    for (let place = 0; place <= row; place++) {
      const x = middle + (place - row / 2) * ROLLERS.pinGap;
      const y = TOP + radius + 12 + row * ROLLERS.rowGap;
      const aim = { x: 0, y: -1 };
      const { pinSpeed: cruise, pinRun: run } = ROLLERS;
      // Until the last row is in the field, no row is easy to push.
      const rushTo = ROLLERS.rush.pinLine - (rows - 1 - row) * ROLLERS.rowGap;
      addBall(state, { size, at: { x, y }, aim, to: x, cruise, run, rushTo });
    }
  }
}

/**
 * The level for one tick (`startAttacks` of the kind "roller"): the balls come on time, the beetles push them, the balls
 * knock into each other and run over beetles, and what left the field is gone.
 */
export function rollersRoll(
  state: GameState,
  _free: Roller[],
  group: RollerGroup,
  events: SimEvent[],
): void {
  leaveField(state);
  const director = state.attacks.roller;
  director.strikeTicks = Math.max(director.strikeTicks - 1, 0);
  director.chainTicks = Math.max(director.chainTicks - 1, 0);
  if (director.chainTicks === 0) director.chain = 0;
  if (state.over === null) comeOnTime(state, group);
  const balls = state.enemies.filter(isBall);
  for (const ball of balls) {
    roll(state, ball);
    offSeven(state, ball);
  }
  balls.forEach((one, index) => {
    for (const other of balls.slice(index + 1)) knock(one, other, events);
  });
  runOver(state, balls, events);
}

/** The balls whose time it is come, and at the end the finale. */
function comeOnTime(state: GameState, group: RollerGroup): void {
  const director = state.attacks.roller;
  const now = rollSeconds(state);
  for (;;) {
    const start = group.balls[director.next];
    if (start === undefined || start.at > now) break;
    addBall(state, startOf(start));
    director.next += 1;
  }
  if (group.pins !== null && !director.pinsCame && group.pins.at <= now) {
    addPins(state, group.pins);
    director.pinsCame = true;
  }
  const rest = group.balls.slice(director.next);
  director.toCome = beetleCount({ balls: rest, pins: director.pinsCame ? null : group.pins });
}

/** A ball under the bottom edge is gone, also one that rolled back over the top edge, and a beetle that ran out. */
function leaveField(state: GameState): void {
  state.enemies = state.enemies.filter((enemy) => {
    if (isBall(enemy)) {
      const { radius } = rollBodyOf(enemy.size);
      if (enemy.y < BOTTOM - radius * 1.4 - 6) return false;
      return enemy.y < TOP + radius + 14 || enemy.speedY <= 0;
    }
    return !isRoller(enemy) || enemy.y > BOTTOM - ROLLER.radius * 2;
  });
}

/** The beetles that push a ball now: near to their places, and not in silk. */
function pushersOf(state: GameState, ball: RollBall): number {
  let count = 0;
  for (const enemy of state.enemies) {
    if (!isRoller(enemy) || enemy.state !== "pushing" || enemy.ball !== ball.id) continue;
    const place = placeBehind(ball, enemy.seat);
    const near = Math.hypot(place.x - enemy.x, place.y - enemy.y) < ROLLERS.beetle.grip;
    if (near && !isWrapped(state, enemy)) count += 1;
  }
  return count;
}

/** The new speed of a ball: its beetles push it along its aim and hold it, or it rolls alone down the slope. */
function roll(state: GameState, ball: RollBall): void {
  const { slope, force, push, hold, entry, fastest } = ROLLERS;
  const { mass } = rollBodyOf(ball.size);
  ball.shakenTicks = Math.max(ball.shakenTicks - 1, 0);
  ball.touchTicks = Math.max(ball.touchTicks - 1, 0);
  const pushers = pushersOf(state, ball);
  if (pushers > 0) {
    turnAim(state, ball);
    const early = entry.speed * Math.max(1 - ball.stateTicks / ticksOf(entry.seconds), 0);
    const along = ball.speedX * ball.aimX + ball.speedY * ball.aimY;
    const shaken = ball.shakenTicks > 0 ? push.shaken : 1;
    const most = ((force * pushers * shaken) / mass) * TICK_SECONDS;
    // Faster than their walk, the beetles brake it softly.
    const change = clamp(ball.cruise + early - along, -most, most);
    const across = { x: ball.speedX - along * ball.aimX, y: ball.speedY - along * ball.aimY };
    const keep = 1 - hold * shaken * TICK_SECONDS;
    ball.speedX = (along + change) * ball.aimX + across.x * keep;
    ball.speedY = (along + change) * ball.aimY + across.y * keep;
    if (along > ball.cruise * 0.6) ball.struck = false;
  } else {
    if (ball.speedY > -slope.fastest) ball.speedY -= slope.fall * TICK_SECONDS;
    const keep = 1 - slope.drag * TICK_SECONDS;
    ball.speedX *= keep;
    ball.speedY *= keep;
  }
  const speed = Math.hypot(ball.speedX, ball.speedY);
  if (speed > fastest) {
    ball.speedX *= fastest / speed;
    ball.speedY *= fastest / speed;
  }
}

/** The beetles turn a ball slowly to its aim: to Seven until it is near him, or to its place at the bottom. */
function turnAim(state: GameState, ball: RollBall): void {
  const player = aimPointOf(state, ball);
  // Near to Seven, it keeps its way: he can step aside. A ball out of a side comes in flat, so both ways count.
  const near = Math.hypot(ball.x - player.x, ball.y - player.y) < 190 || ball.y < player.y - 20;
  if (ball.to === null && near) ball.to = ball.x + ball.aimX * 320;
  const low = ball.to === null ? Math.min(player.y, ball.y - 10) : BOTTOM - 60;
  const wanted = Math.atan2(low - ball.y, (ball.to ?? player.x) - ball.x);
  const now = Math.atan2(ball.aimY, ball.aimX);
  const gap = Math.atan2(Math.sin(wanted - now), Math.cos(wanted - now));
  const most = ROLLERS.turn * TICK_SECONDS;
  const next = now + clamp(gap, -most, most);
  ball.aimX = Math.cos(next);
  ball.aimY = Math.sin(next);
}

/** A ball that touches Seven while nothing can hurt him rolls off to its side: it does not lie on him. */
function offSeven(state: GameState, ball: RollBall): void {
  const { player } = state;
  if (ball.touchTicks > 0 || (player.safeTicks === 0 && player.shieldTicks === 0)) return;
  const { radius } = rollBodyOf(ball.size);
  const dx = ball.x - player.x;
  if (Math.hypot(dx, ball.y - player.y) >= radius + PLAYER_HIT_RADIUS) return;
  const side = dx >= 0 ? 1 : -1;
  ball.touchTicks = ticksOf(ROLLERS.touchSeconds);
  ball.speedX = side * Math.max(Math.abs(ball.speedX), 170);
  ball.speedY *= 0.6;
  ball.to = clamp(ball.x + side * 260, -SIDE + radius, SIDE - radius);
}

/** True for a ball that does Seven no harm: it touched him just now. */
export function isSpent(ball: RollBall): boolean {
  return ball.touchTicks > 0;
}

/**
 * A weapon hits a ball at the place `from`: the ball gets speed straight away from this place. Thus a stone left of its
 * middle also pushes it to the right.
 */
export function pushBall(ball: RollBall, from: Point, damage: number, events: SimEvent[]): void {
  const { radius, mass } = rollBodyOf(ball.size);
  const dx = ball.x - from.x;
  const dy = ball.y - from.y;
  const far = Math.hypot(dx, dy);
  const way = far < 1 ? { x: 0, y: 1 } : { x: dx / far, y: dy / far };
  const share = ball.rushTo === null ? 1 : ROLLERS.rush.share;
  const speed = share * Math.min((damage * ROLLERS.push.speed) / mass, ROLLERS.push.most);
  ball.speedX += way.x * speed;
  ball.speedY += way.y * speed;
  ball.struck = true;
  const shaken = ticksOf(ROLLERS.push.shakenSeconds);
  // Two stones side by side, and the beam in each tick, make one bump only.
  const bumps = ball.shakenTicks < shaken - ticksOf(0.07);
  ball.shakenTicks = shaken;
  if (!bumps) return;
  const reach = Math.min(far, radius);
  events.push({ type: "ball-push", x: ball.x - way.x * reach, y: ball.y - way.y * reach });
}

/** Two balls that touch and come nearer knock into each other, as two balls of a billiard table. */
function knock(one: RollBall, other: RollBall, events: SimEvent[]): void {
  const a = rollBodyOf(one.size);
  const b = rollBodyOf(other.size);
  const dx = other.x - one.x;
  const dy = other.y - one.y;
  const far = Math.hypot(dx, dy);
  const least = a.radius + b.radius;
  if (far >= least || far === 0) return;
  const way = { x: dx / far, y: dy / far };
  const nearer = (one.speedX - other.speedX) * way.x + (one.speedY - other.speedY) * way.y;
  // They also roll apart a little while they overlap: a knock never ends in a heap.
  const swing = Math.max(nearer * (1 + ROLLERS.bounce), (least - far) * 5);
  const push = swing / (1 / a.mass + 1 / b.mass);
  one.speedX -= (way.x * push) / a.mass;
  one.speedY -= (way.y * push) / a.mass;
  other.speedX += (way.x * push) / b.mass;
  other.speedY += (way.y * push) / b.mass;
  if (nearer < 45) return;
  const struck = one.struck || other.struck;
  one.struck = struck;
  other.struck = struck;
  if (struck) {
    const shaken = ticksOf(ROLLERS.push.shakenSeconds);
    one.shakenTicks = shaken;
    other.shakenTicks = shaken;
  }
  const at = a.radius / least;
  events.push({ type: "ball-knock", x: one.x + dx * at, y: one.y + dy * at, speed: nearer });
}

/** The balls that Seven pushed run over the beetles in their way. A slow ball only pushes a beetle aside. */
function runOver(state: GameState, balls: RollBall[], events: SimEvent[]): void {
  state.enemies = state.enemies.filter((beetle) => {
    if (!isRoller(beetle)) return true;
    for (const ball of balls) {
      const dx = beetle.x - ball.x;
      const dy = beetle.y - ball.y;
      const far = Math.hypot(dx, dy);
      const least = rollBodyOf(ball.size).radius + ROLLER.radius * 0.9;
      if (far >= least || far === 0) continue;
      const way = { x: dx / far, y: dy / far };
      const speed = ball.speedX * way.x + ball.speedY * way.y;
      if (ball.struck && speed > ROLLERS.beetle.runOver) {
        bowlOver(state, beetle, { x: ball.speedX, y: ball.speedY }, events);
        // A beetle is light: the ball rolls on nearly as fast.
        ball.speedX *= 0.96;
        ball.speedY *= 0.96;
        return false;
      }
      if (beetle.ball !== ball.id || beetle.state !== "pushing") {
        beetle.x += way.x * Math.min(least - far, 3);
        beetle.y += way.y * Math.min(least - far, 3);
      }
    }
    return true;
  });
}

/** A ball runs over a beetle: it is out, and its pollen falls, more for each further one of a chain. */
function bowlOver(state: GameState, beetle: Roller, speed: Point, events: SimEvent[]): void {
  const { pollen, strike, strikeSeconds } = ROLLERS;
  const director = state.attacks.roller;
  director.chain += 1;
  director.chainTicks = ticksOf(pollen.chainSeconds);
  const wanted = Math.min(pollen.rolled + director.chain - 1, pollen.most);
  beetle.hitPoints = 0;
  // Each other beetle that lives or still comes keeps at least the one grain of a shot one.
  const others = state.enemies.filter((enemy) => isRoller(enemy) && enemy.hitPoints > 0).length;
  const spare = openGrains(state) - (others + director.toCome) * pollen.shot;
  dropPollen(state, beetle.x, beetle.y, Math.max(Math.min(wanted, spare), pollen.shot));
  const { id, x, y } = beetle;
  events.push({ type: "enemy-died", id, kind: "roller", x, y, push: speed });
  events.push({ type: "bowled", x, y, chain: director.chain });
  if (director.chain !== strike) return;
  director.strikeTicks = ticksOf(strikeSeconds);
  events.push({ type: "strike", x, y });
}

/** A stone killed a beetle without its ball: it drops its one grain. */
export function rollerDied(state: GameState, { x, y }: Roller): void {
  dropPollen(state, x, y, ROLLERS.pollen.shot);
}

/** Moves a ball for one tick: it rolls, and bounces off the sides of the field. */
export function moveBall(_state: GameState, ball: RollBall): void {
  const { radius } = rollBodyOf(ball.size);
  const wayX = ball.speedX * TICK_SECONDS;
  const wayY = ball.speedY * TICK_SECONDS;
  ball.x += wayX;
  ball.y += wayY;
  ball.turn = rolled(ball.turn, wayX, wayY, radius);
  if (ball.rushTo !== null && ball.y < ball.rushTo) ball.rushTo = null;
  const most = SIDE - radius;
  // A ball that comes out of a side is still outside: only a ball that rolls out bounces.
  if (Math.abs(ball.x) > most && ball.x * ball.speedX > 0) {
    ball.x = clamp(ball.x, -SIDE - radius, SIDE + radius);
    ball.speedX *= -ROLLERS.sideBounce;
  }
}

/** Moves a beetle for one tick: behind its ball, or without it down to Seven. */
export function moveRoller(state: GameState, beetle: Roller): void {
  switch (beetle.state) {
    case "pushing":
      followBall(state, beetle);
      return;
    case "startled":
      if (beetle.stateTicks >= ticksOf(ROLLERS.beetle.startledSeconds)) lookForBall(state, beetle);
      return;
    case "running":
      runAlone(state, beetle);
      return;
  }
}

function setTo(beetle: Roller, next: Roller["state"]): void {
  beetle.state = next;
  beetle.stateTicks = 0;
}

/** A beetle walks with its ball, its head away from it. A ball that rolled off too far is lost. */
function followBall(state: GameState, beetle: Roller): void {
  const ball = state.enemies.find((enemy) => enemy.id === beetle.ball);
  if (ball?.kind !== "rollball") {
    beetle.ball = null;
    setTo(beetle, "startled");
    return;
  }
  const place = placeBehind(ball, beetle.seat);
  const far = Math.hypot(place.x - beetle.x, place.y - beetle.y);
  // On the way to a ball that it found, it can be farther away.
  if (far > ROLLERS.beetle.lost && beetle.stateTicks > ticksOf(beetle.fetched ? 2.5 : 0)) {
    beetle.ball = null;
    setTo(beetle, "startled");
    return;
  }
  // It keeps up with its ball, but not with one that Seven pushed. To a ball that it found, it runs.
  const { runUp, follow, speed } = ROLLERS.beetle;
  walkTo(beetle, place, far, beetle.fetched ? speed : ball.struck ? follow : runUp);
  if (far > ROLLERS.beetle.grip * 2) aimAt(beetle, place);
  else aimAt(beetle, { x: 2 * beetle.x - ball.x, y: 2 * beetle.y - ball.y });
}

/** One step to a place with at most this speed. */
function walkTo(beetle: Roller, place: Point, far: number, speed: number): void {
  const most = speed * TICK_SECONDS;
  const part = far > most ? most / far : 1;
  beetle.x += (place.x - beetle.x) * part;
  beetle.y += (place.y - beetle.y) * part;
}

/** A beetle without its ball looks for a free one, one time. Else it runs down to Seven. */
function lookForBall(state: GameState, beetle: Roller): void {
  const taken = new Set(
    state.enemies.filter(isRoller).flatMap(({ ball }) => (ball === null ? [] : [ball])),
  );
  const free = state.enemies
    .filter(isBall)
    .filter((ball) => !taken.has(ball.id) && ball.y > state.player.y + 220 && ball.y < TOP)
    .map((ball) => ({ ball, far: Math.hypot(ball.x - beetle.x, ball.y - beetle.y) }))
    .filter(({ far }) => far < ROLLERS.beetle.sees)
    .toSorted((one, other) => one.far - other.far)[0];
  if (beetle.fetched || free === undefined) {
    setTo(beetle, "running");
    return;
  }
  beetle.fetched = true;
  beetle.seat = 0;
  beetle.ball = free.ball.id;
  // It rolls the ball to Seven now, from where it lies.
  aimAt(free.ball, aimPointOf(state, free.ball));
  free.ball.to = null;
  setTo(beetle, "pushing");
}

/** A beetle without a ball runs down to Seven and weaves to the sides. Under him, it runs on out of the field. */
function runAlone(state: GameState, beetle: Roller): void {
  const { speed, weave, weavePerSecond } = ROLLERS.beetle;
  const player = aimPointOf(state, beetle);
  const dx = beetle.y > player.y + 30 ? clamp((player.x - beetle.x) * 0.9, -speed, speed) : 0;
  const swing = beetle.stateTicks * TICK_SECONDS * weavePerSecond * 2 * Math.PI + beetle.id;
  const way = { x: dx + weave * Math.sin(swing), y: -speed * 0.8 };
  aimAt(beetle, { x: beetle.x + way.x, y: beetle.y + way.y });
  beetle.x = clamp(beetle.x + way.x * TICK_SECONDS, -SIDE + ROLLER.radius, SIDE - ROLLER.radius);
  beetle.y += way.y * TICK_SECONDS;
}

/** The balls that a player can still roll back: the bot aims at them. */
export function isBallComing(ball: RollBall): boolean {
  return ball.speedY < 60 && ball.y < TOP && ball.y > BOTTOM;
}
