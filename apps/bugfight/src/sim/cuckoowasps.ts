import { CUCKOO_WASP, type CuckooWaspGroup } from "../content/cuckoowasps.ts";
import {
  ABOVE_FIELD,
  RETRY_SECONDS,
  rowX,
  setState,
  ticksOf,
  type Countdown,
  type Heading,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { NO_TURN, rolled } from "./roll-turn.ts";
import type { CuckooWasp, Enemy, GameState } from "./state.ts";
import { aimPointOf } from "./target.ts";
import { face, fly, steer } from "./wasps.ts";

// The cuckoo wasp ("Goldwespe"): it flies fast curves and shoots fans of splinters. A hit rolls it up into a ball of
// armor that bounces through the field. Then it opens, dizzy and soft. What its ball does to the other enemies is in
// `cuckoo-balls.ts`: it needs `hurt()`.

/** Adds the cuckoo wasps of a wave to the list. They wait over the top edge. */
export function addCuckooWasps(group: CuckooWaspGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const x = rowX(group.count, 0.7, slot);
    enemies.push({
      kind: "cuckoowasp",
      id: enemies.length + 1,
      x,
      y: ABOVE_FIELD,
      prevX: x,
      prevY: ABOVE_FIELD,
      hitPoints: CUCKOO_WASP.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(0.2 + slot * CUCKOO_WASP.entryGapSeconds),
      gasTicks: 0,
      slot,
      speedX: 0,
      speedY: 0,
      ballTicks: 0,
      turn: NO_TURN,
      struck: [],
      clinkTicks: ticksOf(1),
      aimX: 0,
      aimY: -1,
    });
  }
}

/** The point that a cuckoo wasp follows at a tick: each one runs on the same long curve, at its own part of it. */
export function curvePlaceOf(group: CuckooWaspGroup, slot: number, tick: number): Point {
  const phase = (2 * Math.PI * tick * TICK_SECONDS) / CUCKOO_WASP.curveSeconds;
  const own = phase + (2 * Math.PI * slot) / Math.max(group.count, 1);
  return {
    x: Math.sin(own) * CUCKOO_WASP.curveX,
    y: Math.min(group.top + Math.sin(own * 3) * CUCKOO_WASP.curveY, FIELD.height / 2 - 60),
  };
}

export const isCuckooBall = (wasp: CuckooWasp) => wasp.state === "balled";

/** True while its body does not hurt Seven: dizzy, and at the start of its way back. */
export function isCuckooHarmless(wasp: CuckooWasp): boolean {
  return (
    wasp.state === "dizzy" ||
    (wasp.state === "recovering" && wasp.stateTicks < ticksOf(CUCKOO_WASP.harmlessSeconds))
  );
}

/** The line of its fan, in the last moment of its warning. */
export function cuckooLine(wasp: CuckooWasp): Heading | null {
  return wasp.state === "aiming" && isLocked(wasp) ? wasp : null;
}

const isLocked = (wasp: CuckooWasp) =>
  wasp.stateTicks >= ticksOf(CUCKOO_WASP.aimSeconds - CUCKOO_WASP.lockSeconds);

// The ball.

/**
 * A weapon hits it at the place `from`. A flying wasp and a ball get speed straight away from this place: a stone left
 * of its middle pushes it to the right. A dizzy one stays where it is.
 */
export function pushCuckoo(
  wasp: CuckooWasp,
  from: Point,
  damage: number,
  events: SimEvent[],
): void {
  if (wasp.state === "dizzy") return;
  const dx = wasp.x - from.x;
  const dy = wasp.y - from.y;
  const far = Math.hypot(dx, dy);
  const way = far < 1 ? { x: 0, y: 1 } : { x: dx / far, y: dy / far };
  if (wasp.state !== "balled") {
    // The hit on the body rolls it up (`curlCuckoo()`): then the ball starts with this speed.
    wasp.speedX = way.x * CUCKOO_WASP.startSpeed;
    wasp.speedY = way.y * CUCKOO_WASP.startSpeed;
    return;
  }
  const push = Math.min(damage * CUCKOO_WASP.pushPerDamage, CUCKOO_WASP.mostPush);
  setSpeed(wasp, wasp.speedX + way.x * push, wasp.speedY + way.y * push);
  // Two stones side by side, and the beam in each tick, make one clink only.
  if (wasp.clinkTicks >= ticksOf(0.07)) {
    const reach = Math.min(far, CUCKOO_WASP.ballRadius);
    events.push({ type: "cuckoo-clink", x: wasp.x - way.x * reach, y: wasp.y - way.y * reach });
  }
  wasp.clinkTicks = 0;
}

/** Gives the ball this speed, not slower and not faster than a ball rolls. */
function setSpeed(wasp: CuckooWasp, speedX: number, speedY: number): void {
  const speed = Math.hypot(speedX, speedY);
  const wanted = Math.min(Math.max(speed, CUCKOO_WASP.leastSpeed), CUCKOO_WASP.mostSpeed);
  wasp.speedX = speed < 1 ? 0 : (speedX / speed) * wanted;
  wasp.speedY = speed < 1 ? -wanted : (speedY / speed) * wanted;
}

/**
 * A hit on its body. A flying one that lives rolls up into a ball. A dizzy one is soft: the hit counts more than once.
 * This is here and not in the damage of a stone, because the gas and a fire do it too.
 */
export function curlCuckoo(wasp: CuckooWasp, before: number, events: SimEvent[]): void {
  if (wasp.state === "dizzy") {
    wasp.hitPoints -= (before - wasp.hitPoints) * (CUCKOO_WASP.soft - 1);
    return;
  }
  if (wasp.hitPoints <= 0) return;
  startBall(wasp);
  events.push({ type: "cuckoo-curl", x: wasp.x, y: wasp.y });
}

function startBall(wasp: CuckooWasp): void {
  setState(wasp, "balled");
  // A hit without a place (a fire) lets it roll on in its flight.
  if (wasp.speedX === 0 && wasp.speedY === 0) {
    setSpeed(wasp, wasp.aimX * CUCKOO_WASP.startSpeed, wasp.aimY * CUCKOO_WASP.startSpeed);
  }
  wasp.ballTicks = ticksOf(CUCKOO_WASP.ballSeconds);
  wasp.turn = NO_TURN;
  wasp.struck = [];
  wasp.clinkTicks = 0;
}

/** The ball opens: the wasp is dizzy, and floats on slowly. */
export function openCuckoo(wasp: CuckooWasp, events: SimEvent[]): void {
  setState(wasp, "dizzy");
  wasp.speedX *= 0.35;
  wasp.speedY *= 0.35;
  events.push({ type: "cuckoo-open", x: wasp.x, y: wasp.y });
}

/** A bump (an edge, another enemy) makes the time of the ball shorter. */
export function bumpCuckoo(wasp: CuckooWasp): void {
  wasp.ballTicks -= ticksOf(CUCKOO_WASP.bumpSeconds);
}

/** Moves the ball for one tick: straight on, and off each edge of the field it bounces, as a billiard ball. */
function roll(wasp: CuckooWasp, events: SimEvent[]): void {
  wasp.x += wasp.speedX * TICK_SECONDS;
  wasp.y += wasp.speedY * TICK_SECONDS;
  wasp.turn = rolled(
    wasp.turn,
    wasp.speedX * TICK_SECONDS,
    wasp.speedY * TICK_SECONDS,
    CUCKOO_WASP.ballRadius,
  );
  for (const hit of wasp.struck) hit.ticks -= 1;
  wasp.struck = wasp.struck.filter(({ ticks }) => ticks > 0);
  const maxX = FIELD.width / 2 - CUCKOO_WASP.ballRadius;
  const maxY = FIELD.height / 2 - CUCKOO_WASP.ballRadius;
  const offX = Math.abs(wasp.x) > maxX && wasp.x * wasp.speedX > 0;
  const offY = Math.abs(wasp.y) > maxY && wasp.y * wasp.speedY > 0;
  if (!offX && !offY) return;
  if (offX) wasp.speedX *= -CUCKOO_WASP.bounce;
  if (offY) wasp.speedY *= -CUCKOO_WASP.bounce;
  bumpCuckoo(wasp);
  events.push({
    type: "cuckoo-bounce",
    x: offX ? Math.sign(wasp.x) * (FIELD.width / 2) : wasp.x,
    y: offY ? Math.sign(wasp.y) * (FIELD.height / 2) : wasp.y,
  });
}

/** Moves one cuckoo wasp for one tick. */
export function moveCuckooWasp(
  state: GameState,
  wasp: CuckooWasp,
  group: CuckooWaspGroup,
  events: SimEvent[],
): void {
  wasp.clinkTicks += 1;
  const turn = CUCKOO_WASP.turnSpeed * TICK_SECONDS;
  switch (wasp.state) {
    case "waiting":
      if (wasp.stateTicks < wasp.delayTicks) return;
      setState(wasp, "entering");
      return;
    case "entering": {
      // Down in a spiral: a circle that gets smaller around a point that sinks to the curve.
      const part = Math.min(wasp.stateTicks / ticksOf(CUCKOO_WASP.entrySeconds), 1);
      const place = curvePlaceOf(group, wasp.slot, state.tick);
      const rest = (1 - part) * (1 - part);
      const angle = part * 2.5 * Math.PI;
      const x = place.x + Math.cos(angle) * 170 * rest * (wasp.slot % 2 === 0 ? 1 : -1);
      const y = place.y + (ABOVE_FIELD - place.y) * rest + Math.sin(angle) * 90 * rest;
      face(wasp, { x, y });
      wasp.x = x;
      wasp.y = y;
      if (part >= 1) setState(wasp, "gliding");
      return;
    }
    case "gliding":
      steer(wasp, curvePlaceOf(group, wasp.slot, state.tick), turn);
      fly(wasp, CUCKOO_WASP.flySpeed);
      return;
    case "aiming":
      if (!isLocked(wasp)) face(wasp, aimPointOf(state, wasp));
      if (wasp.stateTicks < ticksOf(CUCKOO_WASP.aimSeconds)) return;
      if (state.over === null) shootFan(state, wasp, events);
      setState(wasp, "gliding");
      return;
    case "balled":
      roll(wasp, events);
      wasp.ballTicks -= 1;
      if (wasp.ballTicks <= 0) openCuckoo(wasp, events);
      return;
    case "dizzy":
      wasp.speedX *= 0.985;
      wasp.speedY *= 0.985;
      // Seven shoots up: a dizzy one floats up until it is over him.
      wasp.x += wasp.speedX * TICK_SECONDS;
      wasp.y +=
        (wasp.speedY + (wasp.y < CUCKOO_WASP.riseTo ? CUCKOO_WASP.riseSpeed : 0)) * TICK_SECONDS;
      if (wasp.stateTicks < ticksOf(CUCKOO_WASP.dizzySeconds)) return;
      wasp.aimX = 0;
      wasp.aimY = 1;
      wasp.speedX = 0;
      wasp.speedY = 0;
      setState(wasp, "recovering");
      return;
    case "recovering": {
      const place = curvePlaceOf(group, wasp.slot, state.tick);
      steer(wasp, place, turn);
      fly(wasp, CUCKOO_WASP.flySpeed);
      if (Math.hypot(place.x - wasp.x, place.y - wasp.y) < 60 || wasp.stateTicks >= ticksOf(1.5))
        setState(wasp, "gliding");
      return;
    }
  }
}

/** Its fan: some splinters in its direction, with gaps between them. */
function shootFan(state: GameState, wasp: CuckooWasp, events: SimEvent[]): void {
  const middle = Math.atan2(wasp.aimY, wasp.aimX);
  const x = wasp.x + wasp.aimX * CUCKOO_WASP.radius;
  const y = wasp.y + wasp.aimY * CUCKOO_WASP.radius;
  for (let shard = 0; shard < CUCKOO_WASP.shards; shard++) {
    const angle = middle + (shard - (CUCKOO_WASP.shards - 1) / 2) * CUCKOO_WASP.shardAngle;
    state.drops.push({
      x,
      y,
      prevX: x,
      prevY: y,
      speedX: Math.cos(angle) * CUCKOO_WASP.shardSpeed,
      speedY: Math.sin(angle) * CUCKOO_WASP.shardSpeed,
      radius: CUCKOO_WASP.shardRadius,
      look: "shard",
    });
  }
  events.push({ type: "cuckoo-fan", x, y });
}

// The attacks.

/** The first fan comes after a time. */
export function firstCuckooAttack(): Countdown {
  return { ticks: ticksOf(CUCKOO_WASP.firstAttackSeconds) };
}

/** The fans come one after the other: the one that flew longest, and that is well over Seven, aims. */
export function startCuckooAttacks(state: GameState, free: CuckooWasp[]): void {
  if (state.over !== null) return;
  const attack = state.attacks.cuckoowasp;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  let ready: CuckooWasp | undefined;
  for (const wasp of free) {
    const rested =
      wasp.state === "gliding" &&
      wasp.stateTicks >= ticksOf(CUCKOO_WASP.restSeconds) &&
      wasp.y > state.player.y + 180;
    if (rested && wasp.stateTicks > (ready?.stateTicks ?? -1)) ready = wasp;
  }
  if (ready === undefined) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  setState(ready, "aiming");
  attack.ticks = ticksOf(CUCKOO_WASP.attackEverySeconds);
}
