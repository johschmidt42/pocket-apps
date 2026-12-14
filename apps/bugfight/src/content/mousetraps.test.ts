import { describe, expect, test } from "vitest";
import { MOUSETRAPS, tableOf, TRAP_KINDS, type TrapTable } from "./mousetraps.ts";

const { stretches, finale, grid } = MOUSETRAPS;
const tables: TrapTable[] = [
  ...stretches.flatMap(({ falls, rows }) => [falls, rows]),
  ...finale.falls,
];

describe("the course of the mousetraps", () => {
  test("a small table in text gives the traps, the jars and the crickets", () => {
    expect(tableOf("s6 .. jj", "c4 L8 ??")).toEqual({
      traps: [
        { kind: "single", toward: 6, column: 0, row: 0, awake: false },
        { kind: "lid", toward: 8, column: 1, row: 1, awake: true },
      ],
      jars: [{ column: 2, row: 0 }],
      crickets: [{ toward: 4, column: 0, row: 1 }],
      rows: 2,
    });
  });

  test("a letter that no thing has stays a free place", () => {
    expect(tableOf("x8 s5")).toMatchObject({ traps: [], jars: [], crickets: [] });
  });

  test("all kinds of a trap come. The level itself brings the giant one", () => {
    const kinds = new Set(tables.flatMap(({ traps }) => traps.map(({ kind }) => kind)));
    expect([...kinds, "giant"].toSorted()).toEqual([...TRAP_KINDS].toSorted());
  });

  test("each thing is in a column, and no place has two things", () => {
    for (const { traps, jars, crickets } of tables) {
      const things = [...traps, ...jars, ...crickets];
      expect(new Set(things.map(({ column, row }) => column * 100 + row)).size).toBe(things.length);
      expect(Math.max(0, ...things.map(({ column }) => column))).toBeLessThan(grid.columns);
    }
  });

  test("what falls on the floor falls into the field", () => {
    const falls = [...stretches.map((stretch) => stretch.falls), ...finale.falls];
    for (const { traps } of falls)
      for (const { row } of traps) expect(grid.top - row * grid.high).toBeGreaterThan(0);
  });

  test("something new comes after each 7 to 11 seconds, and the floor runs for about 47 seconds", () => {
    const times = stretches.map(({ rows, speed }) => (rows.rows * grid.high) / speed);
    for (const seconds of times) {
      expect(seconds).toBeGreaterThan(7);
      expect(seconds).toBeLessThan(11);
    }
    const all = times.reduce((sum, seconds) => sum + seconds, 0);
    expect(all).toBeGreaterThan(40);
    expect(all).toBeLessThan(50);
  });

  test("the paw gives the player at least 1.6 seconds, and a clear mark", () => {
    for (const { follow, lock } of [...stretches.flatMap(({ paws }) => paws), ...finale.paws]) {
      expect(follow + lock).toBeGreaterThan(1.6);
      expect(lock).toBeGreaterThanOrEqual(0.7);
    }
  });

  test("the giant trap falls before the last strokes of the paw, and the floor has traps for each stroke", () => {
    expect(MOUSETRAPS.giant.after).toBeLessThan(finale.paws.length - 1);
    expect(finale.falls.length).toBeLessThanOrEqual(finale.paws.length);
  });
});
