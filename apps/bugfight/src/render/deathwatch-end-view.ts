import { BOSS_DEATH } from "../content/boss-death.ts";
import { DEATHWATCH as BOSS } from "../content/deathwatch.ts";
import { middleOfPiece, toField } from "../sim/deathwatch-barrel.ts";
import { smooth } from "../sim/curves.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { bigFrameOf, FILLS, frameOf } from "./deathwatch-painter.ts";
import type { DeathwatchSheets } from "./deathwatch-sheets.ts";

/**
 * What falls apart in the fight with the Deathwatch: the staves and the hoops of its barrel, the disc of its pendulum, and at
 * its end the beetle: its two wing covers are the doors of a cuckoo clock. A wooden cuckoo comes out on a spring and calls.
 */

/** A stave or a hoop that flies through the picture after the burst. */
type Piece = Point & {
  hoop: boolean;
  speedX: number;
  speedY: number;
  turn: number;
  turning: number;
  seconds: number;
};
const PIECE_SECONDS = 1.5;
/** The doors of the cuckoo are never higher than this in the field. */
const HIGHEST = 130;

/** The cuckoo: how far it is out of its door, from 0 to 1, and if its beak is open. `t` starts with the first call. */
export function cuckooAt(t: number): { out: number; calls: boolean; over: boolean } {
  const { calls, callSeconds } = BOSS.cuckoo;
  const index = Math.floor(t / callSeconds);
  // After its last call it stays outside and looks around.
  if (index >= calls) return { out: 1, calls: false, over: t > calls * callSeconds + 1.2 };
  const part = (t / callSeconds) % 1;
  const out = part < 0.3 ? smooth(part / 0.3) * 1.14 : 1.14 - 0.14 * Math.min((part - 0.3) * 5, 1);
  const back = part > 0.78 && index < calls - 1 ? smooth((part - 0.78) / 0.22) * 0.75 : 0;
  return { out: out - back, calls: part > 0.16 && part < 0.72, over: false };
}

export type DeathwatchEnd = {
  /** The barrel bursts at this place. */
  burst: (barrel: Point & { turn: number }) => void;
  /** The beetle dies at a place, the disc of its pendulum hangs at another one. */
  die: (at: Point, disc: Point | null) => void;
  show: (sheets: DeathwatchSheets, seconds: number, time: number) => void;
  reset: () => void;
};

export function createDeathwatchEnd(): DeathwatchEnd {
  const random = cosmeticRandom(83);
  let pieces: Piece[] = [];
  let end: (Point & { seconds: number; disc: Point | null }) | null = null;

  const showPieces = (sheets: DeathwatchSheets, seconds: number) => {
    for (const piece of pieces) piece.seconds += seconds;
    pieces = pieces.filter((piece) => piece.seconds < PIECE_SECONDS);
    for (const piece of pieces) {
      const slower = Math.exp(-1.5 * seconds);
      piece.speedX *= slower;
      piece.speedY *= slower;
      piece.x += piece.speedX * seconds;
      piece.y += piece.speedY * seconds;
      piece.turn += piece.turning * seconds;
      const part = piece.seconds / PIECE_SECONDS;
      // They fly up to the camera, then they fall back.
      const high = 1 + 0.9 * Math.sin(Math.PI * Math.min(part * 1.15, 1));
      const look = {
        x: piece.x,
        y: piece.y,
        turn: piece.turn,
        alpha: Math.min((1 - part) * 4, 1),
      };
      if (piece.hoop)
        sheets.topBig.add({
          ...look,
          wide: 92 * high,
          // It spins around its own axis: it looks narrow and wide.
          high: 92 * high * Math.max(Math.abs(Math.cos(piece.turn * 1.7)), 0.12),
          frame: bigFrameOf("hoop"),
        });
      else sheets.top.add({ ...look, wide: 64 * high, high: 42 * high, frame: frameOf("plank") });
    }
  };

  /** The disc fell on the floor. */
  const showFallen = (sheets: DeathwatchSheets, disc: Point, t: number) => {
    const part = Math.min(t / 0.45, 1);
    const size = ((BOSS.pendulum.radius * (1.25 - 0.3 * part * part)) / FILLS) * 1;
    sheets.lowBig.add({
      x: disc.x,
      y: disc.y - 24 * part * part,
      wide: size,
      high: size * (1 - 0.12 * part),
      turn: 0.4 * part,
      frame: bigFrameOf("disc"),
      dark: 0.35 * part,
    });
  };

  const showCuckoo = (sheets: DeathwatchSheets, at: Point, t: number, time: number) => {
    const opens = smooth(Math.min(t / 0.18, 1));
    const { out, calls } = cuckooAt(Math.max(t - 0.12, 0));
    sheets.low.add({
      x: at.x + 8,
      y: at.y - 16,
      wide: 110,
      high: 80,
      frame: frameOf("shadow"),
      alpha: 0.7 * opens,
    });
    sheets.lowBig.add({
      ...at,
      wide: 52 * opens,
      high: 58,
      turn: Math.PI / 2,
      frame: bigFrameOf("hole"),
    });
    for (const side of [-1, 1])
      sheets.lowBig.add({
        x: at.x + side * (34 + 42 * opens),
        y: at.y,
        wide: (side * 46 * (0.35 + 0.65 * opens)) / FILLS,
        high: 62 / FILLS,
        turn: -side * 0.12 * opens + Math.sin(time * 30) * 0.03 * Math.exp(-t * 2),
        frame: bigFrameOf("door"),
      });
    const sway = Math.sin(time * 8) * 9 * out;
    const up = 104 * out;
    const turns = 5;
    for (let index = 0; index < turns; index++) {
      const part = (index + 0.5) / turns;
      sheets.top.add({
        x: at.x + sway * part * part,
        y: at.y + up * part * 0.75,
        wide: 13,
        high: Math.max((up * 0.75) / turns / 2 + 1.5, 3),
        frame: frameOf("coil"),
      });
    }
    const size = (52 * (0.55 + 0.6 * out) * (calls ? 1.08 : 1)) / FILLS;
    sheets.topBig.add({
      x: at.x + sway,
      y: at.y + up,
      wide: size,
      high: size * (calls ? 1.06 : 1),
      turn: -sway * 0.018,
      frame: bigFrameOf(calls ? "cuckooCall" : "cuckoo"),
    });
  };

  return {
    burst(barrel) {
      const { rows, columns, half } = BOSS.barrel;
      for (let index = 0; index < rows * columns; index++) {
        const at = toField(barrel, middleOfPiece(index));
        const angle = Math.atan2(at.y - barrel.y, at.x - barrel.x) + (random() - 0.5) * 0.9;
        const speed = 420 + 700 * random();
        pieces.push({
          ...at,
          hoop: false,
          speedX: Math.cos(angle) * speed,
          speedY: Math.sin(angle) * speed,
          turn: barrel.turn + random(),
          turning: (random() - 0.5) * 18,
          seconds: 0,
        });
      }
      for (const u of [-1, -0.33, 0.33, 1]) {
        const at = toField(barrel, { u: u * half, v: 0 });
        pieces.push({
          ...at,
          hoop: true,
          speedX: u * 760,
          speedY: 180 + 420 * random() * (u > 0 ? 1 : -1),
          turn: random() * 3,
          turning: 5 + 4 * random(),
          seconds: 0,
        });
      }
    },
    die(at, disc) {
      // The cuckoo needs room over it: the bar of the boss is there.
      end = { x: at.x, y: Math.min(at.y, HIGHEST), seconds: 0, disc };
    },
    show(sheets, seconds, time) {
      showPieces(sheets, seconds);
      if (end === null) return;
      end.seconds += seconds;
      if (end.disc !== null) showFallen(sheets, end.disc, end.seconds);
      const t = end.seconds - BOSS_DEATH.blastSeconds;
      if (t > 0) showCuckoo(sheets, end, t, time);
    },
    reset() {
      pieces = [];
      end = null;
    },
  };
}
