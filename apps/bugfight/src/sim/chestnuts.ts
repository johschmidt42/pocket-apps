import { CHESTNUTS, type ChestnutGroup } from "../content/chestnuts.ts";
import { bodyOf } from "../content/enemies.ts";
import { addBall, bowl, doBallsHurt, moveBalls, pushBallAt } from "./chestnut-balls.ts";
import { moveFeasters, startFeast } from "./chestnut-feasts.ts";
import {
  addNut,
  knockNutAt,
  moveNuts,
  moveSpines,
  placeOfNut,
  throwSpines,
  type Struck,
} from "./chestnut-nuts.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { isFriendShot } from "./friend-shots.ts";
import { areGuestsGone, bringGuests, firstBook, payGuest, sendGrains } from "./guests.ts";
import { damageOf, hurt } from "./hits.ts";
import type { LessonHint } from "./lesson.ts";
import { isPollenFlying } from "./loot.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type Chestnuts, type GameState, type GiantHusk } from "./state.ts";
import { onThing } from "./thing-damage.ts";

// "Chestnut Rain" ("Kastanienregen"): a hazard level of chapter 9. The wind shakes a horse chestnut, and its nuts fall.
// Seven knocks them aside in the air, onto the pests that eat on the ground. At the end, the giant husk falls: he
// cracks it, and three large chestnuts bowl over all that is left. See `CHESTNUTS` in `content/chestnuts.ts`.

const { giant: GIANT } = CHESTNUTS;
const UP = { x: 0, y: 1 };

export function firstChestnuts(): Chestnuts {
  return {
    ...{ clock: 0, nextGust: 0, nextFeast: 0, gust: null, coming: [], nuts: [], balls: [] },
    ...{ spines: [], shells: [], feasters: [], giant: null, book: firstBook() },
    ...{ struck: 0, goalTicks: null, bitten: false, endTicks: null },
  };
}

/** The time of the clock of the level, in seconds. */
export function chestnutClock({ chestnuts }: Pick<GameState, "chestnuts">): number {
  return (chestnuts?.clock ?? 0) / TICKS_PER_SECOND;
}

/** The hits of the shots on the nuts, before the shots hit the enemies. */
export function chestnutHits(state: GameState, events: SimEvent[]): void {
  const level = state.chestnuts;
  if (level === null) return;
  const stops = (shot: Point, way: Point, size: number, damage: number): boolean =>
    hitGiant(state, level.giant, shot, size, damage, events) ||
    knockNutAt(state, level, shot, way, size, damage, events) !== undefined ||
    pushes(level, shot, way, size, damage, events);
  state.seeds = state.seeds.filter(
    (seed) =>
      isFriendShot(seed) ||
      !stops(seed, { x: seed.speedX, y: seed.speedY }, seed.radius, seed.damage),
  );
  state.fluffs = state.fluffs.filter((fluff) => !stops(fluff, UP, 8, fluff.damage));
  for (const burst of state.specialBursts) {
    const reach = 150 * burst.size;
    if (level.giant !== null && near(burst, GIANT, reach + GIANT.radius))
      hitGiant(state, level.giant, GIANT, 0, 420 * burst.power, events);
    for (const one of [...level.nuts, ...level.balls]) {
      if (!near(one, burst, reach)) continue;
      const way = { x: one.x - burst.x || 1, y: one.y - burst.y || 1 };
      const far = Math.hypot(way.x, way.y);
      one.speedX = (way.x / far) * 520;
      one.speedY = (way.y / far) * 520;
      if ("height" in one) one.knocked = true;
      else one.restTicks = 0;
    }
  }
}

const near = (one: Point, other: Point, reach: number): boolean =>
  Math.hypot(one.x - other.x, one.y - other.y) < reach;

function pushes(
  level: Chestnuts,
  shot: Point,
  way: Point,
  size: number,
  damage: number,
  events: SimEvent[],
): boolean {
  if (pushBallAt(level, shot, way, size, damage) === undefined) return false;
  events.push({ type: "chestnuts-push", x: shot.x, y: shot.y });
  return true;
}

/** The level for one tick, after the enemies moved. */
export function chestnutsPlay(state: GameState, events: SimEvent[]): void {
  const group = state.wave.chestnuts;
  if (group === undefined) {
    state.chestnuts = null;
    return;
  }
  state.chestnuts ??= firstChestnuts();
  const level = state.chestnuts;
  level.bitten = false;
  // A pest that a stone killed pays its share.
  for (const event of [...events])
    if (event.type === "enemy-died") payGuest(state, level.book, event.id, event, false);
  const struck: Struck = (enemy, count, key) => {
    level.struck += 1;
    payGuest(state, level.book, enemy.id, enemy, true);
    events.push({ type: "chestnuts-struck", x: enemy.x, y: enemy.y, count, key });
  };
  const idle = level.nuts.length + level.coming.length + state.enemies.length === 0;
  level.clock += idle && level.giant === null ? CHESTNUTS.emptyClock : 1;
  bring(state, level, group, events);
  blow(state, level, events);
  moveNuts(state, level, events, struck);
  moveSpines(state, level, events, struck);
  moveBalls(state, level, events);
  bowl(state, level, events, struck);
  moveGiant(state, level, events, struck);
  moveFeasters(state, level);
  for (const shell of level.shells) shell.ticks += 1;
  level.shells = level.shells.filter(({ ticks }) => ticks < ticksOf(7));
  if (doBallsHurt(state, level)) level.bitten = true;
  if (state.over !== null) level.bitten = false;
  reachGoal(state, level, group, events);
  endLevel(state, level, group, events);
}

/** The pests and the gusts come on time. */
function bring(state: GameState, level: Chestnuts, group: ChestnutGroup, events: SimEvent[]): void {
  const seconds = chestnutClock(state);
  const feast = group.feasts[level.nextFeast];
  if (feast !== undefined && seconds >= feast.at) {
    level.nextFeast += 1;
    startFeast(state, level, feast);
  }
  bringGuests(state, group.guests, level.book, seconds);
  const gust = group.gusts[level.nextGust];
  if (gust !== undefined && seconds >= gust.at) {
    level.nextGust += 1;
    level.gust = { side: gust.side, force: gust.force, ticks: 0 };
    for (const { after, kind, aim } of gust.falls)
      level.coming.push({ ticks: ticksOf(after), kind, aim });
    events.push({ type: "chestnuts-gust", x: 0, y: 0, force: gust.force });
  }
  if (level.giant === null && seconds >= GIANT.at) {
    level.giant = {
      ...{ height: 1, prevHeight: 1, hitPoints: GIANT.hitPoints, ticks: null },
      ...{ hitTicks: 1000, smelled: false, cracked: false },
    };
    level.gust = { side: 1, force: 3, ticks: 0 };
    events.push({ type: "chestnuts-giant", x: GIANT.x, y: GIANT.y });
  }
}

/** The gust blows, and its things come off the tree. */
function blow(state: GameState, level: Chestnuts, events: SimEvent[]): void {
  if (level.gust !== null) {
    level.gust.ticks += 1;
    if (level.gust.ticks > ticksOf(CHESTNUTS.gustSeconds) && level.coming.length === 0)
      level.gust = null;
  }
  level.coming = level.coming.filter((next) => {
    next.ticks -= 1;
    if (next.ticks > 0) return true;
    const at = placeOfNut(state, level, next.aim);
    addNut(state, level, next.kind, at);
    if (next.kind !== "acorn") events.push({ type: "chestnuts-fall", x: at.x, y: at.y });
    return false;
  });
}

/** True while a shot can hit the giant: he lies on the ground and is not cracked. */
function isGiantOpen(giant: GiantHusk | null): giant is GiantHusk {
  return giant?.ticks != null && !giant.cracked;
}

/** A shot on the giant. Returns true if it touched him. */
function hitGiant(
  state: GameState,
  giant: GiantHusk | null,
  shot: Point,
  size: number,
  damage: number,
  events: SimEvent[],
): boolean {
  if (!isGiantOpen(giant) || !near(shot, GIANT, GIANT.radius * 0.92 + size)) return false;
  giant.hitPoints -= onThing(state, damage);
  giant.hitTicks = 0;
  events.push({ type: "chestnuts-giant-hit", x: shot.x, y: shot.y });
  return true;
}

/** How far the giant's spines stand up before a ring, from 0 to 1. */
export function giantBristles(giant: GiantHusk | null): number {
  if (!isGiantOpen(giant) || giant.ticks === null) return 0;
  const left = ticksOf(GIANT.each) - (giant.ticks % ticksOf(GIANT.each));
  return clamp(1 - left / ticksOf(GIANT.warn), 0, 1);
}

/** The giant husk: he falls, shoots his spines, and cracks. */
function moveGiant(state: GameState, level: Chestnuts, events: SimEvent[], struck: Struck): void {
  const { giant } = level;
  if (giant === null) return;
  giant.prevHeight = giant.height;
  giant.hitTicks += 1;
  if (giant.ticks === null) {
    giant.height -= ((1.35 - 0.7 * giant.height) / GIANT.fall) * TICK_SECONDS;
    if (giant.height > 0) return;
    Object.assign(giant, { height: 0, ticks: 0 });
    events.push({ type: "chestnuts-giant-lands", x: GIANT.x, y: GIANT.y });
    crush(state, GIANT.splash, events, struck);
    if (near(state.player, GIANT, GIANT.splash * 0.85 + PLAYER_HIT_RADIUS)) level.bitten = true;
    return;
  }
  giant.ticks += 1;
  if (giant.cracked) return;
  if (near(state.player, GIANT, GIANT.radius * 0.85 + PLAYER_HIT_RADIUS)) level.bitten = true;
  if (giant.hitPoints <= 0) {
    crack(state, level, giant, events, struck);
    return;
  }
  if (!giant.smelled && giant.hitPoints < GIANT.hitPoints * (1 - GIANT.smells)) {
    giant.smelled = true;
    for (const feast of GIANT.feasts) startFeast(state, level, feast);
  }
  if (giant.ticks % ticksOf(GIANT.each) !== 0 || state.over !== null) return;
  shootRing(state, events);
  for (const { after, kind, aim } of GIANT.shakes)
    level.coming.push({ ticks: ticksOf(after), kind, aim });
}

/** All pests in this circle around the giant are hit. */
function crush(state: GameState, reach: number, events: SimEvent[], struck: Struck): void {
  let count = 0;
  state.enemies = state.enemies.filter((enemy) => {
    if (enemy.hitPoints <= 0 || !isReachable(enemy)) return true;
    if (!near(enemy, GIANT, reach + bodyOf(enemy.kind).radius * 0.5)) return true;
    if (!hurt(state, enemy, damageOf(enemy, "blast", 400), events)) return true;
    count += 1;
    struck(enemy, count, 0);
    return false;
  });
}

/** A ring of spines, pink as all shots that hurt Seven. */
function shootRing(state: GameState, events: SimEvent[]): void {
  const { ring, ringSpeed, ringRadius, radius, x, y } = GIANT;
  const start = random(state) * 2 * Math.PI;
  for (let index = 0; index < ring; index++) {
    const angle = start + (index / ring) * 2 * Math.PI;
    const way = { x: Math.cos(angle), y: Math.sin(angle) };
    const at = { x: x + way.x * radius * 0.9, y: y + way.y * radius * 0.9 };
    state.drops.push({
      ...{ x: at.x, y: at.y, prevX: at.x, prevY: at.y, radius: ringRadius },
      ...{ speedX: way.x * ringSpeed, speedY: way.y * ringSpeed },
    });
  }
  events.push({ type: "chestnuts-giant-shoots", x, y });
}

/** The giant springs open: three large chestnuts roll out, his spines fly, and his pollen comes. */
function crack(
  state: GameState,
  level: Chestnuts,
  giant: GiantHusk,
  events: SimEvent[],
  struck: Struck,
): void {
  giant.cracked = true;
  giant.ticks = 0;
  const at = { x: GIANT.x, y: GIANT.y };
  crush(state, GIANT.splash * 1.2, events, struck);
  throwSpines(level, at, 26, 0.1);
  for (let index = 0; index < GIANT.balls; index++) {
    const angle = Math.PI / 2 + (index / GIANT.balls) * 2 * Math.PI + 0.35;
    const way = { x: Math.cos(angle), y: Math.sin(angle) };
    addBall(
      state,
      level,
      { x: at.x + way.x * 60, y: at.y + way.y * 60 },
      { x: way.x * GIANT.ballSpeed, y: way.y * GIANT.ballSpeed },
      { radius: GIANT.ballRadius, spreeTicks: ticksOf(GIANT.spree), hitTicks: 0 },
    );
  }
  state.drops = [];
  sendGrains(state, at, CHESTNUTS.pollen.giant);
  events.push({ type: "chestnuts-giant-cracks", ...at });
}

function reachGoal(
  state: GameState,
  level: Chestnuts,
  group: ChestnutGroup,
  events: SimEvent[],
): void {
  if (level.goalTicks !== null) {
    level.goalTicks += 1;
    return;
  }
  if (level.struck < group.goal) return;
  level.goalTicks = 0;
  const at = { x: 0, y: 220 };
  sendGrains(state, at, CHESTNUTS.pollen.goal);
  events.push({ type: "chestnuts-goal", ...at });
}

function endLevel(
  state: GameState,
  level: Chestnuts,
  group: ChestnutGroup,
  events: SimEvent[],
): void {
  if (level.endTicks !== null) {
    level.endTicks += 1;
    return;
  }
  if (level.giant?.cracked !== true || !areGuestsGone(state, group.guests, level.book)) return;
  level.endTicks = 0;
  events.push({ type: "chestnuts-calm", x: 0, y: 0 });
}

/** True if a nut hits Seven in this tick. */
export function chestnutsHurt(state: GameState): boolean {
  return state.chestnuts?.bitten === true;
}

/** True until the giant is cracked, the last pest is gone, and Seven has his pollen. */
export function areChestnutsFalling(state: GameState): boolean {
  if (state.wave.chestnuts === undefined) return false;
  const endTicks = state.chestnuts?.endTicks ?? null;
  return endTicks === null || endTicks < ticksOf(CHESTNUTS.endSeconds) || isPollenFlying(state);
}

/** The part of the level that is over, from 0 to 1. */
export function chestnutsPart(state: GameState): number {
  if (state.wave.chestnuts === undefined) return 0;
  if ((state.chestnuts?.endTicks ?? null) !== null) return 1;
  const giant = state.chestnuts?.giant ?? null;
  const done = giant === null ? 0 : clamp(1 - giant.hitPoints / GIANT.hitPoints, 0, 1);
  return Math.min((chestnutClock(state) / GIANT.at) * 0.8, 0.8) + done * 0.18;
}

/** The hint of the level now: at the start, at the goal, when the giant falls, and at the end. */
export function chestnutsHint(state: GameState): LessonHint | null {
  const level = state.chestnuts;
  if (state.wave.chestnuts === undefined) return null;
  if (level === null || chestnutClock(state) < CHESTNUTS.hintSeconds) return "chestnuts";
  if (level.endTicks !== null) return "chestnutsOver";
  const { giant } = level;
  if (giant !== null && (giant.ticks === null || giant.ticks < ticksOf(1.5)) && !giant.cracked)
    return "chestnutGiant";
  if (level.goalTicks !== null && level.goalTicks < ticksOf(CHESTNUTS.noteSeconds))
    return "chestnutGoal";
  return null;
}
