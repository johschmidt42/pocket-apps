import { expect, test } from "vitest";
import { alongLine, distanceOf, distanceToLine } from "./geometry.ts";

const LINE = { from: { x: 0, y: 0 }, to: { x: 100, y: 0 } };

test("the distance between two points", () => {
  expect(distanceOf({ x: 1, y: 2 }, { x: 4, y: 6 })).toBe(5);
});

test("the distance to a line is the shortest one, and the line ends at its ends", () => {
  expect(distanceToLine(LINE, { x: 40, y: 30 })).toBe(30);
  expect(distanceToLine(LINE, { x: 103, y: 4 })).toBe(5);
  expect(distanceToLine(LINE, { x: -3, y: 4 })).toBe(5);
  // A line with no length is a point.
  expect(distanceToLine({ from: LINE.from, to: LINE.from }, { x: 3, y: 4 })).toBe(5);
});

test("a place on the way stops at the end", () => {
  expect(alongLine(LINE, 25)).toEqual({ x: 25, y: 0 });
  expect(alongLine(LINE, 250)).toEqual(LINE.to);
  expect(alongLine({ from: LINE.to, to: LINE.to }, 5)).toEqual(LINE.to);
});
