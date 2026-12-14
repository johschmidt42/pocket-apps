import { describe, expect, test } from "vitest";
import { DEATHWATCH as BOSS } from "../content/deathwatch.ts";
import {
  bodyHour,
  halfGapHours,
  handCircles,
  handsAhead,
  hourOf,
  hourVector,
  moveClock,
  movesOf,
  moveStrikes,
  newClock,
  newStrike,
  roundOf,
  strikeTouches,
  toGap,
  wayAround,
} from "./deathwatch-clock.ts";

const { x, y, rounds, ring } = BOSS.clock;

/** The place in the field at an hour of the clock. */
const at = (hour: number, far: number) => {
  const way = hourVector(hour);
  return { x: x + way.x * far, y: y + way.y * far };
};

describe("the clock of the Deathwatch", () => {
  test("has its 12 up and its 3 to the right", () => {
    expect(hourOf({ x: x + 100, y })).toBeCloseTo(3);
    expect(hourOf({ x, y: y - 100 })).toBeCloseTo(6);
    expect(hourOf(at(9.5, 200))).toBeCloseTo(9.5);
  });

  test("the long race of the hands never goes over the 6: there is Seven", () => {
    expect(wayAround(5, 0)).toBeCloseTo(-5);
    expect(wayAround(7, 0)).toBeCloseTo(5);
    expect(wayAround(9, 3)).toBeCloseTo(6);
  });

  test("a round has a move for each step, then the race to the hour", () => {
    for (const round of rounds) {
      const moves = movesOf(round, 1, 9);
      const steps = round.runs.reduce((sum, run) => sum + Math.abs(run), 0);
      expect(moves).toHaveLength(steps + 1);
      const long = moves.reduce((sum, move) => sum + move.long, 1);
      const short = moves.reduce((sum, move) => sum + move.short, 9);
      expect(((long % 12) + 12) % 12).toBeCloseTo(0);
      expect(((short % 12) + 12) % 12).toBeCloseTo(round.strikes);
    }
    expect(roundOf(rounds.length)).toBe(rounds[0]);
    // Before they change their direction, the hands tremble longer.
    const turn = movesOf(rounds[1]!, 0, 3)[5]!;
    expect(turn).toMatchObject({ long: -1, wait: BOSS.clock.turn.wait });
  });

  test("the look ahead is right", () => {
    const clock = newClock();
    const later = handsAhead(clock, 400);
    for (let tick = 0; tick < 400; tick++) moveClock(clock);
    expect(later.long).toBeCloseTo(clock.long);
    expect(later.short).toBeCloseTo(clock.short);
    expect(handsAhead(clock, 1e5).long % 12).toBeCloseTo(0);
  });

  test("its moves end with the hour, and its back end is to Seven then", () => {
    const clock = newClock();
    const said: string[] = [];
    for (let tick = 0; tick < 2000 && said.at(-1) !== "hour"; tick++) said.push(moveClock(clock));
    expect(said.filter((one) => one === "jump")).toHaveLength(9);
    expect(said.filter((one) => one === "beat")).toHaveLength(8);
    expect(((bodyHour(clock) % 12) + 12) % 12).toBeCloseTo(0);
  });

  test("a hand is a row of circles from near the middle to its tip", () => {
    const circles = handCircles(6, BOSS.clock.long);
    expect(Math.min(...circles.map((circle) => circle.y))).toBeCloseTo(
      y - BOSS.clock.long + BOSS.clock.half,
    );
    for (const [index, circle] of circles.slice(1).entries())
      expect(Math.abs(circle.y - circles[index]!.y)).toBeLessThan(2 * BOSS.clock.half);
  });
});

describe("the rings of shock", () => {
  test("run out of the field", () => {
    let rings = [newStrike(6)];
    rings = moveStrikes(rings);
    expect(rings[0]!.radius).toBeGreaterThan(ring.start);
    rings[0]!.radius = ring.end;
    expect(moveStrikes(rings)).toHaveLength(0);
  });

  test("have three gaps, which are as wide everywhere", () => {
    const strike = { radius: 300, gap: 6 };
    expect(strikeTouches(strike, at(6, 300), 20)).toBe(false);
    expect(strikeTouches(strike, at(10, 300), 20)).toBe(false);
    expect(strikeTouches(strike, at(2, 300), 20)).toBe(false);
    expect(strikeTouches(strike, at(8, 300), 20)).toBe(true);
    expect(strikeTouches(strike, at(8, 200), 20)).toBe(false);
    expect(toGap(6, 9)).toBeCloseTo(1);
    expect(halfGapHours(300) * 300).toBeCloseTo(halfGapHours(600) * 600);
    // Near the middle, a part of the ring stays.
    expect(halfGapHours(1)).toBeLessThan(2);
  });
});
