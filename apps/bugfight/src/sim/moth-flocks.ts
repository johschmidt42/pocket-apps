import { LAMPS } from "../content/lamps.ts";
import { MEAL_MOTH, type MealmothGroup } from "../content/lightfolk.ts";
import { clamp } from "./curves.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { ageDust } from "./moth-dust.ts";
import { random } from "./random.ts";
import type { GameState, Lamp, Mealmoth, MothFlock } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The flocks of the meal moths ("Dörrobstmotte", chapter 5): which lamp a flock circles, which light draws a moth, and the
// attacks. `mealmoths.ts` moves each moth. See `MEAL_MOTH` in `content/lightfolk.ts`.

/** A flock circles its lamp at most this far to the side and this high: the moths stay in the field, in reach. */
const AREA = { x: 640, highest: 325 };
/** A lamp up to this height is a light for the flocks: its glow comes over the top edge before it. */
const HIGHEST_LAMP = 560;
/** The choice of a lamp: a lamp with enough flocks, or one that rests after a flare, is as far as this much more way. */
const CROWDED = 700;
const RESTING = 260;
/** A flock leaves a lamp only when it is this far under `lowestLamp`: it does not hop back and forth. */
const PATIENCE = 60;
/** The slowest moth turns to a flare after this time. */
const SLOWEST_SECONDS = 0.3;
/** From this many moths on, a flare that draws them has its own sound. */
const MANY = 3;

/** The number of flocks of a group. */
export function flocksOf(group: MealmothGroup): number {
  return Math.max(Math.round(group.count / MEAL_MOTH.inFlock), 1);
}

/** The attacks at the start of a wave. */
export function firstMothAttack(): GameState["attacks"]["mealmoth"] {
  return { ticks: ticksOf(MEAL_MOTH.firstAttackSeconds), flocks: [], dust: [], nextDust: 1 };
}

/** The flock with this number, or `undefined` before its first tick. */
export function flockOf(state: GameState, number: number): MothFlock | undefined {
  return state.attacks.mealmoth.flocks.find((flock) => flock.number === number);
}

/** The name of the light in the eyes of the leader of a flock, beside the ids of the lamps. */
const moonOf = (flock: MothFlock) => -1 - flock.number;

/** The light with this name: a lamp, or the leader of a flock. `flaring`: it draws moths now. Null if it is gone. */
export function lightOf(state: GameState, lure: number): (Point & { flaring: boolean }) | null {
  if (lure < 0) {
    const flock = flockOf(state, -1 - lure);
    return flock === undefined ? null : { x: flock.x, y: flock.y, flaring: flock.flareTicks > 0 };
  }
  const lamp = state.lamps.find(({ id }) => id === lure);
  return lamp === undefined ? null : { x: lamp.x, y: lamp.y, flaring: lamp.flareTicks > 0 };
}

/** The way of a flock without a lamp: a wide figure of eight. Each flock is on another part of it. */
function wayOf(group: MealmothGroup, number: number, tick: number): Point {
  const { way } = MEAL_MOTH.moon;
  const turn = tick * TICK_SECONDS * way.turn + (number / flocksOf(group)) * 2 * Math.PI;
  return { x: way.x * Math.sin(turn), y: group.top + way.y * Math.sin(2 * turn) };
}

/** The best lamp for a flock: near, high enough, and not full of other flocks. */
function chooseLamp(state: GameState, flock: MothFlock): Lamp | undefined {
  const others = state.attacks.mealmoth.flocks.filter((other) => other !== flock);
  const cost = (lamp: Lamp) =>
    Math.hypot(lamp.x - flock.x, Math.min(lamp.y, AREA.highest) - flock.y) +
    (others.filter((other) => other.lamp === lamp.id).length >= MEAL_MOTH.atLamp ? CROWDED : 0) +
    (lamp.flareTicks > 0 || lamp.restTicks > 0 ? RESTING : 0);
  const fits = state.lamps.filter(
    ({ y }) => y > MEAL_MOTH.lowestLamp + PATIENCE && y < HIGHEST_LAMP,
  );
  return fits.toSorted((one, other) => cost(one) - cost(other))[0] ?? state.lamps.at(-1);
}

/** The flock goes with its light: its lamp, or its way. */
function followLight(state: GameState, group: MealmothGroup, flock: MothFlock): void {
  if (state.wave.lamps === undefined) {
    flock.lamp = null;
    Object.assign(flock, wayOf(group, flock.number, state.tick));
    return;
  }
  let lamp = state.lamps.find(({ id }) => id === flock.lamp);
  if (lamp === undefined || (lamp.y < MEAL_MOTH.lowestLamp && flock.phase === "roaming"))
    lamp = chooseLamp(state, flock);
  if (lamp === undefined) return;
  flock.lamp = lamp.id;
  flock.x = clamp(lamp.x, -AREA.x, AREA.x);
  flock.y = Math.min(lamp.y, AREA.highest);
}

/** The light goes on: the number of the moths that it draws, for its sound. */
function callMoths(light: Point, reach: number, moths: Mealmoth[], events: SimEvent[]): void {
  const count = moths.filter((moth) => isDrawn(moth, light, reach)).length;
  if (count >= MANY) events.push({ type: "moth-lure", x: light.x, y: light.y, count });
}

/** True if the light can draw this moth: it is near, and it did not just come out of another flare. */
function isDrawn(moth: Mealmoth, light: Point, reach: number): boolean {
  return (
    moth.state !== "waiting" &&
    moth.state !== "lured" &&
    moth.fullTicks === 0 &&
    Math.hypot(moth.x - light.x, moth.y - light.y) < reach
  );
}

/** The flares draw the moths around them, also out of an attack. The far-sighted ones turn first. */
function lure(state: GameState, moths: Mealmoth[], events: SimEvent[]): void {
  const flareTicks = ticksOf(LAMPS.flareSeconds);
  const moonTicks = ticksOf(MEAL_MOTH.moon.seconds);
  const lights = [
    ...state.lamps.map((lamp) => ({
      name: lamp.id,
      ...{ x: lamp.x, y: lamp.y },
      since: flareTicks - lamp.flareTicks,
      flaring: lamp.flareTicks > 0,
      reach: MEAL_MOTH.flare.reach,
    })),
    ...state.attacks.mealmoth.flocks.map((flock) => ({
      name: moonOf(flock),
      ...{ x: flock.x, y: flock.y },
      since: moonTicks - flock.flareTicks,
      flaring: flock.flareTicks > 0,
      reach: MEAL_MOTH.moon.reach,
    })),
  ];
  for (const light of lights) {
    if (!light.flaring) continue;
    if (light.since === 1) callMoths(light, light.reach, moths, events);
    for (const moth of moths) {
      if (moth.moon || light.since < moth.phase * ticksOf(SLOWEST_SECONDS)) continue;
      if (!isDrawn(moth, light, light.reach)) continue;
      setState(moth, "lured");
      moth.lure = light.name;
    }
  }
}

/** The flock lines up: the place where its line starts, and its way through the place of Seven. */
function startLine(state: GameState, flock: MothFlock, moths: Mealmoth[]): void {
  const target = aimPointOf(state, null);
  const dx = target.x - flock.x;
  const dy = target.y - flock.y;
  const far = Math.max(Math.hypot(dx, dy), 1);
  const { radius } = MEAL_MOTH.gather;
  moths.forEach((moth, index) => {
    setState(moth, "diving");
    moth.delayTicks = index * ticksOf(MEAL_MOTH.line.gapSeconds);
    moth.wayX = dx / far;
    moth.wayY = dy / far;
    moth.lineX = flock.x + moth.wayX * radius;
    moth.lineY = flock.y + moth.wayY * radius;
  });
}

/** One tick of the attack of a flock: it winds up, then its moths fly off in a line. */
function attack(state: GameState, flock: MothFlock, own: Mealmoth[], events: SimEvent[]): void {
  flock.ticks += 1;
  switch (flock.phase) {
    case "roaming":
      return;
    case "gathering": {
      const ready = own.filter((moth) => moth.state === "lining");
      // A flare drew them all away: no attack.
      if (ready.length === 0 || state.over !== null) {
        for (const moth of ready) setState(moth, "circling");
        flock.phase = "roaming";
        return;
      }
      if (flock.ticks < ticksOf(MEAL_MOTH.gather.seconds)) return;
      startLine(state, flock, ready);
      flock.phase = "diving";
      events.push({ type: "moth-line", x: flock.x, y: flock.y });
      return;
    }
    case "diving":
      if (!own.some((moth) => moth.state === "diving")) flock.phase = "roaming";
      return;
  }
}

/** The next attack: a flock at a calm lamp in the field, seldom the same one again. */
function startAttack(state: GameState, moths: Mealmoth[], events: SimEvent[]): void {
  const next = state.attacks.mealmoth;
  next.ticks -= 1;
  if (next.ticks > 0 || state.over !== null) return;
  const calm = (moth: Mealmoth) =>
    moth.state === "circling" && moth.dizzyTicks === 0 && near(moth, flockOf(state, moth.flock));
  const ready = next.flocks.filter((flock) => {
    const own = moths.filter((moth) => moth.flock === flock.number);
    const light = flock.lamp === null ? null : lightOf(state, flock.lamp);
    return (
      flock.phase === "roaming" &&
      flock.flareTicks === 0 &&
      light?.flaring !== true &&
      own.length > 0 &&
      own.filter(calm).length >= own.length * 0.6
    );
  });
  const flock = ready[Math.floor(random(state) * ready.length)];
  if (flock === undefined) return;
  flock.phase = "gathering";
  flock.ticks = 0;
  for (const moth of moths) if (moth.flock === flock.number && calm(moth)) setState(moth, "lining");
  events.push({ type: "moth-gather", x: flock.x, y: flock.y });
  const few = moths.length <= MEAL_MOTH.last ? 0.6 : 1;
  next.ticks = ticksOf(MEAL_MOTH.attackEverySeconds * few);
}

/** True if a moth is at the light of its flock. */
function near(moth: Mealmoth, flock: MothFlock | undefined): boolean {
  return (
    flock !== undefined &&
    Math.hypot(moth.x - flock.x, moth.y - flock.y) < MEAL_MOTH.ring.most + MEAL_MOTH.steer
  );
}

/** A lone moth joins another flock, and the last moths stay together: no hunt after single moths. */
function join(state: GameState, moths: Mealmoth[]): void {
  const { flocks } = state.attacks.mealmoth;
  const size = (flock: MothFlock) => moths.filter((moth) => moth.flock === flock.number).length;
  const roaming = flocks.filter((flock) => flock.phase === "roaming" && size(flock) > 0);
  const [largest] = roaming.toSorted((one, other) => size(other) - size(one));
  if (largest === undefined) return;
  const few = moths.length <= MEAL_MOTH.last;
  for (const flock of roaming) {
    if (flock === largest || (!few && size(flock) > 1)) continue;
    const own = moths.filter((moth) => moth.flock === flock.number);
    if (own.some((moth) => moth.state !== "circling")) continue;
    for (const moth of own) {
      moth.flock = largest.number;
      moth.place += 100;
      moth.moon = false;
    }
  }
}

function createFlock(number: number): MothFlock {
  return {
    number,
    lamp: null,
    x: 0,
    y: 0,
    spin: number % 2 === 0 ? 1 : -1,
    phase: "roaming",
    ticks: 0,
    flareTicks: 0,
    restTicks: 0,
  };
}

/** Moves all flocks for one tick, draws the moths to the flares, and starts the attacks. `free`: not wrapped. */
export function moveFlocks(
  state: GameState,
  free: Mealmoth[],
  group: MealmothGroup,
  events: SimEvent[],
): void {
  const { mealmoth } = state.attacks;
  ageDust(state);
  for (let number = mealmoth.flocks.length; number < flocksOf(group); number++)
    mealmoth.flocks.push(createFlock(number));
  for (const flock of mealmoth.flocks) {
    followLight(state, group, flock);
    if (flock.flareTicks > 0) {
      flock.flareTicks -= 1;
      if (flock.flareTicks === 0) flock.restTicks = ticksOf(MEAL_MOTH.moon.restSeconds);
    } else flock.restTicks = Math.max(flock.restTicks - 1, 0);
    const own = free
      .filter((moth) => moth.flock === flock.number)
      .toSorted((one, other) => one.place - other.place);
    own.forEach((moth, index) => {
      moth.moon = flock.lamp === null && index === 0;
    });
    attack(state, flock, own, events);
  }
  lure(state, free, events);
  if (free.every((moth) => moth.state !== "waiting")) join(state, free);
  startAttack(state, free, events);
}

/** A hit on the leader of a flock without a lamp: the moon in its eyes flares up and draws the moths around it. */
export function flareMoon(state: GameState, moth: Mealmoth): void {
  const flock = flockOf(state, moth.flock);
  if (!moth.moon || flock === undefined) return;
  if (flock.flareTicks > 0 || flock.restTicks > 0) return;
  flock.flareTicks = ticksOf(MEAL_MOTH.moon.seconds);
}
