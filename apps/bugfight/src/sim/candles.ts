import { ownStones } from "./friend-shots.ts";
import {
  CANDLES,
  HAWKMOTH,
  type CandleGroup,
  type MothGroup,
  type VaultDropStart,
} from "../content/candles.ts";
import type { Candle, Chandelier, Draft, VaultDrop } from "./cellar-hazards-state.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import { dropPollen, sendPollen, isPollenFlying } from "./loot.ts";
import { openGrains } from "./pollen-budget.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type GameState, type Hawkmoth, type Seed } from "./state.ts";
import { onThing } from "./thing-damage.ts";

// The candlelight ("Kerzenlicht"): a hazard level in the old vault. Six candles burn on a wheel that turns slowly. Moths,
// drafts and drops of water put them out. A stone that flies through a flame lights the next wick behind it. With no flame
// at all, the dark bites. See `CANDLES` in `content/candles.ts`.

/** The seconds since the level started. */
export function candleSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** Where a candle of the wheel is at this turn. */
export function wheelPlace(id: number, angle: number): Point {
  const { x, y, radius, count } = CANDLES.wheel;
  // The wheel turns to the right, as a clock: the angle goes down.
  const at = Math.PI / 2 + (id / count) * 2 * Math.PI - angle;
  return { x: x + Math.cos(at) * radius, y: y + Math.sin(at) * radius };
}

/** The first state of the level: no candle burns yet. */
export function firstChandelier(): Chandelier {
  return {
    angle: 0.26,
    candles: Array.from({ length: CANDLES.wheel.count }, (_, id): Candle => {
      const { x, y } = wheelPlace(id, 0.26);
      return { id, x, y, prevX: x, prevY: y, flame: 0, safeTicks: 0, leanX: 0, leanY: 0 };
    }),
    ...{ nextMoths: 0, nextDraft: 0, nextDrop: 0, nextChime: 0, drafts: [], drops: [] },
    ...{ darkTicks: 0, bitten: false, finale: null },
  };
}

/** The wheel of the level, or null in other levels. */
export function chandelierOf(state: GameState): Chandelier | null {
  return state.wave.candles === undefined ? null : state.attacks.hawkmoth;
}

/** True until the last picture is over and Seven has his pollen. */
export function doCandlesBurn(state: GameState): boolean {
  const wheel = chandelierOf(state);
  if (wheel === null) return false;
  const { finale } = wheel;
  return (
    finale?.phase !== "blaze" || finale.ticks < ticksOf(CANDLES.endSeconds) || isPollenFlying(state)
  );
}

/** The time of the whole level, about. */
export function candleLength({ gust }: Pick<CandleGroup, "gust">): number {
  const { great, again, endSeconds } = CANDLES;
  return gust + great.warn + great.blow + again.seconds + endSeconds;
}

/** The part of the level that is over, from 0 to 1. */
export function candlePart(state: GameState): number {
  const { candles } = state.wave;
  if (candles === undefined) return 0;
  if (state.attacks.hawkmoth.finale?.phase === "blaze") return 1;
  return Math.min(candleSeconds(state) / candleLength(candles), 0.97);
}

/** The hint of the level now. */
export function candleHint(state: GameState): "candles" | "draft" | "relight" | "blaze" | null {
  const { candles } = state.wave;
  if (candles === undefined) return null;
  const now = candleSeconds(state);
  const { finale } = state.attacks.hawkmoth;
  if (finale !== null) {
    if (finale.phase === "blaze")
      return burning(state).length === CANDLES.wheel.count ? "blaze" : null;
    return finale.phase === "again" ? "relight" : null;
  }
  if (now < CANDLES.hintSeconds) return "candles";
  const first = candles.drafts[0]?.at ?? Infinity;
  return now >= first && now < first + 4 ? "draft" : null;
}

const isLit = ({ flame }: Candle) => flame > 0;

/** The candles that burn now. */
export function burning(state: GameState): Candle[] {
  return state.attacks.hawkmoth.candles.filter(isLit);
}

/** How far a draft is: "warn" while dust and leaves show its way, then it blows. */
export function draftPhase({ ticks }: Draft): "warn" | "blow" {
  return ticks < ticksOf(CANDLES.draft.warn) ? "warn" : "blow";
}

/** The crack of a draft in the wall. */
export function crackOf({ side, y }: Pick<Draft, "side" | "y">): Point {
  return { x: (side * FIELD.width) / 2, y };
}

/** How wide a draft is to each side, at this distance from its crack. */
export function draftHalf(far: number): number {
  return CANDLES.draft.half + CANDLES.draft.wider * far;
}

/** True if a place is behind Seven, seen from the crack: his body keeps the air off it. */
export function isShielded(draft: Pick<Draft, "side" | "y">, player: Point, at: Point): boolean {
  const crack = crackOf(draft);
  const toSeven = distanceOf(crack, player);
  if (toSeven >= distanceOf(crack, at)) return false;
  const angle = (one: Point) => Math.atan2(one.y - crack.y, (crack.x - one.x) * draft.side);
  const gap = Math.abs(angle(player) - angle(at));
  return gap < Math.atan2(CANDLES.draft.shield, Math.max(toSeven, 1));
}

/** True if the air of a draft reaches this place now. */
export function blowsOn(state: GameState, draft: Draft, at: Point): boolean {
  if (draftPhase(draft) !== "blow") return false;
  const far = Math.abs(crackOf(draft).x - at.x);
  return Math.abs(at.y - draft.y) < draftHalf(far) && !isShielded(draft, state.player, at);
}

/** The flame of a candle gets smaller, and at 0 it is out. */
function weaken(candle: Candle, seconds: number, events: SimEvent[]): void {
  if (!isLit(candle) || candle.safeTicks > 0) return;
  candle.flame = Math.max(candle.flame - TICK_SECONDS / seconds, 0);
  if (!isLit(candle)) events.push({ type: "candle-out", x: candle.x, y: candle.y });
}

/** A candle burns again. */
function light(candle: Candle, events: SimEvent[], number: number): void {
  candle.flame = CANDLES.flame.fresh;
  candle.safeTicks = ticksOf(CANDLES.flame.safeSeconds);
  events.push({ type: "candle-lit", x: candle.x, y: candle.y, number });
}

/**
 * The level for one tick (`startAttacks` of the kind "hawkmoth"): the wheel turns, and the moths, the drafts, the drops and
 * the great gust come on time.
 */
export function candlesPlay(
  state: GameState,
  moths: Hawkmoth[],
  group: CandleGroup,
  events: SimEvent[],
): void {
  const wheel = state.attacks.hawkmoth;
  const now = candleSeconds(state);
  turnWheel(wheel);
  startFlames(wheel, now, events);
  moveDrafts(wheel, events);
  moveDrops(state, wheel, events);
  disturb(state, wheel, moths, events);
  if (state.over !== null) return;
  for (;;) {
    const next = group.moths[wheel.nextMoths];
    if (next === undefined || next.at > now || wheel.finale?.phase === "blaze") break;
    wheel.nextMoths += 1;
    addMoths(state, next, events);
  }
  for (;;) {
    const next = group.drafts[wheel.nextDraft];
    if (next === undefined || next.at > now) break;
    wheel.nextDraft += 1;
    const { side, y } = next;
    wheel.drafts.push({ id: wheel.nextDraft, side, y, ticks: 0 });
    events.push({ type: "draft-warn", side, y });
  }
  for (;;) {
    const next = group.drops[wheel.nextDrop];
    if (next === undefined || next.at > now || wheel.finale?.phase === "blaze") break;
    wheel.nextDrop += 1;
    addDrop(state, wheel, next, events);
  }
  const chime = group.chimes[wheel.nextChime];
  if (chime !== undefined && chime <= now) {
    wheel.nextChime += 1;
    ring(state, CANDLES.pollen.chime, events);
  }
  endLevel(state, wheel, group, events);
  waitForDark(state, wheel, events);
}

/** How fast the wheel turns now. The great gust makes it faster. */
export function wheelTurn({ finale }: Pick<Chandelier, "finale">): number {
  const { wheel, again, great } = CANDLES;
  if (finale === null) return wheel.turn;
  if (finale.phase === "again") return wheel.turn * again.turn;
  const blown = (finale.ticks * TICK_SECONDS - great.warn) / great.blow;
  const part = finale.phase === "gust" ? clamp(blown, 0, 1) : 0;
  return wheel.turn * (1 + (again.turn - 1) * part);
}

function turnWheel(wheel: Chandelier): void {
  wheel.angle += wheelTurn(wheel) * TICK_SECONDS;
  for (const candle of wheel.candles) {
    candle.prevX = candle.x;
    candle.prevY = candle.y;
    Object.assign(candle, wheelPlace(candle.id, wheel.angle));
    candle.safeTicks = Math.max(candle.safeTicks - 1, 0);
  }
}

/** At the start, one candle after the other begins to burn. */
function startFlames(wheel: Chandelier, now: number, events: SimEvent[]): void {
  const { at, gap } = CANDLES.start;
  for (const candle of wheel.candles) {
    const due = at + candle.id * gap;
    if (now >= due && now - TICK_SECONDS < due) light(candle, events, candle.id + 1);
  }
}

function moveDrafts(wheel: Chandelier, events: SimEvent[]): void {
  const { warn, blow } = CANDLES.draft;
  for (const draft of wheel.drafts) {
    draft.ticks += 1;
    if (draft.ticks === ticksOf(warn))
      events.push({ type: "draft-blows", side: draft.side, y: draft.y });
  }
  wheel.drafts = wheel.drafts.filter(({ ticks }) => ticks < ticksOf(warn + blow));
}

/** A new drop starts over the vault. One for a candle falls to the place where a burning candle will be. */
function addDrop(
  state: GameState,
  wheel: Chandelier,
  { to }: VaultDropStart,
  events: SimEvent[],
): void {
  const { fall, hitPoints } = CANDLES.drop;
  const lit = burning(state);
  const pick = lit[Math.floor(random(state) * lit.length)];
  const side = FIELD.width / 2 - 60;
  const at =
    to === "candle" && pick !== undefined
      ? wheelPlace(pick.id, wheel.angle + wheelTurn(wheel) * fall)
      : { x: clamp(state.player.x, -side, side), y: state.player.y };
  wheel.drops.push({ id: state.nextId, ...at, ticks: 0, hitPoints });
  state.nextId += 1;
  events.push({ type: "vault-drip", ...at });
}

/** The height of a drop over the floor, from 1 (at the vault) to 0: it falls faster and faster. */
export function dropHeight({ ticks }: Pick<VaultDrop, "ticks">): number {
  const part = Math.min((ticks * TICK_SECONDS) / CANDLES.drop.fall, 1);
  return 1 - part * part;
}

/** The drops for one tick: a drop that lands puts out the candles there and hurts Seven. */
function moveDrops(state: GameState, wheel: Chandelier, events: SimEvent[]): void {
  const { fall, splash } = CANDLES.drop;
  wheel.bitten = false;
  wheel.drops = wheel.drops.filter((drop) => {
    drop.ticks += 1;
    if (drop.ticks < ticksOf(fall)) return true;
    events.push({ type: "vault-splash", x: drop.x, y: drop.y });
    for (const candle of wheel.candles)
      if (distanceOf(candle, drop) < splash) weaken(candle, TICK_SECONDS, events);
    if (distanceOf(state.player, drop) < splash + PLAYER_HIT_RADIUS * 0.5) wheel.bitten = true;
    return false;
  });
}

/** The moths and the drafts make the flames smaller. A flame with its peace grows again. */
function disturb(state: GameState, wheel: Chandelier, moths: Hawkmoth[], events: SimEvent[]): void {
  const { fanSeconds, draftSeconds, growSeconds } = CANDLES.flame;
  for (const candle of wheel.candles) {
    const air = wheel.drafts.filter((draft) => blowsOn(state, draft, candle));
    const fanned = moths.some((moth) => moth.state === "fanning" && moth.candle === candle.id);
    const wind = clamp(
      air.reduce((sum, { side }) => sum - side, 0),
      -1,
      1,
    );
    const shake = fanned ? Math.sin(state.tick * 0.5) * 0.6 : 0;
    candle.leanX += (clamp(wind + shake, -1, 1) - candle.leanX) * 0.08;
    candle.leanY += ((fanned ? -0.5 : 0) - candle.leanY) * 0.08;
    if (air.length > 0) weaken(candle, draftSeconds / air.length, events);
    if (fanned) weaken(candle, fanSeconds, events);
    if (isLit(candle) && air.length === 0 && !fanned)
      candle.flame = Math.min(candle.flame + TICK_SECONDS / growSeconds, 1);
  }
}

/** The end of a wave: each burning candle sends its grains to Seven. */
function ring(state: GameState, grains: number, events: SimEvent[]): void {
  const lit = burning(state);
  for (const { x, y } of lit) sendPollen(state, x, y, grains);
  events.push({ type: "candle-chime", ...CANDLES.wheel, count: lit.length });
}

/** The great gust, the time to light the candles again, and the last picture. */
function endLevel(
  state: GameState,
  wheel: Chandelier,
  { gust }: CandleGroup,
  events: SimEvent[],
): void {
  const { great, again, pollen } = CANDLES;
  const { finale } = wheel;
  if (finale === null) {
    if (candleSeconds(state) < gust) return;
    wheel.finale = { phase: "gust", ticks: 0 };
    events.push({ type: "great-gust" });
    return;
  }
  finale.ticks += 1;
  const seconds = finale.ticks * TICK_SECONDS;
  if (finale.phase === "gust") {
    for (const candle of wheel.candles) candle.leanX += (1 - candle.leanX) * 0.1;
    if (seconds >= great.warn) blowOut(state, wheel, (seconds - great.warn) / great.blow, events);
    if (seconds >= great.warn + great.blow) wheel.finale = { phase: "again", ticks: 0 };
    return;
  }
  if (finale.phase !== "again") return;
  const lit = burning(state);
  const all = lit.length === wheel.candles.length;
  if (!all && seconds < again.seconds) return;
  if (lit.length === 0) return;
  wheel.finale = { phase: "blaze", ticks: 0 };
  ring(state, pollen.end, events);
  if (all)
    sendPollen(state, CANDLES.wheel.x, CANDLES.wheel.y, Math.min(pollen.all, openGrains(state)));
  events.push({ type: "candle-blaze", x: CANDLES.wheel.x, y: CANDLES.wheel.y, count: lit.length });
  burnMoths(state, events);
}

/** The great gust runs along the wheel: one candle after the other goes out. The body of Seven keeps the air off some. */
function blowOut(state: GameState, wheel: Chandelier, part: number, events: SimEvent[]): void {
  const { great } = CANDLES;
  const kept = nextUnder(wheel);
  for (const candle of wheel.candles) {
    if (candle.id === kept.id || distanceOf(candle, state.player) < great.shield) continue;
    if ((candle.id + 0.5) / wheel.candles.length > part) continue;
    candle.safeTicks = 0;
    weaken(candle, TICK_SECONDS, events);
  }
  if (!isLit(kept)) light(kept, events, 1);
  kept.safeTicks = Math.max(kept.safeTicks, 2);
}

/** The candle that comes next into the lower half of the wheel: from there, it can light all others. */
function nextUnder({ candles }: Chandelier): Candle {
  const { x, y, radius } = CANDLES.wheel;
  const start = { x: x + radius * 0.97, y: y + radius * 0.25 };
  return candles.reduce((best, candle) =>
    distanceOf(candle, start) < distanceOf(best, start) ? candle : best,
  );
}

/** The high flames of the end take the moths that are left. */
function burnMoths(state: GameState, events: SimEvent[]): void {
  state.enemies = state.enemies.filter((enemy) => {
    if (enemy.kind !== "hawkmoth") return true;
    const { id, kind, x, y } = enemy;
    events.push({ type: "enemy-died", id, kind, x, y });
    return false;
  });
  state.attacks.hawkmoth.drops = [];
  state.attacks.hawkmoth.drafts = [];
}

/** With no flame, the dark comes nearer and bites. Then one candle burns again: never a hard end. */
function waitForDark(state: GameState, wheel: Chandelier, events: SimEvent[]): void {
  const started = candleSeconds(state) > CANDLES.start.at + 0.1;
  if (!started || wheel.candles.some(isLit) || wheel.finale?.phase === "blaze") {
    wheel.darkTicks = 0;
    return;
  }
  wheel.darkTicks += 1;
  if (wheel.darkTicks === 1) events.push({ type: "dark-comes" });
  if (wheel.darkTicks < ticksOf(CANDLES.dark.seconds)) return;
  wheel.darkTicks = 0;
  wheel.bitten = true;
  events.push({ type: "dark-bites", x: state.player.x, y: state.player.y });
  light(nextUnder(wheel), events, 1);
}

/** How near the dark is, from 0 to 1. At 1, it bites. */
export function darkPart(state: GameState): number {
  return state.attacks.hawkmoth.darkTicks / ticksOf(CANDLES.dark.seconds);
}

/** True if the dark bit Seven, or a drop fell on him. */
export function candlesHurt(state: GameState): boolean {
  return chandelierOf(state)?.bitten === true;
}

/**
 * The stones of Seven in this tick: they break the drops, they take fire in a flame, and a burning stone lights a wick. It
 * comes after the shots moved.
 */
export function candleHits(state: GameState, events: SimEvent[]): void {
  const wheel = chandelierOf(state);
  if (wheel === null) return;
  state.seeds = state.seeds.filter(
    (seed) => !hitsDrop(wheel, seed, seed.radius, onThing(state, seed.damage), events),
  );
  state.fluffs = state.fluffs.filter(
    (fluff) => !hitsDrop(wheel, fluff, 8, onThing(state, fluff.damage), events),
  );
  for (const burst of state.specialBursts)
    for (const drop of wheel.drops)
      if (distanceOf(drop, burst) < 130 * burst.size) drop.hitPoints = 0;
  const { beam } = state;
  if (beam !== null) {
    const { radius, hitPoints } = CANDLES.drop;
    const drop = wheel.drops.find(
      ({ x, y }) => Math.abs(x - beam.x) < radius && y > beam.fromY && y < beam.toY,
    );
    if (drop !== undefined) drop.hitPoints -= hitPoints * TICK_SECONDS * 4;
    // The burning glass lights each wick on its line.
    for (const candle of wheel.candles)
      if (
        !isLit(candle) &&
        Math.abs(candle.x - beam.x) < radius &&
        candle.y > beam.fromY &&
        candle.y < beam.toY
      )
        light(candle, events, burning(state).length + 1);
  }
  for (const seed of ownStones(state)) touchFlames(state, wheel, seed, events);
  wheel.drops = wheel.drops.filter(({ hitPoints, x, y }) => {
    if (hitPoints > 0) return true;
    events.push({ type: "vault-spray", x, y });
    return false;
  });
}

/** A shot hits a drop: it loses hit points, and the shot is gone. */
function hitsDrop(
  wheel: Chandelier,
  shot: Point,
  size: number,
  damage: number,
  events: SimEvent[],
): boolean {
  const drop = wheel.drops.find(
    (one) => one.hitPoints > 0 && distanceOf(one, shot) < CANDLES.drop.radius + size,
  );
  if (drop === undefined) return false;
  drop.hitPoints -= damage;
  if (drop.hitPoints > 0) events.push({ type: "vault-drop-hit", x: shot.x, y: shot.y });
  return true;
}

/** A stone near a flame takes fire. A burning stone lights each wick on its way. */
function touchFlames(state: GameState, wheel: Chandelier, seed: Seed, events: SimEvent[]): void {
  const { takeRadius, lightRadius } = CANDLES;
  for (const candle of wheel.candles) {
    const far = distanceOf(candle, seed);
    if (isLit(candle)) {
      if (seed.burning === true || far > takeRadius + seed.radius) continue;
      seed.burning = true;
      seed.coat = "chili";
    } else if (seed.burning === true && far < lightRadius + seed.radius)
      light(candle, events, burning(state).length + 1);
  }
}

/** Some moths fly in from a side or from the top. */
function addMoths(state: GameState, { from, count }: MothGroup, events: SimEvent[]): void {
  const { gap } = CANDLES.moth;
  for (let index = 0; index < count; index++) {
    const back = 60 + index * gap;
    const beside = (index % 2 === 0 ? 1 : -1) * (70 + index * 40);
    const x = from === 0 ? beside : from * (FIELD.width / 2 + back);
    const y = from === 0 ? FIELD.height / 2 + back : 210 + beside;
    state.enemies.push({
      id: state.nextId,
      kind: "hawkmoth",
      ...{ x, y, prevX: x, prevY: y },
      hitPoints: HAWKMOTH.hitPoints,
      state: "flying",
      ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
      ...{ candle: null, phase: random(state) },
    });
    state.nextId += 1;
  }
  const x = from === 0 ? 0 : from * (FIELD.width / 2 - 40);
  events.push({ type: "moths-squeak", x, y: from === 0 ? FIELD.height / 2 - 40 : 210 });
}

/** The burning candle that is the nearest one to a moth, and that no other moth wants. */
function candleFor(state: GameState, moth: Hawkmoth): Candle | undefined {
  const lit = burning(state);
  const taken = new Set(
    state.enemies.flatMap((other) =>
      other.kind === "hawkmoth" && other.id !== moth.id && other.candle !== null
        ? [other.candle]
        : [],
    ),
  );
  const free = lit.filter(({ id }) => !taken.has(id));
  return (free.length > 0 ? free : lit).toSorted(
    (one, other) => distanceOf(one, moth) - distanceOf(other, moth),
  )[0];
}

/** Moves a moth for one tick: it weaves to its candle, hangs over it and beats its wings. */
export function moveHawkmoth(state: GameState, moth: Hawkmoth): void {
  const { speed, weave, near } = CANDLES.moth;
  const { candles } = state.attacks.hawkmoth;
  let goal = candles.find(({ id }) => id === moth.candle);
  if (goal === undefined || !isLit(goal)) {
    goal = candleFor(state, moth);
    moth.candle = goal?.id ?? null;
    if (moth.state === "fanning") Object.assign(moth, { state: "flying", stateTicks: 0 });
  }
  const seconds = moth.stateTicks * TICK_SECONDS;
  const turn = (seconds * 0.9 + moth.phase) * 2 * Math.PI;
  // With no flame, it flies around in the middle of the wheel.
  const { x, y } = goal ?? {
    x: CANDLES.wheel.x + Math.cos(turn * 0.4) * 130,
    y: CANDLES.wheel.y + Math.sin(turn * 0.4) * 90,
  };
  if (moth.state === "fanning") {
    moth.x += (x + Math.sin(turn * 1.3) * 5 - moth.x) * 0.2;
    moth.y += (y + near + Math.cos(turn) * 4 - moth.y) * 0.2;
    return;
  }
  const far = Math.max(distanceOf({ x, y }, moth), 1);
  const step = Math.min(speed * TICK_SECONDS, far);
  const sway =
    (((Math.cos(turn) * weave * 2 * Math.PI * 0.9 * TICK_SECONDS) / far) * Math.min(far, 120)) /
    120;
  moth.x += ((x - moth.x) / far) * step - (y - moth.y) * sway;
  moth.y += ((y - moth.y) / far) * step + (x - moth.x) * sway;
  if (goal !== undefined && distanceOf(goal, moth) < near + 14)
    Object.assign(moth, { state: "fanning", stateTicks: 0 });
}

/** A shot moth drops its grains. */
export function hawkmothDied(state: GameState, { x, y }: Hawkmoth): void {
  dropPollen(state, x, y, CANDLES.pollen.moth);
}

/** How dark the floor is now: the fewer candles burn, the darker it is. */
export function nightOf(state: GameState): number {
  const { least, most } = CANDLES.night;
  const { candles } = state.attacks.hawkmoth;
  const light =
    candles.reduce((sum, { flame }) => sum + Math.min(flame * 2, 1), 0) / candles.length;
  return most - (most - least) * light;
}
