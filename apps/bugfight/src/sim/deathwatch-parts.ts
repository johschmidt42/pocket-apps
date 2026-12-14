import {
  DEATHWATCH as BOSS,
  DEATHWATCH_PART as PART,
  type DeathwatchPartGroup,
} from "../content/deathwatch.ts";
import { arrivalLeft } from "./arrival.ts";
import {
  circlesOf,
  middleOfPiece,
  nearestPlace,
  nextPiece,
  pieceAt,
  toBarrel,
  toField,
} from "./deathwatch-barrel.ts";
import { handCircles } from "./deathwatch-clock.ts";
import { swingDisc } from "./deathwatch-flight.ts";
import { deathwatchOf, hurtInBarrel, isDeathwatchUntouchable } from "./deathwatch.ts";
import { newPart } from "./deathwatch-things.ts";
import { setState, type Circle, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Deathwatch, DeathwatchPart, Enemy, GameState } from "./state.ts";

/**
 * What a stone can hit in the fight with the Deathwatch (`deathwatch.ts`) besides the beetle: its barrel (the shots go through
 * the staves to the beetle), the two hands of its clock and the disc of its pendulum (sparks), and its cork (a stone pushes
 * it). A circle for each place where a thing hurts or stops a stone.
 */

/** Adds the barrel to the list. It waits with its beetle. */
export function addDeathwatchParts(_group: DeathwatchPartGroup, enemies: Enemy[]): void {
  const at = { x: BOSS.barrel.x, y: BOSS.barrel.y + arrivalLeft(0) };
  const barrel = newPart("barrel", at, { state: "waiting" });
  barrel.id = enemies.length + 1;
  enemies.push(barrel);
}

/** The cork flies on and bounces off the edges and off the barrel. */
function bounce(part: DeathwatchPart, boss: Deathwatch, events: SimEvent[]): void {
  const { radius, speed } = BOSS.cork;
  part.x += part.speedX * TICK_SECONDS;
  part.y += part.speedY * TICK_SECONDS;
  part.turn += (part.speedX / 60) * TICK_SECONDS;
  const reflect = (x: number, y: number) => {
    // It flies against the edge: its speed along the normal turns round.
    const into = part.speedX * x + part.speedY * y;
    if (into >= 0) return false;
    part.speedX -= 2 * into * x;
    part.speedY -= 2 * into * y;
    return true;
  };
  const maxX = FIELD.width / 2 - radius;
  const maxY = FIELD.height / 2 - radius;
  const hits: boolean[] = [];
  if (Math.abs(part.x) > maxX) hits.push(reflect(-Math.sign(part.x), 0));
  if (Math.abs(part.y) > maxY) hits.push(reflect(0, -Math.sign(part.y)));
  if (boss.barrel !== null && part.bounces > 0)
    for (const circle of circlesOf(boss.barrel)) {
      const far = Math.hypot(part.x - circle.x, part.y - circle.y);
      if (far < circle.radius + radius * 0.7 && far > 1)
        hits.push(reflect((part.x - circle.x) / far, (part.y - circle.y) / far));
    }
  if (!hits.includes(true)) return;
  part.bounces += 1;
  // It keeps its speed, also when the stones pushed it.
  const now = Math.max(Math.hypot(part.speedX, part.speedY), 1);
  part.speedX *= speed / now;
  part.speedY *= speed / now;
  events.push({ type: "deathwatch-bounce", x: part.x, y: part.y });
}

/** Moves one thing for one tick. */
export function moveDeathwatchPart(
  state: GameState,
  part: DeathwatchPart,
  events: SimEvent[],
): void {
  const boss = deathwatchOf(state);
  if (boss === undefined) return;
  const calm = isDeathwatchUntouchable(boss);
  switch (part.role) {
    case "barrel": {
      if (boss.state === "waiting" || boss.barrel === null) return;
      part.x = boss.barrel.x;
      part.y = boss.barrel.y;
      part.turn = boss.barrel.turn;
      if (part.state === "waiting") {
        // Out of sight, it did not move in the picture.
        part.prevX = part.x;
        part.prevY = part.y;
      }
      break;
    }
    case "long":
    case "short":
      part.turn = boss.clock?.[part.role] ?? part.turn;
      break;
    case "cork":
      bounce(part, boss, events);
      return;
    case "disc": {
      const quiet =
        boss.state === "falling" || boss.state === "feigning" || boss.state === "exposed";
      if (swingDisc(part, quiet)) events.push({ type: "deathwatch-swing", x: part.x, y: part.y });
      break;
    }
  }
  const now = calm && part.role !== "disc" ? "ready" : "there";
  if (now !== part.state) {
    const ticks = part.stateTicks;
    setState(part, now);
    // The swing goes on.
    part.stateTicks = ticks;
  }
}

/** The circles of a thing, besides its middle. */
export function partCircles(part: DeathwatchPart): Circle[] {
  switch (part.role) {
    case "barrel":
      return circlesOf(part);
    case "long":
      return handCircles(part.turn, BOSS.clock.long);
    case "short":
      return handCircles(part.turn, BOSS.clock.short);
    case "cork":
    case "disc":
      return [];
  }
}

/** The radius of its middle. The hands have none: there is the beetle. */
export function partRadius(part: DeathwatchPart): number {
  switch (part.role) {
    case "barrel":
      return PART.radius;
    case "long":
    case "short":
      return 0;
    case "cork":
      return BOSS.cork.radius;
    case "disc":
      return BOSS.pendulum.radius;
  }
}

/** A hit at a place. It pushes the cork up. */
export function strikePart(part: DeathwatchPart, from: Point): void {
  part.struck = { x: from.x, y: from.y };
  if (part.role === "cork") {
    part.speedY += BOSS.cork.push;
    part.speedX += (part.x - from.x) * 1.2;
  }
}

/** The part of the damage of a hit that counts: only the barrel and the cork take some. */
export function partDamage(part: DeathwatchPart, damage: number): number {
  return part.state === "there" && (part.role === "barrel" || part.role === "cork") ? damage : 0;
}

/** True while a stone makes sparks on it. */
export const partSparks = (part: DeathwatchPart): boolean => part.role !== "cork";

/** A hit on the barrel: the piece of the stave loses its life, and a part of the hit goes through to the beetle. */
export function hurtPart(
  state: GameState,
  part: DeathwatchPart,
  before: number,
  events: SimEvent[],
): void {
  if (part.role !== "barrel") return;
  const loss = before - part.hitPoints;
  part.hitPoints = PART.hitPoints;
  const boss = deathwatchOf(state);
  const barrel = boss?.barrel ?? null;
  if (boss === undefined || barrel === null || loss <= 0) return;
  const struck = part.struck ?? { x: barrel.x, y: barrel.y - BOSS.barrel.belly };
  if (boss.state === "listening") {
    const place = nearestPlace(barrel, struck);
    boss.knocks[place] = (boss.knocks[place] ?? 0) + 1;
  }
  const first = pieceAt(toBarrel(barrel, struck));
  const { stave, hole } = BOSS.damage;
  const isHole = (barrel.staves[first] ?? 0) <= 0;
  // Through a hole, the stone goes on to the next stave behind it.
  const index = isHole ? nextPiece(barrel, first) : first;
  const life = barrel.staves[index] ?? 0;
  if (life > 0) {
    barrel.staves[index] = Math.max(life - loss, 0);
    if (loss >= life)
      events.push({ type: "deathwatch-stave", ...toField(barrel, middleOfPiece(index)) });
  }
  hurtInBarrel(state, boss, loss * (isHole ? hole : stave), events);
}

/** True when a thing is gone: its part of the fight is over, or the cork hit its last edge. */
function isGone(part: DeathwatchPart, boss: Deathwatch): boolean {
  switch (part.role) {
    case "barrel":
      return boss.barrel === null;
    case "long":
    case "short":
      return boss.clock === null;
    case "cork":
      return boss.state === "raging" || part.bounces >= BOSS.cork.bounces;
    case "disc":
      return false;
  }
}

/** The things for one tick (`startAttacks` of their kind): some are gone. At a new phase, the field is clear. */
export function partsLeave(state: GameState, events: SimEvent[]): void {
  const boss = deathwatchOf(state);
  if (boss === undefined) {
    // It is dead: its pendulum falls down. The view lets the disc lie there.
    state.enemies = state.enemies.filter((enemy) => enemy.kind !== "deathwatchpart");
    return;
  }
  if (boss.state === "raging" && boss.stateTicks === 0) state.drops = [];
  if (boss.state === "falling" && boss.stateTicks === 0) state.drops = [];
  if (!state.enemies.some((enemy) => enemy.kind === "deathwatchpart" && isGone(enemy, boss)))
    return;
  state.enemies = state.enemies.filter((enemy) => {
    if (enemy.kind !== "deathwatchpart" || !isGone(enemy, boss)) return true;
    if (enemy.role === "cork")
      events.push({ type: "enemy-died", id: enemy.id, kind: enemy.kind, x: enemy.x, y: enemy.y });
    return false;
  });
}
