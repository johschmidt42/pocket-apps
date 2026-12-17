import { MILLIPEDE, type MillipedeGroup } from "../content/longlegs.ts";
import { isWrapped } from "./cocoons.ts";
import { clamp, smooth } from "./curves.ts";
import { setState, ticksOf } from "./enemy-helpers.ts";
import type { HitBy } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { dropLoot } from "./loot.ts";
import {
  crawl,
  endOfTrail,
  middleOf,
  newBody,
  placeOf,
  spiralRadius,
  stepOf,
} from "./millipede-way.ts";
import type { Attacks, Enemy, GameState, Millipede, MillipedeBody } from "./state.ts";

// The millipede ("Schnurfüßer", chapter 5): a living wall. It crawls slowly from edge to edge, and its segments catch the
// stones. A broken segment leaves a gap; the body behind it closes up slowly. In danger, it rolls up into a spiral and sprays
// its juice. See `MILLIPEDE` in `content/longlegs.ts`, and `millipede-way.ts` for its way and its spiral.

const { spiral } = MILLIPEDE;
/** The spiral needs this much room to the top and the bottom edge of the field. */
const ROOM = 130;

/** Adds the millipedes of a wave to the list. Each segment waits out of the field. The head of each one comes first. */
export function addMillipedes(group: MillipedeGroup, enemies: Enemy[]): void {
  for (let number = 0; number < group.count; number++) {
    const body = newBody(number, group);
    for (let place = 0; place < group.length; place++) {
      const behind = place * MILLIPEDE.spacing;
      const { x, y, aimX, aimY } = placeOf(body, behind);
      enemies.push({
        kind: "millipede",
        id: enemies.length + 1,
        x,
        y,
        prevX: x,
        prevY: y,
        hitPoints: place === 0 ? MILLIPEDE.headHitPoints : MILLIPEDE.hitPoints,
        state: "waiting",
        stateTicks: 0,
        delayTicks: ticksOf(0.3 + number * MILLIPEDE.entryGapSeconds),
        gasTicks: 0,
        body: number,
        head: place === 0,
        behind,
        lastTicks: 0,
        middleX: 0,
        aimX,
        aimY,
      });
    }
  }
}

/** The millipedes at the start of a wave: none moves yet. */
export function firstMillipedes(): Attacks["millipede"] {
  return { bodies: [] };
}

/** The whole animal of a segment, or `undefined` before its start. */
export function bodyOfSegment(
  state: GameState,
  { body }: Pick<Millipede, "body">,
): MillipedeBody | undefined {
  return state.attacks.millipede.bodies.find(({ id }) => id === body);
}

/** The living segments of a millipede, from the head to its end. */
export function segmentsOf(state: GameState, body: number): Millipede[] {
  const segments: Millipede[] = [];
  for (const enemy of state.enemies)
    if (enemy.kind === "millipede" && enemy.body === body && enemy.hitPoints > 0)
      segments.push(enemy);
  return segments.sort((one, other) => one.behind - other.behind);
}

/** The segments behind a gap close up slowly: the head waits for nobody. */
function closeUp(segments: Millipede[]): void {
  const most = MILLIPEDE.closeSpeed * TICK_SECONDS;
  segments.forEach((segment, place) => {
    const wanted = place * MILLIPEDE.spacing;
    if (segment.behind > wanted) segment.behind = Math.max(wanted, segment.behind - most);
  });
}

/** The trail that no segment needs is gone. */
function trim(body: MillipedeBody, last: number): void {
  const needed = body.trail.findIndex(({ at }) => at >= body.crawled - last);
  if (needed > 1) body.trail.splice(0, needed - 1);
}

/** The millipede goes on with the next step of its spiral. */
function setMode(body: MillipedeBody, mode: MillipedeBody["mode"]): void {
  body.mode = mode;
  body.modeTicks = 0;
}

/** True if it has a reason to roll up now: it is hurt, Seven is near its head, or it was calm for too long. */
function isAfraid(state: GameState, body: MillipedeBody, head: Millipede): boolean {
  const { lost, headLost, near, firstSeconds, calmSeconds } = spiral;
  // After a spiral, `calmTicks` starts under zero: that is its rest.
  const calm = body.calmTicks * TICK_SECONDS;
  if (calm < firstSeconds) return false;
  const { player } = state;
  return (
    body.lostSegments >= lost ||
    body.lostHead >= headLost ||
    Math.hypot(player.x - head.x, player.y - head.y) < near ||
    calm > firstSeconds + calmSeconds
  );
}

/** It starts to roll up, if it is whole in the field and no other one is rolled up. The spiral lies to the side with room. */
function rollUp(
  state: GameState,
  body: MillipedeBody,
  segments: Millipede[],
  events: SimEvent[],
): void {
  const [head] = segments;
  const long = segments.at(-1)?.behind ?? 0;
  if (head === undefined || segments.some((segment) => segment.state === "waiting")) return;
  if (state.attacks.millipede.bodies.some(({ mode }) => mode !== "crawling")) return;
  if (state.over !== null || !isAfraid(state, body, head)) return;
  // To the middle of the field, if the disc would go over its edge.
  const { y } = endOfTrail(body);
  const up = Math.cos(body.heading) >= 0 ? 1 : -1;
  const wide = 2 * spiralRadius(long);
  if (y + wide > FIELD.height / 2 - ROOM / 2) body.curl = up === 1 ? -1 : 1;
  else body.curl = up;
  setMode(body, "rolling");
  events.push({ type: "millipede-roll", x: head.x, y: head.y });
}

/** The drops of the spiral in this tick: one for each arm. The arms turn with the disc. */
function spray(state: GameState, body: MillipedeBody, long: number, events: SimEvent[]): void {
  const ticks = body.modeTicks - ticksOf(spiral.swellSeconds);
  if (ticks < 0 || ticks % ticksOf(spiral.everySeconds) !== 0 || state.over !== null) return;
  const middle = middleOf(body);
  const radius = spiralRadius(long) + 12;
  for (let arm = 0; arm < spiral.arms; arm++) {
    const angle = body.curl * body.turn + (arm / spiral.arms) * 2 * Math.PI + body.id;
    const x = middle.x + Math.cos(angle) * radius;
    const y = middle.y + Math.sin(angle) * radius;
    state.drops.push({
      x,
      y,
      prevX: x,
      prevY: y,
      speedX: Math.cos(angle) * spiral.dropSpeed,
      speedY: Math.sin(angle) * spiral.dropSpeed,
      radius: spiral.dropRadius,
    });
  }
  if (ticks % (3 * ticksOf(spiral.everySeconds)) === 0)
    events.push({ type: "millipede-spray", x: middle.x, y: middle.y });
}

/** One tick of the spiral: it winds itself up, sprays while it turns, and unrolls. */
function turnSpiral(
  state: GameState,
  body: MillipedeBody,
  segments: Millipede[],
  events: SimEvent[],
): void {
  const long = (segments.at(-1)?.behind ?? 0) + MILLIPEDE.spacing / 2;
  body.modeTicks += 1;
  const { rollSeconds, swellSeconds, spraySeconds, unrollSeconds, turns } = spiral;
  switch (body.mode) {
    case "crawling":
      return;
    case "rolling": {
      const part = body.modeTicks / ticksOf(rollSeconds);
      body.wound = long * smooth(part);
      if (part >= 1) setMode(body, "spraying");
      return;
    }
    case "spraying": {
      // A segment broke: the disc gets smaller.
      body.wound = long;
      const part = body.modeTicks / ticksOf(swellSeconds + spraySeconds);
      body.turn =
        smooth(part) * 0.35 * turns * 2 * Math.PI + clamp(part, 0, 1) * 0.65 * turns * 2 * Math.PI;
      spray(state, body, long, events);
      if (part < 1) return;
      body.turn = 0;
      setMode(body, "unrolling");
      return;
    }
    case "unrolling": {
      const part = body.modeTicks / ticksOf(unrollSeconds);
      body.wound = long * (1 - smooth(part));
      if (part < 1) return;
      body.wound = 0;
      body.calmTicks = ticksOf(spiral.firstSeconds - spiral.restSeconds);
      body.lostSegments = 0;
      body.lostHead = 0;
      setMode(body, "crawling");
      return;
    }
  }
}

/** The head moves the whole animal for one tick. A segment in silk stops it. */
function moveBody(
  state: GameState,
  body: MillipedeBody,
  group: MillipedeGroup,
  events: SimEvent[],
): void {
  const segments = segmentsOf(state, body.id);
  if (segments.some((segment) => isWrapped(state, segment))) return;
  closeUp(segments);
  const last = segments.at(-1)?.behind ?? 0;
  if (body.mode !== "crawling") {
    turnSpiral(state, body, segments, events);
    return;
  }
  body.calmTicks += 1;
  crawl(body, stepOf(body, group.length * MILLIPEDE.spacing), group);
  trim(body, last + MILLIPEDE.spacing);
  rollUp(state, body, segments, events);
}

/** Moves one segment for one tick. The head moves the whole animal first. */
export function moveMillipede(
  state: GameState,
  segment: Millipede,
  group: MillipedeGroup,
  events: SimEvent[],
): void {
  if (segment.state === "bursting") return;
  if (segment.head && !(segment.state === "waiting" && segment.stateTicks < segment.delayTicks)) {
    let body = bodyOfSegment(state, segment);
    if (body === undefined) {
      body = newBody(segment.body, group);
      state.attacks.millipede.bodies.push(body);
    }
    moveBody(state, body, group, events);
  }
  const body = bodyOfSegment(state, segment);
  if (body === undefined) return;
  const place = placeOf(body, segment.behind);
  segment.x = place.x;
  segment.y = place.y;
  segment.aimX = place.aimX;
  segment.aimY = place.aimY;
  segment.middleX = middleOf(body).x;
  const curled = segment.behind < body.wound;
  if (segment.state === "waiting") {
    if (Math.abs(place.x) < FIELD.width / 2 + MILLIPEDE.radius) setState(segment, "crawling");
  } else if (curled !== (segment.state === "curled")) {
    setState(segment, curled ? "curled" : "crawling");
  }
}

/** A hit on the head: too many of them, and it rolls up. With its last one, the whole animal falls apart. */
export function hurtMillipede(
  state: GameState,
  segment: Millipede,
  before: number,
  events: SimEvent[],
): void {
  const body = bodyOfSegment(state, segment);
  if (body === undefined || !segment.head) return;
  body.lostHead += (before - Math.max(segment.hitPoints, 0)) / MILLIPEDE.headHitPoints;
  if (segment.hitPoints <= 0) events.push({ type: "millipede-falls", x: segment.x, y: segment.y });
}

/** A dead segment leaves a gap. With its head, the whole animal dies: its segments break one after the other. */
export function millipedeDied(state: GameState, dead: Millipede): void {
  const body = bodyOfSegment(state, dead);
  // It breaks behind its dead head: no weapon killed it, so `hurt()` gave it no loot.
  if (dead.state === "bursting" && dead.hitPoints > 0) {
    dead.hitPoints = 0;
    // An `onDeath` gives no events: here the clover shows no sign. This drop is rare.
    dropLoot(state, dead.x, dead.y, []);
  }
  if (body === undefined) return;
  if (!dead.head) {
    body.lostSegments += 1;
    return;
  }
  segmentsOf(state, dead.body).forEach((segment, place) => {
    if (segment.state === "waiting")
      segment.x = clamp(segment.x, -FIELD.width / 2, FIELD.width / 2);
    setState(segment, "bursting");
    segment.lastTicks = 1 + Math.round((place + 1) * ticksOf(1) * MILLIPEDE.burstGapSeconds);
  });
  state.attacks.millipede.bodies = state.attacks.millipede.bodies.filter(
    ({ id }) => id !== body.id,
  );
}

/** True when a segment behind a dead head breaks. */
export function isBroken(segment: Millipede): boolean {
  return segment.state === "bursting" && segment.stateTicks >= segment.lastTicks;
}

/** The damage of a hit: the head in the middle of the spiral is open. */
export function millipedeDamage(segment: Millipede, _by: HitBy, damage: number): number {
  return segment.head && segment.state === "curled" ? damage * spiral.headDamage : damage;
}

/** True if a shot at this x passes over the segment: in the spiral, the shots at its middle fly on to the head. */
export function isFlownOver(segment: Millipede, x: number): boolean {
  return (
    segment.state === "curled" && !segment.head && Math.abs(x - segment.middleX) < spiral.middle
  );
}
