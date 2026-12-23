import {
  CENTIPEDE as BOSS,
  type CentipedeAttack,
  type CentipedeGroup,
  type CentipedePhase,
} from "../content/centipede.ts";
import { arrivalLeft } from "./arrival.ts";
import {
  entryStart,
  flinch,
  followHit,
  isShielded,
  newBossParts,
  nextPhase,
  roar,
} from "./boss.ts";
import {
  curledUp,
  endOf,
  placeOn,
  ringAround,
  setWay,
  sideOf,
  spiral,
  trackOf,
  trimTrack,
  wayAroundRing,
  wayDown,
  wayOfBow,
  wayOfRun,
  wayOutOfHeap,
  wayOutToPlace,
  wayToPlace,
} from "./centipede-ways.ts";
import { clamp, smooth } from "./curves.ts";
import { isWrapped } from "./cocoons.ts";
import { setState, ticksOf, type Heading, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { dropHelp, dropShower } from "./loot.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type Centipede, type Enemy, type GameState } from "./state.ts";

/**
 * The giant centipede, the second mini boss of chapter 2: the moves of its head, its four attacks (the run, the venom,
 * the coil and the dive) and its three phases. See `CENTIPEDE` in `content/centipede.ts`. Its ways are in
 * `centipede-ways.ts`, its segments in `centipede-body.ts`.
 */

/** The length of its body from its head to the middle of its last segment. */
export function bodyLength(segments: number): number {
  const { neck, spacing } = BOSS.body;
  return neck + Math.max(segments - 1, 0) * spacing;
}

/** Adds the giant centipede of a boss fight to the list. It waits over the field. */
export function addCentipede(_group: CentipedeGroup, enemies: Enemy[]): void {
  const start = entryStart(BOSS);
  const track = trackOf(curledUp(bodyLength(BOSS.body.most) + 20));
  enemies.push({
    kind: "centipede",
    id: enemies.length + 1,
    x: 0,
    y: start,
    prevX: 0,
    prevY: start,
    hitPoints: BOSS.hitPoints,
    state: "waiting",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    attacks: 0,
    fired: 0,
    track,
    crawled: endOf(track),
    speed: 0,
    lift: 0,
    aimX: 0,
    aimY: -1,
    up: 1,
    raised: 0,
    segments: BOSS.body.most,
    markX: 0,
    markY: 0,
    ring: null,
    caught: false,
    spineTicks: -1,
    holes: [],
    ...newBossParts(BOSS.hitPoints),
  });
}

/** The rules of its phase now. */
function phaseOf(boss: Centipede): CentipedePhase {
  return BOSS.phases[boss.phase];
}

/** Its head is at least this high over the leaves when a weapon can hit it. */
const OUT_OF_LEAVES = 0.5;

/** True while its head is under the leaves: no weapon finds it, and it hurts nobody. */
export function isCentipedeHidden(boss: Centipede): boolean {
  return boss.up < OUT_OF_LEAVES;
}

/** True while nothing can hurt it: in its entrance and its cries. */
export function isCentipedeUntouchable(boss: Centipede): boolean {
  return isShielded(boss) || boss.state === "rising";
}

/** The states of its weak moments. */
const OPEN: ReadonlySet<Centipede["state"]> = new Set([
  "rearing",
  "spitting",
  "gaping",
  "reeling",
  "dizzy",
]);

/** True in its weak moments: its front part is up and its claws are open, or it is dizzy. */
export function isCentipedeOpen(boss: Centipede): boolean {
  return OPEN.has(boss.state);
}

/** True while its body does not hurt Seven: in its entrance, in its cries, and on its way back up after them. */
export function isCentipedeCalm(boss: Centipede): boolean {
  return isCentipedeUntouchable(boss) || boss.state === "returning" || boss.state === "reeling";
}

/** True while its head does not hurt Seven: while its body is calm, and while it is under the leaves. */
export function isCentipedeHarmless(boss: Centipede): boolean {
  return isCentipedeCalm(boss) || isCentipedeHidden(boss);
}

/** The part of the damage of a hit on its head that it takes. */
export function centipedeDamage(boss: Centipede, damage: number): number {
  if (isCentipedeUntouchable(boss)) return 0;
  return damage * (isCentipedeOpen(boss) ? BOSS.openDamage : BOSS.closedDamage);
}

/** The length of its cry now, or null: its cry at its entrance and its cry of rage at a new phase. */
export function centipedeCry(boss: Centipede): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/** True when the time of the state is over: `seconds` after its start. */
function after(boss: Centipede, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** It gets faster with each part of its life that it lost. */
function rageOf(boss: Centipede): number {
  return 1 + BOSS.body.rage * (1 - clamp(boss.hitPoints / BOSS.hitPoints, 0, 1));
}

/** It speeds up and brakes this much in a second. */
const PULL = 2600;

/**
 * It crawls on along its track for one tick at `speed`. With `stops`, it brakes before the end of its way. Returns true
 * at the end of its way.
 */
function crawl(boss: Centipede, speed: number, stops: boolean): boolean {
  const end = endOf(boss.track);
  const rest = end - boss.crawled;
  const wanted = speed * rageOf(boss);
  const most = stops ? Math.min(wanted, Math.sqrt(2 * PULL * 0.6 * rest) + 30) : wanted;
  boss.speed += clamp(most - boss.speed, -PULL * 2 * TICK_SECONDS, PULL * TICK_SECONDS);
  boss.crawled = Math.min(boss.crawled + boss.speed * TICK_SECONDS, end);
  return boss.crawled >= end;
}

/** Its head is at its place on the track. Its front part looks along it. */
function placeHead(boss: Centipede): void {
  const at = placeOn(boss.track, boss.crawled);
  boss.x = at.x;
  boss.y = at.y + boss.lift;
  boss.up = at.up;
  boss.aimX = at.aimX;
  boss.aimY = at.aimY;
}

/** Its head turns to Seven, at most `turn` to the side of the way of its body. */
function faceSeven(state: GameState, boss: Centipede): void {
  const way = Math.atan2(boss.aimY, boss.aimX);
  const wanted = Math.atan2(state.player.y - boss.y, state.player.x - boss.x);
  const off = Math.atan2(Math.sin(wanted - way), Math.cos(wanted - way));
  const angle = way + clamp(off, -BOSS.venom.turn, BOSS.venom.turn);
  boss.aimX = Math.cos(angle);
  boss.aimY = Math.sin(angle);
}

/** The direction in which its body lies at its head: its track, not its look. */
function headingOf(boss: Centipede): Heading {
  return placeOn(boss.track, boss.crawled);
}

/** It starts to crawl to its place over Seven, a little to one side of him. */
function startWayToPlace(
  state: GameState,
  boss: Centipede,
  group: CentipedeGroup,
  next: "crawling" | "returning" | "reeling",
): void {
  setWay(
    boss.track,
    boss.crawled,
    wayToPlace(headingOf(boss), state.player, placeX(state), group.top),
  );
  setState(boss, next);
}

/** Its next place over Seven: a little to one side of him. */
function placeX(state: GameState): number {
  const { edge, beside } = BOSS.stage;
  const most = FIELD.width / 2 - edge;
  return clamp(state.player.x + (random(state) * 2 - 1) * beside, -most, most);
}

/** Its next attack in the order of its phase. */
function attack(state: GameState, boss: Centipede): void {
  const { attacks } = phaseOf(boss);
  const next: CentipedeAttack = attacks[boss.attacks % attacks.length] ?? "venom";
  boss.attacks += 1;
  boss.fired = 0;
  boss.caught = false;
  switch (next) {
    case "run":
      startTensing(state, boss);
      return;
    case "venom":
      setState(boss, "rearing");
      return;
    case "coil":
      setState(boss, "eyeing");
      aimRing(state, boss);
      return;
    case "dive":
      startDigging(boss);
      return;
  }
}

/** Before its run: its way is fixed at once, and the mark shows it. */
function startTensing(state: GameState, boss: Centipede): void {
  const { lowest, highest } = BOSS.run;
  const y = clamp(state.player.y, lowest, highest);
  setWay(boss.track, boss.crawled, wayOfRun(headingOf(boss), y, phaseOf(boss).sweeps));
  setState(boss, "tensing");
}

/**
 * The spines of its legs in its run: they leave one segment after the other, from its neck to its tail, again and again.
 * `centipede-body.ts` sheds them. Returns the ticks of the wave for the segment at `place`: 0 when it sheds, less
 * before, more after it.
 */
export function spineTime(boss: Centipede, place: number): number | null {
  if (boss.spineTicks < 0) return null;
  const every = ticksOf(BOSS.spines.everySeconds);
  const warn = ticksOf(BOSS.spines.warnSeconds);
  const time = boss.spineTicks - warn - place * every;
  if (time < 0) return time;
  const round = boss.segments * every;
  const now = time % round;
  // The last part of the round is the warning for the next time.
  return now > round - warn ? now - round : now;
}

/** The place of its claws: the venom leaves there. */
function clawsOf(boss: Centipede): Point {
  const reach = 52;
  return { x: boss.x + boss.aimX * reach, y: boss.y + boss.aimY * reach };
}

/** A drop of pink venom flies off. */
export function shoot(
  state: GameState,
  from: Point,
  angle: number,
  { speed, radius }: { speed: number; radius: number },
): void {
  state.drops.push({
    x: from.x,
    y: from.y,
    prevX: from.x,
    prevY: from.y,
    speedX: Math.cos(angle) * speed,
    speedY: Math.sin(angle) * speed,
    radius,
  });
}

/** It spits a fan of venom at Seven. Each second fan is turned by half a step: its gaps are at other places. */
function spitFan(state: GameState, boss: Centipede, events: SimEvent[]): void {
  const { shots } = phaseOf(boss);
  const { spread } = BOSS.venom;
  const from = clawsOf(boss);
  const middle = Math.atan2(state.player.y - from.y, state.player.x - from.x);
  const apart = spread / Math.max(shots - 1, 1);
  const shift = boss.fired % 2 === 0 ? 0 : apart / 2;
  for (let shot = 0; shot < shots; shot++)
    shoot(state, from, middle - spread / 2 + apart * shot + shift, BOSS.venom);
  boss.fired += 1;
  events.push({ type: "centipede-spit", x: from.x, y: from.y });
}

/** The direction of its whip after this many seconds: its head swings from side to side. */
function whipAngle(boss: Centipede, seconds: number): number {
  const { swing, swingsPerSecond } = BOSS.venom;
  const turn = 2 * Math.PI * swingsPerSecond * seconds;
  return -Math.PI / 2 + swing * Math.sin(turn) * sideOf(-boss.x);
}

/** The drops of its whip leave its claws one by one while its head swings: they fly as a long wave. */
function spitWhip(state: GameState, boss: Centipede, drop: number, events: SimEvent[]): void {
  const angle = whipAngle(boss, drop * BOSS.venom.dropSeconds);
  boss.aimX = Math.cos(angle);
  boss.aimY = Math.sin(angle);
  const from = clawsOf(boss);
  shoot(state, from, angle, BOSS.venom);
  if (drop % 4 === 0) events.push({ type: "centipede-spit", x: from.x, y: from.y });
}

/** Its venom for one tick: its fans, then its whip. Returns true at the end. */
function spit(state: GameState, boss: Centipede, events: SimEvent[]): boolean {
  const { fans, whip } = phaseOf(boss);
  const { everySeconds, dropSeconds } = BOSS.venom;
  if (boss.fired < fans) {
    faceSeven(state, boss);
    if (after(boss, boss.fired * everySeconds)) spitFan(state, boss, events);
    return false;
  }
  const seconds = boss.stateTicks * TICK_SECONDS - fans * everySeconds;
  const dropped = boss.fired - fans;
  if (dropped >= whip) return seconds >= whip * dropSeconds;
  if (seconds >= dropped * dropSeconds) {
    spitWhip(state, boss, dropped, events);
    boss.fired += 1;
    return false;
  }
  const angle = whipAngle(boss, seconds);
  boss.aimX = Math.cos(angle);
  boss.aimY = Math.sin(angle);
  return false;
}

/** The ring of its coil is around Seven. */
function aimRing(state: GameState, boss: Centipede): void {
  const { x, y } = state.player;
  const ring = ringAround(boss, { x, y }, bodyLength(boss.segments));
  boss.markX = x;
  boss.markY = y;
  boss.ring = { radius: ring.radius, turn: ring.turn, angle: ring.angle, gap: ring.gap };
}

/** It runs to its ring and around it. */
function startCircling(boss: Centipede, events: SimEvent[]): void {
  if (boss.ring === null) return;
  const ring = { x: boss.markX, y: boss.markY, ...boss.ring };
  setWay(boss.track, boss.crawled, wayAroundRing(headingOf(boss), ring, bodyLength(boss.segments)));
  setState(boss, "circling");
  events.push({ type: "centipede-run", x: boss.x, y: boss.y });
}

/** The tail of its body still has this much of the track behind it. */
const TAIL_ROOM = 40;

/**
 * How tight its ring is now, from 0 to 1. The view shows it with the mark.
 */
export function ringClosed(boss: Centipede): number {
  if (boss.state === "biting") return 1;
  if (boss.state !== "closing") return 0;
  const { holdSeconds, closeSeconds } = BOSS.coil;
  return smooth((boss.stateTicks * TICK_SECONDS - holdSeconds) / closeSeconds);
}

/** Its body on the ring for this tick: the ring gets tight, and the gap closes from the side of its tail. */
function tighten(boss: Centipede): void {
  if (boss.ring === null) return;
  const { radius, turn, angle } = boss.ring;
  const part = ringClosed(boss);
  const body = spiral(
    { x: boss.markX, y: boss.markY },
    {
      radius: radius + (BOSS.coil.tightest - radius) * part,
      // Its head crawls on a little.
      angle: angle + turn * 0.9 * part,
      turn,
      wind: part,
    },
    bodyLength(boss.segments) + TAIL_ROOM,
  );
  boss.track = trackOf(body);
  boss.crawled = endOf(boss.track);
  boss.speed = 0;
}

/** True while its claws clash in the middle of the ring, or while it bursts out of the leaves, and Seven is there. */
export function centipedeStrikes(state: GameState): boolean {
  return state.enemies.some((enemy) => {
    if (enemy.kind !== "centipede" || isWrapped(state, enemy)) return false;
    const { coil, dive } = BOSS;
    const reach =
      enemy.state === "biting" && enemy.stateTicks < ticksOf(0.12)
        ? coil.reach
        : enemy.state === "bursting" && enemy.stateTicks < ticksOf(dive.burstSeconds)
          ? dive.reach
          : 0;
    const { player } = state;
    return (
      reach > 0 &&
      Math.hypot(player.x - enemy.markX, player.y - enemy.markY) < reach + PLAYER_HIT_RADIUS
    );
  });
}

/** It digs in at the place in front of its head. */
function startDigging(boss: Centipede): void {
  setWay(boss.track, boss.crawled, wayDown(headingOf(boss)));
  setState(boss, "digging");
}

/** A new hole in the leaves, at the place of its head. */
function openHole(boss: Centipede): void {
  boss.holes.push({ x: boss.x, y: boss.y, ticks: 0 });
}

/** A place in the field where it can burst out: not at the very edge. */
function burstPlace({ x, y }: Point): Point {
  const edge = 70;
  return {
    x: clamp(x, edge - FIELD.width / 2, FIELD.width / 2 - edge),
    y: clamp(y, edge - FIELD.height / 2, FIELD.height / 2 - 260),
  };
}

/**
 * Under the leaves it turns to Seven and follows him. Returns true when it is under him and its whole body is under the
 * leaves, or when its time is over.
 */
function hunt(state: GameState, boss: Centipede): boolean {
  const { speed, turnSpeed, mostSeconds } = BOSS.dive;
  const target = burstPlace(state.player);
  const here = headingOf(boss);
  const way = Math.atan2(here.aimY, here.aimX);
  const wanted = Math.atan2(target.y - here.y, target.x - here.x);
  const off = Math.atan2(Math.sin(wanted - way), Math.cos(wanted - way));
  const most = turnSpeed * TICK_SECONDS;
  const angle = way + clamp(off, -most, most);
  const now = speed * rageOf(boss);
  const step = now * TICK_SECONDS;
  boss.speed = now;
  // Each tick adds one point to its track. Near Seven, it stays under him.
  const near = Math.hypot(target.x - here.x, target.y - here.y) < 30;
  const under = boss.stateTicks * step > bodyLength(boss.segments) + BOSS.dive.digLength;
  if (near && under) return true;
  boss.crawled += step;
  boss.track.push({
    x: here.x + Math.cos(angle) * step,
    y: here.y + Math.sin(angle) * step,
    up: 0,
    at: boss.crawled,
  });
  return after(boss, mostSeconds);
}

/** It bursts out at the mark: venom flies to all sides. Then its body runs out of the hole. */
function burst(state: GameState, boss: Centipede, group: CentipedeGroup, events: SimEvent[]): void {
  const { bursts, burstShots } = phaseOf(boss);
  const mark = { x: boss.markX, y: boss.markY };
  boss.fired += 1;
  const way =
    boss.fired < bursts
      ? wayOfBow(mark, state.player)
      : wayOutToPlace(mark, state.player, placeX(state), group.top);
  setWay(boss.track, boss.crawled, way);
  openHole(boss);
  const toSeven = Math.atan2(state.player.y - mark.y, state.player.x - mark.x);
  // Seven is between two drops.
  for (let shot = 0; shot < burstShots; shot++)
    shoot(state, mark, toSeven + ((shot + 0.5) * 2 * Math.PI) / burstShots, {
      speed: BOSS.dive.shotSpeed,
      radius: BOSS.venom.radius,
    });
  setState(boss, "bursting");
  events.push({ type: "centipede-burst", x: mark.x, y: mark.y });
}

/** After a burst: it runs on out of the leaves. In a bow it dives in again, else it is on its way to its place. */
function runOut(boss: Centipede, events: SimEvent[]): void {
  const { runSpeed, crawlSpeed, bursts } = phaseOf(boss);
  const again = boss.fired < bursts;
  const there = crawl(boss, again ? runSpeed * 0.85 : crawlSpeed, false);
  placeHead(boss);
  if (again) {
    if (!there) return;
    openHole(boss);
    setState(boss, "hunting");
    events.push({ type: "centipede-dig", x: boss.x, y: boss.y });
    return;
  }
  if (after(boss, 0.5)) setState(boss, "crawling");
}

/** The mark of its burst for the view: its place, and the part of the warning that is over. Null at other times. */
export function burstMark(boss: Centipede): (Point & { part: number }) | null {
  if (boss.state !== "lurking") return null;
  const part = Math.min(boss.stateTicks / ticksOf(BOSS.dive.warnSeconds), 1);
  return { x: boss.markX, y: boss.markY, part };
}

/** Its entrance in one tick: it gnaws at a leaf, sees Seven, uncurls, runs to its place and cries out. */
function enterArena(
  state: GameState,
  boss: Centipede,
  group: CentipedeGroup,
  events: SimEvent[],
): void {
  const { entrance } = BOSS;
  const { again } = state.round;
  if (boss.state === "waiting") {
    setState(boss, "entering");
    boss.lift = again ? 0 : arrivalLeft(0);
    placeHead(boss);
    return;
  }
  if (boss.state === "entering") {
    const seconds = boss.stateTicks * TICK_SECONDS;
    boss.lift = again ? 0 : arrivalLeft(seconds);
    placeHead(boss);
    const unaware = again
      ? entrance.again.unawareSeconds
      : BOSS.entrySeconds + entrance.unawareSeconds;
    if (seconds >= unaware) setState(boss, "noticing");
    return;
  }
  if (boss.state === "noticing") {
    boss.lift = 0;
    placeHead(boss);
    if (!after(boss, again ? entrance.again.noticeSeconds : entrance.noticeSeconds)) return;
    setWay(boss.track, boss.crawled, wayOutOfHeap(headingOf(boss), group.top));
    setState(boss, "rising");
    events.push({ type: "centipede-uncurl", x: boss.x, y: boss.y });
    return;
  }
  if (crawl(boss, entrance.speed, true)) roar(boss, events);
  placeHead(boss);
}

/** The height of its front part follows its state: it rises fast and falls slowly. */
function raise(boss: Centipede): void {
  const cries = boss.state === "roaring" || boss.state === "raging";
  const open = isCentipedeOpen(boss) && boss.state !== "reeling";
  const wanted = cries ? 1 : !open ? 0 : boss.state === "dizzy" ? 0.35 : 1;
  const step = TICK_SECONDS / (wanted > boss.raised ? 0.35 : 0.5);
  boss.raised += clamp(wanted - boss.raised, -step, step);
}

/** The holes get old, and then they are gone (the view lets them fade). */
export const HOLE_SECONDS = 3.2;

/** Moves the giant centipede for one tick. */
export function moveCentipede(
  state: GameState,
  boss: Centipede,
  group: CentipedeGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  raise(boss);
  for (const hole of boss.holes) hole.ticks += 1;
  boss.holes = boss.holes.filter(({ ticks }) => ticks < ticksOf(HOLE_SECONDS));
  if (boss.spineTicks >= 0) boss.spineTicks += 1;
  const { crawlSpeed, runSpeed, spines } = phaseOf(boss);
  const { run, venom, coil, dive } = BOSS;
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
      enterArena(state, boss, group, events);
      return;
    case "roaring":
      if (after(boss, BOSS.roarSeconds)) attack(state, boss);
      return;
    case "raging":
      boss.speed = 0;
      if (after(boss, BOSS.rageSeconds)) startWayToPlace(state, boss, group, "returning");
      return;
    case "crawling":
    case "returning": {
      const there = crawl(boss, crawlSpeed, true);
      placeHead(boss);
      trimTrack(boss.track, boss.crawled - bodyLength(BOSS.body.most) - TAIL_ROOM);
      if (there) attack(state, boss);
      return;
    }
    case "tensing":
      if (!after(boss, run.warnSeconds)) return;
      setState(boss, "running");
      if (spines) boss.spineTicks = 0;
      events.push({ type: "centipede-run", x: boss.x, y: boss.y });
      return;
    case "running": {
      const there = crawl(boss, runSpeed, false);
      placeHead(boss);
      if (!there) return;
      boss.spineTicks = -1;
      startWayToPlace(state, boss, group, "crawling");
      return;
    }
    case "rearing":
      placeHead(boss);
      faceSeven(state, boss);
      if (after(boss, venom.riseSeconds)) setState(boss, "spitting");
      return;
    case "spitting":
      placeHead(boss);
      if (spit(state, boss, events)) setState(boss, "gaping");
      return;
    case "gaping":
      placeHead(boss);
      faceSeven(state, boss);
      if (after(boss, venom.gapeSeconds)) startWayToPlace(state, boss, group, "crawling");
      return;
    case "eyeing":
      placeHead(boss);
      faceSeven(state, boss);
      if (!after(boss, coil.warnSeconds - coil.lockSeconds)) aimRing(state, boss);
      if (after(boss, coil.warnSeconds)) startCircling(boss, events);
      return;
    case "circling": {
      const there = crawl(boss, runSpeed * 1.1, false);
      placeHead(boss);
      if (there) setState(boss, "closing");
      return;
    }
    case "closing":
      tighten(boss);
      placeHead(boss);
      if (!after(boss, coil.holdSeconds + coil.closeSeconds)) return;
      setState(boss, "biting");
      events.push({ type: "centipede-bite", x: boss.markX, y: boss.markY });
      return;
    case "biting":
      bite(state, boss, group, events);
      return;
    case "reeling": {
      const there = crawl(boss, crawlSpeed, true);
      placeHead(boss);
      if (there) setState(boss, "dizzy");
      return;
    }
    case "dizzy":
      placeHead(boss);
      if (after(boss, coil.dizzySeconds)) startWayToPlace(state, boss, group, "crawling");
      return;
    case "digging": {
      const hidden = isCentipedeHidden(boss);
      const there = crawl(boss, dive.speed, false);
      placeHead(boss);
      if (isCentipedeHidden(boss) && !hidden) {
        openHole(boss);
        events.push({ type: "centipede-dig", x: boss.x, y: boss.y });
      }
      if (there) setState(boss, "hunting");
      return;
    }
    case "hunting": {
      const under = hunt(state, boss);
      placeHead(boss);
      if (!under) return;
      boss.markX = boss.x;
      boss.markY = boss.y;
      setState(boss, "lurking");
      events.push({ type: "centipede-lurk", x: boss.x, y: boss.y });
      return;
    }
    case "lurking":
      boss.speed = 0;
      if (after(boss, dive.warnSeconds)) burst(state, boss, group, events);
      return;
    case "bursting":
      runOut(boss, events);
      return;
  }
}

/** A ring of drops flies out of the middle of its coil. Seven is between two drops of the first one, the next one closes the gaps. */
function spitRing(state: GameState, boss: Centipede, events: SimEvent[]): void {
  const { coilShots } = phaseOf(boss);
  const middle = { x: boss.markX, y: boss.markY };
  const toSeven = Math.atan2(state.player.y - middle.y, state.player.x - middle.x);
  const shift = boss.fired % 2 === 0 ? 0.5 : 0;
  for (let shot = 0; shot < coilShots; shot++)
    shoot(state, middle, toSeven + ((shot + shift) * 2 * Math.PI) / coilShots, {
      speed: BOSS.coil.shotSpeed,
      radius: BOSS.venom.radius,
    });
  boss.fired += 1;
  events.push({ type: "centipede-spit", ...middle });
}

/** Its claws clash in the middle of the ring, and rings of drops fly out. Seven was not there: it crawls up, dizzy. */
function bite(state: GameState, boss: Centipede, group: CentipedeGroup, events: SimEvent[]): void {
  placeHead(boss);
  const { coilRings } = phaseOf(boss);
  if (boss.fired < coilRings && after(boss, boss.fired * BOSS.coil.ringSeconds))
    spitRing(state, boss, events);
  // It looks into the ring.
  const dx = boss.markX - boss.x;
  const dy = boss.markY - boss.y;
  const far = Math.max(Math.hypot(dx, dy), 1);
  boss.aimX = dx / far;
  boss.aimY = dy / far;
  if (state.player.safeTicks > 0) boss.caught = true;
  if (!after(boss, BOSS.coil.biteSeconds)) return;
  boss.ring = null;
  startWayToPlace(state, boss, group, boss.caught ? "crawling" : "reeling");
}

/** The segments that it has with this part of its life. */
export function segmentsOf(life: number): number {
  const { most, least } = BOSS.body;
  return clamp(least + Math.ceil((most - least) * life), least, most);
}

/**
 * After a hit on its head: it flinches. With each part of its life, its last segment breaks off (`centipede-body.ts`
 * takes it away). A new phase starts with a cry of rage, and with the first attack of its order. At the start of phase
 * 3, a drop falls for Seven.
 */
export function hurtCentipede(
  state: GameState,
  boss: Centipede,
  before: number,
  events: SimEvent[],
): void {
  flinch(boss, before, isCentipedeOpen(boss));
  boss.segments = Math.min(boss.segments, segmentsOf(boss.hitPoints / BOSS.hitPoints));
  if (!nextPhase(boss, events)) return;
  boss.attacks = 0;
  boss.fired = 0;
  boss.ring = null;
  boss.spineTicks = -1;
  if (boss.phase === 3) dropHelp(state, boss.x, boss.y);
}

/** Its death: a shower of pollen. */
export function centipedeDied(state: GameState, boss: Centipede): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}

/** The distance that the bot keeps from its head. */
export function centipedeKeep(boss: Centipede): number | null {
  return isCentipedeHarmless(boss) ? null : 150;
}

/** True while the bot does not take it as its target. */
export function botIgnoresCentipede(boss: Centipede): boolean {
  return isCentipedeUntouchable(boss) || isCentipedeHidden(boss);
}
