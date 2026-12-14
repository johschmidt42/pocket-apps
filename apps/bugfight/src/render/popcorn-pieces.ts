import { cosmeticRandom } from "./cosmetic-random.ts";
import { FIELD } from "../sim/field.ts";

/**
 * The pieces of popcorn in the picture: they jump out of a burst, turn, fall softly, bounce and lie around on the cloth to
 * the end of the level. Only a picture: they touch nothing. And the puffs of smoke behind the kernels.
 */
export type Piece = {
  x: number;
  y: number;
  /** Its height over the cloth: 1 is as high as the jump of a small kernel. */
  high: number;
  /** How long it lies there: 0 in the air, 1 after a moment on the cloth. */
  quiet: number;
  turn: number;
  size: number;
  form: number;
  speedX: number;
  speedY: number;
  rise: number;
  spin: number;
};

/** A puff of smoke: it grows, rises to the side, and gets small again. */
export type Puff = { x: number; y: number; age: number; life: number; size: number; dark: number };

/** How a piece falls: the pull, what is left of its height after each bounce, and the rub of the cloth. */
const FALL = { pull: 2.6, bounce: 0.5, rub: 0.55, quiet: 0.32 };

export type Pieces = {
  list: Piece[];
  /** So many pieces jump out of a burst at this place. `size`: 1 is a small kernel. */
  jump: (x: number, y: number, count: number, size: number, speed: number) => void;
  move: (seconds: number) => void;
  clear: () => void;
};

export function createPieces(most: number, forms: number): Pieces {
  const random = cosmeticRandom(404);
  let next = 0;
  const pieces: Pieces = {
    list: [],
    jump(x, y, count, size, speed) {
      for (let index = 0; index < count; index++) {
        const turn = random() * 2 * Math.PI;
        // The first piece is the large one and stays near. The others are smaller and fly farther.
        const first = index === 0;
        const fast = speed * (first ? 0.25 : 0.5 + random() * 0.7);
        const piece: Piece = {
          x,
          y,
          high: 0.1,
          quiet: 0,
          turn: random() * 6,
          size: size * (first ? 1 : 0.5 + random() * 0.25),
          form: Math.floor(random() * forms),
          speedX: Math.cos(turn) * fast,
          speedY: Math.sin(turn) * fast - 40,
          rise: first ? 1.5 : 1.1 + random() * 0.9,
          spin: (random() - 0.5) * 9,
        };
        // When the cloth is full, the oldest piece makes room.
        if (pieces.list.length < most) pieces.list.push(piece);
        else pieces.list[next % most] = piece;
        next += 1;
      }
    },
    move(seconds) {
      for (const piece of pieces.list) {
        if (piece.rise === 0 && piece.high === 0) {
          piece.quiet = Math.min(piece.quiet + seconds * 1.2, 1);
          continue;
        }
        piece.rise -= FALL.pull * seconds;
        piece.high += piece.rise * seconds;
        piece.x += piece.speedX * seconds;
        piece.y += piece.speedY * seconds;
        piece.turn += piece.spin * seconds;
        const edge = FIELD.width / 2 - 20;
        if (Math.abs(piece.x) > edge) {
          piece.x = Math.sign(piece.x) * edge;
          piece.speedX *= -0.6;
        }
        if (piece.high > 0) continue;
        piece.high = 0;
        piece.rise = -piece.rise * FALL.bounce;
        piece.speedX *= FALL.rub;
        piece.speedY *= FALL.rub;
        piece.spin *= FALL.rub;
        if (piece.rise < FALL.quiet) piece.rise = 0;
      }
    },
    clear() {
      pieces.list = [];
      next = 0;
    },
  };
  return pieces;
}
