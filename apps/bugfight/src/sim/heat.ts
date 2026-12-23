import { bodyOf } from "../content/enemies.ts";
import { HEAT, type HeatGroup, type RoofDropStart } from "../content/heat.ts";
import { isBoss } from "./boss.ts";
import { ignite } from "./core-effects.ts";
import { clamp, smooth } from "./curves.ts";
import { isReachable } from "./enemy-kinds.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import type { MiddayHeat, RoofDrop } from "./greenhouse-hazards-state.ts";
import { areGuestsGone, bringGuests, firstBook, payGuest, sendGrains } from "./guests.ts";
import type { LessonHint } from "./lesson.ts";
import { isPollenFlying } from "./loot.ts";
import { random } from "./random.ts";
import type { GameState } from "./state.ts";
import { onThing } from "./thing-damage.ts";

// "Midday Heat" ("Mittagshitze"): a hazard level in the cactus house. Drops of water on the glass of the roof focus the
// sun into spots on the floor. Each drop slides down, and its spot wanders with it. A burning spot sets the enemies in it on
// fire, and it burns Seven if he stays in it. A stone makes a drop burst. See `HEAT` in `content/heat.ts`.

const HALF = { width: FIELD.width / 2, height: FIELD.height / 2 };

/** The first state of the level: the glass is dry. */
export function firstMiddayHeat(): MiddayHeat {
  return {
    ...{ drops: [], nextDrop: 0, book: firstBook(), scorchTicks: 0, sunBurnt: [] },
    ...{ burnTicks: 0, bitten: false, sunKills: 0, endTicks: null },
  };
}

/** The level of the heat, or null in other levels. */
export function middayHeatOf(state: GameState): MiddayHeat | null {
  return state.wave.heat === undefined ? null : state.attacks.sun;
}

/** The seconds since the level started. */
export function heatSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** True from the noon on: the spots get hot faster. */
export function isNoon(state: GameState): boolean {
  const group = state.wave.heat;
  return group !== undefined && heatSeconds(state) >= group.noon;
}

/** The spot of a drop: the light of the sun under it. */
export function spotOf(drop: Pick<RoofDrop, "x" | "y">): Point {
  return { x: drop.x, y: drop.y - HEAT.lift };
}

/** The radius of the light of a spot in its step of heat. A drop that forms has no light. */
export function spotRadius({ heat }: Pick<RoofDrop, "heat">): number {
  switch (heat) {
    case 0:
      return 0;
    case 1:
      return HEAT.spot.warm;
    case 2:
      return HEAT.spot.hot;
    case 3:
      return HEAT.spot.burning;
  }
}

/** The seconds of a step of heat. The last step lasts until the drop is gone. */
function stepSeconds(heat: RoofDrop["heat"], noon: boolean): number {
  const part = noon ? HEAT.noonPart : 1;
  switch (heat) {
    case 0:
      return HEAT.steps.form * part;
    case 1:
      return HEAT.steps.warm * part;
    case 2:
      return HEAT.steps.hot * part;
    case 3:
      return Infinity;
  }
}

/** How far a drop is in its step of heat now, from 0 to 1. */
export function heatPart(state: GameState, drop: RoofDrop): number {
  return clamp((drop.heatTicks * TICK_SECONDS) / stepSeconds(drop.heat, isNoon(state)), 0, 1);
}

/**
 * The level for one tick: the guests come, new drops form, the drops slide and heat up, and the burning spots set the
 * enemies on fire and burn Seven.
 */
export function heatPlay(state: GameState, events: SimEvent[]): void {
  const heat = middayHeatOf(state);
  const group = state.wave.heat;
  if (heat === null || group === undefined) return;
  payBurnt(state, heat, events);
  const seconds = heatSeconds(state);
  bringGuests(state, group.guests, heat.book, seconds);
  for (;;) {
    const next = group.drops[heat.nextDrop];
    if (next === undefined || next.at > seconds) break;
    heat.nextDrop += 1;
    addDrop(state, heat, next, events);
  }
  const noon = isNoon(state);
  heat.drops = heat.drops.filter((drop) => moveDrop(state, drop, noon, events));
  burnInSpots(state, heat, events);
  scorch(state, heat, events);
  endLevel(state, heat, group, events);
}

function addDrop(
  state: GameState,
  heat: MiddayHeat,
  start: RoofDropStart,
  events: SimEvent[],
): void {
  const { x } = start;
  const y = start.y ?? HEAT.drop.y;
  heat.drops.push({
    ...{ id: state.nextId, x, y, prevX: x, prevY: y, ticks: 0, hitPoints: HEAT.drop.hitPoints },
    ...{ stillTicks: stillTicks(state), runTicks: 0, fromX: x, fromY: y, toX: x, toY: y },
    ...{ heat: 0, heatTicks: 0 },
  });
  state.nextId += 1;
  events.push({ type: "roof-drop-forms", x, y });
}

/** A random time to stick on the glass. */
function stillTicks(state: GameState): number {
  const { still } = HEAT.drop;
  return ticksOf(still.least + (still.most - still.least) * random(state));
}

/** A drop for one tick: it heats its spot, it sticks or it runs down. False when its spot left the field. */
function moveDrop(state: GameState, drop: RoofDrop, noon: boolean, events: SimEvent[]): boolean {
  drop.prevX = drop.x;
  drop.prevY = drop.y;
  drop.ticks += 1;
  drop.heatTicks += 1;
  if (drop.heatTicks >= ticksOf(stepSeconds(drop.heat, noon)) && drop.heat < 3) {
    drop.heat = drop.heat === 0 ? 1 : drop.heat === 1 ? 2 : 3;
    drop.heatTicks = 0;
    const spot = spotOf(drop);
    if (drop.heat === 2) events.push({ type: "spot-hot", ...spot });
    if (drop.heat === 3) events.push({ type: "spot-burns", ...spot });
  }
  if (drop.stillTicks > 0) {
    drop.stillTicks -= 1;
    if (drop.stillTicks === 0) startRun(state, drop);
  } else {
    drop.runTicks += 1;
    const part = smooth(drop.runTicks / ticksOf(HEAT.drop.run));
    drop.x = drop.fromX + (drop.toX - drop.fromX) * part;
    drop.y = drop.fromY + (drop.toY - drop.fromY) * part;
    if (part >= 1) drop.stillTicks = stillTicks(state);
  }
  return spotOf(drop).y > -HALF.height - HEAT.spot.warm;
}

/** The drop runs down a little way, and a little to a side. */
function startRun(state: GameState, drop: RoofDrop): void {
  const { way: range } = HEAT.drop;
  const way = range.least + (range.most - range.least) * random(state);
  const side = (random(state) - 0.5) * 2 * HEAT.drop.side;
  const edge = HALF.width - 60;
  Object.assign(drop, {
    ...{ runTicks: 0, fromX: drop.x, fromY: drop.y },
    ...{ toX: clamp(drop.x + side, -edge, edge), toY: drop.y - way },
  });
}

/** True if a place is in the light of a burning spot, in this part of its radius and with this more. */
function inBurning(drop: RoofDrop, at: Point, part: number, more: number): boolean {
  return drop.heat === 3 && distanceOf(spotOf(drop), at) < spotRadius(drop) * part + more;
}

/** Each burning spot sets the enemies in it on fire, now and then. A boss does not burn. */
function burnInSpots(state: GameState, heat: MiddayHeat, events: SimEvent[]): void {
  for (const burnt of heat.sunBurnt) burnt.ticks += 1;
  heat.sunBurnt = heat.sunBurnt.filter(({ ticks }) => ticks < ticksOf(HEAT.sunKill));
  heat.burnTicks -= 1;
  if (heat.burnTicks > 0) return;
  heat.burnTicks = ticksOf(HEAT.burnEach);
  const burning = heat.drops.filter((drop) => drop.heat === 3);
  if (burning.length === 0) return;
  for (const enemy of state.enemies) {
    if (enemy.hitPoints <= 0 || !isReachable(enemy) || isBoss(enemy)) continue;
    const reach = bodyOf(enemy.kind).radius * 0.5;
    if (!burning.some((drop) => inBurning(drop, enemy, 1, reach))) continue;
    if (!ignite(state, enemy, HEAT.burnDamage)) continue;
    events.push({ type: "sun-burns", x: enemy.x, y: enemy.y });
    const old = heat.sunBurnt.find(({ id }) => id === enemy.id);
    if (old === undefined) heat.sunBurnt.push({ id: enemy.id, ticks: 0 });
    else old.ticks = 0;
  }
}

/** The guests that died in this tick pay: two times their share if the sun set them on fire a moment ago. */
function payBurnt(state: GameState, heat: MiddayHeat, events: readonly SimEvent[]): void {
  for (const event of events) {
    if (event.type !== "enemy-died") continue;
    const sun = heat.sunBurnt.some(({ id }) => id === event.id);
    if (sun && heat.book.guests.some(({ id }) => id === event.id)) heat.sunKills += 1;
    payGuest(state, heat.book, event.id, event, sun);
  }
}

/** Seven in a burning spot gets hot. After `HEAT.scorch`, it burns him. Out of it, he cools. */
function scorch(state: GameState, heat: MiddayHeat, events: SimEvent[]): void {
  const { player } = state;
  const inside =
    state.over === null && heat.drops.some((drop) => inBurning(drop, player, HEAT.scorchPart, 0));
  heat.bitten = false;
  if (!inside) {
    heat.scorchTicks = Math.max(heat.scorchTicks - 2, 0);
    return;
  }
  if (heat.scorchTicks === 0) events.push({ type: "seven-smokes", x: player.x, y: player.y });
  heat.scorchTicks += 1;
  if (heat.scorchTicks < ticksOf(HEAT.scorch)) return;
  heat.scorchTicks = 0;
  heat.bitten = true;
}

/** How hot Seven is in a spot, from 0 to 1: at 1, it burns him. */
export function scorchPart(heat: Pick<MiddayHeat, "scorchTicks">): number {
  return clamp(heat.scorchTicks / ticksOf(HEAT.scorch), 0, 1);
}

/** When the last drop and the last guest are gone, a cloud covers the sun, and the end gives its pollen. */
function endLevel(state: GameState, heat: MiddayHeat, group: HeatGroup, events: SimEvent[]): void {
  if (heat.endTicks !== null) {
    heat.endTicks += 1;
    return;
  }
  const dry = heat.nextDrop >= group.drops.length && heat.drops.length === 0;
  if (!dry || !areGuestsGone(state, group.guests, heat.book)) return;
  heat.endTicks = 0;
  const at = { x: 0, y: HALF.height * 0.3 };
  sendGrains(state, at, HEAT.pollen.end);
  events.push({ type: "sun-covered", ...at });
}

/** True until the cloud covered the sun and Seven has his pollen. */
export function isHeatOn(state: GameState): boolean {
  const heat = middayHeatOf(state);
  if (heat === null) return false;
  const { endTicks } = heat;
  return endTicks === null || endTicks < ticksOf(HEAT.endSeconds) || isPollenFlying(state);
}

/** The time of the level, about: its last drop and the time that a drop needs to leave. */
export function heatLength({ drops }: Pick<HeatGroup, "drops">): number {
  return Math.max(...drops.map(({ at }) => at)) + 8;
}

/** The part of the level that is over, from 0 to 1. */
export function heatPartOfLevel(state: GameState): number {
  const heat = middayHeatOf(state);
  const group = state.wave.heat;
  if (heat === null || group === undefined) return 0;
  if (heat.endTicks !== null) return 1;
  return Math.min(heatSeconds(state) / heatLength(group), 0.97);
}

/** The hint of the level now: at the start, at noon, and when a cloud covers the sun. */
export function heatHint(state: GameState): LessonHint | null {
  const heat = middayHeatOf(state);
  const group = state.wave.heat;
  if (heat === null || group === undefined) return null;
  if (heat.endTicks !== null) return "sunCovered";
  const seconds = heatSeconds(state);
  if (seconds < HEAT.hintSeconds) return "heat";
  return seconds >= group.noon && seconds < group.noon + HEAT.noonHint ? "noon" : null;
}

/** True if a spot burned Seven in this tick. */
export function heatHurts(state: GameState): boolean {
  return middayHeatOf(state)?.bitten === true;
}

/**
 * The stones of Seven in this tick: they make the drops burst. A drop that bursts gives a grain, and its spot goes out.
 * It comes after the shots moved and hit the enemies.
 */
export function roofDropHits(state: GameState, events: SimEvent[]): void {
  const heat = middayHeatOf(state);
  if (heat === null) return;
  const { radius, hitPoints } = HEAT.drop;
  const hits = (shot: Point, size: number, damage: number): boolean => {
    const drop = heat.drops.find(
      (one) => one.hitPoints > 0 && distanceOf(one, shot) < radius + size,
    );
    if (drop === undefined) return false;
    drop.hitPoints -= onThing(state, damage);
    if (drop.hitPoints > 0) events.push({ type: "roof-drop-hit", x: shot.x, y: shot.y });
    return true;
  };
  state.seeds = state.seeds.filter((seed) => !hits(seed, seed.radius, seed.damage));
  state.fluffs = state.fluffs.filter((fluff) => !hits(fluff, 8, fluff.damage));
  for (const burst of state.specialBursts)
    for (const drop of heat.drops)
      if (distanceOf(drop, burst) < 130 * burst.size) drop.hitPoints = 0;
  const { beam } = state;
  if (beam !== null) {
    const drop = heat.drops.find(
      ({ x, y }) => Math.abs(x - beam.x) < radius && y > beam.fromY && y < beam.toY,
    );
    if (drop !== undefined) drop.hitPoints -= hitPoints * TICK_SECONDS * 3;
  }
  heat.drops = heat.drops.filter((drop) => {
    if (drop.hitPoints > 0) return true;
    events.push({ type: "roof-drop-burst", x: drop.x, y: drop.y, heat: drop.heat });
    sendGrains(state, drop, HEAT.pollen.drop);
    return false;
  });
}
