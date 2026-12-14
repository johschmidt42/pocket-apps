import { expect, test } from "vitest";
import { FIELD } from "../sim/field.ts";
import { createPieces } from "./popcorn-pieces.ts";

test("the popcorn jumps out of a burst, bounces, and lies on the cloth in the field", () => {
  const pieces = createPieces(10, 3);
  pieces.jump(780, 0, 6, 80, 700);
  expect(pieces.list).toHaveLength(6);
  // The first piece is the largest one.
  expect(Math.max(...pieces.list.map(({ size }) => size))).toBe(pieces.list[0]?.size);
  for (let frame = 0; frame < 20; frame++) pieces.move(1 / 60);
  expect(pieces.list.every(({ high }) => high > 0)).toBe(true);
  for (let frame = 0; frame < 400; frame++) pieces.move(1 / 60);
  expect(pieces.list.every(({ high, quiet }) => high === 0 && quiet === 1)).toBe(true);
  expect(pieces.list.every(({ x }) => Math.abs(x) <= FIELD.width / 2)).toBe(true);
  // The oldest pieces make room for new ones.
  pieces.jump(0, 0, 7, 80, 100);
  expect(pieces.list).toHaveLength(10);
  pieces.clear();
  expect(pieces.list).toHaveLength(0);
});
