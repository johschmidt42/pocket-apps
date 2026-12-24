import {
  CADDIS as BOSS,
  type CaddisAttack,
  type CaddisGroup,
  type CaddisPhase,
} from "../content/caddis.ts";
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
  caddisOf,
  fitPiece,
  frontPiece,
  frontRow,
  holesOf,
  houseOf,
  isNaked,
  keepHouse,
  lifeOf,
  lookOfPlace,
  newHouse,
  pieceAt,
  PIECES,
  placeOf,
  rollHouse,
  setHouse,
  settleHouse,
  twistHouse,
} from "./caddis-house.ts";
import { cutNets, spinNet } from "./caddis-nets.ts";
import {
  bringThing,
  dropFallen,
  flickMarble,
  heaveLead,
  isLoose,
  leadOf,
  reelIn,
  sinkThings,
  throwDisc,
  throwStone,
} from "./caddis-things.ts";
import {
  dartEnd,
  dartWay,
  followPath,
  handOf,
  logWay,
  loopEnd,
  marbleWay,
  skipWay,
} from "./caddis-ways.ts";
import { clamp, smooth } from "./curves.ts";
import { aimAt, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { entranceTimes } from "./floor-entrance.ts";
import { dropHelp, dropShower } from "./loot.ts";
import { random } from "./random.ts";
import type { Caddis, CaddisThing, Enemy, GameState } from "./state.ts";

/**
 * The Master Builder, the second mini boss of chapter 4: its entrance on the gravel bed, its house of pieces, its attacks
 * and its three phases. See `CADDIS` in `content/caddis.ts`. The places of its house are in `caddis-house.ts`, its targets in
 * `caddis-parts.ts`, its ways in `caddis-ways.ts`, its things in `caddis-things.ts` and its nets in `caddis-nets.ts`.
 */

/** In its entrance, this piece is still missing: one in the front row. */
const LAST_PIECE = placeOf(0, 1);

/** Adds the Master Builder of a boss fight to the list. It waits over the field. */
export function addCaddis(_group: CaddisGroup, enemies: Enemy[]): void {
  const start = entryStart(BOSS);
  const pieces = newHouse();
  const last = pieces[LAST_PIECE];
  if (last !== undefined) last.look = null;
  enemies.push({
    kind: "caddis",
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
    aimX: 1,
    aimY: 0,
    out: 0,
    roll: BOSS.house.rest,
    rollTo: BOSS.house.rest,
    pieces,
    fallen: [],
    openDamage: 0,
    openTicks: 0,
    attackTicks: 0,
    attacks: 0,
    attack: null,
    mended: false,
    fired: 0,
    holds: null,
    markX: 0,
    markY: 0,
    path: [],
    leg: 0,
    turnFrom: 0,
    hat: null,
    mirrorTicks: 0,
    speedX: 0,
    speedY: 0,
    spin: 0,
    ...newBossParts(BOSS.hitPoints),
  });
}

/** The rules of its phase now. */
function phaseOf(boss: Caddis): CaddisPhase {
  return BOSS.phases[boss.phase];
}

/** True while nothing can hurt it: in its entrance (also on the way to its line) and in its cries. */
export function isCaddisUntouchable(boss: Caddis): boolean {
  return isShielded(boss) || boss.state === "rising";
}

/** The states of its weak moments. */
const OPEN: ReadonlySet<Caddis["state"]> = new Set(["dizzy", "panting"]);

/** True in its weak moments: dizzy after its roll and its whirl, out of breath after its darts. */
export const isCaddisOpen = (boss: Caddis): boolean => OPEN.has(boss.state);

/** True while its hat throws the shots back: it hides in the bottle cap, or it spins in the snail shell. */
export const isCaddisMirror = (boss: Caddis): boolean =>
  boss.state === "hiding" || boss.state === "whirling";

/** The part of the damage of a hit on its head that it takes: with a house, only its hard head shows. */
export function caddisDamage(boss: Caddis, damage: number): number {
  if (isCaddisUntouchable(boss) || isCaddisMirror(boss)) return 0;
  const { naked, head, open } = BOSS.damage;
  if (!isNaked(boss)) return damage * head;
  return damage * (isCaddisOpen(boss) ? open : naked);
}

/** True while its head and its body do not hurt Seven: in its cries, and in its weak moments. Seven can come near then. */
export const isCaddisHarmless = (boss: Caddis): boolean =>
  isCaddisUntouchable(boss) || isCaddisOpen(boss);

/** The length of its cry now, or null. */
export function caddisCry(boss: Caddis): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/** The radius of its head. Under the bottle cap and in the snail shell, it is as large as they are. */
export function caddisRadius(boss: Caddis): number {
  return boss.hat === null ? BOSS.radius : 60;
}

/** True when the time of the state is over: `seconds` after its start. */
const after = (boss: Caddis, seconds: number): boolean => boss.stateTicks >= ticksOf(seconds);

/** The direction of its head changes to an angle: its house turns around its middle. */
function turnTo(boss: Caddis, angle: number): void {
  keepHouse(boss, () => {
    boss.aimX = Math.cos(angle);
    boss.aimY = Math.sin(angle);
  });
}

/** Its head comes out of the house (1) or goes in (0), at this speed per second. */
function pushHead(boss: Caddis, to: number, speed: number): void {
  const step = speed * TICK_SECONDS;
  keepHouse(boss, () => {
    boss.out += clamp(to - boss.out, -step, step);
  });
}

/** Its next attack comes after the pause of its phase. It crawls, or it swims without its house. */
function startCrawl(boss: Caddis): void {
  boss.attack = null;
  boss.holds = null;
  boss.hat = null;
  boss.fired = 0;
  boss.attackTicks = ticksOf(phaseOf(boss).crawlSeconds);
  setState(boss, isNaked(boss) ? "swimming" : "crawling");
}

/** Its entrance for one tick. */
function enterArena(state: GameState, boss: Caddis, group: CaddisGroup, events: SimEvent[]): void {
  if (boss.state === "waiting") {
    setState(boss, "entering");
    return;
  }
  const { floorY } = BOSS.entrance;
  const times = entranceTimes(state, BOSS.entrance, BOSS.entrySeconds);
  const seconds = boss.stateTicks * TICK_SECONDS;
  if (boss.state === "entering") {
    const left = times.arrival > 0 ? arrivalLeft(seconds) : 0;
    setHouse(boss, { x: 0, y: floorY + left });
    const { headSeconds, pieceSeconds } = BOSS.work;
    const at = seconds - times.arrival;
    if (at >= headSeconds && boss.out === 0)
      events.push({ type: "caddis-peek", x: boss.x, y: boss.y });
    if (at >= headSeconds) pushHead(boss, 1, 2.6);
    if (at >= pieceSeconds) fitLast(boss, events);
    if (at < times.unaware) return;
    fitLast(boss, events);
    setState(boss, "noticing");
  } else if (boss.state === "noticing") {
    pushHead(boss, 1, 3);
    if (seconds >= times.notice) setState(boss, "rising");
  } else if (boss.state === "rising") {
    // It pulls its head in with a jerk, then it pushes it out again.
    const part = Math.min(seconds / times.rise, 1);
    pushHead(boss, part < 0.45 ? 0 : 1, 6);
    setHouse(boss, { x: 0, y: floorY + (group.top - floorY) * smooth(part) });
    if (part >= 1) roar(boss, events);
  }
}

/** It fits the last piece of its house. */
function fitLast(boss: Caddis, events: SimEvent[]): void {
  if (boss.pieces[LAST_PIECE]?.look !== null) return;
  fitPiece(boss, LAST_PIECE, "button", 1);
  const at = pieceAt(boss, houseOf(boss), 0, 1);
  events.push({ type: "caddis-clack", x: at.x, y: at.y });
}

/** Its place on the line is this near before its next attack starts. */
const NEAR = 25;
/** Seven is so far behind its head: it turns round to him. */
const BEHIND = 300;

/** It crawls along its line for one tick. At the side of the field, or when Seven is behind it, it turns round. */
function crawl(state: GameState, boss: Caddis, group: CaddisGroup, events: SimEvent[]): void {
  const { edge, sway } = BOSS.crawl;
  const side = boss.aimX >= 0 ? 1 : -1;
  const speed = phaseOf(boss).crawlSpeed * TICK_SECONDS;
  pushHead(boss, 1, 3);
  const tilt = sway * Math.sin(boss.stateTicks * 0.03);
  turnTo(boss, side > 0 ? tilt : Math.PI - tilt);
  const house = houseOf(boss);
  // It pulls its house in jerks: it crawls in steps.
  const pull = 0.6 + 0.8 * Math.max(Math.sin(boss.stateTicks * 0.085), 0);
  setHouse(boss, {
    x: house.x + side * speed * pull,
    y: house.y + clamp(group.top - house.y, -speed * 1.6, speed * 1.6),
  });
  const behind = (state.player.x - house.x) * side < -BEHIND;
  const atEdge = house.x * side > edge;
  if (atEdge || (behind && boss.stateTicks === 1)) {
    boss.turnFrom = Math.atan2(boss.aimY, boss.aimX);
    setState(boss, "turning");
    return;
  }
  boss.attackTicks -= 1;
  if (boss.attackTicks <= 0 && Math.abs(house.y - group.top) < NEAR)
    attack(state, boss, group, events);
}

/** It turns round: its head passes by Seven. */
function turnRound(boss: Caddis): void {
  const part = smooth(boss.stateTicks / ticksOf(BOSS.crawl.turnSeconds));
  const right = Math.cos(boss.turnFrom) >= 0;
  const from = right ? 0 : -Math.PI;
  const to = right ? -Math.PI : 0;
  turnTo(boss, from + (to - from) * part);
  if (part < 1) return;
  turnTo(boss, right ? Math.PI : 0);
  settleHouse(boss);
  setState(boss, "crawling");
}

/** The loose things that a thread can pull, the nearest to the house first. */
function looseThings(state: GameState, boss: Caddis): CaddisThing[] {
  const house = houseOf(boss);
  const far = (thing: Point) => Math.hypot(thing.x - house.x, thing.y - house.y);
  return state.enemies
    .filter((enemy): enemy is CaddisThing => enemy.kind === "caddisthing" && isLoose(enemy))
    .sort((one, other) => far(one) - far(other));
}

/** It throws its threads: each one pulls a loose piece to a hole of the house. */
function mend(state: GameState, boss: Caddis, events: SimEvent[]): void {
  const pulled = state.enemies.flatMap((enemy) =>
    enemy.kind === "caddisthing" && enemy.state === "reeling" ? [enemy.slot] : [],
  );
  let free = phaseOf(boss).threads - pulled.length;
  if (free <= 0) return;
  const holes = holesOf(boss).filter((index) => !pulled.includes(index));
  for (const thing of looseThings(state, boss)) {
    const hole = holes.shift();
    if (hole === undefined || free <= 0) return;
    free -= 1;
    reelIn(thing, hole);
    events.push({ type: "caddis-thread", x: thing.x, y: thing.y });
  }
}

/** Its next attack: the next one in the list. Thus no attack comes two times in a row. */
function nextAttack(boss: Caddis): CaddisAttack {
  const { attacks } = phaseOf(boss);
  boss.attacks += 1;
  return attacks[(boss.attacks - 1) % attacks.length] ?? "skip";
}

/** Its next attack, or it mends its house first. */
function attack(state: GameState, boss: Caddis, group: CaddisGroup, events: SimEvent[]): void {
  const missing = boss.pieces.filter(({ look }) => look === null).length;
  if (
    !isNaked(boss) &&
    !boss.mended &&
    missing >= BOSS.mend.missing &&
    looseThings(state, boss).length > 0
  ) {
    boss.mended = true;
    setState(boss, "mending");
    return;
  }
  boss.mended = false;
  boss.fired = 0;
  boss.attack = nextAttack(boss);
  boss.markX = state.player.x;
  boss.markY = state.player.y;
  boss.path = [];
  boss.leg = 0;
  switch (boss.attack) {
    case "skip":
      boss.holds = "slate";
      setState(boss, "winding");
      return;
    case "button":
      boss.holds = "button";
      setState(boss, "winding");
      return;
    case "marble":
      boss.holds = "marble";
      setState(boss, "winding");
      return;
    case "wreck":
      boss.holds = "lead";
      setState(boss, "winding");
      return;
    case "log": {
      const { ways } = phaseOf(boss);
      const drift = Array.from({ length: ways }, (_, way) =>
        ways > 2 && way % 2 === 0
          ? (random(state) < 0.5 ? -1 : 1) * (160 + 140 * random(state))
          : 0,
      );
      boss.path = logWay(houseOf(boss), state.player, ways, group.top, drift);
      boss.turnFrom = Math.atan2(boss.aimY, boss.aimX);
      setState(boss, "tucking");
      return;
    }
    case "net": {
      const house = houseOf(boss);
      const y = group.top - BOSS.net.under;
      spinNet(state, house.x, y);
      setState(boss, "spinning");
      events.push({ type: "caddis-net", x: boss.x, y });
      return;
    }
    case "dart":
      startCoil(state, boss);
      return;
    case "gravel":
      boss.turnFrom = Math.atan2(boss.aimY, boss.aimX);
      setState(boss, "backing");
      return;
    case "cap":
      boss.hat = "cap";
      boss.turnFrom = Math.atan2(boss.aimY, boss.aimX);
      setState(boss, "capping");
      events.push({ type: "caddis-hat", x: boss.x, y: boss.y });
      return;
    case "top":
      boss.hat = "shell";
      setState(boss, "shelling");
      events.push({ type: "caddis-hat", x: boss.x, y: boss.y });
      return;
  }
}

/** The part of the warning of a throw after which its mark is fixed. */
const LOCK_PART = 0.6;

/** The time of the warning of its throw. */
function windSeconds(boss: Caddis): number {
  const { skip, button, marble, wreck } = BOSS.wind;
  switch (boss.attack) {
    case "button":
    case "cap":
      return button;
    case "marble":
      return marble;
    case "wreck":
      return wreck;
    case "skip":
    case "net":
    case "gravel":
    case "dart":
    case "top":
    case "log":
    case null:
      return skip;
  }
}

/** The part of the warning of its throw that is over, from 0 to 1. */
export function windPart(boss: Caddis): number {
  return boss.state === "winding" ? Math.min(boss.stateTicks / ticksOf(windSeconds(boss)), 1) : 0;
}

/** It lifts the thing over its head. Its mark follows Seven, then it stands still. */
function wind(state: GameState, boss: Caddis, events: SimEvent[]): void {
  const part = windPart(boss);
  const { player } = state;
  if (part < LOCK_PART) {
    boss.markX = player.x;
    boss.markY = player.y;
  }
  const hand = handOf(boss);
  const mark = { x: boss.markX, y: boss.markY };
  if (boss.attack === "marble") boss.path = marbleWay(hand, mark);
  if (part < 1) return;
  switch (boss.attack) {
    case "button":
    case "cap": {
      const end = loopEnd(hand, mark);
      const look = boss.attack === "cap" ? "cap" : "button";
      const side = player.x > boss.x ? 1 : -1;
      for (let index = 0; index < phaseOf(boss).buttons; index++)
        throwDisc(state, look, hand, end, index % 2 === 0 ? side : -side);
      events.push({ type: "caddis-disc", ...hand });
      break;
    }
    case "marble":
      flickMarble(state, hand, boss.path);
      boss.path = [];
      events.push({ type: "caddis-marble", ...hand });
      break;
    case "wreck":
      heaveLead(state, boss);
      events.push({ type: "caddis-wreck", ...hand });
      boss.holds = null;
      setState(boss, "wrecking");
      return;
    case "skip":
    case "net":
    case "gravel":
    case "dart":
    case "top":
    case "log":
    case null:
      break;
  }
  boss.hat = null;
  // It has more stones: it throws them one after the other.
  if (boss.attack !== "skip") boss.holds = null;
  setState(boss, "throwing");
}

/** It throws a skipping stone at Seven: the first one at him, the others beside him. */
function throwSkip(state: GameState, boss: Caddis, events: SimEvent[]): void {
  const { beside } = BOSS.skip;
  const hand = handOf(boss);
  const wide = boss.fired % 2 === 0 ? 0 : (random(state) * 2 - 1) * beside;
  throwStone(state, hand, skipWay(hand, { x: state.player.x + wide, y: state.player.y }));
  boss.fired += 1;
  events.push({ type: "caddis-throw", ...hand });
}

/** It throws for one tick. */
function throwThings(state: GameState, boss: Caddis, events: SimEvent[]): void {
  const { stones } = phaseOf(boss);
  const { everySeconds } = BOSS.skip;
  if (boss.attack !== "skip") {
    if (after(boss, BOSS.wind.afterSeconds)) startCrawl(boss);
    return;
  }
  if (boss.fired < stones) {
    if (after(boss, everySeconds * boss.fired)) throwSkip(state, boss, events);
    if (boss.fired === stones) boss.holds = null;
  } else if (after(boss, everySeconds * (stones - 1) + BOSS.wind.afterSeconds)) startCrawl(boss);
}

/** It swings its lead. When the fire tore the thread, it falls back and is dizzy. */
function wreck(state: GameState, boss: Caddis, events: SimEvent[]): void {
  if (leadOf(state) !== undefined) return;
  events.push({ type: "caddis-plonk", x: boss.x, y: boss.y });
  setState(boss, "dizzy");
}

/** The direction of its house for a way of the log: across the way, with its head on the same side as now. */
function acrossWay(boss: Caddis, from: Point, to: Point): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const side = boss.aimX >= 0 ? 1 : -1;
  // A quarter turn from the way, on the side of its head.
  const x = Math.abs(dy);
  const y = dy > 0 ? -dx : dx;
  return Math.atan2(y * side, x * side);
}

/** Its direction goes from `boss.turnFrom` to an angle, on the shortest way. */
function swingTo(boss: Caddis, angle: number, part: number): void {
  const gap = Math.atan2(Math.sin(angle - boss.turnFrom), Math.cos(angle - boss.turnFrom));
  turnTo(boss, boss.turnFrom + gap * smooth(part));
}

/** It rolls along its way for one tick. At each edge it knocks. */
function rollLog(boss: Caddis, events: SimEvent[]): void {
  const far = BOSS.log.speed * TICK_SECONDS;
  const house = houseOf(boss);
  const next = boss.path[boss.leg];
  const down = next === undefined || next.y < house.y;
  boss.roll += ((far / BOSS.house.front) * (down ? 1 : -1) * (boss.aimX >= 0 ? 1 : -1)) / 1.15;
  boss.rollTo = boss.roll;
  const walker = { ...house, path: boss.path, leg: boss.leg };
  const passed = followPath(walker, far);
  setHouse(boss, walker);
  if (passed.length === 0) return;
  boss.leg += 1;
  boss.turnFrom = Math.atan2(boss.aimY, boss.aimX);
  events.push({ type: "caddis-knock", x: walker.x, y: walker.y });
  events.push({ type: "water-splash", x: walker.x, y: walker.y, size: 1.6 });
  if (boss.leg < boss.path.length) {
    setState(boss, "knocking");
    return;
  }
  // The roll shook its house: the weak pieces fall off.
  shakeHouse(boss, events);
  settleHouse(boss);
  boss.path = [];
  setState(boss, "dizzy");
}

/** A piece breaks off: it falls into the water in the next tick. */
function breakOff(boss: Caddis, index: number, events: SimEvent[]): void {
  const piece = boss.pieces[index];
  if (piece === undefined || piece.look === null) return;
  const { columns } = BOSS.house;
  const at = pieceAt(boss, houseOf(boss), Math.floor(index / columns), index % columns);
  boss.fallen.push({ look: piece.look, x: at.x, y: at.y });
  piece.look = null;
  piece.hitPoints = 0;
  piece.fitTicks = 0;
  events.push({ type: "caddis-off", x: at.x, y: at.y });
}

/** The weak pieces of its house fall off. */
function shakeHouse(boss: Caddis, events: SimEvent[]): void {
  boss.pieces.forEach(({ look, hitPoints }, index) => {
    if (look !== null && hitPoints < lifeOf(look) * BOSS.log.shake) breakOff(boss, index, events);
  });
}

/** The things that the brook brings while it builds. */
const SUPPLY = ["glass", "button", "marble", "coin", "cap", "pond"] as const;

/** It builds behind its net for one tick. */
function build(state: GameState, boss: Caddis, events: SimEvent[]): void {
  const { buildSeconds, things } = BOSS.net;
  if (boss.fired < things && after(boss, 0.25 + boss.fired * 0.55)) {
    const look = SUPPLY[Math.floor(random(state) * SUPPLY.length)] ?? "glass";
    bringThing(state, boss, look, boss.fired);
    boss.fired += 1;
  }
  mend(state, boss, events);
  if (after(boss, buildSeconds)) startCrawl(boss);
}

/** The largest turn of its swim in a second (radians), and how fast it speeds up. */
const SWIM_TURN = 5.5;

/** Without its house: it swims in curves over Seven for one tick. Near the lower edge of its range, it comes back up. */
function swim(state: GameState, boss: Caddis, group: CaddisGroup): void {
  const time = state.tick * TICK_SECONDS;
  const to = {
    x: clamp(state.player.x + 330 * Math.sin(time * 1.7), -600, 600),
    y: group.top + 55 * Math.sin(time * 2.9),
  };
  steer(boss, to, SWIM_TURN);
  const far = phaseOf(boss).crawlSpeed * TICK_SECONDS;
  boss.x = clamp(boss.x + boss.aimX * far, -FIELD.width / 2 + 60, FIELD.width / 2 - 60);
  boss.y += boss.aimY * far;
}

/** Its head turns to a point, at most so fast. */
function steer(boss: Caddis, to: Point, turn: number): void {
  const now = Math.atan2(boss.aimY, boss.aimX);
  const wanted = Math.atan2(to.y - boss.y, to.x - boss.x);
  const gap = Math.atan2(Math.sin(wanted - now), Math.cos(wanted - now));
  const angle = now + clamp(gap, -turn * TICK_SECONDS, turn * TICK_SECONDS);
  boss.aimX = Math.cos(angle);
  boss.aimY = Math.sin(angle);
}

/** The wave of its next dart shows. By turns it darts down past Seven, and back up. */
function startCoil(state: GameState, boss: Caddis): void {
  const up = boss.fired % 2 === 1;
  const end = dartEnd(boss, state.player, up);
  boss.path = dartWay(boss, end, random(state) < 0.5 ? 1 : -1);
  boss.leg = 0;
  setState(boss, "coiling");
}

/** It darts along its wave for one tick. */
function dart(state: GameState, boss: Caddis): void {
  const { down, up, count } = BOSS.dart;
  const before = { x: boss.x, y: boss.y };
  const speed = boss.fired % 2 === 0 ? down : up;
  followPath(boss, speed * TICK_SECONDS);
  const dx = boss.x - before.x;
  const dy = boss.y - before.y;
  if (Math.hypot(dx, dy) > 0.5) aimAt(boss, { x: boss.x + dx * 100, y: boss.y + dy * 100 });
  if (boss.leg < boss.path.length) return;
  boss.fired += 1;
  if (boss.fired < count) startCoil(state, boss);
  else {
    boss.path = [];
    setState(boss, "panting");
  }
}

/** It kicks up gravel: a fan to Seven. The grains of the next fan fly through the gaps of this one. */
function kick(state: GameState, boss: Caddis, events: SimEvent[]): void {
  const { grains, arc, speed, radius } = BOSS.gravel;
  // The gravel flies from the end of its body.
  const { x, y } = state.enemies.findLast((enemy) => enemy.kind === "caddispart") ?? boss;
  const at = { x, y };
  const middle = Math.atan2(state.player.y - at.y, state.player.x - at.x);
  const odd = boss.fired % 2;
  for (let grain = 0; grain < grains + odd; grain++) {
    const part = (grain - odd * 0.5) / (grains - 1) - 0.5;
    const angle = middle + part * arc;
    const speedX = Math.cos(angle) * speed;
    const speedY = Math.sin(angle) * speed;
    state.drops.push({ ...at, prevX: at.x, prevY: at.y, speedX, speedY, radius, look: "gravel" });
  }
  boss.fired += 1;
  events.push({ type: "caddis-kick", ...at });
}

/** In its bottle cap: it follows Seven slowly and throws pebbles. */
function hide(state: GameState, boss: Caddis, group: CaddisGroup, events: SimEvent[]): void {
  const { hideSeconds } = BOSS.cap;
  const { stones } = phaseOf(boss);
  const step = 130 * TICK_SECONDS;
  boss.x += clamp(clamp(state.player.x, -560, 560) - boss.x, -step, step);
  boss.y += clamp(group.top - boss.y, -step, step);
  if (boss.fired < stones && after(boss, 0.35 + (boss.fired * (hideSeconds - 0.6)) / stones))
    throwSkip(state, boss, events);
  if (!after(boss, hideSeconds)) return;
  // It throws the cap too.
  boss.markX = state.player.x;
  boss.markY = state.player.y;
  boss.holds = "cap";
  boss.hat = null;
  setState(boss, "winding");
}

/** In its snail shell: it spins after Seven, and drops fly off it in arms that turn. */
function whirl(state: GameState, boss: Caddis): void {
  const { whirlSeconds, speed, pull, turnsPerSecond, arms } = BOSS.top;
  const { dropSeconds, dropSpeed, dropRadius } = BOSS.top;
  const { player } = state;
  boss.spin += turnsPerSecond * 2 * Math.PI * TICK_SECONDS;
  // In the last part, it spins back up: there Seven can shoot at it.
  const home = boss.stateTicks > ticksOf(whirlSeconds * 0.72);
  const to = home ? { x: boss.x * 0.7, y: 130 } : { x: player.x, y: Math.max(player.y, -250) };
  const far = Math.max(Math.hypot(to.x - boss.x, to.y - boss.y), 1);
  boss.speedX += ((to.x - boss.x) / far) * pull * TICK_SECONDS;
  boss.speedY += ((to.y - boss.y) / far) * pull * TICK_SECONDS;
  const fast = Math.hypot(boss.speedX, boss.speedY);
  if (fast > speed) {
    boss.speedX *= speed / fast;
    boss.speedY *= speed / fast;
  }
  boss.x += boss.speedX * TICK_SECONDS;
  boss.y += boss.speedY * TICK_SECONDS;
  if (Math.abs(boss.x) > FIELD.width / 2 - 80)
    boss.speedX = -Math.sign(boss.x) * Math.abs(boss.speedX);
  if (boss.y > 300) boss.speedY = -Math.abs(boss.speedY);
  if (boss.stateTicks % ticksOf(dropSeconds) !== 0) return;
  for (let arm = 0; arm < arms; arm++) {
    // The arms turn much slower than the shell: they make a spiral with wide ways between them.
    const angle = boss.stateTicks * TICK_SECONDS * 2.1 + (arm / arms) * 2 * Math.PI;
    const x = boss.x + Math.cos(angle) * 50;
    const y = boss.y + Math.sin(angle) * 50;
    const speedX = Math.cos(angle) * dropSpeed;
    const speedY = Math.sin(angle) * dropSpeed;
    state.drops.push({
      x,
      y,
      prevX: x,
      prevY: y,
      speedX,
      speedY,
      radius: dropRadius,
      look: "gravel",
    });
  }
}

/** The weak moment is over: it swims again, with its head in a direction of its way. */
function getUp(boss: Caddis): void {
  boss.hat = null;
  startCrawl(boss);
}

/** The parts of its cry of rage between which it builds its new house, at the start of phase 2. */
const REBUILD = { from: 0.18, to: 0.78 };

/** Its cry of rage at the start of phase 2: things rush in from all sides, and each hole gets a new piece. */
function rebuild(boss: Caddis, events: SimEvent[]): void {
  const part = boss.stateTicks / ticksOf(BOSS.rageSeconds);
  const done = clamp((part - REBUILD.from) / (REBUILD.to - REBUILD.from), 0, 1) * PIECES;
  while (boss.fired < done && boss.fired < PIECES) {
    fitPiece(boss, boss.fired, lookOfPlace(boss.fired, true), 1);
    const { columns } = BOSS.house;
    const at = pieceAt(boss, houseOf(boss), Math.floor(boss.fired / columns), boss.fired % columns);
    if (boss.fired % 3 === 0) events.push({ type: "caddis-clack", x: at.x, y: at.y });
    boss.fired += 1;
  }
}

/** Its house comes back to its line, for example from the edge of a roll. */
function backToLine(boss: Caddis, group: CaddisGroup): void {
  const house = houseOf(boss);
  const { back } = BOSS.crawl;
  const step = 420 * TICK_SECONDS;
  const most = FIELD.width / 2 - back - 40;
  setHouse(boss, {
    x: house.x + clamp(clamp(house.x, -most, most) - house.x, -step, step),
    y: house.y + clamp(group.top - house.y, -step, step),
  });
}

/** The house for one tick: its pieces sit longer, it rolls to its rest, and a long open hole turns away from Seven. */
function tendHouse(boss: Caddis, events: SimEvent[]): void {
  for (const piece of boss.pieces) piece.fitTicks += 1;
  if (isNaked(boss)) return;
  if (boss.state === "rolling") return;
  rollHouse(boss);
  if (boss.openDamage > 0) boss.openTicks += 1;
  const { damage, seconds } = BOSS.twist;
  const tired = boss.openDamage > BOSS.hitPoints * damage || boss.openTicks > ticksOf(seconds);
  const busy = isCaddisOpen(boss) || ["tucking", "knocking", "turning"].includes(boss.state);
  if (!tired || busy || isCaddisUntouchable(boss)) return;
  boss.openDamage = 0;
  boss.openTicks = 0;
  if (twistHouse(boss)) events.push({ type: "caddis-twist", ...houseOf(boss) });
}

/** Moves the Master Builder for one tick. */
export function moveCaddis(
  state: GameState,
  boss: Caddis,
  group: CaddisGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  boss.mirrorTicks = Math.max(boss.mirrorTicks - 1, 0);
  dropFallen(state, boss);
  tendHouse(boss, events);
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
      enterArena(state, boss, group, events);
      return;
    case "roaring":
      pushHead(boss, 1, 5);
      if (after(boss, BOSS.roarSeconds)) startCrawl(boss);
      return;
    case "raging":
      if (isNaked(boss)) {
        boss.y += clamp(group.top - boss.y, -3, 3);
      } else {
        pushHead(boss, 1, 5);
        backToLine(boss, group);
        swingTo(boss, boss.aimX >= 0 ? 0 : Math.PI, boss.stateTicks / ticksOf(0.4));
        rebuild(boss, events);
      }
      if (!after(boss, BOSS.rageSeconds)) return;
      settleHouse(boss);
      startCrawl(boss);
      return;
    case "crawling":
      crawl(state, boss, group, events);
      return;
    case "turning":
      turnRound(boss);
      return;
    case "mending":
      mend(state, boss, events);
      if (after(boss, BOSS.mend.seconds)) startCrawl(boss);
      return;
    case "winding":
      wind(state, boss, events);
      return;
    case "throwing":
      throwThings(state, boss, events);
      return;
    case "tucking": {
      const next = boss.path[0] ?? houseOf(boss);
      pushHead(boss, 0, 2.6);
      swingTo(boss, acrossWay(boss, houseOf(boss), next), boss.stateTicks / ticksOf(0.6));
      if (!after(boss, BOSS.log.tuckSeconds)) return;
      setState(boss, "rolling");
      events.push({ type: "caddis-roll", x: boss.x, y: boss.y });
      return;
    }
    case "rolling":
      rollLog(boss, events);
      return;
    case "knocking": {
      const { knockSeconds } = BOSS.log;
      const next = boss.path[boss.leg] ?? houseOf(boss);
      swingTo(
        boss,
        acrossWay(boss, houseOf(boss), next),
        boss.stateTicks / ticksOf(knockSeconds * 0.8),
      );
      if (after(boss, knockSeconds)) setState(boss, "rolling");
      return;
    }
    case "dizzy":
      if (!isNaked(boss)) pushHead(boss, 1, 4);
      if (after(boss, isNaked(boss) ? BOSS.top.dizzySeconds : BOSS.log.dizzySeconds)) getUp(boss);
      return;
    case "spinning":
      if (!after(boss, BOSS.net.spinSeconds)) return;
      boss.fired = 0;
      setState(boss, "building");
      return;
    case "building":
      build(state, boss, events);
      return;
    case "wrecking":
      wreck(state, boss, events);
      return;
    case "swimming":
      swim(state, boss, group);
      boss.attackTicks -= 1;
      if (boss.attackTicks <= 0 && boss.y > 60) attack(state, boss, group, events);
      return;
    case "coiling": {
      const next = boss.path[6];
      if (next !== undefined) steer(boss, next, 9);
      if (!after(boss, BOSS.dart.coilSeconds)) return;
      setState(boss, "darting");
      events.push({ type: "caddis-dart", x: boss.x, y: boss.y });
      return;
    }
    case "darting":
      dart(state, boss);
      return;
    case "panting":
      if (after(boss, BOSS.dart.pantSeconds)) startCrawl(boss);
      return;
    case "backing":
      swingTo(boss, Math.PI / 2, boss.stateTicks / ticksOf(BOSS.gravel.turnSeconds * 0.8));
      if (after(boss, BOSS.gravel.turnSeconds)) setState(boss, "kicking");
      return;
    case "kicking": {
      const { fans, everySeconds } = BOSS.gravel;
      if (boss.fired < fans) {
        if (after(boss, everySeconds * boss.fired)) kick(state, boss, events);
      } else if (after(boss, everySeconds * fans + 0.2)) startCrawl(boss);
      return;
    }
    case "capping":
      swingTo(boss, -Math.PI / 2, boss.stateTicks / ticksOf(BOSS.cap.putSeconds));
      if (after(boss, BOSS.cap.putSeconds)) setState(boss, "hiding");
      return;
    case "hiding":
      hide(state, boss, group, events);
      return;
    case "shelling":
      if (!after(boss, BOSS.top.putSeconds)) return;
      boss.speedX = 0;
      boss.speedY = 0;
      setState(boss, "whirling");
      events.push({ type: "caddis-whirl", x: boss.x, y: boss.y });
      return;
    case "whirling":
      whirl(state, boss);
      if (after(boss, BOSS.top.whirlSeconds)) setState(boss, "dizzy");
      return;
  }
}

/** A hit on its cap or its shell comes back to Seven as a pebble. */
function throwBack(state: GameState, boss: Caddis, events: SimEvent[]): void {
  if (boss.mirrorTicks > 0) return;
  const { everySeconds, speed, radius, from } = BOSS.mirror;
  boss.mirrorTicks = ticksOf(everySeconds);
  const angle = Math.atan2(state.player.y - boss.y, state.player.x - boss.x);
  const x = boss.x + Math.cos(angle) * from;
  const y = boss.y + Math.sin(angle) * from;
  state.drops.push({
    ...{ x, y, prevX: x, prevY: y, radius, look: "gravel" },
    ...{ speedX: Math.cos(angle) * speed, speedY: Math.sin(angle) * speed },
  });
  events.push({ type: "caddis-mirror", x, y });
}

/** A hit on a piece of the row in front: it breaks off when its life is over. */
export function hurtPiece(boss: Caddis, column: number, loss: number, events: SimEvent[]): void {
  const piece = frontPiece(boss, column);
  if (piece === undefined || piece.look === null) return;
  piece.hitPoints -= loss;
  if (piece.hitPoints > 0) return;
  const row = frontRow(boss);
  breakOff(boss, placeOf(row, column), events);
  for (const beside of [column - 1, column + 1]) {
    const next = boss.pieces[placeOf(row, beside)];
    if (beside < 0 || beside >= BOSS.house.columns || next === undefined || next.look === null)
      continue;
    next.hitPoints = Math.max(next.hitPoints - lifeOf(next.look) * BOSS.piece.tear, 1);
  }
}

/** A hit on its soft body: it loses the life. */
export function hurtBody(state: GameState, boss: Caddis, loss: number, events: SimEvent[]): void {
  const before = boss.hitPoints;
  boss.hitPoints -= loss;
  if (!isCaddisOpen(boss)) boss.openDamage += loss;
  hurtCaddis(state, boss, before, events);
}

/** After a hit: it flinches. A new phase starts with a cry of rage. */
export function hurtCaddis(
  state: GameState,
  boss: Caddis,
  before: number,
  events: SimEvent[],
): void {
  if (isCaddisMirror(boss)) throwBack(state, boss, events);
  // Only its weak moments flash bright: without a house, each hit counts, and it would be white all the time.
  flinch(boss, before, isCaddisOpen(boss));
  const house = houseOf(boss);
  if (!nextPhase(boss, events)) return;
  boss.attacks = 0;
  boss.fired = 0;
  boss.attack = null;
  boss.holds = null;
  boss.path = [];
  boss.mended = false;
  boss.openDamage = 0;
  boss.openTicks = 0;
  boss.turnFrom = Math.atan2(boss.aimY, boss.aimX);
  if (boss.phase !== 3) return;
  // Its house bursts: all pieces fly off, and the soft larva lies there.
  boss.fallen = [];
  for (const piece of boss.pieces) {
    piece.look = null;
    piece.fitTicks = 0;
  }
  setHouse(boss, house);
  events.push({ type: "caddis-burst", ...house });
  events.push({ type: "water-splash", ...house, size: 2.4 });
  dropHelp(state, house.x, house.y);
}

/** At a new phase, its things and its nets are gone (`startAttacks` of its kind). */
export function clearWater(state: GameState, events: SimEvent[]): void {
  const boss = caddisOf(state);
  if (boss?.state !== "raging" || boss.stateTicks !== 0) return;
  sinkThings(state, events);
  cutNets(state);
  state.drops = [];
}

/** Its death: a shower of pollen. */
export function caddisDied(state: GameState, boss: Caddis): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}
