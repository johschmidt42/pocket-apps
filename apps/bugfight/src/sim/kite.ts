import { bodyOf } from "../content/enemies.ts";
import { KITE, type KiteGroup } from "../content/kite.ts";
import { SEED_SHOOTER } from "../content/weapons.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { isFriendShot } from "./friend-shots.ts";
import { areGuestsGone, bringGuests, firstBook, payGuest, sendGrains } from "./guests.ts";
import { damageOf, hurt } from "./hits.ts";
import { bringMoths, hitMothAt, moveMoths } from "./kite-moths.ts";
import {
  cornerOf,
  firstTail,
  knotOfBow,
  knotsOf,
  moveTail,
  speedOfKnot,
  whipForce,
} from "./kite-tail.ts";
import type { LessonHint } from "./lesson.ts";
import { isPollenFlying } from "./loot.ts";
import { PLAYER_HIT_RADIUS, type GameState, type Kite } from "./state.ts";

// "The Kite" ("Der Drachen"): a hazard level of chapter 9. The player steers a paper kite with his stones, and its long tail
// whips the pests out of the field. See `KITE` in `content/kite.ts`, `kite-tail.ts` and `kite-moths.ts`.

const { half: HALF, home: HOME, loop: LOOP, gust: GUST, whip: WHIP } = KITE;

export function firstKite(): Kite {
  const at = { x: HOME.x, y: HOME.y };
  return {
    ...{ ...at, prevX: at.x, prevY: at.y, speedX: 0, turn: 0, prevTurn: 0, charge: 0 },
    ...{ loop: null, loopWait: 0, hitTicks: 1000, hitSide: 1, bows: KITE.tail.bows, moths: [] },
    tail: firstTail(cornerOf({ ...at, turn: 0 })),
    ...{ clock: 0, nextGust: 0, nextMoths: 0, gust: null, struck: [] },
    ...{ chain: { count: 0, ticks: 1000, key: 0 }, book: firstBook() },
    ...{ swept: 0, sewn: 0, sewTicks: 1000, bitten: false, endTicks: null, paid: 0 },
  };
}

export function kiteClock({ kite }: Pick<GameState, "kite">): number {
  return (kite?.clock ?? 0) / TICKS_PER_SECOND;
}

/** Where a place is on the paper: `across` from -1 (the left corner) to 1, and `in` it is less than 1. */
export function onPaper(kite: Pick<Kite, "x" | "y" | "turn">, at: Point, size = 0): number | null {
  const cos = Math.cos(kite.turn);
  const sin = Math.sin(kite.turn);
  const dx = at.x - kite.x;
  const dy = at.y - kite.y;
  const across = (dx * cos + dy * sin) / (HALF.wide + size);
  const along = (dy * cos - dx * sin) / (HALF.high + size);
  return Math.abs(across) + Math.abs(along) < 1 ? across : null;
}

/** The hits of the shots on the moths and on the kite, before the shots hit the enemies. */
export function kiteHits(state: GameState, events: SimEvent[]): void {
  const { kite } = state;
  if (kite?.endTicks !== null) return;
  const stops = (shot: Point, size: number, damage: number): boolean =>
    hitMothAt(state, kite, shot, size, damage, events) ||
    pushKite(kite, shot, size, damage, events);
  state.seeds = state.seeds.filter(
    (seed) => isFriendShot(seed) || !stops(seed, seed.radius, seed.damage),
  );
  state.fluffs = state.fluffs.filter((fluff) => !stops(fluff, 8, fluff.damage));
  for (const burst of state.specialBursts) {
    const reach = 150 * burst.size;
    for (let left = kite.moths.length; left > 0; left--)
      hitMothAt(state, kite, burst, reach, 200 * burst.power, events);
    // A burst beside the kite blows it away.
    if (Math.hypot(burst.x - kite.x, burst.y - kite.y) < reach + HALF.wide)
      kite.speedX = (burst.x < kite.x ? 1 : -1) * KITE.fastest;
  }
}

/** A stone on the paper pushes it to the other side. A stone in its middle pushes it on in its way. */
function pushKite(
  kite: Kite,
  shot: Point,
  size: number,
  damage: number,
  events: SimEvent[],
): boolean {
  const across = onPaper(kite, shot, size);
  if (across === null) return false;
  const side = Math.abs(across) < 0.07 && kite.speedX !== 0 ? Math.sign(kite.speedX) : -across;
  const way = side < 0 ? -1 : 1;
  const strong = (Math.max(damage, 0) / SEED_SHOOTER.damage) ** KITE.pushPower;
  const push = KITE.push * strong * (0.45 + 0.55 * Math.abs(across));
  kite.speedX = clamp(kite.speedX + way * push, -KITE.fastest, KITE.fastest);
  kite.charge += 1;
  Object.assign(kite, { hitTicks: 0, hitSide: -way });
  events.push({ type: "kite-push", x: shot.x, y: shot.y, side: way });
  return true;
}

/** The level for one tick, after the enemies moved. */
export function kitePlay(state: GameState, events: SimEvent[]): void {
  const group = state.wave.kite;
  if (group === undefined) {
    state.kite = null;
    return;
  }
  state.kite ??= firstKite();
  const { kite } = state;
  kite.bitten = false;
  payDead(state, kite, events);
  kite.clock +=
    state.enemies.length === 0 && kite.gust === null && kite.moths.length === 0
      ? KITE.emptyClock
      : 1;
  bring(state, kite, group, events);
  const blows = blow(kite, events);
  fly(state, kite, blows, events);
  moveTail(kite, blows, state.tick * TICK_SECONDS);
  moveMoths(state, kite, events);
  if (kite.endTicks === null) sweep(state, kite, events);
  sew(kite, events);
  endLevel(state, kite, group, events);
}

/** A guest that dies soon after a hit of the tail was swept out. */
function payDead(state: GameState, kite: Kite, events: SimEvent[]): void {
  for (const event of [...events]) {
    if (event.type !== "enemy-died") continue;
    const hit = kite.struck.find(({ id }) => id === event.id);
    const swept = hit !== undefined && hit.ticks < ticksOf(WHIP.sweepKill);
    if (swept) countSwept(kite);
    payGuest(state, kite.book, event.id, event, swept);
  }
}

function countSwept(kite: Kite): void {
  kite.swept += 1;
  kite.sewn += 1;
  kite.chain.count += 1;
  kite.chain.ticks = 0;
}

function bring(state: GameState, kite: Kite, group: KiteGroup, events: SimEvent[]): void {
  const seconds = kiteClock(state);
  bringGuests(state, group.crowds, kite.book, seconds);
  const moths = group.moths[kite.nextMoths];
  if (moths !== undefined && seconds >= moths.at) {
    kite.nextMoths += 1;
    bringMoths(state, kite, moths.count);
  }
  // A bare tail: hungry moths come again and again.
  if (kite.bows === 0 && kite.endTicks === null && state.tick % ticksOf(KITE.moth.hungry) === 0)
    bringMoths(state, kite, 2);
  const gust = group.gusts[kite.nextGust];
  if (gust === undefined || seconds < gust.at || kite.gust !== null) return;
  kite.nextGust += 1;
  kite.gust = { side: gust.side, ticks: -ticksOf(GUST.warn) };
  events.push({ type: "kite-warn", x: kite.x, y: kite.y, side: gust.side });
}

/** The gust now: its warning, then its pull. Returns its acceleration to the side. */
function blow(kite: Kite, events: SimEvent[]): number {
  const { gust } = kite;
  if (gust === null) return 0;
  gust.ticks += 1;
  if (gust.ticks < 0) return 0;
  if (gust.ticks === 0) events.push({ type: "kite-gust", x: kite.x, y: kite.y, side: gust.side });
  if (gust.ticks > ticksOf(GUST.seconds)) kite.gust = null;
  return gust.side * GUST.pulls;
}

/** The kite for one tick: on its string, or in a looping. */
function fly(state: GameState, kite: Kite, blows: number, events: SimEvent[]): void {
  Object.assign(kite, { prevX: kite.x, prevY: kite.y, prevTurn: kite.turn });
  kite.hitTicks += 1;
  kite.loopWait = Math.max(kite.loopWait - 1, 0);
  kite.charge = Math.max(kite.charge - LOOP.calms * TICK_SECONDS, 0);
  if (kite.loop !== null) {
    flyLoop(kite, kite.loop);
    return;
  }
  if (kite.charge >= LOOP.charge && Math.abs(kite.speedX) > LOOP.from && kite.loopWait === 0) {
    const side = kite.speedX > 0 ? 1 : -1;
    kite.loop = { ticks: 0, side, x: kite.x, y: kite.y };
    events.push({ type: "kite-loop", x: kite.x, y: kite.y, side });
    return;
  }
  const seconds = state.tick * TICK_SECONDS;
  // A light air moves it a little: it never stands still.
  const air = Math.sin(seconds * 1.3) * 130 + Math.sin(seconds * 2.9) * 60;
  kite.speedX += (blows + air - (kite.x - HOME.x) * KITE.pull) * TICK_SECONDS;
  kite.speedX *= Math.exp(-KITE.friction * TICK_SECONDS);
  kite.x += kite.speedX * TICK_SECONDS;
  if (Math.abs(kite.x) > KITE.across && kite.x * kite.speedX > 0) {
    // The string is at its end: it jerks back, and the tail cracks.
    if (Math.abs(kite.speedX) > 420) events.push({ type: "kite-crack", x: kite.x, y: kite.y });
    kite.speedX *= -0.55;
    kite.x = clamp(kite.x, -KITE.across, KITE.across);
  }
  const high = HOME.y + (kite.x / KITE.across) ** 2 * HOME.arc + Math.sin(seconds * 1.9) * 12;
  kite.y += (high - kite.y) * Math.min(6 * TICK_SECONDS, 1);
  const lean = (kite.speedX / KITE.fastest) * KITE.lean + Math.sin(seconds * 2.3) * 0.05;
  // It leans into its way: its upper corner points there, and its tail stays behind.
  kite.turn += (-lean - kite.turn) * Math.min(KITE.leans * TICK_SECONDS, 1);
}

/** The looping: a circle down and up again, and one whole turn. */
function flyLoop(kite: Kite, loop: { ticks: number; side: -1 | 1; x: number; y: number }): void {
  loop.ticks += 1;
  const part = Math.min(loop.ticks / ticksOf(LOOP.seconds), 1);
  const angle = part * 2 * Math.PI;
  kite.x = clamp(loop.x + loop.side * Math.sin(angle) * LOOP.radius, -KITE.across, KITE.across);
  kite.y = loop.y - (1 - Math.cos(angle)) * LOOP.radius;
  kite.turn = kite.prevTurn - (loop.side * 2 * Math.PI * TICK_SECONDS) / LOOP.seconds;
  if (part < 1) return;
  // The same direction again, without the whole turn.
  const whole = Math.round(kite.turn / (2 * Math.PI)) * 2 * Math.PI;
  Object.assign(kite, { turn: kite.turn - whole, prevTurn: kite.turn - whole });
  Object.assign(kite, { loop: null, loopWait: ticksOf(LOOP.pause), charge: 0 });
  kite.speedX = loop.side * LOOP.from;
}

/** The tail hits the pests and Seven: the faster, the harder. */
function sweep(state: GameState, kite: Kite, events: SimEvent[]): void {
  kite.chain.ticks += 1;
  if (kite.chain.ticks > ticksOf(0.7) && kite.chain.count > 0)
    kite.chain = { count: 0, ticks: 1000, key: kite.chain.key + 1 };
  for (const one of kite.struck) one.ticks += 1;
  kite.struck = kite.struck.filter(({ ticks }) => ticks < ticksOf(WHIP.sweepKill * 2));
  const knots = kite.tail
    .slice(1, knotsOf(kite.bows))
    .map((knot) => ({ ...knot, speed: speedOfKnot(knot) }))
    .filter(({ speed }) => speed > WHIP.from);
  const dead = new Set<number>();
  for (const enemy of state.enemies) {
    if (knots.length === 0 || enemy.hitPoints <= 0 || !isReachable(enemy)) continue;
    const old = kite.struck.find(({ id }) => id === enemy.id);
    if (old !== undefined && old.ticks < ticksOf(WHIP.hitEach)) continue;
    const near = WHIP.radius + bodyOf(enemy.kind).radius * 0.8;
    const knot = knots.find(({ x, y }) => Math.hypot(x - enemy.x, y - enemy.y) < near);
    if (knot === undefined) continue;
    if (old === undefined) kite.struck.push({ id: enemy.id, ticks: 0 });
    else old.ticks = 0;
    const { slow, fast } = WHIP.damage;
    const damage = slow + (fast - slow) * whipForce(knot.speed);
    const killed = hurt(state, enemy, damageOf(enemy, "stone", damage), events);
    // `payDead` of the next tick does not see it any more: it counts here.
    if (killed) {
      countSwept(kite);
      payGuest(state, kite.book, enemy.id, enemy, true);
      dead.add(enemy.id);
    }
    const { count, key } = kite.chain;
    events.push({ type: "kite-hit", x: enemy.x, y: enemy.y, killed, count, key });
  }
  if (dead.size > 0) state.enemies = state.enemies.filter(({ id }) => !dead.has(id));
  if (state.over !== null) return;
  const { player } = state;
  kite.bitten ||= knots.some(
    ({ x, y, speed }) =>
      speed > WHIP.hurts &&
      Math.hypot(x - player.x, y - player.y) < WHIP.radius * 0.7 + PLAYER_HIT_RADIUS,
  );
}

/** After some swept pests, the tail gets one of its bows back. */
function sew(kite: Kite, events: SimEvent[]): void {
  kite.sewTicks += 1;
  if (kite.sewn < KITE.sews || kite.endTicks !== null) return;
  // A whole tail keeps the count: the next lost bow comes back at once.
  kite.sewn = KITE.sews;
  if (kite.bows >= KITE.tail.bows) return;
  kite.sewn = 0;
  kite.bows += 1;
  kite.sewTicks = 0;
  const knot = kite.tail[knotOfBow(kite.bows - 1)];
  if (knot !== undefined) events.push({ type: "kite-bow-sewn", x: knot.x, y: knot.y });
}

/** The last crowd is gone: the bows pay, the string breaks, and the kite flies away. */
function endLevel(state: GameState, kite: Kite, group: KiteGroup, events: SimEvent[]): void {
  if (kite.endTicks === null) {
    const blown = kite.nextGust >= group.gusts.length && kite.gust === null;
    if (blown && areGuestsGone(state, group.crowds, kite.book)) kite.endTicks = 0;
    return;
  }
  kite.endTicks += 1;
  if (kite.paid < kite.bows && kite.endTicks >= ticksOf(0.3 + kite.paid * KITE.bowEach)) {
    const knot = kite.tail[knotOfBow(kite.paid)];
    kite.paid += 1;
    if (knot !== undefined) {
      sendGrains(state, knot, KITE.pollen.bow);
      events.push({ type: "kite-bow-pays", x: knot.x, y: knot.y });
    }
  }
  if (kite.endTicks === ticksOf(KITE.breaks))
    events.push({ type: "kite-breaks", x: kite.x, y: kite.y });
}

/** True if the fast tail or a hungry moth hits Seven in this tick. */
export function kiteHurts(state: GameState): boolean {
  return state.kite?.bitten === true;
}

/** True until the kite flew away and Seven has his pollen. */
export function isKiteFlying(state: GameState): boolean {
  if (state.wave.kite === undefined) return false;
  const endTicks = state.kite?.endTicks ?? null;
  return endTicks === null || endTicks < ticksOf(KITE.endSeconds) || isPollenFlying(state);
}

/** The part of the level that is over, from 0 to 1. */
export function kitePart(state: GameState): number {
  const group = state.wave.kite;
  if (group === undefined) return 0;
  if ((state.kite?.endTicks ?? null) !== null) return 1;
  const last = Math.max(...group.crowds.map(({ at }) => at)) + 12;
  return Math.min(kiteClock(state) / last, 0.97);
}

/** The hint of the level now: at the start, at the first moth, and at the end. */
export function kiteHint(state: GameState): LessonHint | null {
  const { kite } = state;
  if (state.wave.kite === undefined) return null;
  if (kite !== null && kite.endTicks !== null) return "kiteFlies";
  if (kite === null || kiteClock(state) < KITE.hintSeconds) return "kite";
  const since = kiteClock(state) - (state.wave.kite.moths[0]?.at ?? 0);
  if (since > 0 && since < KITE.noteSeconds) return "kiteMoths";
  return null;
}
