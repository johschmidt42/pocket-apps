import { DEATHWATCH as BOSS, type ClockMove, type ClockRound } from "../content/deathwatch.ts";
import { smooth } from "./curves.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import {
  PLAYER_HIT_RADIUS,
  type DeathwatchClock,
  type GameState,
  type StrikeRing,
} from "./state.ts";

/**
 * The clock of the Deathwatch (`deathwatch.ts`): its two hands go in beats. In each beat a hand trembles first, then it jumps.
 * At the end of a round both hands run to the hour, and the clock strikes it: each strike is a ring of shock with gaps.
 * All angles here are hours: 0 is up, 3 is to the right, 6 is down.
 */

const CLOCK = BOSS.clock;
const RING = CLOCK.ring;

/** The direction of an hour in the field (a unit vector). */
export function hourVector(hour: number): Point {
  const angle = (hour * Math.PI) / 6;
  return { x: Math.sin(angle), y: Math.cos(angle) };
}

/** The hour of a place in the field, seen from the middle of the clock: 0 to 12. */
export function hourOf(at: Point): number {
  const hour = (Math.atan2(at.x - CLOCK.x, at.y - CLOCK.y) * 6) / Math.PI;
  return (hour + 12) % 12;
}

/** An hour as a number from 0 to 12 (12 is not possible). */
const onFace = (hour: number): number => ((hour % 12) + 12) % 12;

/** The way from one hour to another one that does not pass the 6: there is Seven. */
export function wayAround(from: number, to: number): number {
  const [start, goal] = [onFace(from), onFace(to)];
  // Counted from the 6: 0 to 12, with no jump at the 12.
  const past = (hour: number) => onFace(hour + 6);
  return past(goal) - past(start);
}

/** The moves of a round: the steps of its runs, then the race to the hour. */
export function movesOf(round: ClockRound, long: number, short: number): ClockMove[] {
  const { step, turn, race } = CLOCK;
  const moves: ClockMove[] = [];
  let [longNow, shortNow] = [long, short];
  for (const [index, run] of round.runs.entries())
    for (let beat = 0; beat < Math.abs(run); beat++) {
      const side = Math.sign(run);
      // The short hand goes against the long one, each second beat.
      const other = beat % 2 === 1 ? -side : 0;
      moves.push({ long: side, short: other, ...(index > 0 && beat === 0 ? turn : step) });
      longNow += side;
      shortNow += other;
    }
  moves.push({
    long: wayAround(longNow, 0),
    short: wayAround(shortNow, round.strikes),
    ...race,
  });
  return moves;
}

/** The round with this number. After the last one, the list starts again. */
export function roundOf(index: number): ClockRound {
  return CLOCK.rounds[index % CLOCK.rounds.length] ?? { runs: [8], strikes: 3 };
}

/** The clock at its start: the first move of its first round. */
export function newClock(): DeathwatchClock {
  const { long, short } = CLOCK.start;
  const clock: DeathwatchClock = {
    long,
    short,
    longFrom: long,
    shortFrom: short,
    // At first, its hood points to Seven.
    bodyFrom: 6,
    move: { long: 0, short: 0, ...CLOCK.step },
    ticks: 0,
    next: [],
    round: 0,
    beats: 0,
    strikes: 0,
    gap: 0,
    shift: 1,
  };
  startRound(clock);
  return clock;
}

/** Starts the round of the clock now. */
export function startRound(clock: DeathwatchClock): void {
  const round = roundOf(clock.round);
  clock.next = movesOf(round, clock.long, clock.short);
  clock.strikes = round.strikes;
  clock.beats = 0;
  nextMove(clock);
}

/** The next move. Returns false at the end of the round. */
function nextMove(clock: DeathwatchClock): boolean {
  const move = clock.next.shift();
  if (move === undefined) return false;
  clock.longFrom = clock.long;
  clock.shortFrom = clock.short;
  clock.move = move;
  clock.ticks = 0;
  return true;
}

/** The body of the beetle turns so far in a move: one hour against the long hand. In the race, its back end turns to Seven. */
function bodyBy({ bodyFrom, move, next }: DeathwatchClock): number {
  if (next.length === 0) return wayAround(bodyFrom, 0);
  return -Math.sign(move.long);
}

/** The hour of its head `ahead` ticks from now. */
export function bodyHour(clock: DeathwatchClock, ahead = 0): number {
  return clock.bodyFrom + bodyBy(clock) * jumpPart(clock, ahead);
}

/** The part of the jump of the move that is over `ahead` ticks from now, from 0 to 1. */
export function jumpPart({ ticks, move }: DeathwatchClock, ahead = 0): number {
  const over = (ticks + ahead - ticksOf(move.wait)) / ticksOf(move.jump);
  return smooth(Math.min(Math.max(over, 0), 1));
}

/** What a move of the clock did in this tick: it jumps now, it is over, or the round is over. */
export type ClockTick = "wait" | "jump" | "beat" | "hour";

/** Moves the hands for one tick. */
export function moveClock(clock: DeathwatchClock): ClockTick {
  clock.ticks += 1;
  const part = jumpPart(clock);
  clock.long = clock.longFrom + clock.move.long * part;
  clock.short = clock.shortFrom + clock.move.short * part;
  const waits = ticksOf(clock.move.wait);
  if (clock.ticks === waits) return "jump";
  if (clock.ticks < waits + ticksOf(clock.move.jump)) return "wait";
  clock.bodyFrom = bodyHour(clock);
  clock.beats += 1;
  return nextMove(clock) ? "beat" : "hour";
}

/** The hours of the two hands `ahead` ticks from now. The bot looks ahead with it. */
export function handsAhead(clock: DeathwatchClock, ahead: number): { long: number; short: number } {
  let { longFrom: long, shortFrom: short } = clock;
  let left = clock.ticks + ahead;
  for (const move of [clock.move, ...clock.next]) {
    const length = ticksOf(move.wait) + ticksOf(move.jump);
    if (left < length) {
      const part = jumpPart({ ...clock, move, ticks: left });
      return { long: long + move.long * part, short: short + move.short * part };
    }
    left -= length;
    long += move.long;
    short += move.short;
  }
  return { long, short };
}

/** The circles along a hand: they hurt Seven and stop his stones. */
export function handCircles(hour: number, length: number): Circle[] {
  const { x, y } = hourVector(hour);
  const { half } = CLOCK;
  const count = Math.ceil((length - 80) / (half * 1.4));
  return Array.from({ length: count + 1 }, (_, index) => {
    const far = length - half - index * half * 1.4;
    return { x: CLOCK.x + x * far, y: CLOCK.y + y * far, radius: half };
  });
}

/** A new ring of shock with a gap at this hour. */
export function newStrike(gap: number): StrikeRing {
  return { radius: RING.start, prevRadius: RING.start, gap };
}

/** The rings run out for one tick. A ring that is out of the field is gone. Returns the rings that are left. */
export function moveStrikes(rings: StrikeRing[]): StrikeRing[] {
  for (const ring of rings) {
    ring.prevRadius = ring.radius;
    ring.radius += RING.speed * TICK_SECONDS;
  }
  return rings.filter(({ radius }) => radius < RING.end);
}

/** The hours between two gaps of a ring. */
const APART = 12 / RING.gaps;

/** Half of a gap in hours, at this radius: it has the same width everywhere, but near the middle it is smaller. */
export function halfGapHours(radius: number): number {
  const hours = ((RING.gap / 2 / Math.max(radius, 1)) * 6) / Math.PI;
  return Math.min(hours, (APART / 2) * RING.openPart);
}

/** The hours from `hour` to the middle of the nearest gap. */
export function toGap(gap: number, hour: number): number {
  const turns = (gap - hour) / APART;
  return (turns - Math.round(turns)) * APART;
}

/** True if a ring with this radius and these gaps touches a ball at this place. */
export function strikeTouches(
  { radius, gap }: Pick<StrikeRing, "radius" | "gap">,
  at: Point,
  ball: number,
): boolean {
  const far = Math.hypot(at.x - CLOCK.x, at.y - CLOCK.y);
  if (Math.abs(far - radius) >= RING.half + ball) return false;
  const away = (Math.abs(toGap(gap, hourOf(at))) * Math.PI) / 6;
  return away * far > ((halfGapHours(radius) * Math.PI) / 6) * far - ball;
}

/** True while a ring of shock of the clock touches Seven. */
export function strikesHurt(state: GameState): boolean {
  const { player } = state;
  return state.enemies.some(
    (enemy) =>
      enemy.kind === "deathwatch" &&
      enemy.rings.some((ring) => strikeTouches(ring, player, PLAYER_HIT_RADIUS)),
  );
}
