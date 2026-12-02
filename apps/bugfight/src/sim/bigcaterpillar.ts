import {
  BIG_CATERPILLAR as BOSS,
  type BigCaterpillarGroup,
  type BossPhase,
} from "../content/enemies.ts";
import { caterpillarX, newOnThread } from "./caterpillars.ts";
import { ABOVE_FIELD, setState, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { dropShower } from "./loot.ts";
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
    y: ABOVE_FIELD + BOSS.radius,
    prevX: 0,
    prevY: ABOVE_FIELD + BOSS.radius,
    hitPoints: BOSS.hitPoints,
    state: "waiting",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    phase: 1,
    spitTicks: ticksOf(BOSS.firstSpitSeconds),
    frassTicks: 0,
    rock: 0,
    swing: 0,
    callTicks: 0,
    calls: 0,
    hitTicks: 0,
    hitWeak: false,
    blockTicks: 0,
    trail: BOSS.hitPoints,
    trailTicks: 0,
  });
}

/** The rules of its phase now. */
function phaseOf(boss: BigCaterpillar): BossPhase {
  return BOSS.phases[boss.phase];
}

/** True while nothing can hurt the boss: during its entrance and its cries. */
export function isUntouchable(boss: BigCaterpillar): boolean {
  return (
    boss.state === "waiting" ||
    boss.state === "entering" ||
    boss.state === "roaring" ||
    boss.state === "raging"
  );
}

/** True while its head is up: the weak spot. It lifts its head to spit and to call. */
export function isOpen(boss: BigCaterpillar): boolean {
  return boss.state === "rearing" || boss.state === "spitting" || boss.state === "calling";
}

/** The part of the damage of a hit that the boss takes: none in its cries, much with its head up, little else. */
export function bossDamage(boss: BigCaterpillar, damage: number): number {
  if (isUntouchable(boss)) return 0;
  return damage * (isOpen(boss) ? BOSS.openDamage : BOSS.closedDamage);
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
function dropFrass(state: GameState, boss: BigCaterpillar): void {
  pushDrop(state, { x: boss.x, y: boss.y + BOSS.backY }, 0, -BOSS.frassSpeed, BOSS.frassRadius);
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
function rockAndFrass(state: GameState, boss: BigCaterpillar): void {
  const { rockSeconds, frassEverySeconds } = phaseOf(boss);
  // The time to its next call goes on while it eats and spits. The call itself waits until it eats.
  boss.callTicks = Math.max(boss.callTicks - 1, 0);
  if (rockSeconds !== null) boss.rock += ((2 * Math.PI) / rockSeconds) * TICK_SECONDS;
  if (frassEverySeconds === null) return;
  boss.frassTicks -= 1;
  if (boss.frassTicks <= 0) {
    dropFrass(state, boss);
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

/** The flinch after a hit ends, and the lost part of the bar of its life follows its hit points down. */
function followHit(boss: BigCaterpillar): void {
  boss.hitTicks = Math.max(boss.hitTicks - 1, 0);
  boss.blockTicks = Math.max(boss.blockTicks - 1, 0);
  if (boss.trailTicks > 0) {
    boss.trailTicks -= 1;
    return;
  }
  boss.trail = Math.max(
    boss.trail - BOSS.hitPoints * BOSS.trailSpeed * TICK_SECONDS,
    boss.hitPoints,
  );
}

/**
 * The flinch of a hit that took hit points. A hit on its weak spot is stronger. A hit that took nothing (in its
 * entrance and its cries) bounced off: it shines for a moment, and it does not flinch.
 */
function flinch(boss: BigCaterpillar, before: number): void {
  if (boss.hitPoints >= before) {
    boss.blockTicks = ticksOf(BOSS.flinchSeconds);
    return;
  }
  boss.hitTicks = ticksOf(BOSS.flinchSeconds);
  boss.hitWeak = isOpen(boss);
  boss.trailTicks = ticksOf(BOSS.trailSeconds);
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
  switch (boss.state) {
    case "waiting":
      setState(boss, "entering");
      return;
    case "entering": {
      // The twig bends down from the top edge: the leaf comes to its place, slower at the end.
      const part = Math.min(boss.stateTicks / ticksOf(BOSS.entrySeconds), 1);
      const ease = 1 - (1 - part) ** 3;
      const start = ABOVE_FIELD + BOSS.radius;
      boss.y = start + (place.y - start) * ease;
      if (part >= 1) {
        setState(boss, "roaring");
        events.push({ type: "boss-roar", x: boss.x, y: boss.y });
      }
      return;
    }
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
      rockAndFrass(state, boss);
      eat(state, boss, events);
      return;
    case "calling":
      // A cry calls the caterpillars: it does not rock its twig meanwhile.
      boss.y = place.y;
      if (boss.stateTicks >= ticksOf(BOSS.callSeconds)) startEating(boss);
      return;
    case "rearing":
      boss.y = place.y;
      rockAndFrass(state, boss);
      if (boss.stateTicks >= ticksOf(BOSS.rearSeconds)) {
        spit(state, boss);
        setState(boss, "spitting");
      }
      return;
    case "spitting":
      boss.y = place.y;
      rockAndFrass(state, boss);
      if (boss.stateTicks >= ticksOf(BOSS.spitSeconds)) {
        setState(boss, "eating");
        boss.spitTicks = ticksOf(phaseOf(boss).spitEverySeconds);
      }
      return;
  }
}

/** The phase after each phase. The last phase has none. */
const NEXT_PHASE = { 1: 2, 2: 3, 3: null } as const;

/**
 * After a hit: when its hit points fall to the start of the next phase, it cries out in rage, and the next phase
 * starts. Its first frass (in phase 3) comes in the first tick after its cry, its first call a short time later.
 */
export function hurtBigCaterpillar(boss: BigCaterpillar, before: number, events: SimEvent[]): void {
  flinch(boss, before);
  const next = NEXT_PHASE[boss.phase];
  if (next === null || boss.hitPoints <= 0) return;
  if (boss.hitPoints > BOSS.hitPoints * BOSS.phases[next].from) return;
  boss.phase = next;
  boss.frassTicks = 0;
  boss.callTicks = ticksOf(BOSS.firstCallSeconds);
  setState(boss, "raging");
  events.push({ type: "boss-rage", x: boss.x, y: boss.y });
}

/** Its death: a shower of pollen and a weapon capsule. */
export function bigCaterpillarDied(state: GameState, boss: BigCaterpillar): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}
