import {
  BIG_CATERPILLAR as BOSS,
  type BigCaterpillarGroup,
  type BossPhase,
} from "../content/enemies.ts";
import {
  entryStart,
  flinch,
  followHit,
  isEntering,
  isShielded,
  newBossParts,
  nextPhase,
  roar,
} from "./boss.ts";
import { caterpillarX, newOnThread } from "./caterpillars.ts";
import { setState, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { dropShower } from "./loot.ts";
import { random } from "./random.ts";
import type { BigCaterpillar, Enemy, GameState } from "./state.ts";

/**
 * The big caterpillar, the mini boss of the tutorial: its entrance, its twig, its three phases, its spit, its calls and
 * its frass. See `BIG_CATERPILLAR` in `content/enemies.ts`.
 */

/** Adds the big caterpillar of a boss fight to the list. It waits over the field. Its height comes in its moves. */
export function addBigCaterpillar(_group: BigCaterpillarGroup, enemies: Enemy[]): void {
  enemies.push({
    kind: "bigcaterpillar",
    id: enemies.length + 1,
    x: 0,
    y: entryStart(BOSS),
    prevX: 0,
    prevY: entryStart(BOSS),
    hitPoints: BOSS.hitPoints,
    state: "waiting",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    spitTicks: ticksOf(BOSS.firstSpitSeconds),
    frassTicks: 0,
    rock: 0,
    swing: 0,
    callTicks: 0,
    calls: 0,
    lightningTicks: ticksOf(BOSS.storm.lightning[1].min),
    ...newBossParts(BOSS.hitPoints),
  });
}

/** The rules of its phase now. */
function phaseOf(boss: BigCaterpillar): BossPhase {
  return BOSS.phases[boss.phase];
}

/** True while nothing can hurt it: in its entrance and its cries of rage. Its cry that calls is its weak spot. */
export function isCaterpillarUntouchable(boss: BigCaterpillar): boolean {
  return isShielded(boss);
}

/** True while its head is up: the weak spot. It lifts its head to spit and to call. */
export function isCaterpillarOpen(boss: BigCaterpillar): boolean {
  return boss.state === "rearing" || boss.state === "spitting" || boss.state === "calling";
}

/** The part of the damage of a hit that the boss takes: none in its cries, much with its head up, little else. */
export function caterpillarDamage(boss: BigCaterpillar, damage: number): number {
  if (isCaterpillarUntouchable(boss)) return 0;
  return damage * (isCaterpillarOpen(boss) ? BOSS.openDamage : BOSS.closedDamage);
}

/**
 * The place of the boss at a tick. Its leaf hangs at the end of its twig, a pendulum from a point `BOSS.twig` over its
 * place: the wind sways it a little, and from phase 2 on the caterpillar rocks it to and fro. Its swing goes into
 * `boss.swing`: the figure turns with its twig.
 */
function swingTo(
  boss: BigCaterpillar,
  group: BigCaterpillarGroup,
  tick: number,
): { x: number; y: number } {
  const wind = Math.sin(tick * TICK_SECONDS * ((2 * Math.PI) / BOSS.swaySeconds)) * BOSS.swayAngle;
  boss.swing = wind + Math.sin(boss.rock) * BOSS.rockAngle;
  return {
    x: Math.sin(boss.swing) * BOSS.twig,
    y: group.top + BOSS.twig * (1 - Math.cos(boss.swing)),
  };
}

/** A drop of the boss: it starts at this place, with this speed and this radius. */
function pushDrop(
  state: GameState,
  at: { x: number; y: number },
  speedX: number,
  speedY: number,
  radius: number,
): void {
  state.drops.push({ x: at.x, y: at.y, prevX: at.x, prevY: at.y, speedX, speedY, radius });
}

/** The fan of drops from its mouth at Seven. */
function spit(state: GameState, boss: BigCaterpillar): void {
  const { shots } = phaseOf(boss);
  const mouth = { x: boss.x, y: boss.y + BOSS.mouthY };
  const middle = Math.atan2(state.player.y - mouth.y, state.player.x - mouth.x);
  for (let shot = 0; shot < shots; shot++) {
    const angle = middle + (shot - (shots - 1) / 2) * BOSS.spread;
    const speed = BOSS.dropSpeed;
    pushDrop(state, mouth, Math.cos(angle) * speed, Math.sin(angle) * speed, BOSS.dropRadius);
  }
}

/** A ball of frass that falls slowly from its back end. */
function dropFrass(state: GameState, boss: BigCaterpillar, events: SimEvent[]): void {
  const at = { x: boss.x, y: boss.y + BOSS.backY };
  pushDrop(state, at, 0, -BOSS.frassSpeed, BOSS.frassRadius);
  events.push({ type: "frass-drop", x: at.x, y: at.y });
}

/** Small caterpillars come down on their silk threads, one after the other, at places spread over the field. */
function callCaterpillars(
  state: GameState,
  summon: { kind: "caterpillar" | "peacock"; count: number },
  boss: BigCaterpillar,
): void {
  const { kind, count } = summon;
  for (let index = 0; index < count; index++) {
    const x = caterpillarX(boss.calls * count + index);
    state.enemies.push(newOnThread(kind, state.nextId, x, index * 0.6));
    state.nextId += 1;
  }
  boss.calls += 1;
}

/**
 * The parts of a phase that go on in each tick while it eats, spits or calls: it rocks its twig from phase 2 on, and
 * drops frass in phase 3.
 */
function rockAndFrass(state: GameState, boss: BigCaterpillar, events: SimEvent[]): void {
  const { rockSeconds, frassEverySeconds } = phaseOf(boss);
  // The time to its next call goes on while it eats and spits. The call itself waits until it eats.
  boss.callTicks = Math.max(boss.callTicks - 1, 0);
  if (rockSeconds !== null) boss.rock += ((2 * Math.PI) / rockSeconds) * TICK_SECONDS;
  if (frassEverySeconds === null) return;
  boss.frassTicks -= 1;
  if (boss.frassTicks <= 0) {
    dropFrass(state, boss, events);
    boss.frassTicks = ticksOf(frassEverySeconds);
  }
}

/** After a cry: it eats, and its first spit comes soon. */
function startEating(boss: BigCaterpillar): void {
  setState(boss, "eating");
  boss.spitTicks = ticksOf(BOSS.firstSpitSeconds);
}

/** It eats: its next call or its next spit comes. A call goes first. */
function eat(state: GameState, boss: BigCaterpillar, events: SimEvent[]): void {
  const { summon } = phaseOf(boss);
  if (summon !== null) {
    if (boss.callTicks <= 0) {
      setState(boss, "calling");
      events.push({ type: "boss-call", x: boss.x, y: boss.y });
      callCaterpillars(state, summon, boss);
      boss.callTicks = ticksOf(summon.everySeconds);
      return;
    }
  }
  boss.spitTicks -= 1;
  if (boss.spitTicks <= 0) setState(boss, "rearing");
}

/**
 * The length of its cry now, or null: its roar at its entrance, its cry of rage at a new phase, and its cry that calls
 * the small caterpillars. All its cries look the same (the user's wish).
 */
export function bigCaterpillarCry(boss: BigCaterpillar): number | null {
  switch (boss.state) {
    case "roaring":
      return BOSS.roarSeconds;
    case "raging":
      return BOSS.rageSeconds;
    case "calling":
      return BOSS.callSeconds;
    case "waiting":
    case "entering":
    case "noticing":
    case "eating":
    case "rearing":
    case "spitting":
      return null;
  }
}

/** The weather of its fight now (`storm` in `BIG_CATERPILLAR`). */
export type Storm = {
  /** From 0 (sun) to the dark of its phase. 1 is the dark of the shower of rain. */
  clouds: number;
  /** The drizzle in the background, from 0 to 1. */
  drizzle: number;
};

/** The times of its entrance in seconds: the first time, or short in a new try after a death (`again`). */
export type Entrance = {
  approach: number;
  entry: number;
  unaware: number;
  notice: number;
  munch: boolean;
};

export function entranceOf(state: GameState): Entrance {
  if (state.round.again) {
    return {
      approach: BOSS.again.approachSeconds,
      entry: BOSS.again.entrySeconds,
      unaware: 0,
      notice: 0,
      munch: false,
    };
  }
  return {
    approach: BOSS.approachSeconds,
    entry: BOSS.entrySeconds,
    unaware: BOSS.unawareSeconds,
    notice: BOSS.noticeSeconds,
    munch: true,
  };
}

/**
 * The storm of its fight: the clouds and the drizzle come in its entrance, from its start until its leaf is at its
 * place. Each phase is darker.
 */
export function bigCaterpillarStorm(state: GameState, boss: BigCaterpillar): Storm {
  const { clouds, drizzle } = BOSS.storm;
  if (!isEntering(boss) || boss.state === "noticing") {
    return { clouds: clouds[boss.phase], drizzle: drizzle[boss.phase] };
  }
  const { approach, entry } = entranceOf(state);
  const part =
    boss.state === "waiting" ? 0 : Math.min(boss.stateTicks / ticksOf(approach + entry), 1);
  return { clouds: part * clouds[1], drizzle: part * drizzle[1] };
}

/** A lightning flashes, and the time to the next one starts again. */
function flash(state: GameState, boss: BigCaterpillar, events: SimEvent[]): void {
  const { min, max } = BOSS.storm.lightning[boss.phase];
  boss.lightningTicks = ticksOf(min + (max - min) * random(state));
  events.push({ type: "lightning" });
}

/** While it fights, a lightning flashes from time to time. Its cries bring their own lightning. */
function storm(state: GameState, boss: BigCaterpillar, events: SimEvent[]): void {
  if (isShielded(boss)) return;
  boss.lightningTicks -= 1;
  if (boss.lightningTicks <= 0) flash(state, boss, events);
}

/**
 * Its leaf under its place after it came down: its weight bends the twig, the leaf goes down and springs back. `since`
 * is the time since the leaf came to its place, in seconds.
 */
function bounceOf(since: number): number {
  const { depth, seconds } = BOSS.bounce;
  if (since >= seconds * 2) return 0;
  // Its deepest point is a quarter of a swing after the leaf came: there it is `depth` under its place.
  const fade = Math.exp(-(since - seconds / 4) / (seconds * 0.6));
  return depth * Math.sin((2 * Math.PI * since) / seconds) * fade;
}

/**
 * Its entrance in one tick (see `BIG_CATERPILLAR`): it waits over the field and munches while the tree comes, its
 * leaf comes down and bounces, it eats on, then it sees Seven ("noticing"). In a new try after a death, it roars at
 * once when its leaf is at its place.
 */
function enterArena(
  state: GameState,
  boss: BigCaterpillar,
  placeY: number,
  events: SimEvent[],
): void {
  if (boss.state === "waiting") {
    setState(boss, "entering");
    return;
  }
  const times = entranceOf(state);
  const seconds = boss.stateTicks * TICK_SECONDS;
  const landing = times.approach + times.entry;
  if (
    times.munch &&
    seconds < landing + times.unaware &&
    boss.stateTicks % ticksOf(BOSS.munchSeconds) === 0
  ) {
    events.push({ type: "boss-munch", x: boss.x, y: boss.y });
  }
  const start = entryStart(BOSS);
  if (seconds < times.approach) {
    boss.y = start;
    return;
  }
  // The weight pulls the leaf down: it gets faster until it is at its place.
  const part = Math.min((seconds - times.approach) / times.entry, 1);
  boss.y = start + (placeY - start) * part ** 1.6;
  if (boss.stateTicks === ticksOf(landing))
    events.push({ type: "boss-land", x: boss.x, y: placeY });
  if (part < 1) return;
  const since = seconds - landing;
  boss.y = placeY - bounceOf(since);
  boss.swing += (BOSS.bounce.swing / BOSS.bounce.depth) * bounceOf(since);
  if (since < times.unaware) return;
  if (times.notice > 0) {
    setState(boss, "noticing");
    return;
  }
  roar(boss, events);
  flash(state, boss, events);
}

/** Moves the big caterpillar for one tick. */
export function moveBigCaterpillar(
  state: GameState,
  boss: BigCaterpillar,
  group: BigCaterpillarGroup,
  events: SimEvent[],
): void {
  const place = swingTo(boss, group, state.tick);
  boss.x = place.x;
  followHit(boss);
  storm(state, boss, events);
  switch (boss.state) {
    case "waiting":
    case "entering":
      enterArena(state, boss, place.y, events);
      return;
    case "noticing":
      // It stares at Seven. Then it cries out, with a lightning.
      boss.y = place.y;
      if (boss.stateTicks >= ticksOf(BOSS.noticeSeconds)) {
        roar(boss, events);
        flash(state, boss, events);
      }
      return;
    case "roaring":
      boss.y = place.y;
      if (boss.stateTicks >= ticksOf(BOSS.roarSeconds)) startEating(boss);
      return;
    case "raging":
      boss.y = place.y;
      if (boss.stateTicks >= ticksOf(BOSS.rageSeconds)) startEating(boss);
      return;
    case "eating":
      boss.y = place.y;
      rockAndFrass(state, boss, events);
      eat(state, boss, events);
      return;
    case "calling":
      // A cry calls the caterpillars: it does not rock its twig meanwhile.
      boss.y = place.y;
      if (boss.stateTicks >= ticksOf(BOSS.callSeconds)) startEating(boss);
      return;
    case "rearing":
      boss.y = place.y;
      rockAndFrass(state, boss, events);
      if (boss.stateTicks >= ticksOf(BOSS.rearSeconds)) {
        spit(state, boss);
        setState(boss, "spitting");
      }
      return;
    case "spitting":
      boss.y = place.y;
      rockAndFrass(state, boss, events);
      if (boss.stateTicks >= ticksOf(BOSS.spitSeconds)) {
        setState(boss, "eating");
        boss.spitTicks = ticksOf(phaseOf(boss).spitEverySeconds);
      }
      return;
  }
}

/**
 * After a hit: it flinches (`sim/boss.ts`). When a new phase starts, its first frass (in phase 3) comes in the first
 * tick after its cry of rage, and its first call a short time later.
 */
export function hurtBigCaterpillar(
  state: GameState,
  boss: BigCaterpillar,
  before: number,
  events: SimEvent[],
): void {
  flinch(boss, before, isCaterpillarOpen(boss));
  if (!nextPhase(boss, events)) return;
  flash(state, boss, events);
  boss.frassTicks = 0;
  boss.callTicks = ticksOf(BOSS.firstCallSeconds);
}

/** Its death: a shower of pollen and a weapon capsule. */
export function bigCaterpillarDied(state: GameState, boss: BigCaterpillar): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}
