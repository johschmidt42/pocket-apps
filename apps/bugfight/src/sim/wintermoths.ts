import { WINTER_MOTH, type WinterMothGroup } from "../content/autumn-fliers.ts";
import { clamp, shortestTurn } from "./curves.ts";
import { aimAt, RETRY_SECONDS, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { dropStar } from "./ice-stars.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, WinterMoth, WinterMothFemale } from "./state.ts";
import type { WinterMothAttack } from "./state-autumn-fliers.ts";
import { aimPointOf } from "./target.ts";

// The winter moth ("Frostspanner", chapter 9): the males flutter through the cold and leave stars of ice (`ice-stars.ts`). The
// females have no wings: they walk and call. A male that hears the call carries her: the pair makes larger stars. See
// `WINTER_MOTH` in `content/autumn-fliers.ts`.

const { area: AREA, flight: FLIGHT, star: STAR, female: FEMALE } = WINTER_MOTH;
const FULL = 2 * Math.PI;

export const isWinterMoth = (enemy: Enemy): enemy is WinterMoth => enemy.kind === "wintermoth";
const isFemale = (enemy: Enemy): enemy is WinterMothFemale => enemy.kind === "wintermothfemale";

const between = ([from = 0, to = 0]: readonly number[], part: number) => from + (to - from) * part;

/** The start of a moth: it waits over the top edge, `wide` to each side at most. */
function startOf(enemies: Enemy[], slot: number, wide: number) {
  const phase = (enemies.length * 0.618 + 0.13) % 1;
  const x = (phase * 2 - 1) * wide;
  const y = FIELD.height / 2 + 70;
  return {
    phase,
    base: {
      ...{ id: enemies.length + 1, x, y, prevX: x, prevY: y, stateTicks: 0, gasTicks: 0 },
      delayTicks: ticksOf(0.2 + slot * WINTER_MOTH.entryGapSeconds),
      ...{ mate: null, goalX: x, aimX: 0, aimY: -1 },
    },
  };
}

/** Adds the males of a wave to the list. */
export function addWinterMoths(group: WinterMothGroup, enemies: Enemy[]): void {
  for (let index = 0; index < group.count; index++) {
    const { phase, base } = startOf(enemies, index, AREA.x);
    enemies.push({
      ...base,
      kind: "wintermoth",
      hitPoints: WINTER_MOTH.hitPoints,
      state: "waiting",
      goalY: AREA.top - ((index * 0.382) % 1) * 250,
      heading: -Math.PI / 2,
      phase,
      starTicks: ticksOf(between(STAR.firstSeconds, phase)),
    });
  }
}

/** Adds the females of a wave to the list. */
export function addWinterMothFemales(group: WinterMothGroup, enemies: Enemy[]): void {
  for (let index = 0; index < group.females; index++) {
    const { base } = startOf(enemies, index, FEMALE.area.x);
    enemies.push({
      ...base,
      kind: "wintermothfemale",
      hitPoints: FEMALE.hitPoints,
      state: "waiting",
      goalY: FEMALE.area.top - 60,
      callTicks: 0,
    });
  }
}

/** The start of the winter moths: no star yet. */
export function firstWinterMothAttack(): WinterMothAttack {
  return { stars: [], callTicks: ticksOf(FEMALE.call.firstSeconds), nextStar: 1 };
}

/** A new goal of a male. Some goals are low, near the way of Seven. */
function newGoal(state: GameState, moth: WinterMoth): void {
  if (random(state) < AREA.low) {
    const seven = aimPointOf(state, moth);
    moth.goalX = clamp(seven.x + (random(state) * 2 - 1) * 230, -AREA.x, AREA.x);
    moth.goalY = between([AREA.lowBottom, AREA.lowTop], random(state));
    return;
  }
  moth.goalX = (random(state) * 2 - 1) * AREA.x;
  moth.goalY = between([AREA.bottom, AREA.top], random(state));
}

/** A male flutters on to `goal` for one tick: weak and unsteady. */
function flutter(state: GameState, moth: WinterMoth, goal: Point, speed: number): void {
  const time = (state.tick * TICK_SECONDS * 0.9 + moth.phase) * FULL;
  const wanted =
    Math.atan2(goal.y - moth.y, goal.x - moth.x) +
    FLIGHT.wobble * 0.5 * (Math.sin(time) + Math.sin(time * 1.73 + 1));
  const most = FLIGHT.turn * (speed / FLIGHT.speed) * TICK_SECONDS;
  moth.heading += clamp(shortestTurn(moth.heading, wanted), -most, most);
  const pace = speed * (0.8 + 0.3 * Math.sin(time * 2.1));
  moth.x += Math.cos(moth.heading) * pace * TICK_SECONDS;
  moth.y += Math.sin(moth.heading) * pace * TICK_SECONDS;
  aimAt(moth, { x: moth.x + Math.cos(moth.heading) * 9, y: moth.y + Math.sin(moth.heading) * 9 });
}

/** It flies from goal to goal and leaves its stars. */
function flyAndFreeze(
  state: GameState,
  moth: WinterMoth,
  speed: number,
  big: boolean,
  events: SimEvent[],
): void {
  const goal = { x: moth.goalX, y: moth.goalY };
  flutter(state, moth, goal, speed);
  if (Math.hypot(goal.x - moth.x, goal.y - moth.y) < FLIGHT.near) newGoal(state, moth);
  moth.starTicks -= 1;
  if (moth.starTicks > 0 || moth.y > FIELD.height / 2 - 30) return;
  moth.starTicks = ticksOf(between(STAR.everySeconds, random(state)));
  if (dropStar(state, moth, big)) events.push({ type: "icestar-new", x: moth.x, y: moth.y });
}

/** A male on its way to the female that called. */
function court(state: GameState, moth: WinterMoth, events: SimEvent[]): void {
  const female = state.enemies.filter(isFemale).find(({ id }) => id === moth.mate);
  if (female === undefined) {
    leave(moth);
    return;
  }
  flutter(state, moth, female, FEMALE.courtSpeed);
  // Near her, it does not miss: it glides to her.
  const far = Math.hypot(female.x - moth.x, female.y - moth.y);
  if (far < 120) {
    moth.x += (female.x - moth.x) * 5 * TICK_SECONDS;
    moth.y += (female.y - moth.y) * 5 * TICK_SECONDS;
  }
  if (far > 26) return;
  setState(moth, "pairing");
  setState(female, "carried");
  events.push({ type: "wintermoth-pair", x: female.x, y: female.y });
}

/** Its female is dead: it flies alone again. */
function leave(moth: WinterMoth): void {
  moth.mate = null;
  setState(moth, "fluttering");
}

/** Moves one male for one tick. */
export function moveWinterMoth(
  state: GameState,
  moth: WinterMoth,
  _group: WinterMothGroup,
  events: SimEvent[],
): void {
  switch (moth.state) {
    case "waiting":
      if (moth.stateTicks >= moth.delayTicks) setState(moth, "fluttering");
      return;
    case "fluttering":
      flyAndFreeze(state, moth, FLIGHT.speed, false, events);
      return;
    case "courting":
      court(state, moth, events);
      return;
    case "pairing":
      if (state.enemies.some((enemy) => isFemale(enemy) && enemy.id === moth.mate))
        flyAndFreeze(state, moth, FEMALE.pairSpeed, true, events);
      else leave(moth);
      return;
  }
}

/** She walks over the ground in her area. */
function walk(state: GameState, moth: WinterMothFemale): void {
  const { area, speed } = FEMALE;
  const goal = { x: moth.goalX, y: moth.goalY };
  if (Math.hypot(goal.x - moth.x, goal.y - moth.y) < 8) {
    moth.goalX = clamp(moth.x + (random(state) * 2 - 1) * 260, -area.x, area.x);
    moth.goalY = between([area.bottom, area.top], random(state));
    return;
  }
  aimAt(moth, goal);
  // In the entrance, she runs. While she calls, she stands still.
  const pace = moth.y > area.top + 20 ? speed * 4 : moth.callTicks > 0 ? 0 : speed;
  moth.x += moth.aimX * pace * TICK_SECONDS;
  moth.y += moth.aimY * pace * TICK_SECONDS;
}

/** Moves one female for one tick. */
export function moveWinterMothFemale(state: GameState, moth: WinterMothFemale): void {
  moth.callTicks = Math.max(moth.callTicks - 1, 0);
  const male = state.enemies.filter(isWinterMoth).find(({ id }) => id === moth.mate);
  if (male === undefined) moth.mate = null;
  switch (moth.state) {
    case "waiting":
      if (moth.stateTicks >= moth.delayTicks) setState(moth, "walking");
      return;
    case "walking":
      walk(state, moth);
      return;
    case "carried":
      if (male === undefined) {
        setState(moth, "falling");
        return;
      }
      // She hangs behind him, tail to tail.
      moth.x = male.x - male.aimX * FEMALE.hang;
      moth.y = male.y - male.aimY * FEMALE.hang;
      moth.aimX = -male.aimX;
      moth.aimY = -male.aimY;
      return;
    case "falling":
      if (moth.stateTicks < ticksOf(FEMALE.fallSeconds)) return;
      moth.goalX = moth.x;
      moth.goalY = clamp(moth.y, FEMALE.area.bottom, FEMALE.area.top);
      setState(moth, "walking");
      return;
  }
}

/** How high she is over the ground, from 0 to 1. `ticks` can be a part of a tick. */
export function heightOfFemale(moth: WinterMothFemale, ticks = moth.stateTicks): number {
  if (moth.state === "carried") return 1;
  return moth.state === "falling" ? 1 - clamp(ticks / ticksOf(FEMALE.fallSeconds), 0, 1) ** 2 : 0;
}

/** When it is time, a female calls: the nearest free male comes. `free` are the free females. */
export function startCalls(
  state: GameState,
  free: WinterMothFemale[],
  _group: WinterMothGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.wintermoth;
  attack.callTicks -= 1;
  if (attack.callTicks > 0) return;
  attack.callTicks = ticksOf(RETRY_SECONDS);
  // The one that walks longest calls.
  const female = free
    .filter(
      (moth) => moth.state === "walking" && moth.mate === null && moth.y < FEMALE.area.top + 60,
    )
    .toSorted((one, other) => other.stateTicks - one.stateTicks)[0];
  if (female === undefined) return;
  const farOf = (moth: WinterMoth) => Math.hypot(moth.x - female.x, moth.y - female.y);
  const male = state.enemies
    .filter(isWinterMoth)
    .filter((moth) => moth.state === "fluttering")
    .toSorted((one, other) => farOf(one) - farOf(other))[0];
  if (male === undefined) return;
  attack.callTicks = ticksOf(FEMALE.call.everySeconds);
  female.callTicks = ticksOf(FEMALE.call.showSeconds);
  female.mate = male.id;
  male.mate = female.id;
  setState(male, "courting");
  events.push({ type: "wintermoth-call", x: female.x, y: female.y });
}
