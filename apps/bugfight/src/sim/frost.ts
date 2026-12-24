import { bodyOf } from "../content/enemies.ts";
import { FROST, type FrostGroup } from "../content/frost.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { isFriendShot } from "./friend-shots.ts";
import {
  blowIce,
  breakPlate,
  breathOf,
  crackPlate,
  firstIce,
  growIce,
  iceAt,
  meltAround,
} from "./frost-ice.ts";
import { plateAt } from "./frost-plates.ts";
import { areGuestsGone, bringGuests, firstBook, payGuest, sendGrains } from "./guests.ts";
import { damageOf, hurt } from "./hits.ts";
import type { LessonHint } from "./lesson.ts";
import { isPollenFlying } from "./loot.ts";
import { random } from "./random.ts";
import type { Enemy, Frost, GameState, WarmThing } from "./state.ts";
import { onThing } from "./thing-damage.ts";

// "The First Frost" ("Der erste Frost"): a hazard level of chapter 9. Seven keeps a free place in the growing ice until the
// sun comes up. See `FROST` in `content/frost.ts`, `frost-plates.ts` and `frost-ice.ts`.

const { freeze: FREEZE, shards: SHARDS, sun: SUN, breath: BREATH } = FROST;

export function firstFrost(): Frost {
  return {
    ...{ plates: firstIce(), pests: [], shards: [], warm: [], clock: 0, nextWave: 0, nextWarm: 0 },
    ...{ breath: null, chill: 0, bitten: false, chain: { count: 0, ticks: 1000, key: 0 } },
    ...{ burst: 0, book: firstBook(), sunTicks: null, broken: false, endTicks: null },
  };
}

export function frostClock({ frost }: Pick<GameState, "frost">): number {
  return (frost?.clock ?? 0) / TICKS_PER_SECOND;
}

const near = (one: Point, other: Point, reach: number): boolean =>
  Math.hypot(one.x - other.x, one.y - other.y) < reach;

/** The hits of the shots on the warm things and on the ice, before the shots hit the enemies. */
export function frostHits(state: GameState, events: SimEvent[]): void {
  const { frost } = state;
  if (frost === null) return;
  const stops = (shot: Point, size: number, damage: number): boolean => {
    const warm = frost.warm.find((one) => near(one, shot, FROST[one.kind].radius + size));
    if (warm !== undefined) {
      hitWarm(state, frost, warm, damage, events);
      return true;
    }
    const plate = iceAt(frost, shot);
    if (plate === undefined || !isInField(shot)) return false;
    burstOn(state, frost, crackPlate(frost, plate, onThing(state, damage), shot, events), events);
    return true;
  };
  state.seeds = state.seeds.filter(
    (seed) => isFriendShot(seed) || !stops(seed, seed.radius, seed.damage),
  );
  state.fluffs = state.fluffs.filter((fluff) => !stops(fluff, 8, fluff.damage));
  for (const burst of state.specialBursts) {
    const reach = 150 * burst.size;
    for (const warm of [...frost.warm])
      if (near(warm, burst, reach)) hitWarm(state, frost, warm, 400 * burst.power, events);
    const broken = meltAround(frost, burst, reach);
    if (broken.length > 0)
      events.push({ type: "frost-break", x: burst.x, y: burst.y, count: broken.length });
    burstOn(state, frost, broken, events);
  }
}

const isInField = ({ x, y }: Point): boolean =>
  Math.abs(x) < FIELD.width / 2 && Math.abs(y) < FIELD.height / 2;

/** A shot hits a warm thing. It bursts: the ice around it melts, and the frozen pests in it burst. */
function hitWarm(
  state: GameState,
  frost: Frost,
  warm: WarmThing,
  damage: number,
  events: SimEvent[],
): void {
  warm.hitPoints -= onThing(state, damage);
  warm.hitTicks = 0;
  if (warm.hitPoints > 0) {
    events.push({ type: "frost-warm-hit", x: warm.x, y: warm.y });
    return;
  }
  frost.warm = frost.warm.filter((one) => one !== warm);
  const { melts } = FROST[warm.kind];
  events.push({ type: "frost-warm-bursts", x: warm.x, y: warm.y });
  burstOn(state, frost, meltAround(frost, warm, melts), events);
  if (near(state.player, warm, melts)) frost.chill = 0;
}

/** All frozen pests on these plates burst. */
function burstOn(state: GameState, frost: Frost, plates: number[], events: SimEvent[]): void {
  if (plates.length === 0) return;
  const gone = new Set(plates);
  for (const enemy of state.enemies.filter((one) => isFrozen(frost, one)))
    if (gone.has(plateAt(enemy))) shatter(state, frost, enemy, events);
}

const isFrozen = (frost: Frost, { id }: Pick<Enemy, "id">): boolean =>
  frost.pests.some((pest) => pest.id === id && pest.frozen !== null);

/** A frozen pest bursts into shards. It pays two times its pollen. */
function shatter(state: GameState, frost: Frost, enemy: Enemy, events: SimEvent[]): void {
  if (!state.enemies.includes(enemy)) return;
  hurt(state, enemy, 1_000_000, events);
  state.enemies = state.enemies.filter((one) => one !== enemy);
  frost.pests = frost.pests.filter(({ id }) => id !== enemy.id);
  payGuest(state, frost.book, enemy.id, enemy, true);
  frost.burst += 1;
  frost.chain.count += 1;
  frost.chain.ticks = 0;
  const { count, key } = frost.chain;
  events.push({ type: "frost-shatter", x: enemy.x, y: enemy.y, count, key });
  const start = random(state) * 2 * Math.PI;
  for (let index = 0; index < SHARDS.count; index++) {
    const angle = start + (index / SHARDS.count) * 2 * Math.PI;
    const { x, y } = enemy;
    frost.shards.push({
      ...{ x, y, prevX: x, prevY: y, ticks: 0 },
      ...{ speedX: Math.cos(angle) * SHARDS.speed, speedY: Math.sin(angle) * SHARDS.speed },
    });
  }
}

/** The level for one tick, after the enemies moved. */
export function frostPlay(state: GameState, events: SimEvent[]): void {
  const group = state.wave.frost;
  if (group === undefined) {
    state.frost = null;
    return;
  }
  state.frost ??= firstFrost();
  const { frost } = state;
  frost.bitten = false;
  payDead(state, frost, events);
  frost.clock += state.enemies.length === 0 && frost.warm.length === 0 ? FROST.emptyClock : 1;
  bring(state, frost, group, events);
  if (!frost.broken) growIce(frost);
  moveWarm(state, frost);
  freezePests(state, frost, events);
  moveShards(state, frost, events);
  coolSeven(state, frost, events);
  riseSun(state, frost, group, events);
}

/** A pest that a stone killed pays its share: a frozen one two times. */
function payDead(state: GameState, frost: Frost, events: readonly SimEvent[]): void {
  frost.chain.ticks += 1;
  if (frost.chain.ticks > ticksOf(0.8) && frost.chain.count > 0)
    frost.chain = { count: 0, ticks: 1000, key: frost.chain.key + 1 };
  for (const event of events)
    if (event.type === "enemy-died")
      payGuest(state, frost.book, event.id, event, isFrozen(frost, event));
}

function bring(state: GameState, frost: Frost, group: FrostGroup, events: SimEvent[]): void {
  const seconds = frostClock(state);
  bringGuests(state, group.guests, frost.book, seconds);
  const warm = group.warm[frost.nextWarm];
  if (warm !== undefined && seconds >= warm.at) {
    frost.nextWarm += 1;
    const y = FIELD.height / 2 + 70;
    frost.warm.push({
      ...{ id: state.nextId, kind: warm.kind, x: warm.x, y, prevX: warm.x, prevY: y },
      ...{ homeX: warm.x, age: 0, hitPoints: FROST[warm.kind].hitPoints, hitTicks: 1000 },
    });
    state.nextId += 1;
    events.push({ type: "frost-warm", x: warm.x, y });
  }
  const wave = group.waves[frost.nextWave];
  if (wave !== undefined && seconds >= wave.at && frost.breath === null) {
    frost.nextWave += 1;
    frost.breath = breathOf(state, wave.side);
    events.push({ type: "frost-warn", ...mouthOf(frost.breath), side: wave.side });
  }
  const { breath } = frost;
  if (breath === null) return;
  breath.ticks += 1;
  if (breath.ticks === 0) {
    blowIce(frost, breath);
    events.push({ type: "frost-breath", ...mouthOf(breath), side: breath.side });
  }
  if (breath.ticks > ticksOf(BREATH.seconds)) frost.breath = null;
}

/** The place at the edge where a cold breath comes in. */
export function mouthOf({ side, at }: Pick<NonNullable<Frost["breath"]>, "side" | "at">): Point {
  switch (side) {
    case "left":
      return { x: -FIELD.width / 2, y: at };
    case "right":
      return { x: FIELD.width / 2, y: at };
    case "top":
      return { x: at, y: FIELD.height / 2 };
  }
}

/** The warm things sink, sway and melt the ice under them. */
function moveWarm(state: GameState, frost: Frost): void {
  for (const warm of frost.warm) {
    Object.assign(warm, { prevX: warm.x, prevY: warm.y });
    warm.age += 1;
    warm.hitTicks += 1;
    warm.y -= FROST[warm.kind].sinks * TICK_SECONDS;
    warm.x = warm.homeX + Math.sin(warm.age * TICK_SECONDS * 1.1) * 46;
    if (warm.age % 12 === 0) meltAround(frost, warm, FROST.trail);
  }
  frost.warm = frost.warm.filter(({ y }) => y > state.field.bottom - 80);
}

/** A pest over the ice freezes to it, and gets free again after a time: its plate breaks then. */
function freezePests(state: GameState, frost: Frost, events: SimEvent[]): void {
  const known = new Map(frost.pests.map((pest) => [pest.id, pest]));
  frost.pests = state.enemies.map(
    ({ id }) => known.get(id) ?? { id, ticks: 0, frozen: null, warmTicks: 0 },
  );
  frost.pests.forEach((pest, index) => {
    const enemy = state.enemies[index];
    if (enemy === undefined) return;
    pest.warmTicks = Math.max(pest.warmTicks - 1, 0);
    const plate = isInField(enemy) ? iceAt(frost, enemy) : undefined;
    if (pest.frozen !== null) {
      pest.frozen += 1;
      if (plate !== undefined && pest.frozen < ticksOf(FREEZE.frozen)) return;
      // It bends itself free.
      Object.assign(pest, { frozen: null, ticks: 0, warmTicks: ticksOf(FREEZE.warm) });
      const cocoon = state.cocoons.find(({ id }) => id === enemy.id);
      if (cocoon !== undefined) cocoon.wrapTicks = 0;
      if (plate !== undefined) breakPlate(frost, plate, FROST.bare);
      events.push({ type: "frost-free", x: enemy.x, y: enemy.y });
      return;
    }
    const freezes = plate !== undefined && pest.warmTicks === 0 && isReachable(enemy);
    pest.ticks = freezes ? pest.ticks + 1 : Math.max(pest.ticks - 2, 0);
    if (pest.ticks < ticksOf(FREEZE.after)) return;
    pest.frozen = 0;
    state.cocoons = state.cocoons.filter(({ id }) => id !== enemy.id);
    state.cocoons.push({
      ...{ id: enemy.id, wrapTicks: 1_000_000, settleTicks: ticksOf(0.7), held: true, ice: true },
    });
    events.push({ type: "frost-freeze", x: enemy.x, y: enemy.y });
  });
}

/** The shards fly: they burst the frozen pests, hurt the others, and crack the ice that they pass. */
function moveShards(state: GameState, frost: Frost, events: SimEvent[]): void {
  const flying = frost.shards;
  frost.shards = [];
  for (const shard of flying) {
    Object.assign(shard, { prevX: shard.x, prevY: shard.y, ticks: shard.ticks + 1 });
    shard.x += shard.speedX * TICK_SECONDS;
    shard.y += shard.speedY * TICK_SECONDS;
    if (shard.ticks > ticksOf(SHARDS.seconds)) continue;
    // It leaves its own plate first.
    const plate = shard.ticks > 8 && shard.ticks % 6 === 0 ? iceAt(frost, shard) : undefined;
    if (plate !== undefined)
      burstOn(state, frost, crackPlate(frost, plate, SHARDS.ice, shard, []), events);
    const enemy = state.enemies.find(
      (one) =>
        one.hitPoints > 0 &&
        isReachable(one) &&
        near(one, shard, bodyOf(one.kind).radius + SHARDS.radius),
    );
    if (enemy === undefined) {
      frost.shards.push(shard);
      continue;
    }
    if (isFrozen(frost, enemy)) {
      shatter(state, frost, enemy, events);
      continue;
    }
    if (!hurt(state, enemy, damageOf(enemy, "stone", SHARDS.damage), events)) continue;
    state.enemies = state.enemies.filter((one) => one !== enemy);
    payGuest(state, frost.book, enemy.id, enemy, true);
  }
}

/** Over the ice, Seven gets cold. Too cold, he loses a spot. */
function coolSeven(state: GameState, frost: Frost, events: SimEvent[]): void {
  const { after, again, warms } = FROST.chill;
  const { player } = state;
  if (state.over !== null) return;
  const cold = !frost.broken && iceAt(frost, player) !== undefined;
  frost.chill = clamp(frost.chill + ((cold ? 1 : -warms) * TICK_SECONDS) / after, 0, 1);
  if (frost.chill < 1) return;
  frost.chill = again;
  frost.bitten = true;
  events.push({ type: "frost-bite", x: player.x, y: player.y });
}

/** The sun comes up, and all ice breaks at once. Then the last pests go, and the level ends. */
function riseSun(state: GameState, frost: Frost, group: FrostGroup, events: SimEvent[]): void {
  if (frost.endTicks !== null) {
    frost.endTicks += 1;
    return;
  }
  if (frost.sunTicks === null) {
    if (frostClock(state) < SUN.at) return;
    frost.sunTicks = 0;
    events.push({ type: "frost-sun", x: -FIELD.width / 2, y: FIELD.height / 2 });
    return;
  }
  frost.sunTicks += 1;
  if (frost.sunTicks === ticksOf(SUN.rises)) {
    frost.broken = true;
    const middle = { x: 0, y: 60 };
    burstOn(state, frost, meltAround(frost, middle, 2000), events);
    // The light is too much for the others.
    for (const enemy of [...state.enemies]) {
      if (!isReachable(enemy) || !hurt(state, enemy, SUN.damage, events)) continue;
      state.enemies = state.enemies.filter((one) => one !== enemy);
      payGuest(state, frost.book, enemy.id, enemy, true);
    }
    sendGrains(state, middle, FROST.pollen.sun);
    events.push({ type: "frost-thaw", ...middle });
  }
  if (frost.broken && areGuestsGone(state, group.guests, frost.book)) frost.endTicks = 0;
}

/** True if the cold bites Seven in this tick. */
export function frostHurts(state: GameState): boolean {
  return state.frost?.bitten === true;
}

/** True until the sun is up, the last pest is gone, and Seven has his pollen. */
export function isFrostOn(state: GameState): boolean {
  if (state.wave.frost === undefined) return false;
  const endTicks = state.frost?.endTicks ?? null;
  return endTicks === null || endTicks < ticksOf(FROST.endSeconds) || isPollenFlying(state);
}

/** The part of the level that is over, from 0 to 1. */
export function frostPart(state: GameState): number {
  if (state.wave.frost === undefined) return 0;
  if ((state.frost?.endTicks ?? null) !== null) return 1;
  return Math.min(frostClock(state) / (SUN.at + SUN.rises), 0.97);
}

/** The hint of the level now: at the start, at the first warm thing, and at the sun. */
export function frostHint(state: GameState): LessonHint | null {
  const { frost } = state;
  if (state.wave.frost === undefined) return null;
  if (frost !== null && frost.sunTicks !== null) return "frostSun";
  const seconds = frostClock(state);
  const warm = state.wave.frost.warm[0]?.at ?? Infinity;
  if (seconds >= warm && seconds < warm + FROST.noteSeconds) return "frostWarm";
  return seconds < FROST.hintSeconds ? "frost" : null;
}
