import { describe, expect, test } from "vitest";
import { openTraps, predictChain } from "../sim/trap-chains.ts";
import { floorOf, MOUSETRAPS, TRAP_KINDS } from "./mousetraps.ts";

const { pictures, grid } = MOUSETRAPS;

describe("the pictures of the mousetraps", () => {
  test("a small table in text gives the traps and the jars", () => {
    expect(floorOf("s6 .. jj", ".. l8 ??")).toEqual({
      traps: [
        { kind: "single", toward: 6, column: 0, row: 0 },
        { kind: "lid", toward: 8, column: 1, row: 1 },
      ],
      jars: [{ column: 2, row: 0 }],
    });
  });

  test("there are five to seven of them, and all kinds of a trap come", () => {
    expect(pictures.length).toBeGreaterThanOrEqual(5);
    expect(pictures.length).toBeLessThanOrEqual(7);
    const kinds = new Set(pictures.flatMap(({ traps }) => traps.map(({ kind }) => kind)));
    expect([...kinds].toSorted()).toEqual([...TRAP_KINDS].toSorted());
  });

  test("each line has a place for each column, and no place has two things", () => {
    for (const { traps, jars } of pictures) {
      const places = [...traps, ...jars].map(({ column, row }) => `${column}-${row}`);
      expect(new Set(places).size).toBe(places.length);
      for (const { column, row } of [...traps, ...jars]) {
        expect(column).toBeLessThan(grid.columns);
        expect(row).toBeLessThan(4);
      }
    }
  });

  test("in each picture, a stone from below sets all traps off, if the player finds the right trap", () => {
    for (const picture of pictures) {
      // A lid turns: one of its four directions is enough.
      const times = [0, 1, 2, 3].map((turn) => turn * MOUSETRAPS.lidSeconds);
      const chains = openTraps(picture).flatMap((start) =>
        times.map((seconds) => predictChain(picture, start, seconds).length),
      );
      expect(Math.max(...chains)).toBe(picture.traps.length);
    }
  });

  test("not each trap does it: the player must look", () => {
    for (const picture of pictures) {
      const starts = openTraps(picture);
      const right = starts.filter(
        (start) => predictChain(picture, start).length === picture.traps.length,
      );
      expect(right.length).toBeLessThanOrEqual(starts.length / 2);
    }
  });

  test("the last picture is the largest one", () => {
    const sizes = pictures.map(({ traps }) => traps.length);
    expect(Math.max(...sizes.slice(0, -1)) * 2).toBeLessThan(sizes.at(-1) ?? 0);
  });
});
