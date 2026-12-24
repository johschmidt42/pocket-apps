import { CRANE_FLY, CRANE_FLY_LEGS, type CraneFlyGroup } from "../content/ivy-guests.ts";
import { clamp, shortestTurn, smooth } from "./curves.ts";
import {
  ABOVE_FIELD,
  RETRY_SECONDS,
  rowX,
  setState,
  ticksOf,
  type Circle,
  type Countdown,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { CraneFly, Enemy, GameState, ShedLeg } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The crane fly ("Schnake", chapter 9): it dances up and down through the field on six very long legs. A hit takes a leg, not
// its life. The leg falls to the floor, twitches there and kicks out drops. With each lost leg, the fly is lighter and faster.
// A stone on its body kills it at once. See `CRANE_FLY` in `content/ivy-guests.ts`.

const { leg: LEG, dance: DANCE, shake: SHAKE, bare: BARE, shed: SHED } = CRANE_FLY;
const LEGS = Array.from({ length: CRANE_FLY_LEGS }, (_, index) => index);
const FALL_TICKS = ticksOf(SHED.fallSeconds);
const LIFE_TICKS = ticksOf(SHED.lifeSeconds);
const KICK_TICKS = ticksOf(SHED.kickSeconds);
const FADE_TICKS = ticksOf(SHED.fadeSeconds);
/** With more shots in the field, the legs on the floor kick without drops. */
const MOST_DROPS = 80;
/** The knee of a leg on the floor is this far out of its line. */
const KNEE = 15;

export const isCraneFly = (enemy: Enemy): enemy is CraneFly => enemy.kind === "cranefly";

/** Adds the crane flies of a wave to the list. They wait over the top edge. */
export function addCraneFlies(group: CraneFlyGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const x = rowX(group.count, 0.78, slot);
    enemies.push({
      kind: "cranefly",
      id: enemies.length + 1,
      ...{ x, y: ABOVE_FIELD, prevX: x, prevY: ABOVE_FIELD, hitPoints: CRANE_FLY.hitPoints },
      ...{ state: "waiting", stateTicks: 0, gasTicks: 0 },
      delayTicks: ticksOf(0.2 + ((slot * 3) % group.count) * CRANE_FLY.entryGapSeconds),
      legs: LEGS.map(() => true),
      homeX: x,
      homeY: group.top - (slot % 2) * 90,
      phase: (slot * 0.382) % 1,
      ...{ danceSeconds: 0, way: -1, hopX: 0, hopY: 0, graceTicks: 0, struck: null },
      ...{ aimX: 0, aimY: -1 },
    });
  }
}

export function firstCraneFlyAttack(): Countdown {
  return { ticks: ticksOf(SHAKE.firstSeconds) };
}

/** The number of the legs that a crane fly has left. */
export function legsLeft({ legs }: Pick<CraneFly, "legs">): number {
  return legs.filter(Boolean).length;
}

/** The direction of a leg from the body, in radians. */
export function legAngle(fly: Pick<CraneFly, "aimX" | "aimY">, leg: number): number {
  const side = leg < CRANE_FLY_LEGS / 2 ? 1 : -1;
  const turn = LEG.angles[leg % (CRANE_FLY_LEGS / 2)] ?? 0;
  return Math.atan2(fly.aimY, fly.aimX) - side * turn;
}

/** A point of a leg: `part` 0 is the body, 1 is its foot. */
function onLeg(fly: CraneFly, leg: number, part: number): Point {
  const angle = legAngle(fly, leg);
  return {
    x: fly.x + Math.cos(angle) * LEG.reach * part,
    y: fly.y + Math.sin(angle) * LEG.reach * part,
  };
}

/** Where a stone finds the legs of a crane fly. Just after it lost one, no stone finds the next one. */
export function legTargets(fly: CraneFly): Circle[] {
  if (fly.graceTicks > 0) return [];
  return LEGS.filter((leg) => fly.legs[leg]).flatMap((leg) =>
    [0.42, 0.68, 0.94].map((part) => ({ ...onLeg(fly, leg, part), radius: LEG.hitRadius })),
  );
}

/** The place of the dance around its middle, with a small tumble on top. */
function danceAt(fly: CraneFly): Point {
  const time = (fly.danceSeconds * DANCE.perSecond + fly.phase) * Math.PI * 2;
  return {
    x: DANCE.sway * Math.sin(time * 0.53 + fly.phase * 5) + 13 * Math.sin(time * 3.7),
    y: DANCE.rise * Math.sin(time) + 11 * Math.sin(time * 4.9 + 1),
  };
}

/** The dance starts (again) at the place where the fly is now. */
function startDance(fly: CraneFly): void {
  const at = danceAt(fly);
  fly.homeX = fly.x - at.x;
  fly.homeY = fly.y - at.y;
  setState(fly, "dancing");
}

/** One tick of the dance, at a part of its speed. */
function dance(state: GameState, fly: CraneFly, group: CraneFlyGroup, share: number): void {
  const fast = share * (1 + DANCE.faster * (CRANE_FLY_LEGS - legsLeft(fly)));
  fly.danceSeconds += TICK_SECONDS * fast;
  fly.homeY += fly.way * DANCE.sink * fast * TICK_SECONDS;
  if (fly.homeY < DANCE.bottom) fly.way = 1;
  if (fly.homeY > group.top) fly.way = -1;
  const room = FIELD.width / 2 - DANCE.sway - 60;
  const drawn = aimPointOf(state, fly).x - fly.homeX;
  fly.homeX += clamp(drawn, -DANCE.drawn, DANCE.drawn) * TICK_SECONDS;
  fly.homeX += (clamp(fly.homeX, -room, room) - fly.homeX) * TICK_SECONDS * 2;
  const at = danceAt(fly);
  fly.x = clamp(fly.homeX + at.x, state.field.left + 40, state.field.right - 40);
  fly.y = Math.min(fly.homeY + at.y, state.field.top + 60);
  // It tumbles: its head hangs down to Seven, and swings from side to side.
  const swing = Math.sin(fly.danceSeconds * 3.1 + fly.phase * 6) * 0.55;
  fly.aimX = Math.sin(swing);
  fly.aimY = -Math.cos(swing);
}

/** The feet throw drops: one from each leg that is left. */
function shakeDrops(state: GameState, fly: CraneFly, events: SimEvent[]): void {
  for (const leg of LEGS) {
    if (fly.legs[leg] !== true) continue;
    const angle = legAngle(fly, leg);
    const foot = onLeg(fly, leg, 1);
    state.drops.push({
      ...{ ...foot, prevX: foot.x, prevY: foot.y, radius: SHAKE.radius },
      ...{ speedX: Math.cos(angle) * SHAKE.speed, speedY: Math.sin(angle) * SHAKE.speed },
    });
  }
  events.push({ type: "cranefly-shake", x: fly.x, y: fly.y });
}

/** Without a leg, it darts at Seven: it turns to him only slowly. */
function dart(state: GameState, fly: CraneFly): void {
  const seven = aimPointOf(state, fly);
  const now = Math.atan2(fly.aimY, fly.aimX);
  const most = BARE.turn * TICK_SECONDS;
  const wanted = Math.atan2(seven.y - fly.y, seven.x - fly.x);
  const angle = now + clamp(shortestTurn(now, wanted), -most, most);
  fly.aimX = Math.cos(angle);
  fly.aimY = Math.sin(angle);
  // It wobbles across its way.
  const wobble = Math.sin(fly.stateTicks * 0.11) * 150;
  fly.x += (fly.aimX * BARE.speed - fly.aimY * wobble) * TICK_SECONDS;
  fly.y += (fly.aimY * BARE.speed + fly.aimX * wobble) * TICK_SECONDS;
  fly.x = clamp(fly.x, state.field.left + 30, state.field.right - 30);
  fly.y = clamp(fly.y, state.field.bottom + 30, state.field.top - 30);
  if (fly.stateTicks >= ticksOf(BARE.seconds)) startDance(fly);
}

/** The hop after a lost leg: away from the hit. */
function hop(fly: CraneFly): void {
  if (fly.graceTicks <= 0) return;
  const part = 1 / ticksOf(LEG.grace);
  fly.homeX += fly.hopX * part;
  fly.homeY += fly.hopY * part;
  fly.graceTicks -= 1;
}

/** Moves one crane fly for one tick. */
export function moveCraneFly(
  state: GameState,
  fly: CraneFly,
  group: CraneFlyGroup,
  events: SimEvent[],
): void {
  fly.struck = null;
  hop(fly);
  switch (fly.state) {
    case "waiting":
      if (fly.stateTicks >= fly.delayTicks) setState(fly, "entering");
      return;
    case "entering": {
      const part = fly.stateTicks / ticksOf(CRANE_FLY.entrySeconds);
      const at = danceAt(fly);
      fly.x = fly.homeX + at.x;
      fly.y = ABOVE_FIELD + (fly.homeY + at.y - ABOVE_FIELD) * smooth(part);
      if (part >= 1) setState(fly, "dancing");
      return;
    }
    case "dancing":
      dance(state, fly, group, 1);
      return;
    case "spreading":
      dance(state, fly, group, 0.25);
      if (fly.stateTicks < ticksOf(SHAKE.warnSeconds)) return;
      shakeDrops(state, fly, events);
      setState(fly, "dancing");
      return;
    case "darting":
      dart(state, fly);
      return;
  }
}

/** In turns, a fly shakes its feet. One without a leg darts at Seven. */
export function startCraneFlyAttacks(
  state: GameState,
  free: CraneFly[],
  _group: CraneFlyGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.cranefly;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const seven = aimPointOf(state, null);
  // Not right over Seven: the drops of its feet would come out of nowhere.
  const ready = free.filter(
    (fly) =>
      fly.state === "dancing" &&
      fly.y < FIELD.height / 2 - 40 &&
      Math.hypot(fly.x - seven.x, fly.y - seven.y) > 190,
  );
  const next = ready[Math.floor(random(state) * ready.length)];
  if (next === undefined) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  attack.ticks = ticksOf(SHAKE.everySeconds);
  if (legsLeft(next) === 0) {
    setState(next, "darting");
    events.push({ type: "cranefly-dart", x: next.x, y: next.y });
    return;
  }
  setState(next, "spreading");
  events.push({ type: "cranefly-spread", x: next.x, y: next.y });
}

/** What a stone (or another weapon with a place) hits: the thin body, or the nearest leg. */
export function strikeCraneFly(fly: CraneFly, from: Point): void {
  if (Math.hypot(from.x - fly.x, from.y - fly.y) < CRANE_FLY.radius + 9) {
    fly.struck = "body";
    return;
  }
  const farOf = (leg: number) =>
    Math.min(
      ...[0.42, 0.68, 0.94].map((part) => {
        const at = onLeg(fly, leg, part);
        return Math.hypot(from.x - at.x, from.y - at.y);
      }),
    );
  fly.struck =
    LEGS.filter((leg) => fly.legs[leg]).toSorted((one, other) => farOf(one) - farOf(other))[0] ??
    "body";
}

/** The leg takes the hit: it comes off and falls into the field, and the fly hops away. Returns true if a leg took it. */
export function throwOffLeg(state: GameState, fly: CraneFly, events: SimEvent[]): boolean {
  const { struck } = fly;
  if (typeof struck !== "number") return false;
  fly.struck = null;
  fly.legs[struck] = false;
  const angle = legAngle(fly, struck);
  const at = onLeg(fly, struck, 0.5);
  const side = Math.cos(angle) >= 0 ? 1 : -1;
  state.shedLegs.push({
    id: state.nextId,
    ...{ x: at.x, y: at.y, prevX: at.x, prevY: at.y, angle, prevAngle: angle },
    spin: side * (3 + 4 * random(state)),
    speedX: side * (20 + 60 * random(state)),
    bend: side,
    ticks: 0,
  });
  state.nextId += 1;
  if (state.shedLegs.length > SHED.most) state.shedLegs.shift();
  fly.hopX = -Math.cos(angle) * CRANE_FLY.hop;
  fly.hopY = -Math.sin(angle) * CRANE_FLY.hop * 0.6;
  fly.graceTicks = ticksOf(LEG.grace);
  events.push({ type: "cranefly-leg", x: at.x, y: at.y });
  return true;
}

/** A hit on the body between the legs kills the fly at once. */
export function hurtCraneFly(fly: CraneFly): void {
  if (fly.struck === "body") fly.hitPoints = 0;
}

/** The hip, the knee and the foot of a leg on the floor. `alpha`: between the last tick (0) and now (1). */
export function shedLegPoints(leg: ShedLeg, alpha = 1): [Point, Point, Point] {
  const angle = leg.prevAngle + (leg.angle - leg.prevAngle) * alpha;
  const x = leg.prevX + (leg.x - leg.prevX) * alpha;
  const y = leg.prevY + (leg.y - leg.prevY) * alpha;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [
    { x: x - cos * SHED.half, y: y - sin * SHED.half },
    { x: x - sin * KNEE * leg.bend, y: y + cos * KNEE * leg.bend },
    { x: x + cos * SHED.half, y: y + sin * SHED.half },
  ];
}

/** How near the next kick of a leg is, from 0 to 1 (now). It gets pink before it kicks. */
export function kickWarning({ ticks }: Pick<ShedLeg, "ticks">): number {
  const lying = ticks - FALL_TICKS;
  if (lying < 0 || ticks > LIFE_TICKS - FADE_TICKS) return 0;
  const left = KICK_TICKS - (lying % KICK_TICKS);
  return clamp(1 - left / ticksOf(SHED.warnSeconds), 0, 1);
}

/** How clear a leg is, from 0 to 1: at its end it fades. */
export function shedLegClear({ ticks }: Pick<ShedLeg, "ticks">): number {
  return clamp((LIFE_TICKS - ticks) / FADE_TICKS, 0, 1);
}

/** A leg kicks: it jumps and turns, and drops fly from its foot. */
function kick(state: GameState, leg: ShedLeg, events: SimEvent[]): void {
  leg.spin = (random(state) < 0.5 ? -1 : 1) * (6 + 4 * random(state));
  leg.speedX = (random(state) - 0.5) * 260;
  const [, , foot] = shedLegPoints(leg);
  events.push({ type: "cranefly-kick", x: foot.x, y: foot.y });
  if (state.drops.length >= MOST_DROPS) return;
  for (let index = 0; index < SHED.drops; index++) {
    const angle = leg.angle + (index - (SHED.drops - 1) / 2) * 0.6;
    state.drops.push({
      ...{ ...foot, prevX: foot.x, prevY: foot.y, radius: SHED.dropRadius },
      ...{ speedX: Math.cos(angle) * SHED.dropSpeed, speedY: Math.sin(angle) * SHED.dropSpeed },
    });
  }
}

/** Moves the legs that the crane flies threw off. */
export function moveShedLegs(state: GameState, events: SimEvent[]): void {
  if (state.shedLegs.length === 0) return;
  for (const leg of state.shedLegs) {
    leg.prevX = leg.x;
    leg.prevY = leg.y;
    leg.prevAngle = leg.angle;
    leg.ticks += 1;
    const falling = leg.ticks < FALL_TICKS;
    leg.x += leg.speedX * TICK_SECONDS;
    leg.y -= (falling ? SHED.fall : SHED.drift) * TICK_SECONDS;
    leg.angle += leg.spin * TICK_SECONDS;
    if (falling) continue;
    // On the floor, it soon lies still again.
    const slower = Math.exp(-7 * TICK_SECONDS);
    leg.spin *= slower;
    leg.speedX *= slower;
    const lying = leg.ticks - FALL_TICKS;
    if (lying > 0 && lying % KICK_TICKS === 0 && leg.ticks < LIFE_TICKS - FADE_TICKS)
      kick(state, leg, events);
  }
  state.shedLegs = state.shedLegs.filter(
    (leg) => leg.ticks < LIFE_TICKS && leg.y > -FIELD.height / 2 - 70,
  );
}

/** The distance of a point from the line between two points. */
function farFromLine(point: Point, from: Point, to: Point): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const part = clamp(
    ((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy),
    0,
    1,
  );
  return Math.hypot(point.x - from.x - dx * part, point.y - from.y - dy * part);
}

/** The distance of a point from a leg on the floor. */
export function farFromLeg(point: Point, leg: ShedLeg): number {
  const [hip, knee, foot] = shedLegPoints(leg);
  return Math.min(farFromLine(point, hip, knee), farFromLine(point, knee, foot));
}

/** True if a leg on the floor touches Seven. While it comes off and while it fades, it does not hurt. */
export function shedLegsHurt(state: GameState, reach: number): boolean {
  return state.shedLegs.some(
    (leg) =>
      leg.ticks > ticksOf(0.15) &&
      leg.ticks < LIFE_TICKS - FADE_TICKS &&
      farFromLeg(state.player, leg) < SHED.width / 2 + reach,
  );
}
