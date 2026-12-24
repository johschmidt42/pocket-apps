import { ACORN_WEEVIL, type AcornWeevilGroup } from "../content/autumn-fliers.ts";
import { clamp, shortestTurn, smooth } from "./curves.ts";
import {
  aimAt,
  OUT_OF_FIELD,
  RETRY_SECONDS,
  setState,
  ticksOf,
  type Circle,
  type Countdown,
  type Heading,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { AcornWeevil, Enemy, GameState } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The acorn weevil ("Eichelbohrer", chapter 9): a top. It sticks its long snout into the ground and runs around it, faster
// and faster: a spiral of drops with a gap. Then its snout is stuck: it is weak. Some come on an acorn: the stones make it
// roll, and it bowls over the others (`autumn-bumps.ts`). See `ACORN_WEEVIL` in `content/autumn-fliers.ts`.

const {
  area: AREA,
  bore: BORE,
  spin: SPIN,
  stuck: STUCK,
  acorn: ACORN,
  sit: SIT,
  fallen: FALLEN,
} = ACORN_WEEVIL;
/** The acorn bounces off these edges. */
const EDGE = { x: FIELD.width / 2 - ACORN.radius, y: FIELD.height / 2 - ACORN.radius };
/** The places that it looks at before it takes the one with the most room. */
const TRIES = 7;

export const isAcornWeevil = (enemy: Enemy): enemy is AcornWeevil => enemy.kind === "acornweevil";

const between = ([from = 0, to = 0]: readonly number[], part: number) => from + (to - from) * part;

/** True while it sits on its acorn. */
export const isOnAcorn = ({ acorn }: AcornWeevil) => acorn > 0;

/** Adds the acorn weevils of a wave to the list. They wait over the top edge. */
export function addAcornWeevils(group: AcornWeevilGroup, enemies: Enemy[]): void {
  for (let index = 0; index < group.count; index++) {
    const phase = (index * 0.618 + 0.4) % 1;
    const x = (phase * 2 - 1) * AREA.x;
    const y = FIELD.height / 2 + OUT_OF_FIELD;
    const rides = index % ACORN.each === ACORN.each - 1;
    enemies.push({
      kind: "acornweevil",
      id: enemies.length + 1,
      x,
      y,
      prevX: x,
      prevY: y,
      hitPoints: ACORN_WEEVIL.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(0.2 + index * ACORN_WEEVIL.entryGapSeconds),
      gasTicks: 0,
      fromX: x,
      fromY: y,
      toX: x,
      // The acorns stand low in the area: then the others are over them.
      toY: rides ? AREA.bottom + 90 : AREA.top - ((index * 0.382) % 1) * 170,
      flightTicks: 1,
      tipX: 0,
      tipY: 0,
      angle: 0,
      side: index % 2 === 0 ? 1 : -1,
      sinceDrop: 0,
      gap: 0,
      acorn: rides ? ACORN.hitPoints : 0,
      speedX: 0,
      speedY: 0,
      rolled: 0,
      chargeTicks: ticksOf(ACORN.charge.firstSeconds),
      bowled: null,
      aimX: 0,
      aimY: -1,
    });
  }
}

/** The first hole of the wave. */
export function firstAcornWeevilAttack(): Countdown {
  return { ticks: ticksOf(SIT.firstSeconds) };
}

/** Its flight to a place. */
function flyTo(weevil: AcornWeevil, { x, y }: Point): void {
  weevil.fromX = weevil.x;
  weevil.fromY = weevil.y;
  weevil.toX = x;
  weevil.toY = y;
  const seconds = Math.hypot(x - weevil.x, y - weevil.y) / ACORN_WEEVIL.flight.speed;
  weevil.flightTicks = ticksOf(Math.max(seconds, ACORN_WEEVIL.flight.least));
  setState(weevil, "flying");
}

/** A place in the area with room around it: the best one of some tries. */
function freePlace(state: GameState, weevil: AcornWeevil): Point {
  const others = state.enemies.filter((enemy) => enemy !== weevil && isAcornWeevil(enemy));
  let best: Point = { x: weevil.toX, y: weevil.toY };
  let most = -1;
  const { near } = ACORN_WEEVIL;
  const seven = random(state) < near.share ? aimPointOf(state, weevil) : null;
  for (let index = 0; index < TRIES; index++) {
    const aside = random(state) * 2 - 1;
    const high = random(state);
    const place =
      seven === null
        ? { x: aside * AREA.x, y: AREA.bottom + high * (AREA.top - AREA.bottom) }
        : {
            x: clamp(seven.x + aside * near.aside, -AREA.x, AREA.x),
            y: clamp(seven.y + near.over + high * near.deep, AREA.bottom - 60, AREA.top),
          };
    const room = Math.min(
      ACORN_WEEVIL.apart,
      ...others.map(({ x, y }) => Math.hypot(place.x - x, place.y - y)),
    );
    if (room <= most) continue;
    most = room;
    best = place;
  }
  return best;
}

/** How high it is over the ground in its flight, from 0 to 1. `ticks` can be a part of a tick. */
export function heightOfWeevil(weevil: AcornWeevil, ticks = weevil.stateTicks): number {
  if (weevil.state !== "flying") return 0;
  return Math.sin(clamp(ticks / weevil.flightTicks, 0, 1) * Math.PI);
}

/** How deep its snout is in the ground, from 0 to 1. */
export function snoutIn(weevil: AcornWeevil, ticks = weevil.stateTicks): number {
  if (weevil.state === "boring") return smooth(ticks / ticksOf(BORE.seconds));
  return weevil.state === "spinning" || weevil.state === "stuck" ? 1 : 0;
}

/** Its body stands behind the tip of its snout, at its angle. */
function standAtTip(weevil: AcornWeevil): void {
  weevil.x = weevil.tipX + Math.cos(weevil.angle) * BORE.snout;
  weevil.y = weevil.tipY + Math.sin(weevil.angle) * BORE.snout;
  weevil.aimX = -Math.cos(weevil.angle);
  weevil.aimY = -Math.sin(weevil.angle);
}

/** The speed of the top, in radians in a second: slow first, then faster and faster. */
export function spinSpeed({ stateTicks }: Pick<AcornWeevil, "stateTicks">): number {
  const part = clamp(stateTicks / ticksOf(SPIN.seconds), 0, 1);
  return SPIN.slow + (SPIN.fast - SPIN.slow) * part ** 1.3;
}

/** One tick of the top: it runs around its tip, and it throws its drops away from there. */
function spin(state: GameState, weevil: AcornWeevil): void {
  const turn = spinSpeed(weevil) * TICK_SECONDS;
  weevil.angle += weevil.side * turn;
  weevil.gap += weevil.side * SPIN.drift * TICK_SECONDS;
  weevil.sinceDrop += turn;
  standAtTip(weevil);
  if (weevil.sinceDrop < SPIN.step) return;
  weevil.sinceDrop -= SPIN.step;
  const inGap = Math.abs(shortestTurn(weevil.gap, weevil.angle)) < SPIN.gap;
  if (inGap || state.drops.length >= SPIN.most) return;
  state.drops.push({
    ...{ x: weevil.x, y: weevil.y, prevX: weevil.x, prevY: weevil.y },
    speedX: Math.cos(weevil.angle) * SPIN.speed,
    speedY: Math.sin(weevil.angle) * SPIN.speed,
    radius: SPIN.radius,
  });
}

/** The top starts: the gap is a little beside Seven. He must move, and then follow it. */
function startSpin(state: GameState, weevil: AcornWeevil, events: SimEvent[]): void {
  const seven = aimPointOf(state, weevil);
  const toSeven = Math.atan2(seven.y - weevil.tipY, seven.x - weevil.tipX);
  weevil.gap = toSeven - weevil.side * SPIN.aside;
  weevil.sinceDrop = 0;
  setState(weevil, "spinning");
  events.push({ type: "weevil-spin", x: weevil.tipX, y: weevil.tipY });
}

/** The snout comes out of the ground with a plop: earth flies at Seven. */
function plop(state: GameState, weevil: AcornWeevil, events: SimEvent[]): void {
  const { shots, spread, speed, radius } = ACORN_WEEVIL.plop;
  const from = { x: weevil.tipX, y: weevil.tipY };
  const seven = aimPointOf(state, weevil);
  const middle = Math.atan2(seven.y - from.y, seven.x - from.x);
  for (let index = 0; index < shots; index++) {
    const angle = middle + (index - (shots - 1) / 2) * spread;
    state.drops.push({
      ...{ ...from, prevX: from.x, prevY: from.y },
      speedX: Math.cos(angle) * speed,
      speedY: Math.sin(angle) * speed,
      radius,
    });
  }
  events.push({ type: "weevil-free", ...from });
}

/** The acorn rolls on for one tick, bounces off the edges and gets slower. */
function roll(weevil: AcornWeevil, events: SimEvent[]): void {
  weevil.x += weevil.speedX * TICK_SECONDS;
  weevil.y += weevil.speedY * TICK_SECONDS;
  const speed = Math.hypot(weevil.speedX, weevil.speedY);
  weevil.rolled += speed * TICK_SECONDS;
  const slower = 1 - ACORN.drag * TICK_SECONDS;
  weevil.speedX *= slower;
  weevil.speedY *= slower;
  const atSide = Math.abs(weevil.x) > EDGE.x && weevil.speedX * weevil.x > 0;
  const atEnd = Math.abs(weevil.y) > EDGE.y && weevil.speedY * weevil.y > 0;
  if (atSide) weevil.speedX *= -ACORN.bounce;
  if (atEnd) weevil.speedY *= -ACORN.bounce;
  if (atSide || atEnd) {
    weevil.bowled = null;
    events.push({ type: "weevilacorn-bounce", x: weevil.x, y: weevil.y });
  }
  // It runs on the acorn as on a barrel: its head shows the way.
  aimAt(weevil, { x: weevil.x + weevil.speedX, y: weevil.y + weevil.speedY });
  if (speed > ACORN.standing) return;
  weevil.speedX = 0;
  weevil.speedY = 0;
  weevil.bowled = null;
  setState(weevil, "riding");
}

/** It stands on its acorn and walks it back to its place. Then it rolls at Seven again. */
function ride(state: GameState, weevil: AcornWeevil, events: SimEvent[]): void {
  const dx = weevil.toX - weevil.x;
  const dy = weevil.toY - weevil.y;
  const far = Math.hypot(dx, dy);
  if (far > 2) {
    const inside = weevil.y < EDGE.y;
    const step = Math.min(ACORN.walk * (inside ? 1 : 2.4) * TICK_SECONDS, far);
    weevil.x += (dx / far) * step;
    weevil.y += (dy / far) * step;
    weevil.rolled += step;
  }
  aimAt(weevil, aimPointOf(state, weevil));
  weevil.chargeTicks -= 1;
  if (weevil.chargeTicks > 0 || weevil.y > EDGE.y) return;
  setState(weevil, "aiming");
  events.push({ type: "weevilacorn-aim", x: weevil.x, y: weevil.y });
}

/** The acorn rolls at Seven. */
function charge(state: GameState, weevil: AcornWeevil, events: SimEvent[]): void {
  weevil.speedX = weevil.aimX * ACORN.charge.speed;
  weevil.speedY = weevil.aimY * ACORN.charge.speed;
  weevil.chargeTicks = ticksOf(between(ACORN.charge.everySeconds, random(state)));
  weevil.bowled = null;
  setState(weevil, "rolling");
  events.push({ type: "weevilacorn-roll", x: weevil.x, y: weevil.y });
}

/** Moves one acorn weevil for one tick. */
export function moveAcornWeevil(
  state: GameState,
  weevil: AcornWeevil,
  _group: AcornWeevilGroup,
  events: SimEvent[],
): void {
  switch (weevil.state) {
    case "waiting":
      if (weevil.stateTicks < weevil.delayTicks) return;
      if (isOnAcorn(weevil)) setState(weevil, "riding");
      else flyTo(weevil, { x: weevil.toX, y: weevil.toY });
      return;
    case "flying": {
      const part = smooth(weevil.stateTicks / weevil.flightTicks);
      weevil.x = weevil.fromX + (weevil.toX - weevil.fromX) * part;
      weevil.y = weevil.fromY + (weevil.toY - weevil.fromY) * part;
      aimAt(weevil, { x: weevil.toX, y: weevil.toY });
      if (weevil.stateTicks < weevil.flightTicks) return;
      setState(weevil, "sitting");
      events.push({ type: "weevil-land", x: weevil.x, y: weevil.y });
      return;
    }
    case "sitting":
      aimAt(weevil, aimPointOf(state, weevil));
      return;
    case "boring":
      if (weevil.stateTicks >= ticksOf(BORE.seconds)) startSpin(state, weevil, events);
      return;
    case "spinning":
      spin(state, weevil);
      if (weevil.stateTicks < ticksOf(SPIN.seconds)) return;
      setState(weevil, "stuck");
      events.push({ type: "weevil-stuck", x: weevil.tipX, y: weevil.tipY });
      return;
    case "stuck":
      if (weevil.stateTicks < ticksOf(STUCK.seconds)) return;
      plop(state, weevil, events);
      flyTo(weevil, freePlace(state, weevil));
      return;
    case "fallen":
      if (weevil.stateTicks >= ticksOf(FALLEN.seconds)) flyTo(weevil, freePlace(state, weevil));
      return;
    case "riding":
      ride(state, weevil, events);
      return;
    case "aiming":
      // Its aim follows Seven for the first half of the warning.
      if (weevil.stateTicks < ticksOf(ACORN.charge.warnSeconds) / 2)
        aimAt(weevil, aimPointOf(state, weevil));
      if (weevil.stateTicks >= ticksOf(ACORN.charge.warnSeconds)) charge(state, weevil, events);
      return;
    case "rolling":
      roll(weevil, events);
      return;
  }
}

/** When it is time, the next one that sits puts its snout into the ground. */
export function startAcornWeevilAttacks(
  state: GameState,
  free: AcornWeevil[],
  _group: AcornWeevilGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.acornweevil;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const busy = free.filter(({ state: now }) => now === "boring" || now === "spinning").length;
  // The one that sits longest is the next one.
  const next = free
    .filter((weevil) => weevil.state === "sitting")
    .toSorted((one, other) => other.stateTicks - one.stateTicks)[0];
  if (next === undefined || busy >= SIT.most) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  attack.ticks = ticksOf(free.length <= SIT.fewFrom ? SIT.fewSeconds : SIT.everySeconds);
  next.tipX = next.x + next.aimX * BORE.snout;
  next.tipY = next.y + next.aimY * BORE.snout;
  next.angle = Math.atan2(-next.aimY, -next.aimX);
  setState(next, "boring");
  events.push({ type: "weevil-bore", x: next.tipX, y: next.tipY });
}

/** It falls on its back: something bowled it over, or its acorn broke. */
export function topple(weevil: AcornWeevil): void {
  setState(weevil, "fallen");
}

/** A shot pushes the acorn away from it. The side of the shot counts more: the player can steer the acorn. */
export function pushAcorn(
  weevil: AcornWeevil,
  from: Point,
  damage: number,
  events: SimEvent[],
): void {
  if (!isOnAcorn(weevil) || weevil.y > EDGE.y + 10) return;
  const dx = (weevil.x - from.x) * ACORN.aside;
  const dy = weevil.y - from.y;
  const far = Math.max(Math.hypot(dx, dy), 1);
  const push = damage * ACORN.push;
  weevil.speedX += (dx / far) * push;
  weevil.speedY += (dy / far) * push;
  const speed = Math.hypot(weevil.speedX, weevil.speedY);
  if (speed > ACORN.fastest) {
    weevil.speedX *= ACORN.fastest / speed;
    weevil.speedY *= ACORN.fastest / speed;
  }
  if (weevil.state === "rolling" || speed < ACORN.standing) return;
  weevil.bowled = null;
  setState(weevil, "rolling");
  events.push({ type: "weevilacorn-roll", x: weevil.x, y: weevil.y });
}

/** The acorn takes the hit. Returns true if it did. An empty acorn breaks: the weevil falls on its back. */
export function hitAcorn(weevil: AcornWeevil, damage: number, events: SimEvent[]): boolean {
  if (!isOnAcorn(weevil)) return false;
  weevil.acorn = Math.max(weevil.acorn - damage, 0);
  if (weevil.acorn > 0) {
    events.push({ type: "weevilacorn-hit", x: weevil.x, y: weevil.y });
    return true;
  }
  events.push({ type: "weevilacorn-break", x: weevil.x, y: weevil.y });
  topple(weevil);
  return true;
}

/** The damage of a hit: less on the fast top, more while its snout is stuck and while it lies on its back. */
export function acornWeevilDamage({ state }: AcornWeevil, damage: number): number {
  switch (state) {
    case "spinning":
      return damage * SPIN.damage;
    case "stuck":
      return damage * STUCK.damage;
    case "fallen":
      return damage * FALLEN.damage;
    case "waiting":
    case "flying":
    case "sitting":
    case "boring":
    case "riding":
    case "aiming":
    case "rolling":
      return damage;
  }
}

/** The line of its acorn while it rolls at Seven, or warns. */
export function lineOfAcorn(weevil: AcornWeevil): Heading | null {
  return weevil.state === "aiming" || weevil.state === "rolling" ? weevil : null;
}

/** The shapes of the acorn that a stone finds: it is wider than the weevil. */
export function acornTargets(weevil: AcornWeevil): Circle[] {
  return isOnAcorn(weevil) ? [{ x: weevil.x, y: weevil.y, radius: ACORN.radius }] : [];
}
