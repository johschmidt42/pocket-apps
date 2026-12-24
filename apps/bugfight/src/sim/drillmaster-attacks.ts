import { DRILLMASTER as BOSS, type DrillAttack } from "../content/drillmaster.ts";
import { clamp, smooth } from "./curves.ts";
import { pushDrop } from "./dragonfly-body.ts";
import { drillAfter, drillPart, drillPhase, holeNear, openHoles } from "./drillmaster-body.ts";
import { rollTrunks, throwCore, wakeGrubs } from "./drillmaster-things.ts";
import {
  bulge,
  cutSeam,
  freePlace,
  goUnder,
  jamShakes,
  openHole,
  splinterRing,
  startSeam,
  stick,
  tunnel,
} from "./drillmaster-wood.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import { random } from "./random.ts";
import type { Drillmaster, GameState } from "./state.ts";
import { aimPointOf } from "./target.ts";

/**
 * The attacks of the Drillmaster (`drillmaster.ts`). `startDrillAttack()` sends him to the place of the attack.
 * `drillAttackTick()` moves him in it, and returns true at its end: then he hangs in the air again.
 */

/** He flies to this place. */
export function flyTo(boss: Drillmaster, to: Point): void {
  setState(boss, "flying");
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = to.x;
  boss.toY = to.y;
  const far = Math.hypot(to.x - boss.x, to.y - boss.y);
  boss.waySeconds = Math.max(far / BOSS.fly.speed, BOSS.fly.leastSeconds);
}

/** The place where he starts an attack. */
function placeOf(state: GameState, boss: Drillmaster, attack: DrillAttack): Point {
  switch (attack) {
    case "bore":
    case "hops":
    case "seam":
      return nearestFree(boss);
    case "saw":
      return { x: boss.side * BOSS.saw.side, y: BOSS.saw.y };
    case "cores":
      return freePlace(state, boss, { x: boss.x, y: boss.y });
    case "wake":
    case "trunks":
      return { x: 0, y: BOSS.saw.y };
    case "dive":
      return { x: boss.x, y: boss.y };
  }
}

/** The free place for a hole that is nearest to him. */
function nearestFree(boss: Drillmaster): Point {
  const free = BOSS.holes.places.filter((place) => holeNear(boss, place) === undefined);
  const list = free.length > 0 ? free : BOSS.holes.places;
  const far = (place: Point) => Math.hypot(place.x - boss.x, place.y - boss.y);
  return list.reduce<Point>(
    (best, place) => (far(place) < far(best) ? place : best),
    list[0] ?? boss,
  );
}

/** His next attack: he flies to its place. */
export function startDrillAttack(state: GameState, boss: Drillmaster): void {
  const { attacks } = drillPhase(boss);
  const next = attacks[boss.attacks % attacks.length] ?? "bore";
  boss.attacks += 1;
  boss.attack = next;
  boss.fired = 0;
  boss.jam = 0;
  boss.side = random(state) < 0.5 ? -1 : 1;
  flyTo(boss, placeOf(state, boss, next));
}

/** He is at the place of his attack: it starts. */
function begin(state: GameState, boss: Drillmaster, attack: DrillAttack, events: SimEvent[]): void {
  const at = { x: boss.x, y: boss.y };
  switch (attack) {
    case "bore":
    case "hops":
    case "seam":
      setState(boss, "setting");
      events.push({ type: "drillmaster-drill", ...at });
      return;
    case "saw":
      startPass(state, boss, events);
      return;
    case "cores":
      setState(boss, "loading");
      events.push({ type: "drillmaster-drill", ...at });
      return;
    case "wake":
      setState(boss, "knocking");
      return;
    case "trunks":
      setState(boss, "breaking");
      events.push({ type: "drillmaster-break", ...at });
      return;
    case "dive":
      rise(boss, events);
  }
}

// ---- Into the wood ----

/** He drills himself in: at the end he is under the bark. */
function setIn(state: GameState, boss: Drillmaster, events: SimEvent[]): void {
  const hops = boss.attack === "hops";
  if (!drillAfter(boss, hops ? BOSS.hops.setSeconds : BOSS.bore.setSeconds)) return;
  openHole(boss, boss);
  if (boss.attack === "seam") {
    startSeam(state, boss, events);
    return;
  }
  if (hops) boss.fired += 1;
  goUnder(
    state,
    boss,
    freePlace(state, boss, boss),
    hops ? 0 : drillPhase(boss).huntSeconds,
    events,
  );
}

/** He is out of the wood. In the hops, he drills himself in again. After the last one, his drill is hot. */
function out(boss: Drillmaster, events: SimEvent[]): boolean {
  if (boss.attack !== "hops") return drillAfter(boss, BOSS.bore.outSeconds);
  if (!drillAfter(boss, BOSS.hops.outSeconds)) return false;
  if (boss.fired >= BOSS.hops.count) {
    stick(boss, BOSS.hops.rest, false, events);
    return false;
  }
  setState(boss, "setting");
  events.push({ type: "drillmaster-drill", x: boss.x, y: boss.y });
  return false;
}

// ---- The saw ----

/** The tip of his drill is this far in front of him while he saws. */
const SAW_REACH = 175;

/** A pass of his saw: its gaps are at new places, one of them not far from Seven. */
function startPass(state: GameState, boss: Drillmaster, events: SimEvent[]): void {
  setState(boss, "sawing");
  // His tail is in front: he saws with his drill.
  boss.aimY = 1;
  boss.fired += 1;
  const near = clamp(state.player.x + (random(state) - 0.5) * 560, -500, 500);
  const other = near + (near > 0 ? -1 : 1) * (420 + random(state) * 260);
  boss.gaps = [near, other];
  events.push({ type: "drillmaster-saw", x: boss.x, y: boss.y });
}

function saw(state: GameState, boss: Drillmaster, events: SimEvent[]): boolean {
  const { side, seconds, apart, gap, speed, turnSeconds } = BOSS.saw;
  const time = boss.stateTicks * TICK_SECONDS;
  if (time >= seconds) {
    if (time < seconds + turnSeconds) return false;
    if (boss.fired >= drillPhase(boss).passes) return true;
    boss.side = boss.side === 1 ? -1 : 1;
    startPass(state, boss, events);
    return false;
  }
  const x = boss.side * side * (1 - (2 * time) / seconds);
  const slot = Math.floor(x / apart);
  if (slot !== Math.floor(boss.x / apart) && !boss.gaps.some((at) => Math.abs(at - x) < gap / 2))
    pushDrop(
      state,
      { x, y: boss.y - SAW_REACH },
      -Math.PI / 2,
      speed,
      BOSS.bore.splinter,
      "splinter",
    );
  boss.x = x;
  return false;
}

// ---- The cores ----

function cores(state: GameState, boss: Drillmaster, events: SimEvent[]): boolean {
  const { loadSeconds, eachSeconds } = BOSS.cores;
  const count = drillPhase(boss).cores;
  if (boss.fired < count && drillAfter(boss, loadSeconds + boss.fired * eachSeconds)) {
    if (boss.fired === 0) openHole(boss, boss);
    boss.fired += 1;
    throwCore(state, { x: boss.x, y: boss.y - 62 }, events);
  }
  return drillAfter(boss, loadSeconds + count * eachSeconds);
}

// ---- The grubs ----

function knock(state: GameState, boss: Drillmaster, events: SimEvent[]): boolean {
  const { seconds, grubs } = BOSS.wake;
  // Three knocks.
  if (boss.stateTicks % ticksOf(seconds / 3) === 1)
    events.push({ type: "drillmaster-knock", x: boss.x, y: boss.y - 105 });
  if (!drillAfter(boss, seconds)) return false;
  wakeGrubs(state, openHoles(boss), grubs, events);
  return true;
}

// ---- The trunks ----

/** He breaks the pile. The rows of trunks come one after the other. */
function breakPile(state: GameState, boss: Drillmaster, events: SimEvent[]): boolean {
  const { rows, breakSeconds, eachSeconds } = BOSS.trunks;
  if (boss.fired < rows && drillAfter(boss, breakSeconds + boss.fired * eachSeconds)) {
    boss.fired += 1;
    boss.broken = true;
    boss.gaps = [rollTrunks(state, boss.fired === 1 ? null : (boss.gaps[0] ?? null), events)];
  }
  // He goes up: the trunks roll away under him.
  const up = drillPart(boss, breakSeconds);
  const down = smooth(
    (boss.stateTicks * TICK_SECONDS - breakSeconds - rows * eachSeconds - 0.6) / 0.5,
  );
  boss.air = Math.min(smooth(up), 1 - down) * 0.45;
  return drillAfter(boss, breakSeconds + rows * eachSeconds + 1.1);
}

// ---- The dive ----

/** He goes up, out of the picture. His shadow stays on the deck. */
function rise(boss: Drillmaster, events: SimEvent[]): void {
  setState(boss, "rising");
  boss.markX = boss.x;
  boss.markY = boss.y;
  events.push({ type: "drillmaster-rise", x: boss.x, y: boss.y });
}

function riseUp(boss: Drillmaster): void {
  boss.air = drillPart(boss, BOSS.dive.riseSeconds);
  if (boss.air >= 1) setState(boss, "aiming");
}

/** His shadow follows Seven. Then it is fixed. */
function aim(state: GameState, boss: Drillmaster, events: SimEvent[]): void {
  const { aimSeconds, lockSeconds, follow, lowest } = BOSS.dive;
  const locked = drillAfter(boss, aimSeconds - lockSeconds);
  if (!locked) {
    const target = aimPointOf(state, boss);
    const dx = target.x - boss.markX;
    const dy = Math.max(target.y, lowest) - boss.markY;
    const far = Math.hypot(dx, dy);
    const step = Math.min((follow * TICK_SECONDS) / Math.max(far, 1), 1);
    boss.markX += dx * step;
    boss.markY += dy * step;
  } else if (boss.stateTicks === ticksOf(aimSeconds - lockSeconds)) {
    events.push({ type: "drillmaster-lock", x: boss.markX, y: boss.markY });
  }
  boss.x = boss.markX;
  boss.y = boss.markY;
  boss.prevX = boss.x;
  boss.prevY = boss.y;
  if (drillAfter(boss, aimSeconds)) setState(boss, "diving");
}

/** He falls on the mark. His drill goes into the wood: a ring of splinters, or he sits in an old hole. */
function fall(state: GameState, boss: Drillmaster, events: SimEvent[]): void {
  boss.air = 1 - drillPart(boss, BOSS.dive.fallSeconds);
  if (boss.air > 0) return;
  const { count, plantSeconds, stuckSeconds, deep, deepSeconds, ring, ringSpeed } = BOSS.dive;
  boss.fired += 1;
  events.push({ type: "drillmaster-slam", x: boss.x, y: boss.y });
  const hole = holeNear(boss, boss, deep);
  if (hole !== undefined) {
    boss.x = hole.x;
    boss.y = hole.y;
    boss.fired = count;
    stick(boss, deepSeconds, true, events);
    return;
  }
  splinterRing(state, boss, ring, ringSpeed);
  stick(boss, boss.fired >= count ? stuckSeconds : plantSeconds, false, events);
}

/** His weak moment ends. After a dive that was not the last one, he goes up again. */
function pullOut(boss: Drillmaster, events: SimEvent[]): boolean {
  if (!drillAfter(boss, boss.stuckSeconds)) return false;
  events.push({ type: "drillmaster-free", x: boss.x, y: boss.y });
  if (boss.attack !== "dive" || boss.fired >= BOSS.dive.count) return true;
  rise(boss, events);
  return false;
}

/** One tick of an attack. Returns true at its end. */
export function drillAttackTick(state: GameState, boss: Drillmaster, events: SimEvent[]): boolean {
  switch (boss.state) {
    case "flying": {
      if (moveOnWay(boss, boss.waySeconds) < 1) return false;
      if (boss.attack === null) return true;
      begin(state, boss, boss.attack, events);
      return false;
    }
    case "setting":
      setIn(state, boss, events);
      return false;
    case "tunneling":
      tunnel(state, boss, events);
      return false;
    case "seaming":
      cutSeam(state, boss, events);
      return false;
    case "bulging":
      bulge(state, boss, events);
      return false;
    case "bursting":
      return out(boss, events);
    case "jamming":
      jamShakes(boss, events);
      return false;
    case "stuck":
      return pullOut(boss, events);
    case "sawing":
      return saw(state, boss, events);
    case "loading":
      return cores(state, boss, events);
    case "knocking":
      return knock(state, boss, events);
    case "breaking":
      return breakPile(state, boss, events);
    case "rising":
      riseUp(boss);
      return false;
    case "aiming":
      aim(state, boss, events);
      return false;
    case "diving":
      fall(state, boss, events);
      return false;
    case "waiting":
    case "entering":
    case "noticing":
    case "roaring":
    case "raging":
    case "hovering":
      return true;
  }
}
