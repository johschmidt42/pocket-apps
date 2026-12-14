import { describe, expect, test } from "vitest";
import { DEATHWATCH as BOSS } from "../content/deathwatch.ts";
import {
  BUNG,
  circlesOf,
  headAt,
  isInReach,
  middleOfPiece,
  nearestPlace,
  newBarrel,
  nextPiece,
  pieceAt,
  PLACES,
  radiusAt,
  toBarrel,
  toField,
  turnToward,
} from "./deathwatch-barrel.ts";

const { belly, end, half, rows, columns } = BOSS.barrel;

describe("the barrel of the Deathwatch", () => {
  test("is thick in its middle and turns with its places", () => {
    expect(radiusAt(0)).toBe(belly);
    expect(radiusAt(half)).toBe(end);
    const barrel = { ...newBarrel(100), turn: 0.7 };
    const on = { u: 50, v: -30 };
    const back = toBarrel(barrel, toField(barrel, on));
    expect(back.u).toBeCloseTo(on.u);
    expect(back.v).toBeCloseTo(on.v);
    expect(circlesOf(barrel)).toHaveLength(5);
  });

  test("each piece of a stave is at its own place", () => {
    for (let index = 0; index < rows * columns; index++)
      expect(pieceAt(middleOfPiece(index))).toBe(index);
    expect(pieceAt({ u: 1e4, v: 1e4 })).toBe(rows * columns - 1);
  });

  test("a stone goes through a hole to the next whole piece behind it", () => {
    const barrel = newBarrel(0);
    barrel.staves[1] = 0;
    expect(nextPiece(barrel, 1)).toBe(1 + columns);
    const last = rows * columns - 1;
    barrel.staves[last] = 0;
    expect(nextPiece(barrel, last)).toBe(last - columns);
    expect(nextPiece({ staves: barrel.staves.map(() => 0) }, 1)).toBe(1);
  });

  test("only the places that do not point up are in the reach of Seven", () => {
    const barrel = { ...newBarrel(0), turn: 0 };
    expect(PLACES.map((_, index) => isInReach(barrel, index))).toEqual([
      ...[true, true, true, false, false, true],
    ]);
    expect(isInReach(barrel, 99)).toBe(false);
    expect(nearestPlace(barrel, { x: 120, y: -400 })).toBe(1);
    expect(nearestPlace(barrel, { x: 900, y: 0 })).toBe(2);
    const out = headAt(barrel, 0, 1);
    expect(out.y).toBeLessThan(headAt(barrel, 0, 0).y);
    expect(headAt(barrel, 99, 1).x).toBeCloseTo(0);
  });

  test("turns its bung to a place", () => {
    const barrel = newBarrel(0);
    barrel.turn = turnToward(barrel, { x: 300, y: -300 });
    const at = toField(barrel, BUNG);
    expect(at.x).toBeCloseTo(-at.y);
    expect(at.x).toBeGreaterThan(0);
  });
});
