import { ownStones } from "./friend-shots.ts";
import { LAMPS, SWITCHED, type LampPlan } from "../content/lamps.ts";
import { CHAMPAGNE_CORK } from "../content/weapons.ts";
import { arrivalLeft } from "./arrival.ts";
import { nightOf } from "./candles.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { GameState, Lamp } from "./state.ts";

// The lamps of the cellar (chapter 5): their way with the ground, their flares, and how bright each place is. The wave says
// which lamps there are (`Wave.lamps`): the sim does not know the form of the scene.

/** A lamp comes in and goes out this far over the edge: its light comes before it. */
const OUTSIDE = FIELD.height / 2 + LAMPS.radius;
const FLARE_TICKS = ticksOf(LAMPS.flareSeconds);
const REST_TICKS = ticksOf(LAMPS.restSeconds);
const OFF_TICKS = ticksOf(SWITCHED.restSeconds);

function lampAt(id: number, x: number, y: number, ball: Point | null = null): Lamp {
  const light = { flareTicks: 0, restTicks: 0, shine: 0, swingTicks: 0 };
  return { id, x, y, prevX: x, prevY: y, homeY: y, ball, ...light };
}

/** The lamp after the last one of a flight: it hangs in the next lane, `gap` over it. */
function nextLamp(last: Lamp | undefined, { first = 0, gap = LAMPS.gap }: LampPlan): Lamp {
  const id = (last?.id ?? 0) + 1;
  const side = first % 2 === 0 ? 1 : -1;
  const x = side * (LAMPS.lanes[(id - 1 + first) % LAMPS.lanes.length] ?? 0);
  return lampAt(id, x, last === undefined ? -FIELD.height / 2 + 90 : last.y + gap);
}

/** The lamps at the start of a wave with these lamps. */
export function firstLamps(plan: LampPlan | undefined): Lamp[] {
  if (plan === undefined) return [];
  if (plan.places !== null)
    return plan.places.map(({ x, y }, index) => lampAt(index + 1, x, y, plan.ball));
  const lamps: Lamp[] = [];
  while ((lamps.at(-1)?.y ?? -Infinity) < OUTSIDE) lamps.push(nextLamp(lamps.at(-1), plan));
  return lamps;
}

/** Moves the lamps for one tick: with the ground in a flight, and into the arena at its start. Flares end. */
export function moveLamps(state: GameState): void {
  const plan = state.wave.lamps;
  if (plan === undefined) return;
  if (state.wave.candles !== undefined) {
    state.lamps = candleLamps(state);
    return;
  }
  if (state.lamps.length === 0) state.lamps = firstLamps(plan);
  const still = plan.places !== null;
  // The floor of the mousetraps runs, and its lamps go with it.
  const { mousetraps } = state.wave;
  const speed = mousetraps === undefined ? LAMPS.groundSpeed : state.attacks.cricket.speed;
  // The arena comes with the ground (`arrival.ts`). In a new try, it is there at once.
  const coming = still && !state.round.again ? arrivalLeft(state.tick * TICK_SECONDS) : 0;
  for (const lamp of state.lamps) {
    lamp.prevX = lamp.x;
    lamp.prevY = lamp.y;
    lamp.y = still ? lamp.homeY + coming : lamp.y - speed * TICK_SECONDS;
    if (lamp.flareTicks > 0) {
      lamp.flareTicks -= 1;
      if (lamp.flareTicks === 0) lamp.restTicks = lamp.ball === null ? REST_TICKS : OFF_TICKS;
    } else if (lamp.restTicks > 0) lamp.restTicks -= 1;
    const grow = lamp.flareTicks > 0 ? 1 / SWITCHED.growSeconds : -1 / SWITCHED.fadeSeconds;
    lamp.shine = clamp(lamp.shine + grow * TICK_SECONDS, 0, 1);
    lamp.swingTicks = Math.max(lamp.swingTicks - 1, 0);
  }
  if (still) return;
  state.lamps = state.lamps.filter((lamp) => lamp.y > -OUTSIDE);
  const last = state.lamps.at(-1);
  if (last === undefined || last.y < OUTSIDE - (plan.gap ?? LAMPS.gap))
    state.lamps.push(nextLamp(last, plan));
}

/** The candles on the wheel are lamps: the larger the flame, the larger its light. At the end, all of them stand high. */
function candleLamps(state: GameState): Lamp[] {
  const { candles, finale } = state.attacks.hawkmoth;
  const high = finale?.phase === "blaze" ? 0.75 * smooth((finale.ticks * TICK_SECONDS) / 0.5) : 0;
  return candles.map(({ id, x, y, prevX, prevY, flame }) => ({
    ...{ id: id + 1, x, y, prevX, prevY, homeY: y, flareTicks: 0, restTicks: 0 },
    ...{ ball: null, shine: 0, swingTicks: 0 },
    glow: flame > 0 ? 0.6 + 0.45 * flame + high : 0,
  }));
}

/** How dark the floor is outside the light now. 0 in a place without lamps. With fewer candles on the wheel, it is darker. */
export function darkOf(state: GameState): number {
  const { lamps, candles } = state.wave;
  return candles === undefined ? (lamps?.dark ?? 0) : nightOf(state);
}

/** Makes a lamp flare, if it is ready: it does not flare and does not rest. */
export function flare(lamp: Lamp, events: SimEvent[]): void {
  if (lamp.flareTicks > 0 || lamp.restTicks > 0) return;
  lamp.flareTicks = FLARE_TICKS;
  events.push({ type: "lamp-flare", x: lamp.x, y: lamp.y });
}

/** Switches a lamp with a switch on, if its switch does not rest. The ball swings in any case. */
function pullBall(lamp: Lamp, ball: Point, events: SimEvent[]): void {
  if (lamp.swingTicks === 0) lamp.swingTicks = ticksOf(SWITCHED.swingSeconds);
  if (lamp.flareTicks > 0 || lamp.restTicks > 0) return;
  lamp.flareTicks = ticksOf(SWITCHED.seconds);
  events.push({ type: "lamp-switch", x: ball.x, y: ball.y, on: true });
}

/** Switches a lamp off. Its switch rests for some time. */
export function switchOff(lamp: Lamp, events: SimEvent[]): void {
  if (lamp.flareTicks === 0) return;
  lamp.flareTicks = 0;
  lamp.restTicks = OFF_TICKS;
  lamp.swingTicks = ticksOf(SWITCHED.swingSeconds);
  const { x, y } = lamp.ball ?? lamp;
  events.push({ type: "lamp-switch", x, y, on: false });
}

/**
 * The stones, the champagne corks and the bursts of the special weapons make the lamps flare. A lamp with a switch: they must
 * hit the ball at its cord. The stones and corks fly on.
 */
export function lampHits(state: GameState, events: SimEvent[]): void {
  for (const lamp of state.lamps) {
    if (lamp.glow !== undefined) continue;
    const { ball } = lamp;
    const at = ball ?? lamp;
    const reach = ball === null ? LAMPS.hitRadius : SWITCHED.hitRadius;
    const near = (thing: Point, radius: number) =>
      Math.hypot(thing.x - at.x, thing.y - at.y) < reach + radius;
    const hit =
      ownStones(state).some((seed) => near(seed, seed.radius)) ||
      state.specials.some((shot) => shot.cork !== undefined && near(shot, CHAMPAGNE_CORK.radius)) ||
      state.specialBursts.some((burst) => near(burst, LAMPS.burstReach * burst.size));
    if (!hit) continue;
    if (ball === null) flare(lamp, events);
    else pullBall(lamp, ball, events);
  }
}

/** The radius of the pool of light of a lamp now. */
export function lightRadius(lamp: Lamp): number {
  if (lamp.ball !== null) return SWITCHED.radius * smooth(lamp.shine);
  const { radius, flareRadius, restRadius, growSeconds, fadeSeconds } = LAMPS;
  if (lamp.glow !== undefined) return radius * lamp.glow;
  if (lamp.flareTicks > 0) {
    const grown = smooth(Math.min((FLARE_TICKS - lamp.flareTicks) / ticksOf(growSeconds), 1));
    const left = smooth(Math.min(lamp.flareTicks / ticksOf(fadeSeconds), 1));
    return Math.min(
      radius + (flareRadius - radius) * grown,
      restRadius + (flareRadius - restRadius) * left,
    );
  }
  // In its rest, the light grows slowly back to its first size.
  return radius - (radius - restRadius) * (lamp.restTicks / REST_TICKS);
}

/** How bright the light of a lamp is at this distance, from 0 to 1: full in the inner half, then softly down to nothing. */
export function lightOver(distance: number, radius: number): number {
  if (radius <= 0) return 0;
  return 1 - smooth(Math.min(Math.max((distance / radius - 0.5) / 0.5, 0), 1));
}

/**
 * How bright the lamps make a place, from 0 to 1. Without lamps, this is 0: by day, the insects that hate the light do not
 * care. With `flaring`, only the lamps that flare now count.
 */
export function lampLightAt(state: GameState, { x, y }: Point, flaring = false): number {
  let light = 0;
  for (const lamp of state.lamps) {
    if (flaring && lamp.flareTicks === 0) continue;
    light = Math.max(light, lightOver(Math.hypot(x - lamp.x, y - lamp.y), lightRadius(lamp)));
  }
  return light;
}

/** How bright a place is, from 0 (dark) to 1 (in the light of a lamp). A place with no lamps at all is bright. */
export function lightAt(state: GameState, x: number, y: number): number {
  return state.wave.lamps === undefined ? 1 : lampLightAt(state, { x, y });
}

/** True if the lamp is in the field: an enemy can go there. */
function inField(lamp: Lamp): boolean {
  return Math.abs(lamp.y) < FIELD.height / 2 - 40;
}

/** The lamp in the field that is nearest to a place, or null. With `flaring`, only a lamp that flares now. */
export function nearestLamp(state: GameState, from: Point, flaring = false): Lamp | null {
  let best: Lamp | null = null;
  let least = Infinity;
  for (const lamp of state.lamps) {
    if (!inField(lamp) || (flaring && lamp.flareTicks === 0)) continue;
    const distance = Math.hypot(lamp.x - from.x, lamp.y - from.y);
    if (distance >= least) continue;
    least = distance;
    best = lamp;
  }
  return best;
}
