import { HORNET, NEST, WASP } from "../content/enemies.ts";
import type { Point } from "./enemy-helpers.ts";
import type { Field } from "./field.ts";
import { isHornetHunting } from "./hornets.ts";
import { PLAYER_MARGIN, type GameState, type Hornet, type Wasp } from "./state.ts";
import { isHunting } from "./wasps.ts";

/**
 * How the bot of the tests gets away from the wasps. A wasp hunts on a curve, so a straight line to the side is not
 * always safe. The bot tries some directions: for each one, it plays the next moment in its head, with each wasp
 * that turns to it as a real wasp does. It takes a safe direction near its own plan. If no direction is safe, it takes
 * the safest one.
 */

/** The bot moves with this speed (field units per second). It is the speed of the bot in `bot.ts`. */
const BOT_SPEED = 700;
/** The bot looks this far ahead (seconds), in steps of this length. */
const LOOK_SECONDS = 0.45;
const LOOK_STEP = 1 / 30;
/** Only a wasp that hunts nearer than this counts. */
const THREAT_DISTANCE = 350;
/** A way that keeps this distance to each wasp is safe: then the bot keeps its own plan. */
const SAFE_DISTANCE = 55;
/** The swarm is up there: each unit over this height counts as a step nearer to the wasps. */
const SWARM_LINE = 0;
/** The bot tries this many directions around itself. */
const DIRECTIONS = 16;
/** Of two safe directions, the bot takes the one nearer to its own plan: this much counts for the same direction. */
const PLAN_WEIGHT = 10;

type Ghost = { x: number; y: number; angle: number; speed: number; turn: number; homes: boolean };

/**
 * A copy of a wasp or a hornet for the look ahead. A wasp that hunts turns to the bot. A wasp in its loop flies
 * straight on. A hornet turns to the bot in a pass and, faster, between two passes.
 */
function ghostOf(wasp: Wasp | Hornet): Ghost {
  if (wasp.kind === "hornet") return hornetGhostOf(wasp);
  const speedUp = wasp.angry ? WASP.angrySpeedUp : 1;
  const hunting = wasp.state === "hunting";
  return {
    x: wasp.x,
    y: wasp.y,
    angle: Math.atan2(wasp.aimY, wasp.aimX),
    speed: (hunting ? WASP.huntSpeed : WASP.loopSpeed) * speedUp,
    turn: WASP.turnSpeed * speedUp,
    homes: hunting,
  };
}

/** A copy of a hornet for the look ahead. */
function hornetGhostOf(hornet: Hornet): Ghost {
  const angle = Math.atan2(hornet.aimY, hornet.aimX);
  const { x, y } = hornet;
  switch (hornet.state) {
    case "turning":
      return {
        x,
        y,
        angle,
        speed: HORNET.turnFlySpeed,
        turn: HORNET.turnSpeed * HORNET.turnSpeedUp,
        homes: true,
      };
    case "returning":
      return { x, y, angle, speed: HORNET.returnSpeed, turn: HORNET.turnSpeed, homes: false };
    case "waiting":
    case "patrolling":
    case "buzzing":
    case "hunting":
      return {
        x,
        y,
        angle,
        speed: HORNET.huntSpeed,
        turn: HORNET.turnSpeed,
        homes: true,
      };
  }
}

/** The bot stays in the field: the same limits as in `step()`. */
function clampToField({ left, right, top, bottom }: Field, point: Point): Point {
  return {
    x: Math.min(Math.max(point.x, left + PLAYER_MARGIN), right - PLAYER_MARGIN),
    y: Math.min(Math.max(point.y, bottom + PLAYER_MARGIN), top - PLAYER_MARGIN),
  };
}

/** How safe a direction is: the nearest that a wasp comes in the look ahead, less a part for a way up to the swarm. */
function safetyOf(field: Field, start: Point, direction: Point, wasps: (Wasp | Hornet)[]): number {
  const ghosts = wasps.map(ghostOf);
  let bot = start;
  let nearest = Infinity;
  for (let time = 0; time < LOOK_SECONDS; time += LOOK_STEP) {
    bot = clampToField(field, {
      x: bot.x + direction.x * BOT_SPEED * LOOK_STEP,
      y: bot.y + direction.y * BOT_SPEED * LOOK_STEP,
    });
    for (const ghost of ghosts) {
      if (ghost.homes) {
        const wanted = Math.atan2(bot.y - ghost.y, bot.x - ghost.x);
        const gap = Math.atan2(Math.sin(wanted - ghost.angle), Math.cos(wanted - ghost.angle));
        const most = ghost.turn * LOOK_STEP;
        ghost.angle += Math.min(Math.max(gap, -most), most);
      }
      ghost.x += Math.cos(ghost.angle) * ghost.speed * LOOK_STEP;
      ghost.y += Math.sin(ghost.angle) * ghost.speed * LOOK_STEP;
      nearest = Math.min(nearest, Math.hypot(bot.x - ghost.x, bot.y - ghost.y));
    }
  }
  return nearest - Math.max(bot.y - SWARM_LINE, 0);
}

/**
 * The place to which the bot flies to get away from the wasps that hunt it, or `undefined` if its own plan (`want`)
 * is safe.
 */
export function dodgeWasps(state: GameState, want: Point, step: number): Point | undefined {
  const { player } = state;
  const wasps = state.enemies.filter(
    (enemy): enemy is Wasp | Hornet =>
      (isHunting(enemy) || isHornetHunting(enemy)) &&
      enemy.state !== "buzzing" &&
      Math.hypot(enemy.x - player.x, enemy.y - player.y) < THREAT_DISTANCE,
  );
  if (wasps.length === 0) return undefined;
  const plan = { x: want.x - player.x, y: want.y - player.y };
  const length = Math.hypot(plan.x, plan.y);
  const own = length < 1 ? { x: 0, y: 0 } : { x: plan.x / length, y: plan.y / length };
  if (safetyOf(state.field, player, own, wasps) >= SAFE_DISTANCE) return undefined;
  // A safe direction near the own plan is best. If no direction is safe, the safest one is best.
  let best = own;
  let bestScore = -Infinity;
  for (let index = 0; index < DIRECTIONS; index++) {
    const angle = (2 * Math.PI * index) / DIRECTIONS;
    const direction = { x: Math.cos(angle), y: Math.sin(angle) };
    const safety = Math.min(safetyOf(state.field, player, direction, wasps), SAFE_DISTANCE);
    const score = safety + (direction.x * own.x + direction.y * own.y) * PLAN_WEIGHT;
    if (score > bestScore) {
      bestScore = score;
      best = direction;
    }
  }
  return { x: player.x + best.x * step, y: player.y + best.y * step };
}

/** The bot keeps this distance to a wasp that hovers in the swarm, and to the edge of a nest. Their bodies hurt. */
const SWARM_DISTANCE = 90;

/** The place to which the bot flies to get away from the swarm or a nest, or `undefined` if none is near. */
export function leaveSwarm(state: GameState, step: number): Point | undefined {
  const { player } = state;
  let away: Point | undefined;
  for (const enemy of state.enemies) {
    if (enemy.state === "waiting") continue;
    let keep: number;
    if (enemy.kind === "nest") keep = NEST.radius + SWARM_DISTANCE;
    else if (enemy.kind === "wasp" && !isHunting(enemy)) keep = SWARM_DISTANCE;
    else if (enemy.kind === "hornet" && enemy.state === "patrolling") keep = SWARM_DISTANCE;
    else continue;
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const distance = Math.hypot(dx, dy);
    if (distance >= keep) continue;
    const direction = distance < 1 ? { x: 0, y: -1 } : { x: dx / distance, y: dy / distance };
    away = { x: player.x + direction.x * step, y: player.y + direction.y * step };
  }
  return away;
}
