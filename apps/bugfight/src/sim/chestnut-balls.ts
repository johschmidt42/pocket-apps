import { CHESTNUTS } from "../content/chestnuts.ts";
import { bodyOf } from "../content/enemies.ts";
import { SEED_SHOOTER } from "../content/weapons.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { damageOf, hurt } from "./hits.ts";
import { PLAYER_HIT_RADIUS, type Chestnuts, type GameState, type NutBall } from "./state.ts";

// The chestnuts on the ground of "Chestnut Rain". They roll, knock each other, bounce off the edges and bowl the pests
// over. A stone pushes them. See `CHESTNUTS.ball` in `content/chestnuts.ts`.

const { ball: BALL } = CHESTNUTS;

export const speedOf = ({ speedX, speedY }: Pick<NutBall, "speedX" | "speedY">): number =>
  Math.hypot(speedX, speedY);

/** The speed that a stone of this damage gives, for a push with the strength `push` and a mass of 1. */
export function pushSpeed(push: number, damage: number): number {
  return push * (Math.max(damage, 0) / SEED_SHOOTER.damage) ** CHESTNUTS.pushPower;
}

/** A new chestnut on the ground. With too many of them, the oldest one that lies still goes. */
export function addBall(
  state: GameState,
  level: Chestnuts,
  at: Point,
  speed: Point,
  more: Partial<NutBall> = {},
): void {
  const id = state.nextId;
  state.nextId += 1;
  level.balls.push({
    ...{ id, x: at.x, y: at.y, prevX: at.x, prevY: at.y, speedX: speed.x, speedY: speed.y },
    ...{ radius: BALL.radius, rolled: 0, restTicks: 0, hitTicks: 1000, spreeTicks: 0 },
    ...{ hit: [], bowled: 0 },
    ...more,
  });
  if (level.balls.length <= BALL.most) return;
  const still = level.balls.findIndex((ball) => speedOf(ball) < BALL.bowls);
  level.balls.splice(Math.max(still, 0), 1);
}

/** All chestnuts on the ground for one tick. */
export function moveBalls(state: GameState, level: Chestnuts, events: SimEvent[]): void {
  for (const ball of level.balls) {
    ball.prevX = ball.x;
    ball.prevY = ball.y;
    ball.hitTicks += 1;
    const speed = speedOf(ball);
    if (ball.spreeTicks > 0) ball.spreeTicks -= 1;
    else {
      const slower = Math.max(speed - BALL.friction * TICK_SECONDS, 0) / (speed || 1);
      ball.speedX *= slower;
      ball.speedY *= slower;
    }
    if (speed < 8) {
      ball.restTicks += 1;
      ball.bowled = 0;
      continue;
    }
    ball.restTicks = 0;
    ball.x += ball.speedX * TICK_SECONDS;
    ball.y += ball.speedY * TICK_SECONDS;
    ball.rolled += speed * TICK_SECONDS;
    bounce(state, ball, events);
  }
  knock(level.balls, events);
  const { bottom } = state.field;
  level.balls = level.balls.filter(
    ({ y, radius, restTicks }) => y > bottom - radius - 20 && restTicks < ticksOf(BALL.rests),
  );
}

/** The sides and the top send it back. At the bottom, it rolls out of the field, but not while it is on its spree. */
function bounce({ field }: GameState, ball: NutBall, events: SimEvent[]): void {
  const across = field.right - ball.radius;
  const up = field.top - ball.radius;
  const low = field.bottom + ball.radius;
  const before = speedOf(ball);
  if (Math.abs(ball.x) > across && ball.x * ball.speedX > 0) ball.speedX *= -BALL.bounce;
  if (ball.y > up && ball.speedY > 0) ball.speedY *= -BALL.bounce;
  if (ball.y < low && ball.speedY < 0 && ball.spreeTicks > 0) ball.speedY *= -1;
  ball.x = clamp(ball.x, -across, across);
  ball.y = Math.min(ball.y, up);
  // A new way: it can hit each enemy again.
  if (before - speedOf(ball) < 1) return;
  ball.hit = [];
  if (before > BALL.bowls) events.push({ type: "chestnuts-knock", x: ball.x, y: ball.y });
}

/** Two chestnuts that touch give each other their speed along the line between them. */
function knock(balls: NutBall[], events: SimEvent[]): void {
  balls.forEach((one, index) => {
    for (const other of balls.slice(index + 1)) {
      const dx = other.x - one.x;
      const dy = other.y - one.y;
      const far = Math.hypot(dx, dy) || 1;
      const over = one.radius + other.radius - far;
      if (over <= 0) continue;
      const way = { x: dx / far, y: dy / far };
      one.x -= way.x * over * 0.5;
      one.y -= way.y * over * 0.5;
      other.x += way.x * over * 0.5;
      other.y += way.y * over * 0.5;
      const nearer = (one.speedX - other.speedX) * way.x + (one.speedY - other.speedY) * way.y;
      if (nearer <= 0) continue;
      one.speedX -= way.x * nearer * 0.95;
      one.speedY -= way.y * nearer * 0.95;
      other.speedX += way.x * nearer * 0.95;
      other.speedY += way.y * nearer * 0.95;
      other.restTicks = 0;
      other.hit = [];
      if (nearer > 60)
        events.push({ type: "chestnuts-knock", x: one.x + dx / 2, y: one.y + dy / 2 });
    }
  });
}

/** The direction in which a stone sends a thing: its own way, and to the other side when it hits beside the middle. */
export function wayAfter(
  thing: Point,
  shot: Point,
  way: Point,
  radius: number,
  spin: number,
): Point {
  const far = Math.hypot(way.x, way.y) || 1;
  const off = ((shot.x - thing.x) * way.y - (shot.y - thing.y) * way.x) / far / radius;
  const angle = Math.atan2(way.y, way.x) + clamp(off, -1, 1) * spin;
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

/** A stone pushes the chestnut that it touches. Returns true if it touched one. */
export function pushBallAt(
  level: Chestnuts,
  shot: Point,
  way: Point,
  size: number,
  damage: number,
): NutBall | undefined {
  const ball = level.balls.find(
    ({ x, y, radius }) => Math.hypot(x - shot.x, y - shot.y) < radius + size,
  );
  if (ball === undefined) return undefined;
  const to = wayAfter(ball, shot, way, ball.radius, BALL.spin);
  const push = pushSpeed(BALL.push, damage) * (BALL.radius / ball.radius) ** 2;
  // A chestnut that comes toward the stone stops first: a push up always sends it up.
  const against = Math.min(ball.speedX * to.x + ball.speedY * to.y, 0);
  ball.speedX += to.x * (push - against);
  ball.speedY += to.y * (push - against);
  const most = Math.min(BALL.fastest / (speedOf(ball) || 1), 1);
  ball.speedX *= most;
  ball.speedY *= most;
  Object.assign(ball, { hitTicks: 0, restTicks: 0, hit: [], bowled: 0 });
  return ball;
}

/** A fast chestnut hits the pests in its way. `struck` gets each one that dies. */
export function bowl(
  state: GameState,
  level: Chestnuts,
  events: SimEvent[],
  struck: (enemy: { id: number; x: number; y: number }, count: number, key: number) => void,
): void {
  for (const ball of level.balls) {
    if (speedOf(ball) < BALL.bowls) continue;
    state.enemies = state.enemies.filter((enemy) => {
      if (enemy.hitPoints <= 0 || !isReachable(enemy) || ball.hit.includes(enemy.id)) return true;
      const near = ball.radius + bodyOf(enemy.kind).radius * 0.8;
      if (Math.hypot(enemy.x - ball.x, enemy.y - ball.y) > near) return true;
      ball.hit.push(enemy.id);
      if (ball.spreeTicks === 0) {
        ball.speedX *= BALL.keep;
        ball.speedY *= BALL.keep;
      }
      if (!hurt(state, enemy, damageOf(enemy, "stone", BALL.damage), events)) return true;
      ball.bowled += 1;
      struck(enemy, ball.bowled, ball.id);
      return false;
    });
  }
}

/** True if a fast chestnut rolls into Seven. One that a stone pushed a moment ago leaves him: he stands under it. */
export function doBallsHurt({ player }: GameState, level: Chestnuts): boolean {
  return level.balls.some(
    (ball) =>
      speedOf(ball) > BALL.hurts &&
      ball.hitTicks > ticksOf(0.2) &&
      Math.hypot(ball.x - player.x, ball.y - player.y) < ball.radius * 0.85 + PLAYER_HIT_RADIUS,
  );
}
