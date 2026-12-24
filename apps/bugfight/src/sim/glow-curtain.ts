import { GLOW_CURTAIN, type CurtainGroup, type CurtainPlan } from "../content/glow-curtain.ts";
import { shotsOnCaveThings, touchesCaveTarget, type CaveTarget } from "./cave-shots.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FRONT_FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import { areGuestsGone, bringGuests, firstBook, payGuest, sendGrains } from "./guests.ts";
import { hurt } from "./hits.ts";
import type { LessonHint } from "./lesson.ts";
import { isPollenFlying } from "./loot.ts";
import {
  PLAYER_HIT_RADIUS,
  type CurtainMother,
  type CurtainSpan,
  type Enemy,
  type GameState,
  type GlowCurtain,
  type GlowCurtains,
} from "./state.ts";
import { onThing } from "./thing-damage.ts";

// "The Glowing Curtain" ("Der leuchtende Vorhang"): the second hazard level of the cave. Curtains of glue come toward Seven.
// He shoots the larvae that hold them, and flies through the gaps. See `GLOW_CURTAIN` in `content/glow-curtain.ts`.

export function firstGlowCurtains(): GlowCurtains {
  return {
    ...{ clock: 0, curtains: [], next: 0, book: firstBook(), freed: 0, carry: 0 },
    ...{ goalTicks: null, motherTicks: null, endTicks: null, bitten: false },
    ...{ travelled: 0, speed: GLOW_CURTAIN.speed },
  };
}

/** The curtains, or null in other levels. */
export function curtainsOf(state: GameState): GlowCurtains | null {
  return state.wave.glowCurtain === undefined ? null : state.attacks.glowCurtain;
}

/** How far a curtain that sways is to the side now. `ago`: so many ticks before now. */
export function swayOf(
  { style, ticks, side }: Pick<GlowCurtain, "style" | "ticks" | "side">,
  ago = 0,
): number {
  if (style !== "sway") return 0;
  const { far, rate } = GLOW_CURTAIN.sway;
  return side * far * Math.sin((ticks - ago) * TICK_SECONDS * rate);
}

/** The place of a larva: it hangs in front of the cord, on the side of Seven. */
export function larvaAt(curtain: GlowCurtain, { x }: Pick<CurtainSpan, "x">): Point {
  return { x: x + swayOf(curtain), y: curtain.y - GLOW_CURTAIN.larva.front };
}

/** The place of what sticks in the threads of a larva: beside the larva, so that a stone can hit it. */
export function preyAt(curtain: GlowCurtain, { x, half, id }: CurtainSpan): Point {
  const side = id % 2 === 0 ? 1 : -1;
  return { x: x + swayOf(curtain) + side * half * 0.56, y: curtain.y + GLOW_CURTAIN.prey.back };
}

export function motherAt(curtain: GlowCurtain, { x }: Pick<CurtainMother, "x">): Point {
  return { x: x + swayOf(curtain), y: curtain.y - GLOW_CURTAIN.larva.front - 6 };
}

/** The gaps of a curtain, from the left to the right: neighbors that fell are one gap. The edges are places in the field. */
export function gapsOf(curtain: GlowCurtain): { from: number; to: number }[] {
  const gaps: { from: number; to: number }[] = [];
  const shift = swayOf(curtain);
  let open = false;
  for (const { x, half, fallTicks, closed } of curtain.spans) {
    if (fallTicks === null || fallTicks < ticksOf(GLOW_CURTAIN.fall.safe)) {
      open = false;
      continue;
    }
    const wide = half * (1 - closed);
    const last = gaps.at(-1);
    if (open && last !== undefined && closed === 0) last.to = x + shift + wide;
    else gaps.push({ from: x + shift - wide, to: x + shift + wide });
    open = closed === 0;
  }
  return gaps;
}

/** True if the glue of a curtain is at this place. */
function isGlue(curtain: GlowCurtain, { x, y }: Point, keep: number): boolean {
  const { deep } = GLOW_CURTAIN;
  if (y + keep < curtain.y - 8 || y - keep > curtain.y + deep) return false;
  return !gapsOf(curtain).some(({ from, to }) => x - keep > from && x + keep < to);
}

function newCurtain(state: GameState, plan: CurtainPlan): GlowCurtain {
  const { wide, larva, prey, mother, drip } = GLOW_CURTAIN;
  const half = wide / plan.spans / 2;
  const id = state.nextId;
  state.nextId += 1 + plan.spans;
  const y = FRONT_FIELD.top + 50;
  return {
    ...{ id, y, prevY: y, speed: GLOW_CURTAIN.speed, ticks: 0, style: plan.style },
    side: plan.side ?? 1,
    spans: Array.from({ length: plan.spans }, (_, index) => ({
      ...{ id: id + 1 + index, x: -wide / 2 + half * (2 * index + 1), half },
      ...{ hitPoints: larva.hitPoints, fallTicks: null, hitTicks: 999, swellTicks: null },
      ...{ closed: 0, glue: prey.glue, struck: [] },
      prey:
        plan.midges?.includes(index) === true
          ? "midge"
          : plan.fireflies?.includes(index) === true
            ? "firefly"
            : null,
    })),
    mother:
      plan.mother === true
        ? {
            ...{ x: -420, prevX: -420, hitPoints: mother.hitPoints },
            ...{ hitTicks: 999, span: null, spinTicks: 0 },
          }
        : null,
    dripTicks: ticksOf(drip.first),
  };
}

/** The larvae, the big larva and the things in the glue that a stone can hit now. */
function curtainTargets(state: GameState, level: GlowCurtains, events: SimEvent[]): CaveTarget[] {
  const { larva, prey, mother: big } = GLOW_CURTAIN;
  return level.curtains.flatMap((curtain) => {
    if (curtain.y > state.field.top + 10) return [];
    const { mother } = curtain;
    const targets: CaveTarget[] =
      mother === null
        ? []
        : [
            {
              ...motherAt(curtain, mother),
              radius: big.radius,
              hit: (damage, at) => {
                mother.hitPoints -= onThing(state, damage);
                mother.hitTicks = 0;
                events.push({ type: "curtain-hit", ...at });
                if (mother.hitPoints <= 0) dropMother(state, level, curtain, events);
              },
            },
          ];
    for (const span of curtain.spans) {
      if (span.fallTicks !== null) continue;
      targets.push({
        ...larvaAt(curtain, span),
        radius: larva.radius,
        hit: (damage, at) => {
          span.hitPoints -= onThing(state, damage);
          span.hitTicks = 0;
          events.push({ type: "curtain-hit", ...at });
          if (span.hitPoints <= 0) fallThreads(state, level, curtain, span, events);
        },
      });
      if (span.prey === null) continue;
      targets.push({
        ...preyAt(curtain, span),
        radius: prey.radius,
        hit: (damage, at) => {
          span.glue -= onThing(state, damage);
          events.push({ type: "curtain-hit", ...at });
          if (span.glue <= 0) freePrey(state, level, curtain, span, events);
        },
      });
    }
    return targets;
  });
}

/** The threads of a larva fall, and what sticks in them is free. */
function fallThreads(
  state: GameState,
  level: GlowCurtains,
  curtain: GlowCurtain,
  span: CurtainSpan,
  events: SimEvent[],
): void {
  if (span.fallTicks !== null) return;
  span.fallTicks = 0;
  span.swellTicks = null;
  const at = larvaAt(curtain, span);
  events.push({ type: "curtain-falls", wide: span.half * 2, ...at });
  freePrey(state, level, curtain, span, events);
}

/** A midge flies away and leaves its pollen. A firefly bursts: all threads near it fall. */
function freePrey(
  state: GameState,
  level: GlowCurtains,
  curtain: GlowCurtain,
  span: CurtainSpan,
  events: SimEvent[],
): void {
  const { prey } = span;
  if (prey === null) return;
  span.prey = null;
  const at = preyAt(curtain, span);
  if (prey === "midge") {
    level.freed += 1;
    level.carry += GLOW_CURTAIN.pollen.midge;
    const grains = Math.floor(level.carry);
    level.carry -= grains;
    sendGrains(state, at, grains);
    events.push({ type: "curtain-freed", ...at });
    if (level.freed !== GLOW_CURTAIN.goal) return;
    level.goalTicks = 0;
    sendGrains(state, at, GLOW_CURTAIN.pollen.goal);
    events.push({ type: "curtain-goal", ...at });
    return;
  }
  const { reach, damage } = GLOW_CURTAIN.burst;
  events.push({ type: "curtain-burst", ...at });
  for (const other of level.curtains)
    for (const one of other.spans)
      if (distanceOf(larvaAt(other, one), at) < reach)
        fallThreads(state, level, other, one, events);
  hitGuests(state, level, [], damage, events, (enemy) => distanceOf(enemy, at) < reach);
}

/** The big larva is gone: all threads of her curtain fall. */
function dropMother(
  state: GameState,
  level: GlowCurtains,
  curtain: GlowCurtain,
  events: SimEvent[],
): void {
  if (curtain.mother === null) return;
  const at = motherAt(curtain, curtain.mother);
  curtain.mother = null;
  sendGrains(state, at, GLOW_CURTAIN.pollen.mother);
  events.push({ type: "curtain-mother-falls", ...at });
  for (const span of curtain.spans) fallThreads(state, level, curtain, span, events);
}

/** The stones on the larvae, before they hit the enemies. */
export function curtainHits(state: GameState, events: SimEvent[]): void {
  const level = curtainsOf(state);
  if (level === null) return;
  shotsOnCaveThings(state, () => curtainTargets(state, level, events), true);
}

/** True if a special shot touches a larva or a thing in the glue: it bursts there. */
export function touchesCurtain(state: GameState, shot: Point, size: number): boolean {
  const level = curtainsOf(state);
  return level !== null && touchesCaveTarget(curtainTargets(state, level, []), shot, size);
}

/** The level for one tick, after all hits. */
export function curtainPlay(state: GameState, events: SimEvent[]): void {
  const level = curtainsOf(state);
  const group = state.wave.glowCurtain;
  if (level === null || group === undefined) return;
  level.bitten = false;
  for (const event of events)
    if (event.type === "enemy-died") payGuest(state, level.book, event.id, event, false);
  const empty = state.enemies.length === 0 && level.curtains.length === 0;
  level.clock += empty ? GLOW_CURTAIN.emptyClock : 1;
  const seconds = level.clock * TICK_SECONDS;
  bringGuests(state, group.crowds, level.book, seconds);
  const plan = group.curtains[level.next];
  if (plan !== undefined && plan.at <= seconds) {
    level.next += 1;
    const curtain = newCurtain(state, plan);
    level.curtains.push(curtain);
    if (curtain.mother !== null) level.motherTicks = 0;
    events.push({ type: "curtain-comes", big: plan.mother === true, x: 0, y: curtain.y - 80 });
  }
  if (level.goalTicks !== null) level.goalTicks += 1;
  if (level.motherTicks !== null) level.motherTicks += 1;
  level.travelled += level.speed * TICK_SECONDS;
  for (const curtain of level.curtains) moveCurtain(state, level, curtain, events);
  level.curtains = level.curtains.filter(
    ({ y }) => y > FRONT_FIELD.bottom - GLOW_CURTAIN.deep - 40,
  );
  endCurtains(state, level, group, events);
}

function moveCurtain(
  state: GameState,
  level: GlowCurtains,
  curtain: GlowCurtain,
  events: SimEvent[],
): void {
  curtain.prevY = curtain.y;
  curtain.y -= curtain.speed * TICK_SECONDS;
  curtain.ticks += 1;
  for (const span of curtain.spans) moveSpan(state, level, curtain, span, events);
  if (curtain.mother !== null) moveMother(state, curtain, curtain.mother, events);
  dripGlue(state, curtain, events);
  if (state.over === null && isGlue(curtain, state.player, PLAYER_HIT_RADIUS * 0.45))
    level.bitten = true;
}

function moveSpan(
  state: GameState,
  level: GlowCurtains,
  curtain: GlowCurtain,
  span: CurtainSpan,
  events: SimEvent[],
): void {
  span.hitTicks += 1;
  if (span.fallTicks === null) return;
  span.fallTicks += 1;
  const { seconds, damage, more } = GLOW_CURTAIN.fall;
  if (span.fallTicks < ticksOf(seconds)) {
    const { x, y } = larvaAt(curtain, span);
    hitGuests(
      ...([state, level, span.struck, damage, events] as const),
      (enemy) =>
        Math.abs(enemy.x - x) < span.half &&
        enemy.y > y - more &&
        enemy.y < y + GLOW_CURTAIN.deep + more,
    );
  }
  const { wait, perSecond, most } = GLOW_CURTAIN.close;
  if (curtain.style === "close" && span.fallTicks > ticksOf(wait))
    span.closed = Math.min(span.closed + perSecond * TICK_SECONDS, most);
}

/** The big larva creeps to the nearest gap and spins there. With no gap, she stays in front of Seven. */
function moveMother(
  state: GameState,
  curtain: GlowCurtain,
  mother: CurtainMother,
  events: SimEvent[],
): void {
  const { speed, guard, spin, part } = GLOW_CURTAIN.mother;
  mother.prevX = mother.x;
  mother.hitTicks += 1;
  const nearest = curtain.spans
    .filter(({ fallTicks }) => fallTicks !== null && fallTicks > ticksOf(GLOW_CURTAIN.fall.seconds))
    .toSorted((one, other) => Math.abs(one.x - mother.x) - Math.abs(other.x - mother.x))[0];
  const to = nearest?.x ?? clamp(state.player.x - swayOf(curtain), -700, 700);
  const most = (nearest === undefined ? guard : speed) * TICK_SECONDS;
  mother.x += clamp(to - mother.x, -most, most);
  if (nearest === undefined || Math.abs(mother.x - nearest.x) > 2) {
    Object.assign(mother, { span: null, spinTicks: 0 });
    return;
  }
  if (mother.span === null) events.push({ type: "curtain-spins", ...motherAt(curtain, mother) });
  mother.span = nearest.id;
  mother.spinTicks += 1;
  if (mother.spinTicks < ticksOf(spin)) return;
  Object.assign(nearest, {
    ...{ fallTicks: null, closed: 0, struck: [], hitTicks: 999 },
    hitPoints: GLOW_CURTAIN.larva.hitPoints * part,
  });
  Object.assign(mother, { span: null, spinTicks: 0 });
}

/** The larva nearest to Seven swells, and then it flings a drop of glue at him. */
function dripGlue(state: GameState, curtain: GlowCurtain, events: SimEvent[]): void {
  const { every, warn, speed, radius, near, far } = GLOW_CURTAIN.drip;
  const { player } = state;
  for (const span of curtain.spans) {
    if (span.swellTicks === null) continue;
    span.swellTicks += 1;
    if (span.swellTicks < ticksOf(warn)) continue;
    span.swellTicks = null;
    const { x, y } = larvaAt(curtain, span);
    const long = Math.max(Math.hypot(player.x - x, player.y - y), 1);
    state.drops.push({
      ...{ x, y, prevX: x, prevY: y, radius },
      ...{ speedX: ((player.x - x) / long) * speed, speedY: ((player.y - y) / long) * speed },
    });
    events.push({ type: "curtain-flings", x, y });
  }
  curtain.dripTicks -= 1;
  if (curtain.dripTicks > 0) return;
  curtain.dripTicks = ticksOf(every);
  const above = curtain.y - player.y;
  if (above < near || above > far || state.over !== null) return;
  const [nearest] = curtain.spans
    .filter(({ fallTicks }) => fallTicks === null)
    .toSorted(
      (one, other) =>
        Math.abs(larvaAt(curtain, one).x - player.x) -
        Math.abs(larvaAt(curtain, other).x - player.x),
    );
  if (nearest !== undefined) nearest.swellTicks = 0;
}

/** The threads or a firefly hit the guests, each one once (`struck`). */
function hitGuests(
  state: GameState,
  level: GlowCurtains,
  struck: number[],
  damage: number,
  events: SimEvent[],
  isIn: (enemy: Enemy) => boolean,
): void {
  const dead = new Set<number>();
  for (const enemy of state.enemies) {
    if (enemy.hitPoints <= 0 || !isReachable(enemy) || struck.includes(enemy.id)) continue;
    if (!isIn(enemy)) continue;
    struck.push(enemy.id);
    const { toughness, tougher } = state.round;
    const killed = hurt(state, enemy, damage * toughness * (tougher[enemy.kind] ?? 1), events);
    events.push({ type: "curtain-catches", x: enemy.x, y: enemy.y, killed });
    if (!killed) continue;
    dead.add(enemy.id);
    payGuest(state, level.book, enemy.id, enemy, true);
  }
  if (dead.size > 0) state.enemies = state.enemies.filter(({ id }) => !dead.has(id));
}

/** After the last curtain, the lights of all larvae shine on the roof, as stars. */
function endCurtains(
  state: GameState,
  level: GlowCurtains,
  group: CurtainGroup,
  events: SimEvent[],
): void {
  if (level.endTicks === null) {
    if (level.next < group.curtains.length || level.curtains.length > 0) return;
    if (!areGuestsGone(state, group.crowds, level.book)) return;
    level.endTicks = 0;
    events.push({ type: "curtain-ends", x: 0, y: 0 });
    return;
  }
  level.endTicks += 1;
  if (level.endTicks === ticksOf(GLOW_CURTAIN.end.pay))
    sendGrains(state, { x: 0, y: 120 }, GLOW_CURTAIN.pollen.end);
}

/** True if the glue of a curtain touches Seven in this tick. */
export function curtainHurts(state: GameState): boolean {
  return curtainsOf(state)?.bitten === true;
}

export function areCurtainsOn(state: GameState): boolean {
  const level = curtainsOf(state);
  if (level === null) return false;
  const { endTicks } = level;
  return endTicks === null || endTicks < ticksOf(GLOW_CURTAIN.end.seconds) || isPollenFlying(state);
}

/** The part of the level that is over, from 0 to 1. */
export function curtainPart(state: GameState): number {
  const level = curtainsOf(state);
  const group = state.wave.glowCurtain;
  if (level === null || group === undefined) return 0;
  if (level.endTicks !== null) return 1;
  const last = Math.max(0, ...group.curtains.map(({ at }) => at)) + 9;
  return Math.min(level.clock / TICKS_PER_SECOND / last, 0.97);
}

export function curtainHint(state: GameState): LessonHint | null {
  const level = curtainsOf(state);
  if (level === null) return null;
  const note = ticksOf(GLOW_CURTAIN.noteSeconds);
  if (level.endTicks !== null) return "curtainEnds";
  if (level.clock < ticksOf(GLOW_CURTAIN.hintSeconds)) return "curtain";
  if (level.goalTicks !== null && level.goalTicks < note) return "curtainGoal";
  if (level.motherTicks !== null && level.motherTicks < note) return "curtainMother";
  // The second hint: what sticks in the glue.
  return level.clock < ticksOf(GLOW_CURTAIN.hintSeconds + 5) ? "curtainPrey" : null;
}
