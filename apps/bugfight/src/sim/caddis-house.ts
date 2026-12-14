import { CADDIS as BOSS, PIECE_LIFE, type CaddisLook } from "../content/caddis.ts";
import type { Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import type { Caddis, CaddisPiece, GameState } from "./state.ts";

/**
 * The house of the Master Builder (`caddis.ts`): a tube of pieces around its soft body. The tube lies on the gravel, and
 * the camera looks down on it. Each piece sits at an angle around the length of the tube: 0 is at the top (to the camera),
 * a quarter turn is at its right side. In each column, the row that looks to Seven catches the shots. When its piece is
 * gone, the soft body shows there. The view and the bot use these places too.
 */

const { columns, rows, apart, front, back, neck, rest, twistSeconds } = BOSS.house;
/** The angle between two rows. */
export const ROW_ANGLE = (2 * Math.PI) / rows;
/** The number of the pieces of a full house. */
export const PIECES = rows * columns;

/** The pieces of its first house: only what the brook brings. One button shows what it likes. */
const FIRST: readonly CaddisLook[] = [
  ...(["pebble", "ram", "slate", "twig", "speckle", "pebble"] as const),
  ...(["speckle", "slate", "pond", "pebble", "button", "slate"] as const),
  ...(["slate", "pebble", "twig", "speckle", "ram", "pebble"] as const),
  ...(["pond", "speckle", "pebble", "slate", "pebble", "twig"] as const),
];
/** Its second house: the things that people lost in the brook. */
const SECOND: readonly CaddisLook[] = [
  ...(["button", "glass", "coin", "pebble", "cap", "marble"] as const),
  ...(["marble", "coin", "ram", "glass", "button", "speckle"] as const),
  ...(["cap", "button", "glass", "marble", "pebble", "coin"] as const),
  ...(["glass", "pond", "marble", "button", "coin", "glass"] as const),
];

/** The full life of a piece of this look. */
export function lifeOf(look: CaddisLook): number {
  return BOSS.piece.hitPoints * PIECE_LIFE[look];
}

/** The look of each place in the first or in the second house. */
export function lookOfPlace(index: number, second: boolean): CaddisLook {
  return (second ? SECOND : FIRST)[index] ?? "pebble";
}

/** A new, full house. */
export function newHouse(): CaddisPiece[] {
  return Array.from({ length: PIECES }, (_, index): CaddisPiece => {
    const look = lookOfPlace(index, false);
    return { look, hitPoints: lifeOf(look), fitTicks: 100_000 };
  });
}

/** The place in the list of the pieces of a row and a column. */
export const placeOf = (row: number, column: number): number => row * columns + column;

/** True without its house. */
export const isNaked = (boss: Caddis): boolean => boss.phase === 3;

/** The way from the middle of its house to its head. */
export function neckOf(boss: Caddis): number {
  const { naked } = BOSS;
  if (isNaked(boss)) return ((columns - 1) / 2) * naked.apart + naked.neck;
  return (columns / 2) * apart + neck * (2 * boss.out - 1);
}

/** The middle of its house, for its head at `head`. */
export function houseOf(boss: Caddis, head: Point = boss): Point {
  const far = neckOf(boss);
  return { x: head.x - boss.aimX * far, y: head.y - boss.aimY * far };
}

/** Puts the middle of its house at a place: its head goes with it. */
export function setHouse(boss: Caddis, house: Point): void {
  const far = neckOf(boss);
  boss.x = house.x + boss.aimX * far;
  boss.y = house.y + boss.aimY * far;
}

/** Changes its head (its direction, or how far it is out): the middle of its house stays. */
export function keepHouse(boss: Caddis, change: () => void): void {
  const house = houseOf(boss);
  change();
  setHouse(boss, house);
}

/** The radius of the tube at a column: thick at its head, thin at its end. */
export function tubeRadius(column: number): number {
  return front + ((back - front) * column) / (columns - 1);
}

/** The place of a column along the house, from its middle to its head. */
const alongOf = (column: number): number => ((columns - 1) / 2 - column) * apart;

/** The angle of a row now. */
export const angleOfRow = (boss: Pick<Caddis, "roll">, row: number): number =>
  boss.roll + row * ROW_ANGLE;

/** A place on the house in the field, and how near it is to the camera: 1 at the top of the tube, -1 under it. */
export type OnHouse = Point & { up: number };

/** The place of a piece, for the middle of the house at `house`. `far`: the part of the radius of the tube. */
export function pieceAt(
  boss: Pick<Caddis, "aimX" | "aimY" | "roll">,
  house: Point,
  row: number,
  column: number,
  far = 1,
): OnHouse {
  const angle = angleOfRow(boss, row);
  const along = alongOf(column);
  const aside = tubeRadius(column) * Math.sin(angle) * far;
  return {
    x: house.x + boss.aimX * along + boss.aimY * aside,
    y: house.y + boss.aimY * along - boss.aimX * aside,
    up: Math.cos(angle),
  };
}

/** The row that looks to Seven now: the lowest one in the picture. */
export function frontRow(boss: Pick<Caddis, "aimX" | "roll">): number {
  let best = 0;
  let most = -Infinity;
  for (let row = 0; row < rows; row++) {
    const angle = angleOfRow(boss, row);
    const score = boss.aimX * Math.sin(angle) + 0.35 * Math.cos(angle);
    if (score <= most) continue;
    most = score;
    best = row;
  }
  return best;
}

/** The piece of a column that looks to Seven now. */
export function frontPiece(boss: Caddis, column: number): CaddisPiece | undefined {
  return boss.pieces[placeOf(frontRow(boss), column)];
}

/** The number of the pieces that a row still has. */
export function piecesInRow(boss: Caddis, row: number): number {
  let count = 0;
  for (let column = 0; column < columns; column++)
    if (boss.pieces[placeOf(row, column)]?.look !== null) count += 1;
  return count;
}

/** The places without a piece: first the ones of the row to Seven, then the others. */
export function holesOf(boss: Caddis): number[] {
  const first = frontRow(boss);
  return boss.pieces
    .flatMap(({ look }, index) => (look === null ? [index] : []))
    .sort((one, other) => {
      const rank = (index: number) => (Math.floor(index / columns) === first ? 0 : 1);
      return rank(one) - rank(other) || one - other;
    });
}

/** The turn that brings a row to Seven, on the shortest way. */
function rollOfRow(boss: Caddis, row: number): number {
  const side = boss.aimX >= 0 ? 1 : -1;
  const wanted = side * rest - row * ROW_ANGLE;
  const full = 2 * Math.PI;
  return wanted + Math.round((boss.roll - wanted) / full) * full;
}

/** Its house comes to rest: the row that is nearest to Seven comes to the front. */
export function settleHouse(boss: Caddis): void {
  boss.rollTo = rollOfRow(boss, frontRow(boss));
}

/**
 * It turns its fullest row to Seven. Returns false if no row is fuller than the one in front: then the house stays, and its
 * hole stays open.
 */
export function twistHouse(boss: Caddis): boolean {
  const now = frontRow(boss);
  let best = now;
  for (let row = 0; row < rows; row++)
    if (piecesInRow(boss, row) > piecesInRow(boss, best)) best = row;
  if (best === now) return false;
  boss.rollTo = rollOfRow(boss, best);
  return true;
}

/** The house turns to its next rest for one tick. */
export function rollHouse(boss: Caddis): void {
  const step = (ROW_ANGLE / twistSeconds) * TICK_SECONDS;
  const left = boss.rollTo - boss.roll;
  boss.roll += Math.min(Math.max(left, -step), step);
}

/** A piece goes to a place of the house. */
export function fitPiece(boss: Caddis, index: number, look: CaddisLook, part: number): void {
  const piece = boss.pieces[index];
  if (piece === undefined) return;
  piece.look = look;
  piece.hitPoints = lifeOf(look) * part;
  piece.fitTicks = 0;
}

/** The place of a part of its soft body without a house: it bends in waves, from its head to its end. */
export function bodyAt(
  boss: Pick<Caddis, "aimX" | "aimY">,
  head: Point,
  column: number,
  time: number,
): Point {
  const { naked } = BOSS;
  const along = naked.neck + column * naked.apart;
  const aside =
    naked.wave *
    (0.3 + column * 0.2) *
    Math.sin(time * naked.wavesPerSecond * 2 * Math.PI - column * naked.bend);
  return {
    x: head.x - boss.aimX * along + boss.aimY * aside,
    y: head.y - boss.aimY * along - boss.aimX * aside,
  };
}

/** The Master Builder in the field, if there is one. */
export function caddisOf(state: GameState): Caddis | undefined {
  return state.enemies.find((enemy): enemy is Caddis => enemy.kind === "caddis");
}
