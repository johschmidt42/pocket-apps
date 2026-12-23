import {
  GREEN_KNIGHT as BOSS,
  KNIGHT_SHIELD as SHIELD,
  KNIGHT_SQUIRE as SQUIRE,
} from "../content/greenknight.ts";
import { clamp, smooth } from "./curves.ts";
import { joinFight, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { greenKnightOf, isInField, isKnightHarmless, knightPoint } from "./greenknight-body.ts";
import { random } from "./random.ts";
import type { GameState, GreenKnight, KnightShield, KnightSquire } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The court of the Green Knight (`greenknight.ts`): his squires, who leap in and salute as he does, and his shield, which he
// holds in front of him and throws in phase 4.

/** The groups of the wave have no squires and no shield at the start: they come in the fight. */
export function addNoKnightCourt(): void {
  // Nothing to add.
}

const newMember = ({ x, y }: Point, hitPoints: number) => ({
  id: 0,
  ...{ x, y, prevX: x, prevY: y, hitPoints },
  ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
});

/** The unit vector from one point to another, or down when they are at the same place. */
function wayTo(from: Point, to: Point): Point {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  return far < 1 ? { x: 0, y: -1 } : { x: (to.x - from.x) / far, y: (to.y - from.y) / far };
}

// His squires.

export function squiresOf(state: GameState): KnightSquire[] {
  return state.enemies.filter((enemy): enemy is KnightSquire => enemy.kind === "knightsquire");
}

/** His squires leap in from the two sides, one after the other. */
export function callSquires(state: GameState, events: SimEvent[]): void {
  const free = BOSS.squires.most - squiresOf(state).length;
  const count = Math.min(BOSS.squires.count, free);
  const members = Array.from({ length: count }, (_, number): KnightSquire => {
    const side = number % 2 === 0 ? -1 : 1;
    const from = { x: side * (FIELD.width / 2 + 40), y: 120 - 130 * Math.floor(number / 2) };
    const to = { x: side * (520 - 170 * (number % 4 < 2 ? 0 : 1)), y: from.y + 60 * random(state) };
    return {
      kind: "knightsquire",
      ...newMember(from, SQUIRE.hitPoints),
      state: "hopping",
      delayTicks: ticksOf(0.16 * number),
      ...{ fromX: from.x, fromY: from.y, toX: to.x, toY: to.y },
      ...{ aimX: -side, aimY: 0, air: 0, greeted: false },
    };
  });
  joinFight(state, members);
  for (const { x, y } of members) events.push({ type: "greenknight-squire", x, y });
}

/** A squire starts its next leap: to Seven, or to the bark doll. */
function leapAt(state: GameState, squire: KnightSquire): void {
  const goal = aimPointOf(state, squire);
  const way = wayTo(squire, goal);
  const far = Math.min(Math.hypot(goal.x - squire.x, goal.y - squire.y), SQUIRE.far);
  squire.fromX = squire.x;
  squire.fromY = squire.y;
  squire.toX = clamp(squire.x + way.x * far, -FIELD.width / 2 + 40, FIELD.width / 2 - 40);
  squire.toY = clamp(squire.y + way.y * far, -FIELD.height / 2 + 40, FIELD.height / 2 - 40);
  squire.aimX = way.x;
  squire.aimY = way.y;
  setState(squire, "hopping");
}

/** A squire for one tick. */
export function moveSquire(state: GameState, squire: KnightSquire, events: SimEvent[]): void {
  if (squire.delayTicks > 0) {
    squire.delayTicks -= 1;
    squire.stateTicks = 0;
    return;
  }
  switch (squire.state) {
    case "waiting":
      return;
    case "hopping": {
      const part = Math.min(squire.stateTicks / ticksOf(SQUIRE.hopSeconds), 1);
      squire.x = squire.fromX + (squire.toX - squire.fromX) * part;
      squire.y = squire.fromY + (squire.toY - squire.fromY) * part;
      squire.air = Math.sin(Math.PI * part);
      if (part < 1) return;
      squire.air = 0;
      setState(squire, squire.greeted ? "resting" : "saluting");
      squire.greeted = true;
      return;
    }
    case "saluting":
    case "resting": {
      const way = wayTo(squire, aimPointOf(state, squire));
      squire.aimX = way.x;
      squire.aimY = way.y;
      const seconds = squire.state === "saluting" ? SQUIRE.saluteSeconds : SQUIRE.restSeconds;
      if (squire.stateTicks < ticksOf(seconds)) return;
      leapAt(state, squire);
      events.push({ type: "greenknight-squire", x: squire.x, y: squire.y });
      return;
    }
  }
}

/** High in its leap, a squire does not hurt. */
export function isSquireHarmless(squire: KnightSquire): boolean {
  return squire.air > 0.55;
}

// His shield.

export function shieldOf(state: GameState): KnightShield | undefined {
  return state.enemies.find((enemy): enemy is KnightShield => enemy.kind === "knightshield");
}

/** The place of the shield while he holds it. */
function gripOf(boss: GreenKnight): Point {
  return knightPoint(boss, BOSS.shield.ahead);
}

/** He takes his breastplate as a shield. */
export function takeShield(state: GameState, boss: GreenKnight): void {
  if (shieldOf(state) !== undefined) return;
  joinFight(state, [
    {
      kind: "knightshield",
      ...newMember(gripOf(boss), SHIELD.hitPoints),
      state: "stowed",
      ...{ aimX: boss.aimX, aimY: boss.aimY, bounces: 0, spin: 0 },
    },
  ]);
}

/** The states in which he holds the shield in front of him. In the others it is on his back. */
const HOLDS: ReadonlySet<GreenKnight["state"]> = new Set([
  "guarding",
  "saluting",
  "leveling",
  "riding",
  "aiming",
  "crouching",
]);

/** He throws his shield along his lane. */
export function throwShield(state: GameState, boss: GreenKnight, events: SimEvent[]): void {
  const shield = shieldOf(state);
  if (shield === undefined) return;
  setState(shield, "flying");
  shield.bounces = 0;
  shield.aimX = boss.aimX;
  shield.aimY = boss.aimY;
  events.push({ type: "greenknight-throw", x: shield.x, y: shield.y });
}

/** The shield bounces off an edge of the field: it turns a part of the way to Seven. */
function bounce(state: GameState, shield: KnightShield, events: SimEvent[]): void {
  const edge = { x: FIELD.width / 2 - SHIELD.radius, y: FIELD.height / 2 - SHIELD.radius };
  const hitX = Math.abs(shield.x) > edge.x && shield.x * shield.aimX > 0;
  const hitY = Math.abs(shield.y) > edge.y && shield.y * shield.aimY > 0;
  if (!hitX && !hitY) return;
  if (hitX) shield.aimX *= -1;
  if (hitY) shield.aimY *= -1;
  shield.bounces += 1;
  const at = { x: clamp(shield.x, -edge.x, edge.x), y: clamp(shield.y, -edge.y, edge.y) };
  const isNear = Math.hypot(state.player.x - at.x, state.player.y - at.y) < SHIELD.fair;
  const to = isNear ? { x: shield.aimX, y: shield.aimY } : wayTo(at, state.player);
  const mixed = {
    x: shield.aimX * (1 - SHIELD.hunts) + to.x * SHIELD.hunts,
    y: shield.aimY * (1 - SHIELD.hunts) + to.y * SHIELD.hunts,
  };
  const length = Math.hypot(mixed.x, mixed.y);
  // Never back into the edge.
  if (length > 0.1 && (!hitX || mixed.x * at.x < 0) && (!hitY || mixed.y * at.y < 0)) {
    shield.aimX = mixed.x / length;
    shield.aimY = mixed.y / length;
  }
  shield.x = at.x;
  shield.y = at.y;
  events.push({ type: "greenknight-ricochet", x: at.x, y: at.y });
  if (shield.bounces > SHIELD.bounces) setState(shield, "homing");
}

/** The shield for one tick. */
export function moveShield(state: GameState, shield: KnightShield, events: SimEvent[]): void {
  const boss = greenKnightOf(state);
  if (boss === undefined) return;
  switch (shield.state) {
    case "waiting":
      return;
    case "held":
    case "stowed": {
      const holds = HOLDS.has(boss.state) && boss.air < 0.2;
      if (holds !== (shield.state === "held")) setState(shield, holds ? "held" : "stowed");
      const at = holds ? gripOf(boss) : boss;
      shield.x = at.x;
      shield.y = at.y;
      shield.aimX = boss.aimX;
      shield.aimY = boss.aimY;
      shield.spin = 0;
      return;
    }
    case "flying":
      shield.x += shield.aimX * SHIELD.speed * TICK_SECONDS;
      shield.y += shield.aimY * SHIELD.speed * TICK_SECONDS;
      shield.spin += 14 * TICK_SECONDS;
      bounce(state, shield, events);
      return;
    case "homing": {
      // Out of the field or high in the air he cannot take it: it waits near its place.
      const way = wayTo(shield, boss);
      const far = Math.hypot(boss.x - shield.x, boss.y - shield.y);
      shield.spin += 14 * TICK_SECONDS;
      if (!isInField(boss) || isKnightHarmless(boss)) return;
      const step = Math.min(SHIELD.backSpeed * TICK_SECONDS, far);
      shield.x += way.x * step;
      shield.y += way.y * step;
      if (far > 70) return;
      setState(shield, "stowed");
      events.push({ type: "greenknight-catch", x: shield.x, y: shield.y });
      return;
    }
  }
}

/** The shield is out of reach: on his back. */
export function isShieldStowed(shield: KnightShield): boolean {
  return shield.state === "stowed" || shield.state === "waiting";
}

/** Only a shield in its throw hurts Seven. */
export function isShieldHarmless(shield: KnightShield): boolean {
  return shield.state !== "flying";
}

/** How clear the shield is in the picture: it fades in and out as he takes it. */
export function shieldClear(shield: KnightShield): number {
  const part = smooth(shield.stateTicks / ticksOf(0.18));
  if (shield.state === "held") return part;
  return shield.state === "stowed" ? 1 - part : 1;
}
