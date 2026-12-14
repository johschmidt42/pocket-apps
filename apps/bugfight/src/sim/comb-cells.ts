import { COMB, type CellPattern, WASP_QUEEN } from "../content/waspqueen.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { random } from "./random.ts";
import type { BurstingCell, CellDance, GameState, WaspQueen } from "./state.ts";

/**
 * The board of the wasp queen (`waspqueen.ts`): the floor of hexagonal cells of her nest. A cap bulges as a warning,
 * then it bursts: the jet hurts Seven if his middle is in the cell. The cells burst in patterns (`CellPattern`): the
 * player looks for the cells that stay free.
 *
 * A cell has two numbers, as on each map of hexagons: `r` is its row (0 is the row of the cell of the queen, 1 the row
 * over it), `q` its place in a row that leans. The third axis is `-q - r`.
 */

/** The place of a cell on the board. */
export type Cell = { q: number; r: number };

/** The distance of the middles of two cells side by side, and of two rows. */
const APART = Math.sqrt(3) * COMB.size;
const ROW = 1.5 * COMB.size;

const BURST_TICKS = ticksOf(COMB.burstSeconds);
const CLOSE_TICKS = ticksOf(COMB.closeSeconds);

/** The middle of a cell in the field. */
export function cellCenter({ q, r }: Cell): Point {
  return { x: APART * (q + r / 2), y: COMB.originY + ROW * r };
}

/** The cell at a point of the field. */
export function cellAt({ x, y }: Point): Cell {
  const r = (y - COMB.originY) / ROW;
  const q = x / APART - r / 2;
  const s = -q - r;
  const near = { q: Math.round(q), r: Math.round(r), s: Math.round(s) };
  const off = { q: Math.abs(near.q - q), r: Math.abs(near.r - r), s: Math.abs(near.s - s) };
  // The three numbers of a cell have the sum 0: the one with the largest error follows from the two others.
  if (off.q > off.r && off.q > off.s) return { q: -near.r - near.s + 0, r: near.r + 0 };
  if (off.r > off.s) return { q: near.q + 0, r: -near.q - near.s + 0 };
  return { q: near.q + 0, r: near.r + 0 };
}

/** The steps from a cell to another one. */
export function cellsApart(one: Cell, other: Cell): number {
  const q = one.q - other.q;
  const r = one.r - other.r;
  return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
}

const isSame = (one: Cell, other: Cell) => one.q === other.q && one.r === other.r;

/** The six cells around a cell, in a circle. */
const AROUND: readonly Cell[] = [
  { q: 1, r: 0 },
  { q: 0, r: 1 },
  { q: -1, r: 1 },
  { q: -1, r: 0 },
  { q: 0, r: -1 },
  { q: 1, r: -1 },
];

export function cellsAround({ q, r }: Cell): Cell[] {
  return AROUND.map((step) => ({ q: q + step.q, r: r + step.r }));
}

/** The cell of the queen: she comes out of it. */
export const QUEEN_CELL: Cell = { q: 0, r: 0 };

/** A cell belongs to the board if its middle is at most this far out of the field. */
const BEYOND = 60;

/** All cells of the board: the field is covered with them. */
export const BOARD: readonly Cell[] = Array.from({ length: 15 }, (_, row) => row - 7).flatMap((r) =>
  Array.from({ length: 31 }, (_, place) => ({ q: place - 15, r })).filter((cell) => {
    const { x, y } = cellCenter(cell);
    return Math.abs(x) < FIELD.width / 2 + BEYOND && Math.abs(y) < FIELD.height / 2 + BEYOND;
  }),
);

/** The rest of a division, never negative. */
const rest = (value: number, by: number) => ((value % by) + by) % by;

/** The color of a cell, from 0 to 2: no two cells side by side have the same one. */
export function colorOf({ q, r }: Cell): number {
  return rest(q - r, 3);
}

/** The number of the stripe of a cell on one of the three axes of the comb. */
function stripeOf({ q, r }: Cell, axis: number): number {
  return axis === 0 ? r : axis === 1 ? q : -q - r;
}

/** A cell of a beat, and the seconds after which its warning begins. */
type BeatCell = Cell & { after: number };

/**
 * The cells of one beat of a pattern. `seven` is the place of Seven: the pattern always reaches him, so that he must
 * move.
 */
export function beatCells({ pattern, beat, start }: CellDance, seven: Point): BeatCell[] {
  const own = cellAt(seven);
  const now = (cells: readonly Cell[]) => cells.map((cell) => ({ ...cell, after: 0 }));
  switch (pattern) {
    case "stripes": {
      const axis = (start + beat) % 3;
      const hit = rest(stripeOf(own, axis), 2);
      return now(BOARD.filter((cell) => rest(stripeOf(cell, axis), 2) === hit));
    }
    case "thirds": {
      // The free color is another one than the color of his cell: he moves one cell.
      const free = (colorOf(own) + 1 + ((start + beat) % 2)) % 3;
      return now(BOARD.filter((cell) => colorOf(cell) !== free));
    }
    case "rings": {
      const hit = cellsApart(own, QUEEN_CELL) % 2;
      return BOARD.filter((cell) => cellsApart(cell, QUEEN_CELL) % 2 === hit).map((cell) => ({
        ...cell,
        after: cellsApart(cell, QUEEN_CELL) * WASP_QUEEN.cells.ringSeconds,
      }));
    }
    case "chase":
      return now([own, ...cellsAround(own).filter((_, index) => index % 2 === (start + beat) % 2)]);
    case "wave": {
      const { waveSeconds, lane } = WASP_QUEEN.cells;
      const fromLeft = (start + beat) % 2 === 0;
      // The free lane is in the other half of the lower field: high, then low.
      const free = laneY(seven);
      return BOARD.flatMap((cell) => {
        const { x, y } = cellCenter(cell);
        if (Math.abs(y - free) < lane) return [];
        const part = (x + FIELD.width / 2) / FIELD.width;
        return [{ ...cell, after: Math.max(fromLeft ? part : 1 - part, 0) * waveSeconds }];
      });
    }
  }
}

/** The height of the free lane of a wave: between two rows, low in the field or in its middle, away from Seven. */
export function laneY(seven: Point): number {
  const low = COMB.originY - 3.5 * ROW;
  const middle = COMB.originY - 1.5 * ROW;
  return Math.abs(seven.y - low) > Math.abs(seven.y - middle) ? low : middle;
}

/** The beats of a pattern, and the seconds from one beat to the next. */
function rhythmOf(pattern: CellPattern, beats: number): { beats: number; seconds: number } {
  const { chaseBeats, chaseSeconds, waveBeats, waveBeatSeconds, beatSeconds } = WASP_QUEEN.cells;
  if (pattern === "chase") return { beats: chaseBeats, seconds: chaseSeconds };
  if (pattern === "wave") return { beats: waveBeats, seconds: waveBeatSeconds };
  return { beats, seconds: beatSeconds };
}

/** A new pattern starts: its first beat comes in the next tick. */
export function newDance(state: GameState, pattern: CellPattern, beats: number): CellDance {
  return {
    pattern,
    beat: 0,
    beats: rhythmOf(pattern, beats).beats,
    ticks: 1,
    start: Math.floor(random(state) * 3),
  };
}

/** The whole time of a pattern in seconds, from its first warning to its last burst. */
export function danceSeconds(pattern: CellPattern, beats: number, warnSeconds: number): number {
  const rhythm = rhythmOf(pattern, beats);
  return (rhythm.beats - 1) * rhythm.seconds + warnSeconds;
}

/**
 * The cells of a beat start to bulge. A cell that still bulges for the beat before bursts two times. An open cell gets a
 * new cap at once.
 */
export function bulge(
  cells: readonly BurstingCell[],
  wanted: readonly BeatCell[],
  warnSeconds: number,
  broken: boolean,
): BurstingCell[] {
  const key = ({ q, r }: Cell) => `${String(q)} ${String(r)}`;
  const again = new Set(wanted.map(key));
  const open = (cell: BurstingCell) => cell.ticks >= cell.burstAt + BURST_TICKS;
  return [
    ...cells.filter((cell) => !open(cell) || !again.has(key(cell))),
    ...wanted.map(({ q, r, after }) => ({
      q,
      r,
      ticks: -ticksOf(after),
      burstAt: ticksOf(warnSeconds),
      broken,
    })),
  ];
}

/** True while the jet comes out of a cell. */
export function isBursting(cell: BurstingCell): boolean {
  return cell.ticks >= cell.burstAt && cell.ticks < cell.burstAt + BURST_TICKS;
}

/** Moves the board for one tick: the beats of the pattern come, the caps bulge and burst, and new caps close the cells. */
export function moveCells(
  state: GameState,
  queen: WaspQueen,
  warnSeconds: number,
  events: SimEvent[],
): void {
  const { dance } = queen;
  if (dance !== null) {
    dance.ticks -= 1;
    if (dance.ticks <= 0) {
      const beat = beatCells(dance, state.player);
      queen.cells = bulge(queen.cells, beat, warnSeconds, queen.phase === 5);
      dance.beat += 1;
      dance.ticks = ticksOf(rhythmOf(dance.pattern, dance.beats).seconds);
      if (dance.beat >= dance.beats) queen.dance = null;
    }
  }
  let first = true;
  queen.cells = queen.cells.filter((cell) => {
    cell.ticks += 1;
    if (cell.ticks === cell.burstAt) {
      events.push({ type: "wasp-queen-cell", ...cellCenter(cell), first });
      first = false;
    }
    return cell.broken || cell.ticks < cell.burstAt + BURST_TICKS + CLOSE_TICKS;
  });
}

/** True if Seven is in a cell that bursts now. */
export function cellsHurt(state: GameState): boolean {
  const queen = state.enemies.find((enemy): enemy is WaspQueen => enemy.kind === "waspqueen");
  if (queen === undefined) return false;
  const bursting = queen.cells.filter(isBursting);
  if (bursting.length === 0) return false;
  const own = cellAt(state.player);
  return bursting.some((cell) => isSame(cell, own));
}

/** The seconds until each burst of a cell that is still to come. 0 while its jet comes out. Empty for a free cell. */
export function burstTimes(cells: readonly BurstingCell[], at: Cell): number[] {
  return cells
    .filter((cell) => isSame(cell, at) && cell.ticks < cell.burstAt + BURST_TICKS)
    .map((cell) => Math.max(cell.burstAt - cell.ticks, 0) / TICKS_PER_SECOND);
}
