import { describe, expect, test } from "vitest";
import { DEATHWATCH as BOSS } from "../content/deathwatch.ts";
import { discAhead, discAt, inside, lengthAfter, ramEnd, swingDisc } from "./deathwatch-flight.ts";
import { newPart } from "./deathwatch-things.ts";
import { ticksOf } from "./enemy-helpers.ts";

const { swingSeconds, lengths, quiet, y } = BOSS.pendulum;

/** The disc at the start of a swing, with its chain at full length. */
const disc = () => newPart("disc", discAt(0, 640), { length: lengthAfter(0), side: 1 });

/** Moves the disc for some ticks. Returns how many times it swung back. */
function swing(part: ReturnType<typeof disc>, ticks: number, calm = false): number {
  let back = 0;
  for (let tick = 0; tick < ticks; tick++) {
    part.stateTicks += 1;
    if (swingDisc(part, calm)) back += 1;
  }
  return back;
}

describe("the pendulum of the Deathwatch", () => {
  test("swings from side to side in the same time, and its chain changes its length", () => {
    const part = disc();
    const ticks = ticksOf(swingSeconds);
    swing(part, 1);
    expect(part.x).toBeGreaterThan(400);
    expect(swing(part, ticks / 2)).toBe(0);
    expect(Math.abs(part.x)).toBeLessThan(40);
    expect(swing(part, ticks / 2 + 2)).toBe(1);
    expect(part.x).toBeLessThan(-400);
    swing(part, ticks / 2);
    expect(part.length).toBe(lengths[1]);
    expect(lengthAfter(lengths.length)).toBe(lengths[0]);
  });

  test("the look ahead is right", () => {
    const part = disc();
    swing(part, 30);
    const later = discAhead(part, 60);
    swing(part, 60);
    expect(later.x).toBeCloseTo(part.x);
    expect(later.y).toBeCloseTo(part.y);
    // In the next swing, it comes from the other side.
    expect(discAhead(part, 200).x * part.side).toBeLessThan(0);
  });

  test("hangs high and almost still while the beetle plays dead", () => {
    const part = disc();
    swing(part, 400, true);
    expect(part.length).toBe(quiet.length);
    expect(part.y).toBeGreaterThan(y - quiet.length - 1);
    expect(part.wide).toBe(quiet.widest);
  });
});

test("its ram goes past Seven, but stays in the field", () => {
  const down = ramEnd({ x: 0, y: 185 }, { x: 0, y: -100 });
  expect(down).toEqual({ x: 0, y: -100 - BOSS.ram.beyond });
  expect(ramEnd({ x: 0, y: 185 }, { x: 0, y: -400 }).y).toBeCloseTo(BOSS.ram.lowest);
  const side = ramEnd({ x: 0, y: 185 }, { x: 700, y: 180 });
  expect(side.x).toBeCloseTo(BOSS.ram.sideEdge);
  expect(ramEnd({ x: 0, y: 0 }, { x: 10, y: 100 }).y).toBeGreaterThan(200);
  expect(inside(5000, 100)).toBe(700);
});
