import { describe, expect, test } from "vitest";
import { COMB, WASP_QUEEN } from "../content/waspqueen.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import {
  beatCells,
  BOARD,
  bulge,
  burstTimes,
  cellAt,
  cellCenter,
  cellsApart,
  cellsAround,
  cellsHurt,
  colorOf,
  danceSeconds,
  isBursting,
  laneY,
  moveCells,
  newDance,
  QUEEN_CELL,
} from "./comb-cells.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { createState, type CellDance, type WaspQueen } from "./state.ts";

const SEVEN = { x: 130, y: -180 };
const dance = (pattern: CellDance["pattern"], beat = 0, start = 0): CellDance => ({
  pattern,
  beat,
  beats: 4,
  ticks: 1,
  start,
});
const keyOf = ({ q, r }: { q: number; r: number }) => `${String(q)} ${String(r)}`;

function fight() {
  const state = createState(1, BOSS_WAVES.waspqueen);
  const boss = state.enemies.find((enemy): enemy is WaspQueen => enemy.kind === "waspqueen")!;
  Object.assign(state.player, SEVEN);
  return { state, boss };
}

describe("the board of the wasp queen", () => {
  test("a point in the middle of a cell belongs to the cell", () => {
    for (const cell of BOARD) expect(cellAt(cellCenter(cell))).toEqual(cell);
    expect(cellCenter(QUEEN_CELL)).toEqual({ x: 0, y: COMB.originY });
  });

  test("the cells cover the field, up to the edge where Seven can fly", () => {
    const board = new Set(BOARD.map(keyOf));
    for (let x = 30 - FIELD.width / 2; x <= FIELD.width / 2 - 30; x += 40)
      for (let y = 30 - FIELD.height / 2; y <= FIELD.height / 2 - 30; y += 42)
        expect(board.has(keyOf(cellAt({ x, y })))).toBe(true);
  });

  test("each cell has six cells around it, one step away, with two other colors", () => {
    const around = cellsAround({ q: 2, r: -1 });
    expect(around).toHaveLength(6);
    for (const cell of around) {
      expect(cellsApart(cell, { q: 2, r: -1 })).toBe(1);
      expect(colorOf(cell)).not.toBe(colorOf({ q: 2, r: -1 }));
    }
    expect(cellsApart({ q: 3, r: -1 }, QUEEN_CELL)).toBe(3);
  });

  test("each pattern reaches Seven, and leaves a free cell at most two steps away", () => {
    for (const pattern of ["stripes", "thirds", "rings", "chase"] as const) {
      for (let beat = 0; beat < 6; beat++) {
        const hit = new Set(beatCells(dance(pattern, beat), SEVEN).map(keyOf));
        const own = cellAt(SEVEN);
        expect(hit.has(keyOf(own))).toBe(true);
        const near = cellsAround(own).flatMap((cell) => [cell, ...cellsAround(cell)]);
        expect(near.some((cell) => !hit.has(keyOf(cell)))).toBe(true);
      }
    }
  });

  test("a wave runs from one side to the other and leaves a lane free, away from Seven", () => {
    const fromLeft = beatCells(dance("wave", 0), SEVEN);
    const timeAt = (cells: typeof fromLeft, side: number) =>
      cells.filter((cell) => cellCenter(cell).x * side > 600).map(({ after }) => after);
    expect(Math.max(...timeAt(fromLeft, -1))).toBeLessThan(Math.min(...timeAt(fromLeft, 1)));
    const fromRight = beatCells(dance("wave", 1), SEVEN);
    expect(Math.max(...timeAt(fromRight, 1))).toBeLessThan(Math.min(...timeAt(fromRight, -1)));
    const free = laneY(SEVEN);
    for (const cell of fromLeft)
      expect(Math.abs(cellCenter(cell).y - free)).toBeGreaterThanOrEqual(WASP_QUEEN.cells.lane);
    expect(laneY({ x: 0, y: -400 })).not.toBe(laneY({ x: 0, y: 100 }));
  });

  test("a chase and a wave have their own beats", () => {
    const { state } = fight();
    expect(newDance(state, "chase", 4).beats).toBe(WASP_QUEEN.cells.chaseBeats);
    expect(newDance(state, "wave", 4).beats).toBe(WASP_QUEEN.cells.waveBeats);
    expect(newDance(state, "stripes", 4).beats).toBe(4);
    expect(danceSeconds("stripes", 4, 1.2)).toBeCloseTo(3 * WASP_QUEEN.cells.beatSeconds + 1.2);
  });

  test("a cap bulges, bursts, and a new cap closes the cell", () => {
    const { state, boss } = fight();
    const own = cellAt(SEVEN);
    boss.cells = bulge([], [{ ...own, after: 0 }], 1, false);
    const events: SimEvent[] = [];
    const run = (seconds: number) => {
      for (let tick = 0; tick < seconds * TICKS_PER_SECOND; tick++)
        moveCells(state, boss, 1, events);
    };
    run(0.5);
    expect(burstTimes(boss.cells, own)[0]).toBeCloseTo(0.5);
    expect(cellsHurt(state)).toBe(false);
    run(0.55);
    expect(boss.cells.some(isBursting)).toBe(true);
    expect(burstTimes(boss.cells, own)).toEqual([0]);
    expect(cellsHurt(state)).toBe(true);
    expect(events.map((event) => event.type)).toEqual(["wasp-queen-cell"]);
    // Beside the cell, nothing hurts.
    state.player.x += 2 * COMB.size;
    expect(cellsHurt(state)).toBe(false);
    run(COMB.burstSeconds + COMB.closeSeconds);
    expect(boss.cells).toHaveLength(0);
  });

  test("only the first cap of a moment has a sound", () => {
    const { state, boss } = fight();
    boss.cells = bulge([], beatCells(dance("thirds"), SEVEN), 0.01, false);
    const events: SimEvent[] = [];
    moveCells(state, boss, 1, events);
    const firsts = events.filter((event) => event.type === "wasp-queen-cell" && event.first);
    expect(events.length).toBeGreaterThan(20);
    expect(firsts).toHaveLength(1);
  });

  test("in the last phase, the cells stay open", () => {
    const { state, boss } = fight();
    boss.cells = bulge([], [{ ...QUEEN_CELL, after: 0 }], 0.1, true);
    for (let tick = 0; tick < 5 * TICKS_PER_SECOND; tick++) moveCells(state, boss, 1, []);
    expect(boss.cells).toHaveLength(1);
    // Its next jet takes the place of the hole.
    expect(bulge(boss.cells, [{ ...QUEEN_CELL, after: 0 }], 0.1, true)).toHaveLength(1);
  });

  test("a pattern calls its beats, then it ends", () => {
    const { state, boss } = fight();
    boss.dance = newDance(state, "stripes", 2);
    moveCells(state, boss, 1.2, []);
    expect(boss.dance.beat).toBe(1);
    for (let tick = 0; tick < 1.1 * TICKS_PER_SECOND; tick++) moveCells(state, boss, 1.2, []);
    expect(boss.dance).toBeNull();
  });

  test("without the queen, no cell hurts", () => {
    expect(cellsHurt(createState(1, FIRST_WAVE))).toBe(false);
    expect(cellsHurt(fight().state)).toBe(false);
  });
});
