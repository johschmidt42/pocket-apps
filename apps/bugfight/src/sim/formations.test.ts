import { describe, expect, test } from "vitest";
import {
  ANT,
  BLOCK_ENTRIES,
  roomOf,
  type AntGroup,
  type BlockEntry,
  type BlockFormation,
} from "../content/enemies.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { PLAYER_HIT_RADIUS, PLAYER_MARGIN } from "./state.ts";
import {
  blockStarts,
  entryOf,
  entryStart,
  placeOf,
  ringCounts,
  type InBlock,
} from "./formations.ts";

const blockOf = (
  formation: BlockFormation,
  entry: BlockEntry = "corners",
  flights = 1,
): AntGroup => ({
  ...FIRST_ANTS,
  formation,
  entry,
  flights,
});

const member = (column: number, row: number, side: -1 | 1 = -1, stateTicks = 0): InBlock => ({
  kind: "ant",
  column,
  row,
  side,
  stateTicks,
});

/** All places of a block at a tick. */
const placesOf = (block: AntGroup, tick = 0) =>
  blockStarts(block, "ant").map((start) =>
    placeOf(block, { ...start, kind: "ant", stateTicks: 0 }, tick),
  );

const outOfField = (point: { x: number; y: number }) =>
  Math.abs(point.x) > FIELD.width / 2 || Math.abs(point.y) > FIELD.height / 2;

describe("the formations of a block", () => {
  test("each formation gives each member its own place in the field, under the top edge", () => {
    for (const formation of ["block", "wedge", "ring", "wings"] as const) {
      const places = placesOf(blockOf(formation));
      expect(places).toHaveLength(40);
      for (const place of places) {
        expect(Math.abs(place.x)).toBeLessThan(FIELD.width / 2 - 20);
        expect(place.y).toBeLessThan(FIELD.height / 2 - 20);
        expect(place.y).toBeGreaterThan(-100);
      }
      // No two members share a place.
      for (const [index, place] of places.entries()) {
        for (const other of places.slice(index + 1)) {
          expect(Math.hypot(place.x - other.x, place.y - other.y)).toBeGreaterThan(40);
        }
      }
    }
  });

  test("the wedge is a V: the middle columns hang lower than the outer ones", () => {
    const block = blockOf("wedge");
    const middle = placeOf(block, member(4, 0), 0);
    const outer = placeOf(block, member(0, 0), 0);
    expect(middle.y).toBeLessThan(outer.y);
    expect(placeOf(block, member(5, 0), 0).y).toBeCloseTo(middle.y, 6);
  });

  test("the wings have a gap in the middle that is wider than the gaps in a wing", () => {
    const block = blockOf("wings");
    const left = placeOf(block, member(4, 0), 0);
    const right = placeOf(block, member(5, 0), 0);
    const inWing = placeOf(block, member(3, 0), 0);
    expect(right.x - left.x).toBeGreaterThan(2 * (left.x - inWing.x));
  });

  test("the rings turn: the inner and the outer rings turn in opposite ways", () => {
    const block = { ...blockOf("ring"), swayDistance: 0 };
    const places = placesOf(block);
    const middleY = places.reduce((sum, place) => sum + place.y, 0) / places.length;
    const angle = (slot: number, tick: number) => {
      const place = placeOf(block, member(slot % 10, Math.floor(slot / 10)), tick);
      return Math.atan2(place.y - middleY, place.x);
    };
    const later = 2 * TICKS_PER_SECOND;
    // The first members are in the inner ring, the members after them in the second ring.
    const [inner = 0] = ringCounts(40);
    const first = angle(0, later) - angle(0, 0);
    const second = angle(inner, later) - angle(inner, 0);
    expect(Math.sign(first)).toBe(-Math.sign(second));
  });

  test("there are as few rings as possible, and an outer ring has more places", () => {
    for (const count of [1, 7, 16, 32, 40]) {
      const counts = ringCounts(count);
      expect(counts.reduce((sum, places) => sum + places, 0)).toBe(count);
      for (let ring = 1; ring < counts.length; ring++) {
        expect(counts[ring]!).toBeGreaterThan(counts[ring - 1]!);
      }
    }
    expect(ringCounts(7)).toEqual([7]);
    expect(ringCounts(40)).toHaveLength(3);
  });
});

describe("the ways in of a block", () => {
  test('each way starts out of the field and ends at the place; only the way "surface" starts under the water at the place', () => {
    for (const entry of BLOCK_ENTRIES) {
      const block = blockOf("block", entry);
      for (const start of blockStarts(block, "ant")) {
        expect(outOfField(start.start)).toBe(entry !== "surface");
        const place = placeOf(block, { ...start, kind: "ant", stateTicks: 0 }, 0);
        expect(entryStart(block, { ...start, kind: "ant", stateTicks: 0 }, place)).toEqual(
          start.start,
        );
        const end = entryOf(block, { ...start, kind: "ant", stateTicks: 100_000 }, place);
        expect(end.arrived).toBe(true);
        expect(end.point.x).toBeCloseTo(place.x, 6);
        expect(end.point.y).toBeCloseTo(place.y, 6);
        expect(entryOf(block, { ...start, kind: "ant", stateTicks: 1 }, place).arrived).toBe(false);
      }
    }
  });

  test.each(["swoop", "spiral", "zigzag", "helix", "heart", "eight", "pincer"] as const)(
    "the long way %s: the members of a side fly one path, one after the other, low in the field, and take their places late",
    (entry) => {
      const block = blockOf("block", entry);
      const corners = blockOf("block", "corners");
      const left = member(0, 0, -1);
      const far = member(4, 3, -1);
      const place = placeOf(block, left, 0);
      // Early on the way, members with other places are at the same point: they fly one path.
      const early = entryOf(block, { ...left, stateTicks: 60 }, place).point;
      const other = entryOf(block, { ...far, stateTicks: 60 }, placeOf(block, far, 0)).point;
      expect(early.x).toBeCloseTo(other.x, 6);
      expect(early.y).toBeCloseTo(other.y, 6);
      // A member from the right flies the mirror picture.
      const right = entryOf(block, { ...member(9, 0, 1), stateTicks: 60 }, place).point;
      expect(right.x).toBeCloseTo(-early.x, 6);
      // The path goes low into the field, near Seven.
      let lowest = Infinity;
      let ticks = 0;
      while (!entryOf(block, { ...left, stateTicks: ticks }, place).arrived) {
        lowest = Math.min(lowest, entryOf(block, { ...left, stateTicks: ticks }, place).point.y);
        ticks += 1;
      }
      expect(lowest).toBeLessThan(-80);
      // It takes more than 2.5 times as long as the way from the corners.
      let cornerTicks = 0;
      while (!entryOf(corners, { ...left, stateTicks: cornerTicks }, place).arrived)
        cornerTicks += 1;
      expect(ticks).toBeGreaterThan(2.5 * cornerTicks);
    },
  );

  test.each(["swoop", "zigzag", "loop", "pincer"] as const)(
    "the way %s goes along the bottom edge: an ant on it touches Seven at the lowest place that he can reach",
    (entry) => {
      const block = blockOf("block", entry);
      const left = member(0, 0, -1);
      const place = placeOf(block, left, 0);
      const points: { x: number; y: number }[] = [];
      for (let ticks = 0; !entryOf(block, { ...left, stateTicks: ticks }, place).arrived; ticks++) {
        points.push(entryOf(block, { ...left, stateTicks: ticks }, place).point);
      }
      const sevenY = -FIELD.height / 2 + PLAYER_MARGIN;
      const touches = ANT.radius * 0.8 + PLAYER_HIT_RADIUS;
      const low = points.filter((point) => point.y < sevenY + touches);
      expect(low.length).toBeGreaterThan(0);
      // Its body stays in the field: the player sees it.
      expect(Math.min(...points.map((point) => point.y))).toBeGreaterThan(-FIELD.height / 2);
      // The low pass goes along the edge, not only through one point.
      const xs = low.map((point) => point.x);
      expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(
        entry === "loop" || entry === "pincer" ? 100 : 300,
      );
    },
  );

  test("the snake: a flight comes from one side on one line, the farthest places first", () => {
    const block = blockOf("block", "snake");
    const starts = blockStarts(block, "ant");
    expect(new Set(starts.map((start) => start.side))).toEqual(new Set([-1]));
    const first = starts.reduce((a, b) => (a.delayTicks <= b.delayTicks ? a : b));
    expect(first.column).toBe(block.columns - 1);
    // Early on the way, two members of the flight with other places are on the same line.
    const near = member(0, 0, -1, 30);
    const far = member(9, 3, -1, 30);
    const nearPoint = entryOf(block, near, placeOf(block, near, 0)).point;
    const farPoint = entryOf(block, far, placeOf(block, far, 0)).point;
    expect(nearPoint.x).toBeCloseTo(farPoint.x, 6);
    expect(nearPoint.y).toBeCloseTo(farPoint.y, 6);
  });

  test("the rain: each member falls from over its place, column by column", () => {
    const block = blockOf("block", "rain");
    const starts = blockStarts(block, "ant");
    for (const start of starts) {
      const place = placeOf(block, { ...start, kind: "ant", stateTicks: 0 }, 0);
      expect(start.start.x).toBeCloseTo(place.x, 6);
      expect(start.start.y).toBeGreaterThan(FIELD.height / 2);
    }
    const delayOf = (column: number) =>
      starts.find((start) => start.column === column && start.row === 0)!.delayTicks;
    // The first flight starts at the left side.
    expect(delayOf(0)).toBeLessThan(delayOf(1));
  });

  test("the loop: each half of the block comes from its own corner, with a loop low in the field", () => {
    const block = blockOf("block", "loop");
    const starts = blockStarts(block, "ant");
    expect(starts.filter((start) => start.side === -1)).toHaveLength(20);
    const left = member(0, 0, -1);
    const place = placeOf(block, left, 0);
    let lowest = Infinity;
    for (let tick = 0; tick < 3 * TICKS_PER_SECOND; tick += 5) {
      lowest = Math.min(lowest, entryOf(block, { ...left, stateTicks: tick }, place).point.y);
    }
    expect(lowest).toBeLessThan(-100);
  });

  test("the flights come one after the other, in turns from the left and from the right", () => {
    const block = blockOf("block", "snake", 2);
    const starts = blockStarts(block, "ant");
    const top = starts.filter((start) => start.row < 2);
    const bottom = starts.filter((start) => start.row >= 2);
    expect(new Set(top.map((start) => start.side))).toEqual(new Set([-1]));
    expect(new Set(bottom.map((start) => start.side))).toEqual(new Set([1]));
    const lastOfTop = Math.max(...top.map((start) => start.delayTicks));
    expect(Math.min(...bottom.map((start) => start.delayTicks))).toBeGreaterThan(lastOfTop);
    // A block has at most one flight per row.
    const oneRow = blockStarts({ ...block, rows: 1, flights: 3 }, "ant");
    expect(new Set(oneRow.map((start) => start.side))).toEqual(new Set([-1]));
  });

  test("in a ring, the side and the order come from the place, not from the column", () => {
    const loop = blockOf("ring", "loop");
    for (const start of blockStarts(loop, "ant")) {
      const place = placeOf(loop, { ...start, kind: "ant", stateTicks: 0 }, 0);
      expect(start.side).toBe(place.x <= 0 ? -1 : 1);
    }
    // The snake: a member that starts later has a place nearer to the side of the start.
    const snake = blockOf("ring", "snake");
    const byStart = blockStarts(snake, "ant").sort((a, b) => a.delayTicks - b.delayTicks);
    const xs = byStart.map(
      (start) => placeOf(snake, { ...start, kind: "ant", stateTicks: 0 }, 0).x,
    );
    for (let index = 1; index < xs.length; index++)
      expect(xs[index]!).toBeLessThanOrEqual(xs[index - 1]!);
  });

  test("an hourglass that swaps its side starts at the left of the field: still both halves of it fly in", () => {
    const block: AntGroup = { ...blockOf("hourglass", "braid"), motion: "swap" };
    const starts = blockStarts(block, "ant");
    const left = starts.filter((start) => start.side === -1).length;
    expect(left).toBeGreaterThan(15);
    expect(left).toBeLessThan(25);
  });

  test.each(["cascade", "carousel", "braid", "curls", "whirlpool", "skipping"] as const)(
    "the way %s is one smooth line: no member jumps, and all are at their places in 16 seconds",
    (entry) => {
      const block = blockOf("block", entry);
      for (const start of blockStarts(block, "ant").filter((_, index) => index % 7 === 0)) {
        const one = { ...start, kind: "ant" as const, stateTicks: 0 };
        const place = placeOf(block, one, 0);
        let last = entryOf(block, one, place).point;
        let fastest = 0;
        let ticks = 0;
        for (let arrived = false; !arrived; ticks += 4) {
          const now = entryOf(block, { ...one, stateTicks: ticks }, place);
          fastest = Math.max(fastest, Math.hypot(now.point.x - last.x, now.point.y - last.y) / 4);
          last = now.point;
          arrived = now.arrived;
        }
        // In units per tick: 20 are 2400 units per second.
        expect(fastest).toBeLessThan(20);
        expect((start.delayTicks + ticks) / TICKS_PER_SECOND).toBeLessThan(16);
      }
    },
  );

  test("the wings of an odd block keep the middle column in the middle of the gap", () => {
    const block = { ...blockOf("wings"), columns: 9, swayDistance: 0 };
    expect(placeOf(block, member(4, 0), 0).x).toBeCloseTo(0, 6);
    expect(placeOf(block, member(3, 0), 0).x).toBeCloseTo(-placeOf(block, member(5, 0), 0).x, 6);
  });

  test("the ring of a small block stays under the top edge", () => {
    const block = { ...blockOf("ring"), rows: 1 };
    for (const place of placesOf(block)) expect(place.y).toBeLessThan(FIELD.height / 2 - 20);
  });

  test("the corners: the classic block keeps its order, 20 per corner", () => {
    const starts = blockStarts(FIRST_ANTS, "ant");
    expect(starts.filter((start) => start.side === 1)).toHaveLength(20);
    expect(starts.find((start) => start.column === 0 && start.row === 0)!.delayTicks).toBe(0);
    expect(starts.find((start) => start.column === 9 && start.row === 0)!.delayTicks).toBe(0);
  });

  test("the rise: a column waits under the bottom edge, its head shows first, then it rises as one train", () => {
    const block = blockOf("block", "rise");
    const starts = blockStarts(block, "ant");
    for (const start of starts) expect(start.start.y).toBeLessThan(-FIELD.height / 2);
    const pointAt = (row: number, part: number) => {
      const one = { ...member(0, row, -1), stateTicks: 0 };
      const ticks = Math.round(part * block.entrySeconds * 1.5 * TICKS_PER_SECOND);
      return entryOf(block, { ...one, stateTicks: ticks }, placeOf(block, one, 0)).point;
    };
    // The warning: for a while, only the head of the column shows over the bottom edge.
    const peek = pointAt(0, 0.3);
    expect(peek.y).toBeGreaterThan(-FIELD.height / 2 - ANT.radius);
    expect(peek.y).toBeLessThan(-FIELD.height / 2 + ANT.radius);
    expect(pointAt(0, 0.15).y).toBeLessThan(peek.y);
    expect(pointAt(1, 0.3).y).toBeLessThan(-FIELD.height / 2 - ANT.radius);
    // Then it rises past the place of Seven, straight under its place, each row the room behind the row over it.
    const place = placeOf(block, member(0, 0), 0);
    expect(pointAt(0, 0.8).y).toBeGreaterThan(-100);
    expect(pointAt(0, 0.8).x).toBeCloseTo(place.x, -1);
    for (const part of [0, 0.3, 0.6, 0.9]) {
      expect(pointAt(0, part).y - pointAt(1, part).y).toBeGreaterThanOrEqual(roomOf("ant") - 0.001);
    }
    // Column by column from the side of its flight; the rows of a column start together.
    const delayOf = (column: number, row: number) =>
      starts.find((start) => start.column === column && start.row === row)!.delayTicks;
    expect(delayOf(0, 0)).toBeLessThan(delayOf(5, 0));
    expect(delayOf(0, 3)).toBe(delayOf(0, 0));
  });

  test("the sides: each half from its side edge, each row at its height, the inner member first", () => {
    const block = blockOf("block", "sides");
    const starts = blockStarts(block, "ant");
    for (const start of starts) {
      const place = placeOf(block, { ...start, kind: "ant", stateTicks: 0 }, 0);
      expect(start.side).toBe(place.x <= 0 ? -1 : 1);
      expect(Math.abs(start.start.x)).toBeGreaterThan(FIELD.width / 2);
      expect(start.start.y).toBeCloseTo(place.y + 60, 6);
    }
    const delayOf = (column: number, row: number) =>
      starts.find((start) => start.column === column && start.row === row)!.delayTicks;
    expect(delayOf(4, 0)).toBeLessThan(delayOf(0, 0));
    expect(delayOf(5, 0)).toBeLessThan(delayOf(9, 0));
  });

  test("the pincer leaves a gap in the middle of the bottom edge: there, Seven is safe", () => {
    const block = blockOf("block", "pincer");
    const ant = member(0, 0, -1);
    const place = placeOf(block, ant, 0);
    const points: { x: number; y: number }[] = [];
    for (let ticks = 0; !entryOf(block, { ...ant, stateTicks: ticks }, place).arrived; ticks++) {
      points.push(entryOf(block, { ...ant, stateTicks: ticks }, place).point);
    }
    // The right side is the mirror picture.
    const low = points.filter((point) => point.y < -200).map((point) => point.x);
    expect(Math.max(...low)).toBeLessThan(-(ANT.radius + PLAYER_HIT_RADIUS + 60));
  });

  test("the burst: all members come at once as one ball, keep their room, and burst out to their places", () => {
    const block = blockOf("checker", "burst");
    const starts = blockStarts(block, "ant");
    expect(new Set(starts.map((start) => start.delayTicks))).toEqual(new Set([0]));
    const pointsAt = (stateTicks: number) =>
      starts.map(
        (start) =>
          entryOf(
            block,
            { ...start, kind: "ant", stateTicks },
            placeOf(block, { ...start, kind: "ant", stateTicks: 0 }, 0),
          ).point,
      );
    const widthOf = (points: { x: number }[]) =>
      Math.max(...points.map((point) => point.x)) - Math.min(...points.map((point) => point.x));
    const ticks = block.entrySeconds * 2.6 * TICKS_PER_SECOND;
    const ball = pointsAt(Math.round(ticks * 0.4));
    let nearest = Infinity;
    ball.forEach((a, index) => {
      for (const b of ball.slice(index + 1))
        nearest = Math.min(nearest, Math.hypot(a.x - b.x, a.y - b.y));
    });
    expect(nearest).toBeGreaterThan(roomOf("ant") * 0.8);
    // It pulls itself together, then it bursts.
    const tight = widthOf(pointsAt(Math.round(ticks * 0.62)));
    expect(tight).toBeLessThan(widthOf(ball) * 0.9);
    expect(widthOf(pointsAt(Math.round(ticks * 0.8)))).toBeGreaterThan(tight * 1.5);
  });

  test.each(["snake", "swoop", "spiral", "zigzag", "helix", "heart", "eight", "pincer"] as const)(
    "on the way %s, two members of a big kind one after the other on the line keep the room",
    (entry) => {
      const block = blockOf("block", entry);
      const starts = blockStarts(block, "carpenter").filter((start) => start.side === -1);
      const [first, second] = [...starts].sort((a, b) => a.delayTicks - b.delayTicks);
      const gapTicks = second!.delayTicks - first!.delayTicks;
      // Early on the way, both are on the line, `gapTicks` apart.
      const along = (ticks: number) =>
        entryOf(block, { ...first!, kind: "carpenter", stateTicks: ticks }, { x: 0, y: 0 }).point;
      const one = along(gapTicks + 30);
      const two = along(30);
      expect(Math.hypot(one.x - two.x, one.y - two.y)).toBeGreaterThanOrEqual(
        roomOf("carpenter") - 2,
      );
    },
  );
});
