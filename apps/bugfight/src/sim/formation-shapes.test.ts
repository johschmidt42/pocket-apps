import { describe, expect, test } from "vitest";
import {
  chevronPlace,
  daisyPlace,
  HOURGLASS,
  hourglassPlace,
  hourglassRows,
  windmillPlace,
} from "./formation-shapes.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";

const ROOM = 80;
const COUNT = 40;
const all = (place: (slot: number) => { x: number; y: number }, count = COUNT) =>
  Array.from({ length: count }, (_, slot) => place(slot));
const widthOf = (xs: number[]) => Math.max(...xs) - Math.min(...xs);

describe("the shapes of chapter 3", () => {
  test.each([
    ["windmill", windmillPlace],
    ["daisy", daisyPlace],
  ] as const)("the %s turns: it has its middle at the middle of the field", (_, place) => {
    const at = (seconds: number) =>
      all((slot) => place(slot, COUNT, ROOM, seconds * TICKS_PER_SECOND));
    const start = at(0);
    const later = at(1);
    start.forEach((point, slot) => {
      expect(Math.hypot(point.x - later[slot]!.x, point.y - later[slot]!.y)).toBeGreaterThan(10);
    });
    const xs = [0, 1, 2, 3, 4, 5].flatMap((seconds) => at(seconds).map((point) => point.x));
    expect(Math.max(...xs) + Math.min(...xs)).toBeLessThan(ROOM);
  });

  test("a chevron is a V of five with its point down", () => {
    const [point, left, right, outerLeft, outerRight] = all(
      (slot) => chevronPlace(slot, COUNT, ROOM),
      5,
    );
    expect(left!.y).toBeGreaterThan(point!.y);
    expect(outerLeft!.y).toBeGreaterThan(left!.y);
    expect(left!.x + right!.x).toBeCloseTo(2 * point!.x, 5);
    expect(outerLeft!.y).toBeCloseTo(outerRight!.y, 5);
  });

  test("the chevrons of big ants stand in more rows: the block stays in the field", () => {
    for (const room of [78, 90, 100]) {
      const xs = all((slot) => chevronPlace(slot, COUNT, room)).map((point) => point.x);
      expect(widthOf(xs) + room).toBeLessThan(FIELD.width);
    }
  });

  test.each([3, 10, 18, 25, 40, 54, 60])(
    "the hourglass has a place for each of %i members",
    (count) => {
      const rows = hourglassRows(count);
      const middle = (rows.length - 1) / 2;
      expect(rows[middle]).toBeLessThanOrEqual(2);
      expect(rows[0]).toBeGreaterThanOrEqual(rows[middle]!);
      const places = all((slot) => hourglassPlace(slot, count, ROOM), count);
      const names = places.map((point) => `${point.x.toFixed(1)} ${point.y.toFixed(1)}`);
      expect(new Set(names).size).toBe(count);
    },
  );

  test("the hourglass is wide at the top, narrow in the middle and wide at the bottom", () => {
    expect(hourglassRows(COUNT)).toHaveLength(HOURGLASS.rows[0]!.rows);
    const places = all((slot) => hourglassPlace(slot, COUNT, ROOM));
    const heights = [...new Set(places.map((point) => point.y))];
    const widths = heights.map((y) =>
      widthOf(places.filter((point) => point.y === y).map((point) => point.x)),
    );
    expect(widths[0]).toBeGreaterThan(widths[3]! * 3);
    expect(widths.at(-1)).toBeGreaterThan(widths[3]! * 3);
  });
});
