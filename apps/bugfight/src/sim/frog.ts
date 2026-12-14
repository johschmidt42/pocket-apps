import {
  baitGrains,
  FROG,
  MIDGE,
  WATER_NUT,
  type FrogGroup,
  type FrogLook,
  type FrogVisit,
  type MidgeSwarm,
} from "../content/frog.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { dropPollen, layPollen, sendPollen } from "./loot.ts";
import { openGrains } from "./pollen-budget.ts";
import { random } from "./random.ts";
import {
  PLAYER_HIT_RADIUS,
  type Enemy,
  type Frog,
  type FrogTongue,
  type GameState,
  type Midge,
  type WaterNut,
} from "./state.ts";

// The frog ("Nicht bewegen!"): a hazard level of the pond. While its eyes are open, the frog sees what moves: Seven and the
// midges. Its tongue shoots along a marked line to the place where it saw a motion, and it takes all midges on its way.
// While the tongue is out, the frog sees nothing. While its eyes are closed, Seven flies. See `FROG` in `content/frog.ts`.

/** The seconds since the level started. */
export function frogSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** A wave of the frog has no enemies at its start: the midges and the caltrops come on time. */
export function addMidges(): void {
  // Nothing to add.
}

/** The first state of the level. */
export function firstFrogAttack(): GameState["attacks"]["midge"] {
  return {
    ...{ nextVisit: 0, nextSwarm: 0, nextNut: 0, nextBait: 0 },
    frogs: [],
    swarms: [],
    seven: null,
    speedX: 0,
    speedY: 0,
  };
}

/** The frogs in the field now. */
export function frogsOf(state: GameState): Frog[] {
  return state.wave.frog === undefined ? [] : state.attacks.midge.frogs;
}

/** The time at which a look is over. */
const endOf = ({ at, seconds }: FrogLook) => at + seconds;

/** The time of the whole level: until the last frog dived and the water is calm. */
export function frogLength({ visits }: FrogGroup): number {
  return Math.max(0, ...visits.flatMap(({ looks }) => looks.map(endOf))) + FROG.endSeconds;
}

/** True until the last frog is gone and the water is calm: the level is not won before. */
export function isFrogThere(state: GameState): boolean {
  const { frog } = state.wave;
  return frog !== undefined && frogSeconds(state) < frogLength(frog);
}

/** The part of the level that is over, from 0 to 1, by its time. 0 without a frog. */
export function frogPart(state: GameState): number {
  const { frog } = state.wave;
  return frog === undefined ? 0 : Math.min(frogSeconds(state) / frogLength(frog), 1);
}

/** True in the first seconds of the level: its hint shows. */
export function showsFrogHint(state: GameState): boolean {
  return state.wave.frog !== undefined && frogSeconds(state) < FROG.hintSeconds;
}

/** The direction in which a frog looks. */
export function frogWay({ visit }: Pick<Frog, "visit">): Point {
  const { turn } = FROG.seats[visit.seat];
  return { x: -Math.sin(turn), y: Math.cos(turn) };
}

/** The place of the mouth of a frog. */
export function mouthOf(frog: Pick<Frog, "visit">): Point {
  const way = frogWay(frog);
  const { x, y } = FROG.seats[frog.visit.seat];
  return { x: x + way.x * FROG.mouth, y: y + way.y * FROG.mouth };
}

/** The time at which a frog starts to dive: after its last look. */
function diveAt({ looks }: FrogVisit): number {
  return Math.max(0, ...looks.map(endOf)) + FROG.dive.wait;
}

/** How far a frog is out of the water at this time, from 0 (under it) to 1. */
export function frogHeight({ visit }: Pick<Frog, "visit">, now: number): number {
  const { rings, seconds } = FROG.rise;
  const up = clamp((now - visit.come - rings) / seconds, 0, 1);
  const down = clamp((now - diveAt(visit)) / FROG.dive.seconds, 0, 1);
  return Math.min(up, 1 - down);
}

/** How far the lids of a frog are open at this time, from 0 (closed) to 1. */
export function frogLids({ visit, shut }: Pick<Frog, "visit" | "shut">, now: number): number {
  const { open, close, fake } = FROG.lids;
  let lids = 0;
  visit.looks.forEach((look, index) => {
    const opening = clamp((now - look.at + open) / open, 0, 1);
    // First the lids go up only a little: the warning. Then the eyes spring open.
    const up = opening < 0.7 ? smooth(opening / 0.7) * 0.35 : 0.35 + 0.65 * ((opening - 0.7) / 0.3);
    const end = shut !== null && shut.look === index ? shut.at : endOf(look);
    const down = 1 - clamp((now - end) / close, 0, 1);
    const trick = look.fake === undefined ? 1 : fakeLids((now - look.at - look.fake) / fake);
    lids = Math.max(lids, Math.min(up, down) * trick);
  });
  return lids;
}

/** In a fake blink, the lids go down to the half and up again. */
function fakeLids(part: number): number {
  return part <= 0 || part >= 1 ? 1 : 1 - 0.62 * Math.sin(part * Math.PI);
}

/** The look of a frog now, or null while its eyes are closed. Its lids are still open while the tongue is out. */
export function lookNow({ visit, shut }: Pick<Frog, "visit" | "shut">, now: number): number | null {
  const index = visit.looks.findIndex((look) => now >= look.at && now < endOf(look));
  if (index === -1 || (shut !== null && shut.look === index)) return null;
  return index;
}

/** True while a frog sees what moves: its eyes are open, its tongue is in its mouth, and it sees no stars. */
export function isWatching(frog: Frog, now: number): boolean {
  return frog.tongue === null && frog.dazedTicks === 0 && lookNow(frog, now) !== null;
}

/** The next time at which a frog opens its eyes, in seconds from now. Infinity without one. 0 while it looks. */
export function secondsToLook(state: GameState): number {
  const now = frogSeconds(state);
  const { visits = [] } = state.wave.frog ?? {};
  return Math.min(
    Infinity,
    ...visits.flatMap(({ looks }) =>
      looks.filter((look) => endOf(look) > now).map(({ at }) => Math.max(at - now, 0)),
    ),
  );
}

/** The end of the line of a tongue: a little past its goal. */
export function tongueEnd(frog: Pick<Frog, "visit">, { to }: Pick<FrogTongue, "to">): Point {
  const from = mouthOf(frog);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const far = Math.max(Math.hypot(dx, dy), 1);
  const part = (far + FROG.tongue.past) / far;
  return { x: from.x + dx * part, y: from.y + dy * part };
}

/** How far the tongue is out, from 0 to 1. */
export function tongueOut({ phase, ticks }: Pick<FrogTongue, "phase" | "ticks">): number {
  const { outSeconds, backSeconds } = FROG.tongue;
  const seconds = ticks * TICK_SECONDS;
  if (phase === "aim") return 0;
  if (phase === "out") return Math.min(seconds / outSeconds, 1);
  return 1 - smooth(seconds / backSeconds);
}

/** The distance from a place to the line between two points. */
export function farFromLine(from: Point, to: Point, at: Point): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const long = dx * dx + dy * dy;
  const part = long === 0 ? 0 : clamp(((at.x - from.x) * dx + (at.y - from.y) * dy) / long, 0, 1);
  return Math.hypot(from.x + dx * part - at.x, from.y + dy * part - at.y);
}

/** True if a circle at this place touches the tongue when it is so far out. */
export function onTongue(
  frog: Pick<Frog, "visit">,
  tongue: Pick<FrogTongue, "to">,
  out: number,
  at: Point,
  radius: number,
): boolean {
  const from = mouthOf(frog);
  const end = tongueEnd(frog, tongue);
  const tip = { x: from.x + (end.x - from.x) * out, y: from.y + (end.y - from.y) * out };
  const { half, tip: round } = FROG.tongue;
  return (
    farFromLine(from, tip, at) < half + radius ||
    Math.hypot(tip.x - at.x, tip.y - at.y) < round + radius
  );
}

/** True if the tongue of a frog hits Seven now. */
export function tongueHurts(state: GameState): boolean {
  return frogsOf(state).some(
    (frog) =>
      frog.tongue?.phase === "out" &&
      onTongue(frog, frog.tongue, tongueOut(frog.tongue), state.player, PLAYER_HIT_RADIUS * 0.6),
  );
}

/**
 * The level for one tick (`startAttacks` of the kind "midge"): the frogs, the swarms, the caltrops and the pollen on the
 * water come on time, the frogs look, and their tongues shoot.
 */
export function frogLooks(
  state: GameState,
  _free: Midge[],
  group: FrogGroup,
  events: SimEvent[],
): void {
  const director = state.attacks.midge;
  const now = frogSeconds(state);
  watchSeven(state);
  for (const frog of director.frogs) moveFrog(state, frog, now, events);
  director.frogs = director.frogs.filter(
    ({ visit }) => now < diveAt(visit) + FROG.dive.seconds + 0.2,
  );
  moveSwarms(state, events);
  leaveField(state);
  if (state.over !== null) return;
  for (;;) {
    const visit = group.visits[director.nextVisit];
    if (visit === undefined || visit.come > now) break;
    director.nextVisit += 1;
    director.frogs.push(newFrog(director.nextVisit, visit));
  }
  for (;;) {
    const swarm = group.swarms[director.nextSwarm];
    if (swarm === undefined || swarm.at > now) break;
    director.nextSwarm += 1;
    addSwarm(state, swarm);
  }
  for (;;) {
    const nut = group.nuts[director.nextNut];
    if (nut === undefined || nut.at > now) break;
    director.nextNut += 1;
    addNut(state, nut.x);
  }
  for (;;) {
    const bait = group.baits[director.nextBait];
    if (bait === undefined || bait.at > now) break;
    director.nextBait += 1;
    // It lies on the other side of the field: Seven must fly for it.
    const side = state.player.x > 0 ? -1 : 1;
    for (const { x, y } of bait.places) {
      const before = state.loot.length;
      layPollen(state, x * side, y, 1);
      const grain = state.loot[before];
      if (grain === undefined) continue;
      grain.speedY = -FROG.drift;
      events.push({ type: "water-ring", x: x * side, y, size: 0.45 });
    }
  }
}

function newFrog(id: number, visit: FrogVisit): Frog {
  return {
    id,
    visit,
    ...{ alarm: 0, strikes: 0, look: null, shut: null, tongue: null },
    ...{ dazedTicks: 0, hungryTicks: 0, eaten: 0, gulpTicks: 0 },
  };
}

/** The speed of Seven, softened over about a tenth of a second: a mouse sends its way in steps. */
function watchSeven(state: GameState): void {
  const director = state.attacks.midge;
  const { x, y } = state.player;
  const last = director.seven ?? { x, y };
  director.speedX += ((x - last.x) / TICK_SECONDS - director.speedX) * 0.1;
  director.speedY += ((y - last.y) / TICK_SECONDS - director.speedY) * 0.1;
  director.seven = { x, y, way: Math.hypot(x - last.x, y - last.y) };
}

/** A frog for one tick: it comes up, looks, sees a motion and shoots its tongue. */
function moveFrog(state: GameState, frog: Frog, now: number, events: SimEvent[]): void {
  const { visit } = frog;
  const at = FROG.seats[visit.seat];
  const passed = (time: number) => now >= time && now - TICK_SECONDS < time;
  for (const part of [0, 0.36, 0.72]) {
    if (passed(visit.come + part * FROG.rise.rings))
      events.push({ type: "water-ring", ...at, size: 2 + part * 2 });
  }
  if (passed(visit.come + FROG.rise.rings + 0.1)) {
    events.push({ type: "water-splash", ...at, size: 3.4 }, { type: "frog-come", ...at });
  }
  if (passed(diveAt(visit))) {
    events.push({ type: "water-splash", ...at, size: 3 }, { type: "frog-dive", ...at });
  }
  for (const look of visit.looks) {
    if (passed(look.at - FROG.lids.open)) events.push({ type: "frog-open", ...mouthOf(frog) });
    if (passed(endOf(look)) && (frog.shut === null || visit.looks[frog.shut.look] !== look))
      events.push({ type: "frog-close", ...mouthOf(frog) });
  }
  frog.gulpTicks = Math.max(frog.gulpTicks - 1, 0);
  if (frog.dazedTicks > 0) {
    frog.dazedTicks -= 1;
    frog.alarm = 0;
    return;
  }
  if (frog.tongue !== null) {
    moveTongue(state, frog, frog.tongue, now, events);
    return;
  }
  const index = lookNow(frog, now);
  if (index !== frog.look) {
    frog.look = index;
    frog.alarm = 0;
    frog.strikes = 0;
    frog.hungryTicks = 0;
  }
  const look = index === null ? undefined : visit.looks[index];
  if (look === undefined || state.over !== null) {
    frog.alarm = Math.max(frog.alarm - 3 * TICK_SECONDS, 0);
    return;
  }
  see(state, frog, now - look.at, endOf(look) - now, events);
}

/** The frog looks for one tick: it notices the way of Seven, and after a while it takes a midge by itself. */
function see(state: GameState, frog: Frog, since: number, left: number, events: SimEvent[]): void {
  const { way, fade, grace, most } = FROG.alarm;
  const director = state.attacks.midge;
  const moved = director.seven?.way ?? 0;
  frog.alarm = Math.max(frog.alarm + (moved - fade * TICK_SECONDS) / way, 0);
  if (since < grace) frog.alarm = Math.min(frog.alarm, most);
  if (frog.alarm >= 1) {
    const lead = frog.strikes === 0 ? 0 : FROG.tongue.lead;
    const most = { x: FIELD.width / 2 - 30, y: FIELD.height / 2 - 30 };
    const to = {
      x: clamp(state.player.x + director.speedX * lead, -most.x, most.x),
      y: clamp(state.player.y + director.speedY * lead, -most.y, most.y),
    };
    strike(frog, to, true, frog.strikes === 0 ? FROG.tongue.aim : FROG.tongue.again, events);
    return;
  }
  frog.hungryTicks += 1;
  if (frog.hungryTicks < ticksOf(FROG.hungry) || left < 0.25) return;
  const prey = preyOf(state, frog);
  if (prey === undefined) return;
  strike(frog, { x: prey.x, y: prey.y }, false, FROG.tongue.midge, events);
}

/** A midge that the frog takes by itself. A gentle frog takes one only if Seven is far from the line. */
function preyOf(state: GameState, frog: Frog): Midge | undefined {
  const from = mouthOf(frog);
  const midges = state.enemies.filter(
    (enemy): enemy is Midge =>
      enemy.kind === "midge" &&
      Math.abs(enemy.x) < FIELD.width / 2 - 20 &&
      Math.abs(enemy.y) < FIELD.height / 2 - 20 &&
      Math.hypot(enemy.x - from.x, enemy.y - from.y) > 120 &&
      (frog.visit.gentle !== true ||
        farFromLine(from, tongueEnd(frog, { to: enemy }), state.player) > 150),
  );
  return midges[Math.floor(random(state) * midges.length)];
}

function strike(frog: Frog, to: Point, lured: boolean, seconds: number, events: SimEvent[]): void {
  frog.alarm = lured ? 1 : 0;
  frog.hungryTicks = 0;
  if (lured) frog.strikes += 1;
  frog.tongue = {
    phase: "aim",
    ticks: 0,
    aimTicks: ticksOf(seconds),
    to,
    lured,
    caught: [],
    nut: false,
  };
  events.push({ type: "frog-spot", ...to, lured });
}

/** The tongue for one tick: the mark, the way out, and the way back into the mouth. */
function moveTongue(
  state: GameState,
  frog: Frog,
  tongue: FrogTongue,
  now: number,
  events: SimEvent[],
): void {
  const { outSeconds, holdSeconds, backSeconds } = FROG.tongue;
  tongue.ticks += 1;
  if (tongue.phase === "aim") {
    if (tongue.ticks < tongue.aimTicks) return;
    tongue.phase = "out";
    tongue.ticks = 0;
    events.push({ type: "frog-tongue", ...tongueEnd(frog, tongue) });
    return;
  }
  if (tongue.phase === "out") {
    // The hit on Seven counted in the tick before (`playerHits()`): the frog is content, and it closes its eyes.
    if (state.player.safeTicks > 0 && tongueHurts(state)) shutEyes(frog, now);
    lick(state, frog, tongue, events);
    if (!tongue.nut && tongue.ticks < ticksOf(outSeconds + holdSeconds)) return;
    tongue.phase = "back";
    tongue.ticks = 0;
    return;
  }
  if (tongue.ticks < ticksOf(backSeconds)) return;
  const at = mouthOf(frog);
  frog.tongue = null;
  frog.alarm = 0;
  if (tongue.nut) {
    frog.dazedTicks = ticksOf(FROG.dazedSeconds);
    events.push({ type: "frog-dazed", ...at });
    return;
  }
  const count = tongue.caught.length;
  if (count === 0) return;
  frog.eaten += count;
  frog.gulpTicks = ticksOf(0.5);
  events.push({ type: "frog-gulp", ...at, count });
  if (count < FROG.feast) return;
  shutEyes(frog, now);
  events.push({ type: "frog-croak", ...at });
}

/** The frog closes its eyes before the end of its look. */
function shutEyes(frog: Frog, now: number): void {
  const look = lookNow(frog, now);
  if (look !== null) frog.shut = { look, at: now };
}

/** The grains that a catch may give now: the pollen on the water keeps its part. */
function spareGrains(state: GameState): number {
  const { baits = [] } = state.wave.frog ?? {};
  return openGrains(state) - baitGrains({ baits: baits.slice(state.attacks.midge.nextBait) });
}

/** The tongue takes the midges that it touches. A water caltrop stops it: that hurts. */
function lick(state: GameState, frog: Frog, tongue: FrogTongue, events: SimEvent[]): void {
  const out = tongueOut(tongue);
  const { sticky } = FROG.tongue;
  const touched = (enemy: Enemy, radius: number) =>
    onTongue(frog, tongue, out, enemy, radius * 0.6 + sticky);
  const gone = new Set<number>();
  for (const enemy of state.enemies) {
    if (enemy.kind === "midge" && touched(enemy, MIDGE.radius)) {
      gone.add(enemy.id);
      tongue.caught.push({ x: enemy.x - enemy.prevX, y: enemy.y - enemy.prevY });
      const count = tongue.caught.length;
      const { lured, rich } = FROG.pollen;
      if (tongue.lured) {
        const grains = Math.min(lured + (count >= rich ? 1 : 0), spareGrains(state));
        if (grains > 0) sendPollen(state, enemy.x, enemy.y, grains);
      }
      events.push({
        type: "midge-caught",
        id: enemy.id,
        x: enemy.x,
        y: enemy.y,
        count,
        lured: tongue.lured,
      });
    }
    if (enemy.kind === "waternut" && !tongue.nut && touched(enemy, WATER_NUT.radius)) {
      gone.add(enemy.id);
      tongue.nut = true;
      // The tongue comes back from here.
      const from = mouthOf(frog);
      const far = Math.max(Math.hypot(enemy.x - from.x, enemy.y - from.y), 1);
      const part = Math.max(far - FROG.tongue.past, 1) / far;
      tongue.to = { x: from.x + (enemy.x - from.x) * part, y: from.y + (enemy.y - from.y) * part };
      const grains = Math.min(FROG.pollen.nut, spareGrains(state));
      if (tongue.lured && grains > 0) sendPollen(state, enemy.x, enemy.y, grains);
      events.push({ type: "frog-ouch", id: enemy.id, x: enemy.x, y: enemy.y });
    }
  }
  if (gone.size > 0) state.enemies = state.enemies.filter(({ id }) => !gone.has(id));
}

/** A new swarm: its midges start close together. */
function addSwarm(state: GameState, { count, from, dance }: MidgeSwarm): void {
  const director = state.attacks.midge;
  const number = director.nextSwarm;
  director.swarms.push({
    number,
    ...{ x: from.x, y: from.y },
    phase: dance === undefined ? "gathering" : "coming",
    ticks: 0,
    dance: dance ?? null,
    ...{ wayX: 0, wayY: 0 },
  });
  for (let index = 0; index < count; index++) {
    const x = from.x + (random(state) - 0.5) * 120;
    const y = from.y + (random(state) - 0.5) * 120;
    state.enemies.push({
      id: state.nextId,
      kind: "midge",
      ...{ x, y, prevX: x, prevY: y },
      hitPoints: MIDGE.hitPoints,
      state: "flying",
      ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
      swarm: number,
      seatA: random(state),
      seatB: random(state),
      ...{ aimX: 0, aimY: -1 },
    });
    state.nextId += 1;
  }
}

/** The swarms for one tick: to the place of their dance, then through the place of Seven and out of the field. */
function moveSwarms(state: GameState, events: SimEvent[]): void {
  const director = state.attacks.midge;
  const { speed, gather, attack } = FROG.swarm;
  for (const swarm of director.swarms) {
    swarm.ticks += 1;
    const seconds = swarm.ticks * TICK_SECONDS;
    if (swarm.phase === "coming" && swarm.dance !== null) {
      const dx = swarm.dance.x - swarm.x;
      const dy = swarm.dance.y - swarm.y;
      const far = Math.hypot(dx, dy);
      const part = Math.min((Math.min(speed, 60 + far * 3) * TICK_SECONDS) / Math.max(far, 1), 1);
      swarm.x += dx * part;
      swarm.y += dy * part;
      if (far < 12) Object.assign(swarm, { phase: "dancing", ticks: 0 });
    } else if (swarm.phase === "dancing" && swarm.dance !== null) {
      if (seconds >= swarm.dance.stay) Object.assign(swarm, { phase: "gathering", ticks: 0 });
    } else if (swarm.phase === "gathering") {
      // A swarm without a dance is out of the field then: it starts at once.
      if (swarm.dance !== null && seconds < gather) continue;
      const dx = state.player.x - swarm.x;
      const dy = state.player.y - swarm.y;
      const far = Math.max(Math.hypot(dx, dy), 1);
      Object.assign(swarm, { phase: "flying", ticks: 0, wayX: dx / far, wayY: dy / far });
      events.push({ type: "midges-fly", x: swarm.x, y: swarm.y });
    } else {
      swarm.x += swarm.wayX * attack * TICK_SECONDS;
      swarm.y += swarm.wayY * attack * TICK_SECONDS;
    }
  }
}

/** What left the field is gone: the midges of a swarm that flew by, and the caltrops at the bottom. */
function leaveField(state: GameState): void {
  const director = state.attacks.midge;
  const out = 190;
  const outside = ({ x, y }: Point) =>
    Math.abs(x) > FIELD.width / 2 + out || Math.abs(y) > FIELD.height / 2 + out;
  const gone = new Set(
    director.swarms
      .filter((swarm) => swarm.phase === "flying" && outside(swarm))
      .map(({ number }) => number),
  );
  director.swarms = director.swarms.filter(({ number }) => !gone.has(number));
  state.enemies = state.enemies.filter((enemy) => {
    if (enemy.kind === "midge") return !gone.has(enemy.swarm);
    return enemy.kind !== "waternut" || enemy.y > -FIELD.height / 2 - WATER_NUT.radius * 2;
  });
}

/** Moves a midge for one tick: it follows its place in the dance of its swarm. */
export function moveMidge(state: GameState, midge: Midge): void {
  const swarm = state.attacks.midge.swarms.find(({ number }) => number === midge.swarm);
  if (swarm === undefined) return;
  const { wide, high, narrow } = FROG.swarm;
  const time = state.tick * TICK_SECONDS;
  const close = swarm.phase === "gathering" || swarm.phase === "flying";
  const turn = 2 * Math.PI;
  // Midges dance up and down in a column: a fast way up and down, a slow one to the side.
  const side =
    Math.sin(time * (2.1 + midge.seatB) + midge.seatA * turn) * (0.35 + 0.65 * midge.seatB);
  const up =
    Math.sin(time * (3.4 + midge.seatA * 1.4) + midge.seatB * turn) * (0.4 + 0.6 * midge.seatA);
  const goalX = swarm.x + side * (close ? narrow : wide);
  const goalY = swarm.y + up * (close ? narrow : high);
  const pull = close ? 0.09 : 0.06;
  // In the attack, each midge flies with its swarm, and it does not trail behind.
  const along = swarm.phase === "flying" ? FROG.swarm.attack * TICK_SECONDS * (1 - pull) : 0;
  midge.x += (goalX - midge.x) * pull + swarm.wayX * along;
  midge.y += (goalY - midge.y) * pull + swarm.wayY * along;
  const dx = midge.x - midge.prevX;
  const dy = midge.y - midge.prevY;
  const far = Math.hypot(dx, dy);
  if (far < 0.05) return;
  const x = midge.aimX + (dx / far - midge.aimX) * 0.08;
  const y = midge.aimY + (dy / far - midge.aimY) * 0.08;
  const length = Math.max(Math.hypot(x, y), 0.01);
  midge.aimX = x / length;
  midge.aimY = y / length;
}

/** A shot midge has a grain by chance. */
export function midgeDied(state: GameState, { x, y }: Midge): void {
  if (random(state.lootDice) >= FROG.pollen.shot || spareGrains(state) < 1) return;
  dropPollen(state, x, y, 1);
}

/** A caltrop starts over the top edge. */
function addNut(state: GameState, x: number): void {
  const y = FIELD.height / 2 + WATER_NUT.radius * 2;
  state.enemies.push({
    id: state.nextId,
    kind: "waternut",
    ...{ x, y, prevX: x, prevY: y },
    hitPoints: WATER_NUT.hitPoints,
    state: "drifting",
    ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    homeX: x,
    speedY: -FROG.nut.speed,
    bump: 0,
  });
  state.nextId += 1;
}

/** True after the last look: no frog opens its eyes again. */
function isOver(state: GameState): boolean {
  return state.wave.frog !== undefined && secondsToLook(state) === Infinity;
}

/** Moves a caltrop for one tick: it drifts down the pond and sways. After the last look, the waves take it away. */
export function moveNut(state: GameState, nut: WaterNut): void {
  const { sway, calm } = FROG.nut;
  const speed = FROG.nut.speed * (isOver(state) ? 5 : 1);
  nut.speedY += (-speed - nut.speedY) * calm * TICK_SECONDS;
  nut.y += nut.speedY * TICK_SECONDS;
  nut.x =
    nut.homeX + Math.sin(nut.stateTicks * TICK_SECONDS * sway.perSecond * 2 * Math.PI) * sway.width;
  nut.bump = Math.max(nut.bump - 5 * TICK_SECONDS, 0);
}

/** A stone does not break a caltrop, but it pushes it back up the pond. */
export function bumpNut(nut: WaterNut, from: Point, damage: number, events: SimEvent[]): void {
  const { push, most } = FROG.nut;
  nut.speedY = Math.min(nut.speedY + damage * push * (from.y < nut.y ? 1 : -1), most);
  nut.bump = 1;
  events.push({ type: "nut-clink", id: nut.id, ...from });
}
