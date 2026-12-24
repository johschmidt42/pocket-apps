import { ORGAN, ORGAN_PIPES, type OrganGroup, type OrganPipe } from "../content/dripstone-organ.ts";
import { bodyOf } from "../content/enemies.ts";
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
  type Enemy,
  type GameState,
  type Organ,
  type OrganBlow,
  type OrganFall,
  type OrganPipeState,
  type OrganWave,
} from "./state.ts";
import { onThing } from "./thing-damage.ts";

// "The Dripstone Organ" ("Die Tropfsteinorgel"): the first hazard level of the cave. The player plays the pipes with his
// stones, and the air of the pipes sweeps the enemies away. See `ORGAN` in `content/dripstone-organ.ts`.

/** The state at the start: the pipes fill one after the other. */
export function firstOrgan(): Organ {
  const { first, each } = ORGAN.startSeconds;
  return {
    clock: 0,
    pipes: ORGAN_PIPES.map((_, index) => ({
      air: 1 - (first + index * each) / ORGAN.fillSeconds,
      ...{ soundTicks: null, plug: 0, inChord: false },
    })),
    ...{ blows: [], waves: [], falls: [], nextDrop: 0, nextSpike: 0, book: firstBook() },
    ...{ struck: [], swept: 0, crystals: [], fullTicks: null },
    ...{ endTicks: null, endTones: 0, bitten: false },
  };
}

/** The organ, or null in other levels. */
export function organOf(state: GameState): Organ | null {
  return state.wave.organ === undefined ? null : state.attacks.organ;
}

/** The time of the clock of the level, in seconds. */
export function organClock({ clock }: Pick<Organ, "clock">): number {
  return clock / TICKS_PER_SECOND;
}

/** True if a stone makes this pipe sound now: it is full of air and has no plug. */
export function isPipeFull({ air, plug }: Pick<OrganPipeState, "air" | "plug">): boolean {
  return air >= 1 && plug <= 0;
}

/** How far a fall is on its way to the ground, from 0 to 1. */
export function organFallPart({ what, ticks }: Pick<OrganFall, "what" | "ticks">): number {
  return clamp(ticks / ticksOf(what === "drop" ? ORGAN.drop.fall : ORGAN.spike.warn), 0, 1);
}

/** The height of the front of the air of a pipe, and of its end: the column between them blows. */
export function blowReach({ pipe, ticks }: Pick<OrganBlow, "pipe" | "ticks">): {
  from: number;
  to: number;
} {
  const { y } = pipeAt(pipe);
  const { speed, seconds } = ORGAN.blow;
  const time = ticks * TICK_SECONDS;
  return {
    from: y + Math.max(time - seconds * 0.55, 0) * speed,
    to: Math.min(y + time * speed, FRONT_FIELD.top + 60),
  };
}

/** The height of the crest of the wave of a chord in the column `x`: it is a wide bow that rolls up the field. */
export function waveHeight(wave: Pick<OrganWave, "x" | "ticks">, x: number): number {
  const { from, to, seconds } = ORGAN.chord;
  const part = clamp((wave.ticks * TICK_SECONDS) / seconds, 0, 1);
  return from + (to - from) * part ** 1.25 - 0.00016 * (x - wave.x) ** 2;
}

function pipeAt(index: number): OrganPipe {
  return ORGAN_PIPES[index] ?? { x: 0, y: 0, radius: 0 };
}

/** The mouths that a stone can hit now: the full pipes, and the ones with a plug. A stone flies over the others. */
export function organTargets(state: GameState, organ: Organ, events: SimEvent[]): CaveTarget[] {
  if (organ.endTicks !== null) return [];
  return organ.pipes.flatMap((pipe, index) => {
    if (!isPipeFull(pipe) && pipe.plug <= 0) return [];
    const { x, y, radius } = pipeAt(index);
    return {
      ...{ x, y, radius: radius + ORGAN.rim },
      hit: (damage: number) => {
        if (pipe.plug <= 0) {
          playPipe(state, organ, index, false, events);
          return;
        }
        pipe.plug -= onThing(state, damage);
        events.push({ type: "organ-plug-hit", x, y });
        if (pipe.plug <= 0) playPipe(state, organ, index, true, events);
      },
    };
  });
}

/** A pipe sounds: its air blows up the field. The third neighbor in a row makes it a chord. */
function playPipe(
  state: GameState,
  organ: Organ,
  index: number,
  cannon: boolean,
  events: SimEvent[],
): void {
  const pipe = organ.pipes[index];
  if (pipe === undefined) return;
  Object.assign(pipe, { air: 0, soundTicks: 0, plug: 0, inChord: false });
  organ.blows.push({ pipe: index, ticks: 0, cannon, struck: [] });
  const { x, y } = pipeAt(index);
  events.push({ type: "organ-tone", pipe: index, cannon, x, y });
  const chord = chordOf(organ, index);
  if (chord === null) return;
  for (const member of chord) member.inChord = true;
  organ.waves.push({ x, ticks: 0, struck: [] });
  events.push({ type: "organ-chord", x, y });
  lightCrystal(state, organ, { x, y }, events);
}

/** The three neighbors that sound now one after the other with this pipe among them, or null. */
function chordOf(organ: Organ, index: number): OrganPipeState[] | null {
  const most = ticksOf(ORGAN.chord.gap);
  for (const first of [index - 2, index - 1, index]) {
    const trio = first < 0 ? [] : organ.pipes.slice(first, first + 3);
    const ages = trio.flatMap(({ soundTicks, inChord }) =>
      soundTicks === null || inChord ? [] : soundTicks,
    );
    if (ages.length < 3) continue;
    const [a = 0, b = 0, c = 0] = ages.toSorted((one, other) => one - other);
    if (b - a <= most && c - b <= most) return trio;
  }
  return null;
}

/** The next crystal starts to shine and gives its pollen. With the last one, all of them sing. */
function lightCrystal(state: GameState, organ: Organ, from: Point, events: SimEvent[]): void {
  const at = ORGAN.crystals[organ.crystals.length];
  if (at === undefined) return;
  organ.crystals.push(0);
  sendGrains(state, at, ORGAN.pollen.crystal);
  events.push({ type: "organ-crystal", index: organ.crystals.length - 1, ...from });
  if (organ.crystals.length < ORGAN.crystals.length) return;
  organ.fullTicks = 0;
  for (const x of [-500, 0, 500]) organ.waves.push({ x, ticks: 0, struck: [] });
  sendGrains(state, at, ORGAN.pollen.full);
  events.push({ type: "organ-full", x: 0, y: 0 });
}

/** The stones on the mouths of the pipes, before they hit the enemies. */
export function organHits(state: GameState, events: SimEvent[]): void {
  const organ = organOf(state);
  if (organ === null) return;
  shotsOnCaveThings(state, () => organTargets(state, organ, events), false);
}

/** True if a special shot touches a mouth that sounds: it bursts there. */
export function touchesOrgan(state: GameState, shot: Point, size: number): boolean {
  const organ = organOf(state);
  return organ !== null && touchesCaveTarget(organTargets(state, organ, []), shot, size);
}

/** The level for one tick, after all hits. */
export function organPlay(state: GameState, events: SimEvent[]): void {
  const organ = organOf(state);
  const group = state.wave.organ;
  if (organ === null || group === undefined) return;
  organ.bitten = false;
  paySwept(state, organ, events);
  organ.clock += state.enemies.length === 0 ? ORGAN.emptyClock : 1;
  bringGuests(state, group.crowds, organ.book, organClock(organ));
  for (const pipe of organ.pipes) {
    if (pipe.soundTicks !== null) pipe.soundTicks += 1;
    if (pipe.plug <= 0) pipe.air = Math.min(pipe.air + TICK_SECONDS / ORGAN.fillSeconds, 1);
  }
  organ.crystals = organ.crystals.map((ticks) => ticks + 1);
  if (organ.fullTicks !== null) organ.fullTicks += 1;
  fallFromRoof(state, organ, group, events);
  blowAir(state, organ, events);
  rollWaves(state, organ, events);
  endOrgan(state, organ, group, events);
}

/** The guests that died pay: two times their share if the air hit them a moment ago. */
function paySwept(state: GameState, organ: Organ, events: readonly SimEvent[]): void {
  for (const struck of organ.struck) struck.ticks += 1;
  for (const event of events) {
    if (event.type !== "enemy-died") continue;
    const swept = organ.struck.some(({ id }) => id === event.id);
    if (swept) organ.swept += 1;
    payGuest(state, organ.book, event.id, event, swept);
  }
  organ.struck = organ.struck.filter(({ ticks }) => ticks < ticksOf(ORGAN.sweepKill));
}

/** The next drops and thin dripstones come off the roof, and the ones that arrive land. */
function fallFromRoof(state: GameState, organ: Organ, group: OrganGroup, events: SimEvent[]): void {
  const seconds = organClock(organ);
  if (organ.endTicks === null) {
    const drop = group.drops[organ.nextDrop];
    if (drop !== undefined && drop.at <= seconds) {
      organ.nextDrop += 1;
      const { x, y } = pipeAt(drop.pipe);
      organ.falls.push({ id: newFallId(state), what: "drop", x, y, pipe: drop.pipe, ticks: 0 });
    }
    const spike = group.spikes[organ.nextSpike];
    if (spike !== undefined && spike.at <= seconds) {
      organ.nextSpike += 1;
      const pipe = spike.onto === "seven" ? null : spike.onto;
      const { x, y } = pipe === null ? state.player : pipeAt(pipe);
      organ.falls.push({ id: newFallId(state), what: "spike", x, y, pipe, ticks: 0 });
      events.push({ type: "organ-spike-warns", x, y });
    }
  }
  organ.falls = organ.falls.filter((fall) => {
    fall.ticks += 1;
    if (organFallPart(fall) < 1) return true;
    land(state, organ, fall, events);
    return false;
  });
}

function newFallId(state: GameState): number {
  const id = state.nextId;
  state.nextId += 1;
  return id;
}

function land(state: GameState, organ: Organ, fall: OrganFall, events: SimEvent[]): void {
  const { x, y } = fall;
  const pipe = fall.pipe === null ? undefined : organ.pipes[fall.pipe];
  if (fall.what === "drop") {
    events.push({ type: "organ-drop", x, y });
    if (fall.pipe === null || pipe === undefined || organ.endTicks !== null) return;
    if (isPipeFull(pipe)) playPipe(state, organ, fall.pipe, false, events);
    else pipe.air = 1;
    return;
  }
  if (distanceOf(fall, state.player) < ORGAN.spike.radius + PLAYER_HIT_RADIUS * 0.5)
    organ.bitten = state.over === null;
  if (pipe !== undefined && organ.endTicks === null) pipe.plug = ORGAN.spike.plug;
  events.push({ type: "organ-spike-lands", plugs: pipe !== undefined, x, y });
}

/** The columns of air: they take the shots of the enemies with them, and they hit each enemy once. */
function blowAir(state: GameState, organ: Organ, events: SimEvent[]): void {
  for (const blow of organ.blows) {
    blow.ticks += 1;
    const { x, radius } = pipeAt(blow.pipe);
    const wide = radius + ORGAN.blow.wider;
    const { from, to } = blowReach(blow);
    const inside = (at: Point, more: number) =>
      Math.abs(at.x - x) < wide + more && at.y > from - 40 - more && at.y < to + more;
    state.drops = state.drops.filter((drop) => !inside(drop, 0));
    sweep(
      state,
      organ,
      blow.struck,
      blow.cannon ? ORGAN.cannon : ORGAN.blow.damage,
      events,
      (enemy) => inside(enemy, bodyOf(enemy.kind).radius * 0.7),
    );
  }
  organ.blows = organ.blows.filter(({ ticks }) => ticks < ticksOf(ORGAN.blow.seconds));
}

/** The waves of the chords roll up the field. */
function rollWaves(state: GameState, organ: Organ, events: SimEvent[]): void {
  const { deep, seconds, damage } = ORGAN.chord;
  for (const wave of organ.waves) {
    wave.ticks += 1;
    const inside = (at: Point, more: number) => {
      const crest = waveHeight(wave, at.x);
      return at.y < crest + more && at.y > crest - deep - more;
    };
    state.drops = state.drops.filter((drop) => !inside(drop, 0));
    sweep(state, organ, wave.struck, damage, events, (enemy) =>
      inside(enemy, bodyOf(enemy.kind).radius * 0.7),
    );
  }
  organ.waves = organ.waves.filter(({ ticks }) => ticks < ticksOf(seconds));
}

/** The air hits the enemies in it, each one once (`struck`). */
function sweep(
  state: GameState,
  organ: Organ,
  struck: number[],
  damage: number,
  events: SimEvent[],
  isIn: (enemy: Enemy) => boolean,
): void {
  const dead = new Set<number>();
  for (const enemy of state.enemies) {
    if (enemy.hitPoints <= 0 || !isReachable(enemy) || struck.includes(enemy.id) || !isIn(enemy))
      continue;
    struck.push(enemy.id);
    const old = organ.struck.find(({ id }) => id === enemy.id);
    if (old === undefined) organ.struck.push({ id: enemy.id, ticks: 0 });
    else old.ticks = 0;
    // A cover or a shell does not help against air. The toughness of the chapter does not count too: the organ is as strong
    // against each kind in each chapter.
    const { toughness, tougher } = state.round;
    const killed = hurt(state, enemy, damage * toughness * (tougher[enemy.kind] ?? 1), events);
    events.push({ type: "organ-sweep", x: enemy.x, y: enemy.y, killed });
    if (!killed) continue;
    dead.add(enemy.id);
    organ.swept += 1;
    payGuest(state, organ.book, enemy.id, enemy, true);
  }
  if (dead.size > 0) state.enemies = state.enemies.filter(({ id }) => !dead.has(id));
}

/** When the last guest is gone, the organ plays by itself: up the scale, and then all pipes together. */
function endOrgan(state: GameState, organ: Organ, group: OrganGroup, events: SimEvent[]): void {
  if (organ.endTicks === null) {
    if (!areGuestsGone(state, group.crowds, organ.book)) return;
    organ.endTicks = 0;
    organ.falls = [];
    for (const pipe of organ.pipes) Object.assign(pipe, { plug: 0, air: 1 });
    return;
  }
  organ.endTicks += 1;
  const { step: each, all } = ORGAN.finale;
  const count = organ.pipes.length;
  const next = organ.endTones;
  const at = next < count ? next * each : all;
  if (next > count || organ.endTicks < ticksOf(at)) return;
  organ.endTones += 1;
  const sounding = next < count ? [next] : organ.pipes.map((_, index) => index);
  for (const index of sounding) {
    const pipe = organ.pipes[index];
    if (pipe !== undefined) pipe.soundTicks = 0;
    organ.blows.push({ pipe: index, ticks: 0, cannon: false, struck: [] });
  }
  if (next < count) {
    const { x, y } = pipeAt(next);
    events.push({ type: "organ-tone", pipe: next, cannon: false, x, y });
    return;
  }
  organ.waves.push({ x: 0, ticks: 0, struck: [] });
  sendGrains(state, { x: 0, y: 60 }, ORGAN.pollen.end);
  events.push({ type: "organ-ends", x: 0, y: 0 });
}

/** True if a thin dripstone hits Seven in this tick. */
export function organHurts(state: GameState): boolean {
  return organOf(state)?.bitten === true;
}

/** True until the last piece is over and Seven has his pollen. */
export function isOrganOn(state: GameState): boolean {
  const organ = organOf(state);
  if (organ === null) return false;
  return (
    organ.endTicks === null ||
    organ.endTicks < ticksOf(ORGAN.finale.seconds) ||
    isPollenFlying(state)
  );
}

/** The part of the level that is over, from 0 to 1. */
export function organPart(state: GameState): number {
  const organ = organOf(state);
  const group = state.wave.organ;
  if (organ === null || group === undefined) return 0;
  if (organ.endTicks !== null) return 1;
  const last = Math.max(0, ...group.crowds.map(({ at }) => at)) + 10;
  return Math.min(organClock(organ) / last, 0.97);
}

/** The hint of the level now: at the start, at the first chord, and when all crystals shine. */
export function organHint(state: GameState): LessonHint | null {
  const organ = organOf(state);
  if (organ === null) return null;
  if (organ.endTicks !== null) return "organEnds";
  if (organClock(organ) < ORGAN.hintSeconds) return "organ";
  const note = ticksOf(ORGAN.noteSeconds);
  if (organ.fullTicks !== null && organ.fullTicks < note) return "organFull";
  const [first] = organ.crystals;
  // Without a chord, the hint for it comes back now and then: the crystals wait for chords.
  if (first === undefined) return organClock(organ) % 14 < 5 ? "organChord" : null;
  return null;
}
