import { CENTIPEDE, type CentipedeSegmentGroup } from "../content/centipede.ts";
import { isCentipedeCalm, shoot, spineTime } from "./centipede.ts";
import { placeOn } from "./centipede-ways.ts";
import { isWrapped } from "./cocoons.ts";
import { ABOVE_FIELD, setState, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Centipede, CentipedeSegment, Enemy, GameState } from "./state.ts";

// The body of the giant centipede (`centipede.ts`): armored segments that follow its head on its track, each with its
// pair of legs. Shots spark off them. The last one breaks off when the centipede loses life, and the next one gets the
// long tail legs. Under the leaves, a segment is out of sight.

const { body, spines } = CENTIPEDE;

/** A segment goes this far in one step of its legs, and each pair of legs is this much behind the pair before it. */
const STRIDE = 115;
const GAIT_WAVE = 0.17;

/** Adds the segments to the list. They wait until their head starts. */
export function addCentipedeSegments(group: CentipedeSegmentGroup, enemies: Enemy[]): void {
  for (let place = 0; place < group.count; place++) {
    enemies.push({
      kind: "centipedesegment",
      id: enemies.length + 1,
      x: 0,
      y: ABOVE_FIELD,
      prevX: 0,
      prevY: ABOVE_FIELD,
      hitPoints: 1,
      state: "waiting",
      stateTicks: 0,
      delayTicks: 0,
      gasTicks: 0,
      place,
      tail: place === group.count - 1,
      aimX: 0,
      aimY: -1,
      up: 1,
      raised: 0,
      glow: 0,
      gait: -place * GAIT_WAVE,
    });
  }
}

/** The head of the body, or `undefined` in the tick of its death. */
export function headOf(state: GameState): Centipede | undefined {
  return state.enemies.find((enemy): enemy is Centipede => enemy.kind === "centipede");
}

/** A segment is out of sight when it is this deep under the leaves. */
const UNDER = 0.3;

/** The front part is raised up to this segment: the first ones the most. */
const RAISED_SEGMENTS = 4.5;

/** The state of a segment now: under the leaves it is out of sight. */
function stateOf(boss: Centipede, up: number): CentipedeSegment["state"] {
  if (boss.state === "waiting" || up < UNDER) return "waiting";
  return isCentipedeCalm(boss) ? "calm" : "crawling";
}

/** It sheds two spines, to its left and to its right. Out of the field, none. */
function shedSpines(state: GameState, segment: CentipedeSegment, events: SimEvent[]): void {
  const inField =
    Math.abs(segment.x) < FIELD.width / 2 - 30 && Math.abs(segment.y) < FIELD.height / 2 - 30;
  if (!inField) return;
  const way = Math.atan2(segment.aimY, segment.aimX);
  for (const side of [1, -1]) {
    const angle = way + (side * Math.PI) / 2;
    const from = { x: segment.x + Math.cos(angle) * 40, y: segment.y + Math.sin(angle) * 40 };
    shoot(state, from, angle, { ...spines, look: "spine" });
  }
  events.push({ type: "centipede-spine", x: segment.x, y: segment.y });
}

/** After its spines flew off, the glow of its legs ends in this time. */
const GLOW_SECONDS = 0.2;

/** The wave of the spines for a segment: its legs glow, then they shed. */
function moveSpines(
  state: GameState,
  boss: Centipede,
  segment: CentipedeSegment,
  events: SimEvent[],
): void {
  const time = spineTime(boss, segment.place);
  segment.glow =
    time !== null && time <= 0
      ? Math.max(1 + time / ticksOf(spines.warnSeconds), 0)
      : Math.max(segment.glow - TICK_SECONDS / GLOW_SECONDS, 0);
  // In silk, its time stands still: it sheds no second time.
  if (time === 0 && !isWrapped(state, boss)) shedSpines(state, segment, events);
}

/** Moves one segment for one tick: to its place behind the head. */
export function moveCentipedeSegment(
  state: GameState,
  segment: CentipedeSegment,
  events: SimEvent[],
): void {
  const boss = headOf(state);
  if (boss === undefined) return;
  const behind = body.neck + segment.place * body.spacing;
  const at = placeOn(boss.track, boss.crawled - behind);
  const first = segment.state === "waiting";
  const way = Math.hypot(at.x - segment.x, at.y + boss.lift - segment.y);
  // While the ground comes, it lies still on it.
  if (!first && boss.lift === 0) segment.gait += way / STRIDE;
  segment.x = at.x;
  segment.y = at.y + boss.lift;
  segment.up = at.up;
  segment.aimX = at.aimX;
  segment.aimY = at.aimY;
  segment.raised = boss.raised * Math.max(1 - (segment.place + 0.5) / RAISED_SEGMENTS, 0);
  segment.tail = segment.place === boss.segments - 1;
  // Out of sight, it did not move in the picture: the view draws no way to its new place.
  if (first) {
    segment.prevX = segment.x;
    segment.prevY = segment.y;
  }
  const now = stateOf(boss, at.up);
  if (now !== segment.state) setState(segment, now);
  moveSpines(state, boss, segment, events);
}

/**
 * The body for one tick (`startAttacks` of the kind): the segments that the centipede does not have any more break off,
 * one in a tick, from the end.
 */
export function breakSegments(
  state: GameState,
  segments: readonly CentipedeSegment[],
  events: SimEvent[],
): void {
  const boss = headOf(state);
  if (boss === undefined) return;
  const last = segments.reduce<CentipedeSegment | undefined>(
    (end, each) => (end === undefined || each.place > end.place ? each : end),
    undefined,
  );
  if (last === undefined || last.place < boss.segments) return;
  state.enemies = state.enemies.filter((enemy) => enemy !== last);
  if (last.state === "waiting") return;
  events.push({ type: "centipede-break", x: last.x, y: last.y });
  events.push({ type: "enemy-died", id: last.id, kind: last.kind, x: last.x, y: last.y });
}
