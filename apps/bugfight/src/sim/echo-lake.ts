import { ECHO_LAKE, type EchoGroup, type EchoRow } from "../content/echo-lake.ts";
import { shotsOnCaveThings, touchesCaveTarget, type CaveTarget } from "./cave-shots.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FRONT_FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import {
  areGuestsGone,
  bringGuests,
  firstBook,
  payDeadGuests,
  payGuest,
  sendGrains,
} from "./guests.ts";
import { hurt } from "./hits.ts";
import type { LessonHint } from "./lesson.ts";
import { isPollenFlying } from "./loot.ts";
import {
  PLAYER_HIT_RADIUS,
  type EchoLake,
  type EchoOlm,
  type EchoRing,
  type EchoThing,
  type GameState,
} from "./state.ts";

// "The Echo" ("Das Echo"): the third hazard level of the cave. Seven flies over a dark lake, and his hits make rings of light.
// See `ECHO_LAKE` in `content/echo-lake.ts`. The dark itself is only a picture (`render/echo-view.ts`).

export function firstEchoLake(): EchoLake {
  return {
    ...{ clock: 0, things: [], nextRow: 0, nextOlm: 0, rings: [], olms: [], book: firstBook() },
    ...{ lit: 0, goalTicks: null, olmTicks: null, endTicks: null, bitten: false },
    ...{ travelled: 0, speed: ECHO_LAKE.speed },
  };
}

/** The dark lake, or null in other levels. */
export function echoLakeOf(state: GameState): EchoLake | null {
  return state.wave.echoLake === undefined ? null : state.attacks.echoLake;
}

/** How dark it is, from 0 (light) to 1. */
export function darknessOf({ clock, endTicks }: Pick<EchoLake, "clock" | "endTicks">): number {
  const dusk = smooth((clock * TICK_SECONDS) / ECHO_LAKE.dusk);
  if (endTicks === null) return dusk;
  return dusk * (1 - smooth((endTicks * TICK_SECONDS) / ECHO_LAKE.dawn));
}

/** The radius of the front of a ring. */
export function ringRadius({ ticks, reach }: Pick<EchoRing, "ticks" | "reach">): number {
  return Math.min(ticks * TICK_SECONDS * ECHO_LAKE.ring.speed, reach);
}

/** How much light of a ring is left, from 1 to 0: it fades after the front arrived at its reach. */
export function ringLight({ ticks, reach }: Pick<EchoRing, "ticks" | "reach">): number {
  const { speed, after } = ECHO_LAKE.ring;
  return 1 - clamp((ticks * TICK_SECONDS - reach / speed / 2) / after, 0, 1);
}

/** The light of a crystal, from 0 to 1: it fades in its last second. */
export function crystalLight({ litTicks }: Pick<EchoThing, "litTicks">): number {
  if (litTicks === null) return 0;
  const seconds = litTicks * TICK_SECONDS;
  return smooth(seconds / 0.15) * (1 - smooth((seconds - ECHO_LAKE.crystal.seconds + 1.4) / 1.4));
}

/** The place of the head of the olm, and the end of its tail. While the water ripples, it is still out of the field. */
export function olmReach({ from, ticks }: Pick<EchoOlm, "from" | "ticks">): {
  head: number;
  tail: number;
} {
  const { speed, long } = ECHO_LAKE.olm;
  const start = from * (FRONT_FIELD.right + 60);
  const head = start - from * Math.max(ticks, 0) * TICK_SECONDS * speed;
  return { head, tail: head + from * long };
}

function lakeTargets(state: GameState, lake: EchoLake, events: SimEvent[]): CaveTarget[] {
  return lake.things.flatMap((thing) => {
    const { x, y, radius, what } = thing;
    if (y > state.field.top + 20 || y < state.player.y - 40) return [];
    return {
      ...{ x, y, radius: what === "rock" ? radius * 0.92 : radius },
      hit: (_: number, at: Point) => {
        if (what === "rock") {
          if (ring(lake, at, "stone")) events.push({ type: "darklake-rock", ...at });
          return;
        }
        if (crystalLight(thing) < 0.6) shine(state, lake, thing, events);
      },
    };
  });
}

/** A new ring of light, if none started here a moment ago. */
function ring(lake: EchoLake, { x, y }: Point, from: EchoRing["from"]): boolean {
  const { stone, crystal, most, apart, soon } = ECHO_LAKE.ring;
  if (from === "stone") {
    const near = lake.rings.some(
      (one) => one.ticks < ticksOf(soon) && distanceOf(one, { x, y }) < apart,
    );
    if (near) return false;
  }
  lake.rings.push({ x, y, ticks: 0, reach: from === "stone" ? stone : crystal, from });
  if (lake.rings.length > most) lake.rings.shift();
  return true;
}

/** A crystal starts to shine. The first time, it pays. */
function shine(state: GameState, lake: EchoLake, thing: EchoThing, events: SimEvent[]): void {
  thing.litTicks = 0;
  ring(lake, thing, "crystal");
  if (thing.paid) return;
  thing.paid = true;
  lake.lit += 1;
  sendGrains(state, thing, ECHO_LAKE.pollen.crystal);
  events.push({ type: "darklake-crystal", count: lake.lit, x: thing.x, y: thing.y });
  if (lake.lit !== ECHO_LAKE.goal) return;
  lake.goalTicks = 0;
  sendGrains(state, thing, ECHO_LAKE.pollen.goal);
  events.push({ type: "darklake-goal", x: thing.x, y: thing.y });
}

/** The stones on the rocks and the crystals, before they hit the enemies. */
export function echoLakeHits(state: GameState, events: SimEvent[]): void {
  const lake = echoLakeOf(state);
  if (lake === null) return;
  shotsOnCaveThings(state, () => lakeTargets(state, lake, events), true);
}

export function touchesEchoThing(state: GameState, shot: Point, size: number): boolean {
  const lake = echoLakeOf(state);
  return lake !== null && touchesCaveTarget(lakeTargets(state, lake, []), shot, size);
}

/** The level for one tick, after all hits. */
export function echoLakePlay(state: GameState, events: SimEvent[]): void {
  const lake = echoLakeOf(state);
  const group = state.wave.echoLake;
  if (lake === null || group === undefined) return;
  lake.bitten = false;
  payDeadGuests(state, lake.book, events);
  // A hit on an enemy makes light too.
  for (const event of events) {
    const at =
      event.type === "enemy-died"
        ? event
        : event.type === "enemy-hit"
          ? state.enemies.find(({ id }) => id === event.id)
          : undefined;
    if (at !== undefined) ring(lake, at, "stone");
  }
  const empty = state.enemies.length === 0 && lake.things.length === 0 && lake.olms.length === 0;
  lake.clock += empty ? ECHO_LAKE.emptyClock : 1;
  const seconds = lake.clock * TICK_SECONDS;
  bringGuests(state, group.crowds, lake.book, seconds);
  if (lake.goalTicks !== null) lake.goalTicks += 1;
  if (lake.olmTicks !== null) lake.olmTicks += 1;
  lake.travelled += lake.speed * TICK_SECONDS;
  const row = group.rows[lake.nextRow];
  if (row !== undefined && row.at <= seconds) {
    lake.nextRow += 1;
    lake.things.push(...rowOf(state, row));
  }
  moveThings(state, lake);
  moveRings(state, lake, events);
  const olm = group.olms[lake.nextOlm];
  if (olm !== undefined && olm.at <= seconds) {
    lake.nextOlm += 1;
    lake.olmTicks ??= 0;
    const y = olm.height ?? clamp(state.player.y, FRONT_FIELD.bottom + 60, 160);
    lake.olms.push({
      ...{ id: state.nextId, from: olm.from, y, struck: [] },
      ticks: -ticksOf(ECHO_LAKE.olm.warn),
    });
    state.nextId += 1;
    events.push({ type: "darklake-ripples", x: olm.from * FRONT_FIELD.right, y });
  }
  swimOlms(state, lake, events);
  endLake(state, lake, group, events);
}

function rowOf(state: GameState, { things }: EchoRow): EchoThing[] {
  return things.map(({ what, x, radius }, index) => {
    const id = state.nextId;
    state.nextId += 1;
    // The things of a row do not stand in one line.
    const y = FRONT_FIELD.top + 120 + ((index * 67) % 110);
    return { ...{ id, what, x, y, prevY: y, radius }, litTicks: null, paid: false };
  });
}

function moveThings(state: GameState, lake: EchoLake): void {
  for (const thing of lake.things) {
    thing.prevY = thing.y;
    thing.y -= lake.speed * TICK_SECONDS;
    if (thing.litTicks !== null) thing.litTicks += 1;
    if (thing.what === "crystal" || state.over !== null) continue;
    const near = thing.radius * ECHO_LAKE.solid + PLAYER_HIT_RADIUS * 0.5;
    if (distanceOf(thing, state.player) < near) lake.bitten = true;
  }
  lake.things = lake.things.filter(({ y, radius }) => y > FRONT_FIELD.bottom - radius - 60);
}

/** The rings run outward. The ring of a crystal lights the dark crystals near it when it arrives there. */
function moveRings(state: GameState, lake: EchoLake, events: SimEvent[]): void {
  const { chain } = ECHO_LAKE.crystal;
  for (const one of [...lake.rings]) {
    const before = ringRadius(one);
    one.ticks += 1;
    one.y -= lake.speed * TICK_SECONDS;
    if (one.from === "stone") continue;
    const now = ringRadius(one);
    for (const thing of lake.things) {
      if (thing.what !== "crystal" || thing.paid) continue;
      const far = distanceOf(thing, one);
      if (far < chain && far > before && far <= now) shine(state, lake, thing, events);
    }
  }
  lake.rings = lake.rings.filter((one) => ringLight(one) > 0);
}

/** The olm swims through. It hurts Seven, and it eats the enemies on its way. */
function swimOlms(state: GameState, lake: EchoLake, events: SimEvent[]): void {
  const { wide, damage } = ECHO_LAKE.olm;
  for (const olm of lake.olms) {
    olm.ticks += 1;
    if (olm.ticks < 0) continue;
    const { head, tail } = olmReach(olm);
    if (olm.ticks === 0) events.push({ type: "darklake-olm", x: head, y: olm.y });
    const low = Math.min(head, tail);
    const high = Math.max(head, tail);
    const inside = ({ x, y }: Point, more: number) =>
      x > low - more && x < high + more && Math.abs(y - olm.y) < wide + more;
    if (state.over === null && inside(state.player, PLAYER_HIT_RADIUS * 0.3)) lake.bitten = true;
    const dead = new Set<number>();
    for (const enemy of state.enemies) {
      if (enemy.hitPoints <= 0 || !isReachable(enemy) || olm.struck.includes(enemy.id)) continue;
      if (!inside(enemy, 10)) continue;
      olm.struck.push(enemy.id);
      if (!hurt(state, enemy, damage, events)) continue;
      dead.add(enemy.id);
      payGuest(state, lake.book, enemy.id, enemy, true);
      events.push({ type: "darklake-eats", x: enemy.x, y: enemy.y });
    }
    if (dead.size > 0) state.enemies = state.enemies.filter(({ id }) => !dead.has(id));
  }
  lake.olms = lake.olms.filter((olm) => olm.from * olmReach(olm).tail > -FRONT_FIELD.right - 80);
}

function endLake(state: GameState, lake: EchoLake, group: EchoGroup, events: SimEvent[]): void {
  if (lake.endTicks === null) {
    const waits = lake.nextRow < group.rows.length || lake.nextOlm < group.olms.length;
    if (waits || lake.things.length > 0 || lake.olms.length > 0) return;
    if (!areGuestsGone(state, group.crowds, lake.book)) return;
    lake.endTicks = 0;
    events.push({ type: "darklake-ends", x: 0, y: 0 });
    return;
  }
  lake.endTicks += 1;
  if (lake.endTicks === ticksOf(ECHO_LAKE.end.pay))
    sendGrains(state, { x: 0, y: 120 }, ECHO_LAKE.pollen.end);
}

/** True if a rock or the olm hits Seven in this tick. */
export function echoLakeHurts(state: GameState): boolean {
  return echoLakeOf(state)?.bitten === true;
}

export function isEchoLakeOn(state: GameState): boolean {
  const lake = echoLakeOf(state);
  if (lake === null) return false;
  const { endTicks } = lake;
  return endTicks === null || endTicks < ticksOf(ECHO_LAKE.end.seconds) || isPollenFlying(state);
}

/** The part of the level that is over, from 0 to 1. */
export function echoLakePart(state: GameState): number {
  const lake = echoLakeOf(state);
  const group = state.wave.echoLake;
  if (lake === null || group === undefined) return 0;
  if (lake.endTicks !== null) return 1;
  const last = Math.max(0, ...group.rows.map(({ at }) => at)) + 11;
  return Math.min(lake.clock / TICKS_PER_SECOND / last, 0.97);
}

export function echoLakeHint(state: GameState): LessonHint | null {
  const lake = echoLakeOf(state);
  if (lake === null) return null;
  const note = ticksOf(ECHO_LAKE.noteSeconds);
  if (lake.endTicks !== null) return "echoEnds";
  if (lake.clock < ticksOf(ECHO_LAKE.hintSeconds)) return "echoLake";
  if (lake.goalTicks !== null && lake.goalTicks < note) return "echoGoal";
  if (lake.olmTicks !== null && lake.olmTicks < note) return "echoOlm";
  return lake.clock < ticksOf(ECHO_LAKE.hintSeconds + 4.5) ? "echoCrystals" : null;
}
