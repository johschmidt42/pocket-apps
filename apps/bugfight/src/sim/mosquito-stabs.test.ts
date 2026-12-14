import { describe, expect, test } from "vitest";
import { GIANT_MOSQUITO as BOSS, LILY_PAD, WATER_MOON } from "../content/giantmosquito.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { inPhase } from "./giantmosquito-testing.ts";
import {
  freePads,
  isStriking,
  marksHurt,
  moveMarks,
  movePads,
  padAt,
  padUp,
  pushMark,
  seamOf,
  strikeWay,
} from "./mosquito-stabs.ts";

describe("the marks of her needle", () => {
  test("a mark strikes after its time, hurts for a moment, and goes out", () => {
    const { state, boss } = inPhase(1);
    const events: SimEvent[] = [];
    const at = { x: 100, y: -200 };
    pushMark(boss, at, 0.5, "stab");
    for (let tick = 0; tick < 59; tick++) moveMarks(state, boss, events);
    expect(marksHurt(boss, at)).toBe(false);
    moveMarks(state, boss, events);
    expect(isStriking(boss.marks[0]!)).toBe(true);
    expect(marksHurt(boss, at)).toBe(true);
    expect(marksHurt(boss, { x: 100 + BOSS.stab.radius + 20, y: -200 })).toBe(false);
    expect(events.map(({ type }) => type)).toEqual(["giant-mosquito-stab", "water-ring"]);
    for (let tick = 0; tick < 40; tick++) moveMarks(state, boss, events);
    expect(boss.marks).toHaveLength(0);
  });

  test("from phase 2 on, a stab throws a star of spit: Seven is between two drops", () => {
    const { state, boss } = inPhase(2);
    Object.assign(state.player, { x: 120, y: -200 });
    pushMark(boss, { x: 0, y: -200 }, 1 / TICKS_PER_SECOND, "stab");
    moveMarks(state, boss, []);
    expect(state.drops).toHaveLength(BOSS.phases[2].spit);
    const turns = state.drops.map(({ speedX, speedY }) => Math.abs(Math.atan2(speedY, speedX)));
    expect(Math.min(...turns)).toBeCloseTo(Math.PI / BOSS.phases[2].spit);
  });

  test("a stitch tears a leaf and makes no spit", () => {
    const { state, boss } = inPhase(5);
    const events: SimEvent[] = [];
    boss.pads = [{ id: 1, x: 0, y: 0, speedX: 0, ticks: 1000, sinkTicks: 0, hole: null }];
    pushMark(boss, { x: 20, y: 0 }, 1 / TICKS_PER_SECOND, "stitch");
    pushMark(boss, { x: 300, y: 0 }, 1 / TICKS_PER_SECOND, "stitch");
    moveMarks(state, boss, events);
    expect(boss.pads[0]).toMatchObject({ sinkTicks: 1, hole: { x: 20, y: 0 } });
    expect(events.filter(({ type }) => type === "water-ring")).toHaveLength(1);
    expect(state.drops).toHaveLength(0);
    expect(padAt(boss, { x: 0, y: 0 })).toBeUndefined();
  });
});

describe("the leaves of the water lilies", () => {
  test("they come up far from each other and from the moon, drift, and sink at the edge", () => {
    const { state, boss } = inPhase(1);
    boss.padTicks = 0;
    const places = new Map<number, { x: number; y: number }>();
    let most = 0;
    let farthest = 0;
    for (let tick = 0; tick < 60 * TICKS_PER_SECOND; tick++) {
      movePads(state, boss, 2);
      most = Math.max(most, boss.pads.filter(({ sinkTicks }) => sinkTicks === 0).length);
      farthest = Math.max(farthest, ...boss.pads.map(({ x }) => Math.abs(x)));
      for (const { id, x, y } of boss.pads) if (!places.has(id)) places.set(id, { x, y });
    }
    expect(most).toBe(2);
    expect(farthest).toBeLessThan(FIELD.width / 2 - LILY_PAD.edge + 60);
    for (const { x, y } of places.values())
      expect(Math.hypot(x - WATER_MOON.x, y - WATER_MOON.y)).toBeGreaterThan(WATER_MOON.radius);
    expect(boss.padCount).toBeGreaterThan(2);
  });

  test("a leaf with her needle in it holds still, and sinks when she is free", () => {
    const { state, boss } = inPhase(1);
    boss.pads = [
      { id: 1, x: 0, y: 0, speedX: 30, ticks: 1000, sinkTicks: 0, hole: { x: 0, y: 0 } },
      { id: 2, x: 300, y: 0, speedX: 30, ticks: 1000, sinkTicks: 0, hole: null },
    ];
    movePads(state, boss, 2);
    expect(boss.pads[0]!.x).toBe(0);
    expect(boss.pads[1]!.x).toBeGreaterThan(300);
    freePads(boss);
    expect(boss.pads.map(({ sinkTicks }) => sinkTicks)).toEqual([1, 0]);
    expect(padUp(boss.pads[1]!)).toBe(1);
    for (let tick = 0; tick < LILY_PAD.sinkSeconds * TICKS_PER_SECOND; tick++)
      movePads(state, boss, 1);
    expect(boss.pads).toHaveLength(1);
  });
});

describe("her seams", () => {
  test("a row goes through Seven, and the lanes between the rows are free", () => {
    for (const across of [false, true]) {
      const player = { x: 130, y: -220 };
      const stitches = seamOf(player, across);
      const rows = [...new Set(stitches.map(({ x, y }) => Math.round(across ? y : x)))].sort(
        (a, b) => a - b,
      );
      expect(rows).toContain(across ? -220 : 130);
      const gaps = rows.slice(1).map((row, index) => row - rows[index]!);
      expect(Math.min(...gaps)).toBeGreaterThan(2 * BOSS.stab.radius + 60);
      const times = stitches.map(({ after }) => after);
      expect(times).toEqual([...times].sort((a, b) => a - b));
    }
  });

  test("low in the field she strikes from above, high in the field from the side", () => {
    expect(strikeWay({ x: 100, y: -300 }).y).toBeCloseTo(-1);
    expect(strikeWay({ x: 100, y: 300 }).x).toBeGreaterThan(0.9);
    expect(strikeWay({ x: -100, y: 300 }).x).toBeLessThan(-0.9);
  });
});
