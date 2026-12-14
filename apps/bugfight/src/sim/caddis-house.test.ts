import { describe, expect, test } from "vitest";
import { CADDIS as BOSS } from "../content/caddis.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import {
  caddisOf,
  fitPiece,
  frontPiece,
  frontRow,
  holesOf,
  houseOf,
  keepHouse,
  lifeOf,
  lookOfPlace,
  pieceAt,
  PIECES,
  piecesInRow,
  placeOf,
  rollHouse,
  setHouse,
  settleHouse,
  tubeRadius,
  twistHouse,
} from "./caddis-house.ts";
import { createState } from "./state.ts";

/** The boss with a full house. */
function builder() {
  const boss = caddisOf(createState(1, BOSS_WAVES.caddis))!;
  for (let index = 0; index < PIECES; index++) fitPiece(boss, index, lookOfPlace(index, false), 1);
  Object.assign(boss, { out: 1, state: "crawling" });
  setHouse(boss, { x: 0, y: 190 });
  return boss;
}

/** Breaks all pieces of a row. */
function emptyRow(boss: ReturnType<typeof builder>, row: number): void {
  for (let column = 0; column < BOSS.house.columns; column++)
    Object.assign(boss.pieces[placeOf(row, column)]!, { look: null, hitPoints: 0 });
}

describe("the house of the Master Builder", () => {
  test("the second house has other things than the first one, and each look has its own life", () => {
    const first = Array.from({ length: PIECES }, (_, index) => lookOfPlace(index, false));
    const second = Array.from({ length: PIECES }, (_, index) => lookOfPlace(index, true));
    expect(first).not.toEqual(second);
    expect(new Set(second).size).toBeGreaterThan(4);
    expect(lifeOf("slate")).not.toBe(lifeOf("glass"));
    expect(lookOfPlace(999, true)).toBe("pebble");
    expect(caddisOf(createState(1, FIRST_WAVE))).toBeUndefined();
  });

  test("its middle stays in its place while its head moves", () => {
    const boss = builder();
    const headX = boss.x;
    keepHouse(boss, () => {
      boss.out = 0;
    });
    expect(houseOf(boss)).toEqual({ x: 0, y: 190 });
    expect(boss.x).toBeLessThan(headX);
    expect(tubeRadius(0)).toBeGreaterThan(tubeRadius(BOSS.house.columns - 1));
  });

  test("the row in front looks down to Seven, also when the head is on the other side", () => {
    const boss = builder();
    for (const aimX of [1, -1]) {
      boss.aimX = aimX;
      settleHouse(boss);
      boss.roll = boss.rollTo;
      const front = pieceAt(boss, { x: 0, y: 0 }, frontRow(boss), 2);
      expect(front.y).toBeLessThan(0);
      expect(front.up).toBeGreaterThan(0);
    }
  });

  test("a hole in the front row comes first, and the house turns its fullest row to Seven", () => {
    const boss = builder();
    const front = frontRow(boss);
    const other = (front + 1) % BOSS.house.rows;
    Object.assign(boss.pieces[placeOf(other, 0)]!, { look: null });
    expect(twistHouse(boss)).toBe(false);
    emptyRow(boss, front);
    expect(holesOf(boss)[0]).toBe(placeOf(front, 0));
    expect(holesOf(boss)).toHaveLength(BOSS.house.columns + 1);
    expect(piecesInRow(boss, front)).toBe(0);
    expect(frontPiece(boss, 3)?.look).toBeNull();
    expect(twistHouse(boss)).toBe(true);
    for (let tick = 0; tick < 600; tick++) rollHouse(boss);
    expect(boss.roll).toBeCloseTo(boss.rollTo);
    expect(frontPiece(boss, 3)?.look).not.toBeNull();
  });

  test("no piece goes to a place that the house does not have", () => {
    const boss = builder();
    fitPiece(boss, 999, "cap", 1);
    expect(boss.pieces).toHaveLength(PIECES);
  });
});
