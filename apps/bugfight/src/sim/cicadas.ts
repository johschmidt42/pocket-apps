import { CICADA, type CicadaGroup } from "../content/hunters.ts";
import { clamp } from "./curves.ts";
import { rowX, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import {
  breakGapRings,
  fitGap,
  gapRingTouches,
  moveGapRings,
  openGapRing,
  turnGap,
} from "./song-rings.ts";
import { PLAYER_HIT_RADIUS, type Enemy, type GameState } from "./state.ts";
import type { Cicada, CicadaAttack } from "./state-hunters.ts";
import { aimPointOf } from "./target.ts";

// The cicada ("Singzikade", chapter 7). It sits on a stalk and sings: rings with one gap grow from it (`song-rings.ts`). They
// sing in a rhythm, one after the other. Hits stop a song, and its rings break. See `CICADA` in `content/hunters.ts`.

const { beat, song, ring: RING, hush, flee } = CICADA;
/** The stalks start this far over the top edge. */
export const STALK_ROOT_Y = FIELD.height / 2 + 60;
/** A stalk that is out is this much higher. */
export const STALK_AWAY = FIELD.height / 2 + 220;
const TRIES = 7;
const STALK_X = FIELD.width / 2 - 130;

const isCicada = (enemy: Enemy): enemy is Cicada => enemy.kind === "cicada";

/** The place of a stalk: a row, each second one lower. */
function homeOf(group: CicadaGroup, slot: number): Point {
  return {
    x: rowX(group.count, CICADA.width, slot),
    y: group.top - (slot % 2) * CICADA.rowGap,
  };
}

/** Adds the cicadas of a wave to the list. Each one waits over the top edge, on its stalk. */
export function addCicadas(group: CicadaGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const home = homeOf(group, slot);
    const y = home.y + STALK_AWAY;
    enemies.push({
      kind: "cicada",
      id: enemies.length + 1,
      x: home.x,
      y,
      prevX: home.x,
      prevY: y,
      hitPoints: CICADA.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(0.2 + slot * CICADA.entryGapSeconds),
      gasTicks: 0,
      slot,
      homeX: home.x,
      homeY: home.y,
      fromX: home.x,
      fromY: y,
      sung: 0,
      gap: -Math.PI / 2,
      gapWay: slot % 2 === 0 ? 1 : -1,
      hurt: 0,
      fled: false,
      aimX: 0,
      aimY: -1,
    });
  }
}

export function firstCicadaAttack(): CicadaAttack {
  return { ticks: ticksOf(beat.firstSeconds), next: 0, rings: [], nextRing: 1, stalks: [] };
}

/** A new stalk comes in for a cicada. The old one goes. */
function addStalk(state: GameState, cicada: Cicada): void {
  const { stalks } = state.attacks.cicada;
  for (const stalk of stalks) if (stalk.cicada === cicada.id) stalk.cicada = 0;
  const id = Math.max(0, ...stalks.map((stalk) => stalk.id)) + 1;
  // It leans in from the outside.
  const rootX = cicada.homeX * 1.14 + (cicada.slot % 2 === 0 ? 46 : -46);
  stalks.push({ id, x: cicada.homeX, y: cicada.homeY, rootX, out: 1, cicada: cicada.id });
}

/** The way of a stalk into the field: fast at first, soft at the end. */
export function stalkShift(out: number): number {
  return out * out * STALK_AWAY;
}

/** The stalks come in and go out for one tick. */
function moveStalks(state: GameState): void {
  const attack = state.attacks.cicada;
  const living = state.enemies.filter(isCicada).map(({ id }) => id);
  for (const stalk of attack.stalks) {
    const used = living.includes(stalk.cicada);
    const seconds = used ? CICADA.entrySeconds : CICADA.stalkSeconds;
    stalk.out = clamp(stalk.out + ((used ? -1 : 1) * TICK_SECONDS) / seconds, 0, 1);
  }
  attack.stalks = attack.stalks.filter((stalk) => stalk.out < 1 || living.includes(stalk.cicada));
}

/** The rings and the stalks move, and on each beat, the next cicada in the row starts its song. */
export function startCicadaAttacks(
  state: GameState,
  free: Cicada[],
  group: CicadaGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.cicada;
  attack.rings = moveGapRings(attack.rings);
  moveStalks(state);
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const ready = free.filter((cicada) => cicada.state === "sitting");
  const order = (cicada: Cicada) => (cicada.slot - attack.next + group.count) % group.count;
  const next = ready.toSorted((one, other) => order(one) - order(other))[0];
  if (next === undefined) {
    attack.ticks = ticksOf(0.2);
    return;
  }
  attack.next = (next.slot + 1) % group.count;
  attack.ticks = ticksOf(free.length <= beat.fewFrom ? beat.fewSeconds : beat.beatSeconds);
  next.sung = 0;
  next.hurt = 0;
  setState(next, "swelling");
  events.push({ type: "cicada-swell", x: next.x, y: next.y });
}

/** The direction from a cicada to a place, in the lower part (`song.most` to each side of straight down). */
function downTo(cicada: Cicada, x: number, y: number): number {
  const off = Math.atan2(y - cicada.y, x - cicada.x) + Math.PI / 2;
  return -Math.PI / 2 + clamp(Math.atan2(Math.sin(off), Math.cos(off)), -song.most, song.most);
}

/** The gap of the first ring: a little to the side of Seven. */
function firstGap(state: GameState, cicada: Cicada): number {
  const target = aimPointOf(state, cicada);
  const aside = (random(state) * 2 - 1) * song.aside * Math.abs(cicada.y - target.y);
  return downTo(cicada, target.x + aside, target.y);
}

/** A ring starts. Its gap is the next one of the song, if Seven has a way from the gaps of the other rings to it. */
function sing(state: GameState, cicada: Cicada, events: SimEvent[]): void {
  const attack = state.attacks.cicada;
  const target = aimPointOf(state, cicada);
  const start = { x: cicada.x, y: cicada.y, radius: RING.from, speed: RING.speed };
  const away = turnGap(cicada.gap, cicada.gapWay === 1 ? -1 : 1, song.turn, song.most);
  const steps = [0, -160, 160, -320, 320].map((x) => downTo(cicada, target.x + x, target.y));
  cicada.gap = fitGap(attack.rings, start, [cicada.gap, away.gap, ...steps], target.y, song.pace);
  attack.rings.push(
    openGapRing({
      id: attack.nextRing,
      singer: cicada.id,
      ...start,
      reach: RING.reach,
      gap: cicada.gap,
      gapHalf: RING.gap,
      half: RING.half,
    }),
  );
  attack.nextRing += 1;
  const next = turnGap(cicada.gap, cicada.gapWay, song.turn, song.most);
  cicada.gap = next.gap;
  cicada.gapWay = next.way;
  events.push({ type: "cicada-sing", x: cicada.x, y: cicada.y });
}

/** A place for its new stalk: far from its old one, and far from the others. */
function newHome(state: GameState, cicada: Cicada, group: CicadaGroup): Point {
  const others = state.enemies.filter(isCicada).filter(({ id }) => id !== cicada.id);
  let best: Point = { x: -cicada.homeX, y: cicada.homeY };
  let bestRoom = -1;
  for (let tried = 0; tried < TRIES; tried++) {
    const place = {
      x: (random(state) * 2 - 1) * STALK_X,
      y: group.top - random(state) * CICADA.rowGap,
    };
    const room = Math.min(
      Math.abs(place.x - cicada.homeX) - flee.least,
      ...others.map((other) => Math.abs(place.x - other.homeX)),
    );
    if (room > bestRoom) {
      best = place;
      bestRoom = room;
    }
  }
  return best;
}

/** It takes off: it squirts at Seven, as real cicadas do when they flee, and flies to a new stalk. */
function takeOff(state: GameState, cicada: Cicada, group: CicadaGroup, events: SimEvent[]): void {
  const home = newHome(state, cicada, group);
  cicada.fled = true;
  cicada.fromX = cicada.x;
  cicada.fromY = cicada.y;
  cicada.homeX = home.x;
  cicada.homeY = home.y;
  addStalk(state, cicada);
  breakGapRings(state.attacks.cicada.rings, cicada.id);
  const target = aimPointOf(state, cicada);
  const to = Math.atan2(target.y - cicada.y, target.x - cicada.x);
  for (let index = 0; index < flee.drops; index++) {
    const angle = to + (index - (flee.drops - 1) / 2) * flee.spread;
    state.drops.push({
      x: cicada.x,
      y: cicada.y,
      prevX: cicada.x,
      prevY: cicada.y,
      speedX: Math.cos(angle) * flee.dropSpeed,
      speedY: Math.sin(angle) * flee.dropSpeed,
      radius: flee.dropRadius,
    });
  }
  setState(cicada, "fleeing");
  events.push({ type: "cicada-flee", x: cicada.x, y: cicada.y });
}

/** Moves one cicada for one tick. */
export function moveCicada(
  state: GameState,
  cicada: Cicada,
  group: CicadaGroup,
  events: SimEvent[],
): void {
  const seconds = cicada.stateTicks * TICK_SECONDS;
  if (cicada.state !== "waiting" && cicada.state !== "coming" && cicada.state !== "fleeing") {
    if (!cicada.fled && cicada.hitPoints < CICADA.hitPoints * flee.at) {
      takeOff(state, cicada, group, events);
      return;
    }
  }
  switch (cicada.state) {
    case "waiting":
      if (cicada.stateTicks < cicada.delayTicks) return;
      addStalk(state, cicada);
      setState(cicada, "coming");
      return;
    case "coming": {
      const out = 1 - clamp(seconds / CICADA.entrySeconds, 0, 1);
      cicada.y = cicada.homeY + stalkShift(out);
      if (out <= 0) setState(cicada, "sitting");
      return;
    }
    case "sitting":
      return;
    case "swelling":
      if (seconds < song.swellSeconds) return;
      cicada.gap = firstGap(state, cicada);
      setState(cicada, "singing");
      return;
    case "singing":
      if (seconds >= cicada.sung * song.gapSeconds) {
        sing(state, cicada, events);
        cicada.sung += 1;
      }
      if (cicada.sung >= song.rings) setState(cicada, "sitting");
      return;
    case "hushed":
      if (seconds >= hush.seconds) setState(cicada, "sitting");
      return;
    case "fleeing": {
      const part = clamp(seconds / flee.seconds, 0, 1);
      const soft = part * part * (3 - 2 * part);
      cicada.x = cicada.fromX + (cicada.homeX - cicada.fromX) * soft;
      // A bumpy flight, first down and then up to its stalk: a cicada is a bad flier.
      const bump = Math.sin(part * Math.PI) * -46 + Math.sin(part * Math.PI * 5) * 14;
      cicada.y = cicada.fromY + (cicada.homeY - cicada.fromY) * soft + bump;
      if (part >= 1) setState(cicada, "sitting");
      return;
    }
  }
}

/** Hits in its song stop it: its rings break, and it is silent. */
export function hushCicada(
  state: GameState,
  cicada: Cicada,
  before: number,
  events: SimEvent[],
): void {
  if (cicada.state !== "swelling" && cicada.state !== "singing") return;
  cicada.hurt += before - cicada.hitPoints;
  if (cicada.hurt < hush.damage) return;
  breakGapRings(state.attacks.cicada.rings, cicada.id);
  setState(cicada, "hushed");
  events.push({ type: "cicada-hush", x: cicada.x, y: cicada.y });
}

/** With its death, its rings break too. */
export function cicadaDied(state: GameState, cicada: Cicada): void {
  breakGapRings(state.attacks.cicada.rings, cicada.id);
}

/** True if the line of a ring touches Seven. */
export function cicadaSongHurts(state: GameState): boolean {
  return state.attacks.cicada.rings.some((ring) =>
    gapRingTouches(ring, state.player, PLAYER_HIT_RADIUS),
  );
}

/** How far its song swells, from 0 to 1: its warning, and full while it sings. */
export function swellOf(cicada: Cicada): number {
  if (cicada.state === "singing") return 1;
  return cicada.state === "swelling"
    ? clamp((cicada.stateTicks * TICK_SECONDS) / song.swellSeconds, 0, 1)
    : 0;
}
