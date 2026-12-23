import { DIVA as BOSS } from "../content/diva.ts";
import { clamp, smooth } from "./curves.ts";
import { after, blossomAt, divaPhase, partOf } from "./diva-body.ts";
import { callChoir, choirSings } from "./diva-choir.ts";
import { newRing, petalAngle, petalsOf, petalTo } from "./diva-song.ts";
import { pushDrop, pushFan } from "./dragonfly-body.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Diva, GameState } from "./state.ts";

/**
 * The attacks of the Diva (`diva.ts`): her aria, her high note, the chorus, her flight to another blossom, and her dive tour.
 * Each start sets her state. `divaAttackTick()` moves her in it, and says when the attack is over.
 */

/** She turns her head to the direction (`x`, `y`), at most `speed` radians per second. */
export function turnDiva(boss: Diva, x: number, y: number, speed: number): void {
  const now = Math.atan2(boss.aimY, boss.aimX);
  const gap = Math.atan2(y, x) - now;
  const step = speed * TICK_SECONDS;
  const angle = now + clamp(Math.atan2(Math.sin(gap), Math.cos(gap)), -step, step);
  boss.aimX = Math.cos(angle);
  boss.aimY = Math.sin(angle);
}

/** Her straight way from her place now to a point, for `moveOnWay()`. */
export function setDivaWay(boss: Diva, to: Point): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = to.x;
  boss.toY = to.y;
}

/** The point at `part` (0 to 1) of her bent way. */
export function onDivaWay(boss: Diva, part: number): Point {
  const back = 1 - part;
  const at = (from: number, bend: number, to: number) =>
    back * back * from + 2 * back * part * bend + part * part * to;
  return { x: at(boss.fromX, boss.bendX, boss.toX), y: at(boss.fromY, boss.bendY, boss.toY) };
}

/** Moves her along her bent way, with her head in front. */
function flyAlong(boss: Diva, part: number, turnSpeed: number): void {
  const at = onDivaWay(boss, part);
  const next = onDivaWay(boss, Math.min(part + 0.02, 1));
  boss.x = at.x;
  boss.y = at.y;
  if (part < 0.97) turnDiva(boss, next.x - at.x, next.y - at.y, turnSpeed);
}

// ---- The aria ----

/** She starts to sing: the first gap comes at the petal that points to Seven. */
export function startAria(state: GameState, boss: Diva, events: SimEvent[]): void {
  setState(boss, "singing");
  boss.fired = 0;
  boss.hurtNow = 0;
  boss.petal = petalTo(boss.blossom, state.player);
  const { first, last } = petalsOf(boss.blossom);
  // The gap goes to the side with more petals first.
  boss.way = boss.petal - first > last - boss.petal ? -1 : 1;
  events.push({ type: "diva-tune", x: boss.x, y: boss.y });
}

function aria(state: GameState, boss: Diva, events: SimEvent[]): boolean {
  const { beatSeconds, beats } = divaPhase(boss);
  turnDiva(boss, 0, -1, 4);
  if (boss.fired < beats && after(boss, BOSS.song.leadSeconds + boss.fired * beatSeconds)) {
    boss.rings.push(newRing(boss, boss.fired));
    events.push({ type: "diva-beat", x: boss.x, y: boss.y, beat: boss.fired });
    choirSings(state, boss.fired, events);
    boss.fired += 1;
  }
  return after(boss, BOSS.song.leadSeconds + beats * beatSeconds);
}

/** A false note: her rings fall to pieces, and she coughs. */
export function falseNote(boss: Diva, events: SimEvent[]): void {
  setState(boss, "faltering");
  boss.rings = [];
  boss.hurtNow = 0;
  events.push({ type: "diva-false", x: boss.x, y: boss.y });
}

// ---- The high note ----

/** She breathes in: a petal comes off her blossom and hangs in the air, one or two petals from the place of Seven. */
export function startNote(state: GameState, boss: Diva, events: SimEvent[]): void {
  setState(boss, "breathing");
  boss.hurtNow = 0;
  const { first, last } = petalsOf(boss.blossom);
  const his = petalTo(boss.blossom, state.player);
  const { drift } = divaPhase(boss);
  // The petal must not drift away from the petals that Seven can reach.
  const least = drift > 0 ? first + 1 : first;
  const most = drift > 0 ? last - 1 : last;
  const side = random(state) < 0.5 ? -1 : 1;
  const petals = [his + side, his - side, his + 2 * side, his - 2 * side];
  const petal = petals.find((each) => each >= least && each <= most) ?? least;
  boss.shield = petalAngle(petal);
  boss.drift = petal - first > last - petal ? -1 : 1;
  events.push({ type: "diva-breath", x: boss.x, y: boss.y });
}

function note(boss: Diva, events: SimEvent[]): boolean {
  const { breathSeconds, holdSeconds } = divaPhase(boss);
  turnDiva(boss, 0, -1, 4);
  if (boss.state === "belting") return after(boss, holdSeconds);
  if (!after(boss, breathSeconds)) return false;
  setState(boss, "belting");
  events.push({ type: "diva-note", x: boss.x, y: boss.y });
  return false;
}

/** The hits broke her breath: she chokes. */
export function choke(boss: Diva, events: SimEvent[]): void {
  setState(boss, "choking");
  boss.hurtNow = 0;
  events.push({ type: "diva-choke", x: boss.x, y: boss.y });
}

// ---- The chorus ----

export function startCall(state: GameState, boss: Diva, events: SimEvent[]): void {
  setState(boss, "calling");
  callChoir(state);
  events.push({ type: "diva-call", x: boss.x, y: boss.y });
}

// ---- The flight ----

/** Another blossom: from the sides to the middle or to the other side, from the middle to the side of Seven. */
function nextBlossom(state: GameState, boss: Diva): number {
  const count = BOSS.blossoms.length;
  if (boss.blossom === 1) return state.player.x < 0 ? 0 : 2;
  return random(state) < 0.6 ? 1 : count - 1 - boss.blossom;
}

/** She lifts off for the next blossom. */
export function startFlight(state: GameState, boss: Diva, events: SimEvent[]): void {
  setState(boss, "lifting");
  boss.blossom = nextBlossom(state, boss);
  const to = blossomAt(boss.blossom);
  setDivaWay(boss, to);
  boss.bendX = (boss.x + to.x) / 2;
  boss.bendY = Math.min(boss.y, to.y) - BOSS.flight.dip;
  events.push({ type: "diva-lift", x: boss.x, y: boss.y });
}

/** She lands on her blossom: it nods, and the dew flies off (from phase 2). */
function land(boss: Diva, state: GameState, events: SimEvent[]): void {
  setState(boss, "landing");
  const { splashSpeed, splashApart, rainRadius } = BOSS.flight;
  const { splash } = divaPhase(boss);
  if (splash > 0)
    pushFan(state, boss, -Math.PI / 2, splash, splashApart, splashSpeed, rainRadius + 1);
  events.push({ type: "diva-land", x: boss.x, y: boss.y });
}

function flight(state: GameState, boss: Diva, events: SimEvent[]): boolean {
  const { liftSeconds, flySeconds, landSeconds, rainSeconds, rainSpeed, rainRadius } = BOSS.flight;
  if (boss.state === "landing") {
    turnDiva(boss, 0, -1, 7);
    return after(boss, landSeconds);
  }
  if (boss.state === "lifting") {
    turnDiva(boss, boss.bendX - boss.x, boss.bendY - boss.y, 5);
    if (after(boss, liftSeconds)) setState(boss, "flying");
    return false;
  }
  const part = partOf(boss, flySeconds);
  flyAlong(boss, smooth(part) * 0.5 + part * 0.5, 9);
  if (boss.stateTicks % ticksOf(rainSeconds) === 0)
    pushDrop(state, boss, -Math.PI / 2, rainSpeed, rainRadius);
  if (part >= 1) land(boss, state, events);
  return false;
}

// ---- The dive tour ----

/** Her next dive: to the next blossom of the tour, through the place of Seven. */
export function startDive(state: GameState, boss: Diva, events: SimEvent[]): void {
  setState(boss, "aiming");
  const from = { x: boss.x, y: boss.y };
  boss.blossom = nextBlossom(state, boss);
  setDivaWay(boss, blossomAt(boss.blossom));
  aimDive(state, boss, from);
  events.push({ type: "diva-aim", x: boss.x, y: boss.y });
}

/** The bend of a dive is at most this far beside its two blossoms: else she would fly in a loop. */
const BEND_BESIDE = 230;

/** The bend of a dive: at the half of it, she is at the place of Seven (or near it, far at a side). */
function aimDive(state: GameState, boss: Diva, from: Point): void {
  const low = Math.max(state.player.y, BOSS.tour.lowest);
  boss.bendX = clamp(
    2 * state.player.x - (from.x + boss.toX) / 2,
    Math.min(from.x, boss.toX) - BEND_BESIDE,
    Math.max(from.x, boss.toX) + BEND_BESIDE,
  );
  boss.bendY = 2 * low - (from.y + boss.toY) / 2;
}

/** The length of her bent way, about. */
export function divaWayLength(boss: Diva): number {
  let length = 0;
  let last = onDivaWay(boss, 0);
  for (let step = 1; step <= 12; step++) {
    const next = onDivaWay(boss, step / 12);
    length += Math.hypot(next.x - last.x, next.y - last.y);
    last = next;
  }
  return length;
}

function tour(state: GameState, boss: Diva, events: SimEvent[]): boolean {
  const { aimSeconds, lockSeconds, speed, dives } = BOSS.tour;
  if (boss.state === "aiming") {
    if (!after(boss, aimSeconds - lockSeconds)) aimDive(state, boss, boss);
    turnDiva(boss, boss.bendX - boss.x, boss.bendY - boss.y, 6);
    if (!after(boss, aimSeconds)) return false;
    setState(boss, "diving");
    boss.fired += 1;
    events.push({ type: "diva-dive", x: boss.x, y: boss.y });
    return false;
  }
  const part = partOf(boss, divaWayLength(boss) / speed);
  flyAlong(boss, part, 14);
  if (part < 1) return false;
  if (boss.fired < dives) {
    events.push({ type: "diva-land", x: boss.x, y: boss.y });
    startDive(state, boss, events);
    return false;
  }
  setState(boss, "dizzy");
  events.push({ type: "diva-dizzy", x: boss.x, y: boss.y });
  return false;
}

/** The weak moments: she looks down again, and they end after their time. */
function weak(boss: Diva, seconds: number): boolean {
  turnDiva(boss, 0, -1, 5);
  return after(boss, seconds);
}

/** One tick of an attack. Returns true at its end. */
export function divaAttackTick(state: GameState, boss: Diva, events: SimEvent[]): boolean {
  switch (boss.state) {
    case "singing":
      return aria(state, boss, events);
    case "breathing":
    case "belting":
      return note(boss, events);
    case "lifting":
    case "flying":
    case "landing":
      return flight(state, boss, events);
    case "aiming":
    case "diving":
      return tour(state, boss, events);
    case "calling":
      turnDiva(boss, 0, -1, 4);
      return after(boss, BOSS.chorus.callSeconds);
    case "faltering":
      return weak(boss, BOSS.song.coughSeconds);
    case "choking":
      return weak(boss, BOSS.note.chokeSeconds);
    case "dizzy":
      return weak(boss, BOSS.tour.dizzySeconds);
    case "waiting":
    case "entering":
    case "noticing":
    case "roaring":
    case "raging":
    case "resting":
      return true;
  }
}
