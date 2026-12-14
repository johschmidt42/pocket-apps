import { describe, expect, test } from "vitest";
import {
  ANT,
  BLOCK_KINDS,
  bodyOf,
  roomOf,
  type AntGroup,
  type BlockKind,
  type BlockMotion,
} from "../content/enemies.ts";
import { FIRST_ANTS, WAVES, withPattern } from "../content/waves.ts";
import { botIgnores, isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { boatOf, fishColumns, LILY, lilyPlace } from "./formation-pond-shapes.ts";
import { blockStarts, entryOf, placeOf, type InBlock } from "./formations.ts";
import { SURFACE, surfaceDepth, TOUCHES, WHIRLPOOL } from "./pond-ways.ts";
import { NO_INPUT } from "./input.ts";
import { createState, PLAYER_HIT_RADIUS } from "./state.ts";
import { step } from "./step.ts";

// The moves of the blocks on the pond (chapter 4): three formations, three ways in and three motions. The room of the
// members and the edges of the field are in `formation-room.test.ts`.

const membersOf = (block: AntGroup, kind: BlockKind = "ant"): InBlock[] =>
  blockStarts(block, kind).map((start) => ({ ...start, kind, stateTicks: 0 }));

describe("the shapes of the pond", () => {
  test("the lily has a notch: no member of a leaf is in it, and the leaf rocks to and fro", () => {
    const places = (tick: number) =>
      Array.from({ length: 12 }, (_, slot) => lilyPlace(slot, 12, 1, tick));
    const widestGap = (tick: number) => {
      const all = places(tick);
      const middleY = Math.max(...all.map(({ y }) => y)) - 2;
      const angles = all.map(({ x, y }) => Math.atan2(y - middleY, x)).sort((a, b) => a - b);
      const gaps = angles.map((angle, index) =>
        index === 0 ? angle + 2 * Math.PI - angles.at(-1)! : angle - angles[index - 1]!,
      );
      return Math.max(...gaps);
    };
    expect(widestGap(0)).toBeGreaterThan(LILY.notch * 0.9);
    const quarter = (LILY.rockSeconds / 4) * TICKS_PER_SECOND;
    expect(places(quarter)[0]).not.toEqual(places(0)[0]);
    // After a full rock, it is where it was: it does not turn around.
    expect(places(quarter * 4)[0]!.x).toBeCloseTo(places(0)[0]!.x, 6);
  });

  test("the fish has all members, a thin waist, a tail fin that is higher than it, and a body that is the highest", () => {
    for (const count of [1, 2, 5, 9, 20, 24, 32, 40, 60]) {
      const columns = fishColumns(count);
      expect(columns.reduce((sum, members) => sum + members, 0)).toBe(count);
      expect(Math.min(...columns)).toBeGreaterThanOrEqual(1);
    }
    const columns = fishColumns(40);
    const waist = columns.indexOf(Math.min(...columns));
    expect(waist).toBeGreaterThan(1);
    expect(waist).toBeLessThan(5);
    expect(columns[0]!).toBeGreaterThan(columns[waist]!);
    expect(Math.max(...columns.slice(waist))).toBeGreaterThan(columns[0]!);
  });

  test("the paper boat has all members: a pointed sail over a hull that is wider than the sail", () => {
    for (const count of [1, 2, 5, 9, 20, 24, 32, 40, 60])
      expect(boatOf(count).places).toHaveLength(count);
    const rows = new Map<number, number>();
    for (const { y } of boatOf(40).places)
      rows.set(Math.round(y * 100), (rows.get(Math.round(y * 100)) ?? 0) + 1);
    const widths = [...rows.entries()].sort(([a], [b]) => b - a).map(([, members]) => members);
    expect(widths[0]).toBe(1);
    expect(Math.max(...widths)).toBe(widths[4]);
    expect(widths.at(-1)!).toBeLessThan(widths[4]!);
  });
});

describe("the ways in over the pond", () => {
  test("surface: rings show each place first; under the water a member is out of reach and harmless; then it splashes out", () => {
    const wave = withPattern(WAVES.ants, { entry: "surface", formation: "lily", motion: "sway" });
    const state = createState(3, wave, {});
    const events: SimEvent[] = [];
    const run = (seconds: number) => {
      for (let tick = 0; tick < seconds * TICKS_PER_SECOND; tick++)
        events.push(...step(state, NO_INPUT));
    };
    run(0.2);
    expect(state.enemies.every((enemy) => !isReachable(enemy))).toBe(true);
    const first = state.enemies.filter((enemy) => enemy.state === "entering");
    expect(first.length).toBeGreaterThan(0);
    expect(events.some((event) => event.type === "water-ring")).toBe(true);
    expect(events.some((event) => event.type === "water-splash")).toBe(false);
    // The bot does not aim at a shade in the water.
    expect(botIgnores(first[0]!)).toBe(true);
    run(8);
    expect(events.filter((event) => event.type === "water-splash")).toHaveLength(
      state.enemies.length,
    );
    expect(state.enemies.every((enemy) => enemy.state !== "entering" && isReachable(enemy))).toBe(
      true,
    );
    expect(surfaceDepth(SURFACE.rises)).toBe(1);
    expect(surfaceDepth(1)).toBe(0);
  });

  test("surface: the block comes as a wave from its middle to its edge", () => {
    const starts = blockStarts({ ...FIRST_ANTS, entry: "surface" }, "ant");
    const delayOf = (column: number, row: number) =>
      starts.find((start) => start.column === column && start.row === row)!.delayTicks;
    expect(delayOf(4, 1)).toBeLessThan(delayOf(2, 1));
    expect(delayOf(2, 1)).toBeLessThan(delayOf(0, 0));
  });

  test("whirlpool: three arms go around the middle, and its eye stays empty: there, Seven is safe", () => {
    const block: AntGroup = { ...FIRST_ANTS, entry: "whirlpool" };
    const { middle } = WHIRLPOOL;
    const safe = bodyOf("ant").radius + PLAYER_HIT_RADIUS + 30;
    for (const member of membersOf(block)) {
      const place = placeOf(block, member, 0);
      for (let ticks = 0; ; ticks += 6) {
        const { point, arrived } = entryOf(block, { ...member, stateTicks: ticks }, place);
        expect(Math.hypot(point.x - middle.x, point.y - middle.y)).toBeGreaterThan(safe);
        if (arrived) break;
      }
    }
  });

  test("skipping: five members fly as one flat stone, and each touch of the water makes one splash", () => {
    const block: AntGroup = { ...FIRST_ANTS, entry: "skipping" };
    const members = membersOf(block);
    const starts = blockStarts(block, "ant");
    const stone = starts.filter((start) => start.row === 0 && start.column < 5);
    expect(new Set(stone.map((start) => start.delayTicks)).size).toBe(1);
    expect(new Set(stone.map((start) => start.side))).toEqual(new Set([-1]));
    const next = starts.filter((start) => start.row === 0 && start.column >= 5);
    expect(new Set(next.map((start) => start.side))).toEqual(new Set([1]));
    // In the air, two of them keep the room of their bodies.
    const flying = members
      .filter((member) => member.row === 0 && member.column < 5)
      .map((member) => entryOf(block, { ...member, stateTicks: 60 }, { x: 0, y: 300 }).point);
    for (const [index, one] of flying.entries())
      for (const two of flying.slice(index + 1))
        expect(Math.hypot(one.x - two.x, one.y - two.y)).toBeGreaterThan(2 * ANT.radius);

    const state = createState(3, { ants: { ...block, columns: 5, rows: 1 } }, {});
    const events: SimEvent[] = [];
    for (let tick = 0; tick < 8 * TICKS_PER_SECOND; tick++) events.push(...step(state, NO_INPUT));
    const count = (type: SimEvent["type"]) => events.filter((event) => event.type === type).length;
    expect(count("water-splash")).toBe(TOUCHES.length);
    expect(count("water-ring")).toBe(TOUCHES.length * 4);
  });
});

describe("the motions of the pond", () => {
  const blockIn = (motion: BlockMotion): AntGroup => ({ ...FIRST_ANTS, motion });
  const at = (block: AntGroup, column: number, row: number, seconds: number) =>
    placeOf(
      block,
      { kind: "ant", column, row, side: -1, stateTicks: 0 },
      Math.round(seconds * TICKS_PER_SECOND),
    );
  const times = Array.from({ length: 160 }, (_, index) => index / 10);

  test("ringwave: a member near the middle steps outward before a member at the edge", () => {
    const block = blockIn("ringwave");
    // The time of the farthest step out, in the first ring that passes each of them.
    const peak = (column: number) => {
      const half = times.filter((time) => time > 2.1 && time <= 4.2);
      const xs = half.map((time) => at(block, column, 1, time).x);
      return half[xs.indexOf(Math.max(...xs))]!;
    };
    expect(peak(8)).not.toBe(peak(6));
    const xs = times.map((time) => at(block, 7, 1, time).x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(15);
  });

  test("tide: it goes from side to side, and at a side it is higher than in the flow", () => {
    const block = blockIn("tide");
    const middleX = times.map((time) => (at(block, 0, 0, time).x + at(block, 9, 0, time).x) / 2);
    expect(Math.min(...middleX)).toBeLessThan(-60);
    expect(Math.max(...middleX)).toBeGreaterThan(60);
    const high = times.map((time) => at(block, 0, 0, time).y - at(block, 0, 3, time).y);
    const wide = times.map((time) => at(block, 9, 0, time).x - at(block, 0, 0, time).x);
    expect(Math.max(...high)).toBeGreaterThan(Math.min(...high) * 1.3);
    // Long and flat in the flow, short and high at the side.
    expect(high[wide.indexOf(Math.max(...wide))]!).toBeLessThan(Math.max(...high) * 0.85);
  });

  test("current: each row follows the row under it, and the block bends", () => {
    const block = blockIn("current");
    const bends = times.map((time) => Math.abs(at(block, 4, 0, time).x - at(block, 4, 3, time).x));
    expect(Math.max(...bends)).toBeGreaterThan(80);
    const highest = (row: number) => {
      const first = times.slice(0, 40).map((time) => at(block, 4, row, time).x);
      return first.indexOf(Math.max(...first));
    };
    expect(highest(3)).toBeLessThan(highest(0));
  });

  test("no member jumps in a new motion, in each kind of block", () => {
    for (const motion of ["ringwave", "tide", "current"] as const) {
      for (const kind of BLOCK_KINDS) {
        const block = blockIn(motion);
        const member: InBlock = { kind, column: 1, row: 2, side: -1, stateTicks: 0 };
        let last = placeOf(block, member, 0);
        for (let tick = 1; tick < 12 * TICKS_PER_SECOND; tick++) {
          const now = placeOf(block, member, tick);
          expect(Math.hypot(now.x - last.x, now.y - last.y)).toBeLessThan(roomOf(kind) / 8);
          last = now;
        }
      }
    }
    expect(FIELD.width).toBe(1600);
  });
});
