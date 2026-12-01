import { ARGIOPE, WEAVER } from "../content/enemies.ts";
import type { Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import type { GameState, Seed, Web, WebCell } from "./state.ts";

/**
 * The webs of the orb weavers: their shape, the way of a weaver while it spins, and the hits on the web. A web is an orb
 * (an ellipse) across a part of the field, slanted. Its cells are strips from its bottom to its top, from left to right:
 * a stone and the beam go straight up, so a hole in a cell is a gap for them. The picture (`render/web-view.ts`) uses
 * the same shape and the same order of the threads.
 */

/** The number of radial threads of a web. The threads 0 and `RADIALS / 2` lie on the long side: the bridge. */
export const RADIALS = 16;
/** The spiral turns this many times from the edge in to the hub. */
export const SPIRAL_TURNS = 6;
/** The spiral starts at this part of the radius, at the edge, and ends at this part, near the hub. */
export const SPIRAL_OUT = 0.92;
export const SPIRAL_IN = 0.2;

/**
 * The parts of the spinning, as parts of its time: the bridge from one anchor to the other, the way back to the hub,
 * the radial threads (each one out from the hub and back), the way out to the spiral, the spiral from the edge in, and
 * the way to the hub at the end.
 */
export const SPIN = { bridge: 0.06, toHub: 0.09, radials: 0.4, toSpiral: 0.44, spiral: 0.96 };

/**
 * On a radial thread, the weaver runs out only this part of the way and back. The thread shoots on to the edge ahead
 * of it: else the weaver ran much too fast to see.
 */
export const RADIAL_RUN = 0.55;

/**
 * The order of the radial threads after the bridge: one at each side in turn, as a real spider does. The threads 0
 * and 8 are the bridge.
 */
const RADIAL_ORDER = [4, 12, 2, 10, 6, 14, 1, 9, 3, 11, 5, 13, 7, 15];

/**
 * A new web at a place. Nothing is spun yet. The outer end of the web is higher. The cells whose middle is nearer to
 * the hub than `bandHalfWidth` are the band (the web of a wasp spider). The orb weaver has no band.
 */
export function newWeb(id: number, x: number, y: number, bandHalfWidth = 0): Web {
  const cells: WebCell[] = Array.from({ length: WEAVER.cells }, () => ({
    strength: 1,
    open: false,
    band: false,
  }));
  const web = { id, x, y, tilt: (x < 0 ? -1 : 1) * WEAVER.webTilt, built: 0, cells };
  cells.forEach((cell, index) => {
    cell.band = Math.abs(cellX(web, index) - x) < bandHalfWidth;
  });
  return web;
}

/**
 * A point of the web. `angle` goes around the hub (0 is the end of the long side at the right). `part` goes from 0 (the
 * hub) to 1 (the edge).
 */
export function webPoint(web: Web, angle: number, part: number): Point {
  const along = Math.cos(angle) * WEAVER.webHalfWidth * part;
  const across = Math.sin(angle) * WEAVER.webHalfHeight * part;
  const cos = Math.cos(web.tilt);
  const sin = Math.sin(web.tilt);
  return { x: web.x + along * cos - across * sin, y: web.y + along * sin + across * cos };
}

/** The angle of a radial thread. */
export function radialAngle(radial: number): number {
  return (radial / RADIALS) * 2 * Math.PI;
}

/**
 * The edge of a radial thread, as a part of the radius. The edge of a real web is not a perfect ellipse. The two
 * threads of the bridge reach the edge exactly.
 */
export function rimOf(radial: number): number {
  const index = ((radial % RADIALS) + RADIALS) % RADIALS;
  if (index % (RADIALS / 2) === 0) return 1;
  const noise = Math.sin(index * 12.9898) * 43758.5453;
  return 0.93 + 0.07 * (noise - Math.floor(noise));
}

/** The radial thread of the end where the weaver starts: the outer end, away from the middle of the field. */
function startRadial(web: Web): number {
  return web.x < 0 ? RADIALS / 2 : 0;
}

/** The anchor where the weaver starts its web: the outer end of the long side. It lowers itself to there. */
export function startAnchorOf(web: Web): Point {
  return webPoint(web, radialAngle(startRadial(web)), 1);
}

/** The half width of the web on the x axis. The cells cover the web from `web.x` less this to `web.x` plus this. */
export function webHalfSpan(web: Web): number {
  return Math.hypot(
    WEAVER.webHalfWidth * Math.cos(web.tilt),
    WEAVER.webHalfHeight * Math.sin(web.tilt),
  );
}

/** The cell of the web at this x, or -1 beside the web. */
export function cellAt(web: Web, x: number): number {
  const span = webHalfSpan(web);
  const cell = Math.floor(((x - web.x + span) / (2 * span)) * WEAVER.cells);
  return cell >= 0 && cell < WEAVER.cells ? cell : -1;
}

/** The middle x of a cell. */
export function cellX(web: Web, cell: number): number {
  const span = webHalfSpan(web);
  return web.x - span + ((cell + 0.5) / WEAVER.cells) * 2 * span;
}

/** The place where the weaver mends a cell: on the long side of the web, in the middle of the cell. */
export function mendPlaceOf(web: Web, cell: number): Point {
  const x = cellX(web, cell);
  return { x, y: web.y + (x - web.x) * Math.tan(web.tilt) };
}

/** The point in the frame of the web: x along the long side, y across it, in parts of the half width and height. */
function local(web: Web, x: number, y: number): Point {
  const dx = x - web.x;
  const dy = y - web.y;
  const cos = Math.cos(web.tilt);
  const sin = Math.sin(web.tilt);
  return {
    x: (dx * cos + dy * sin) / WEAVER.webHalfWidth,
    y: (dy * cos - dx * sin) / WEAVER.webHalfHeight,
  };
}

/** True if the point is in the orb of the web. */
export function inWeb(web: Web, x: number, y: number): boolean {
  const point = local(web, x, y);
  return point.x * point.x + point.y * point.y <= 1;
}

/** The lowest and the highest y of the orb on the vertical line at x, or `null` if the line passes beside the web. */
export function webSpanAt(web: Web, x: number): { bottom: number; top: number } | null {
  const cos = Math.cos(web.tilt);
  const sin = Math.sin(web.tilt);
  const width2 = WEAVER.webHalfWidth ** 2;
  const height2 = WEAVER.webHalfHeight ** 2;
  const dx = x - web.x;
  // The line x is fixed. The ellipse gives a quadratic equation in dy: a dy² + b dy + c = 0.
  const a = (sin * sin) / width2 + (cos * cos) / height2;
  const b = 2 * dx * cos * sin * (1 / width2 - 1 / height2);
  const c = dx * dx * ((cos * cos) / width2 + (sin * sin) / height2) - 1;
  const root = b * b - 4 * a * c;
  if (root < 0) return null;
  const sqrt = Math.sqrt(root);
  return { bottom: web.y + (-b - sqrt) / (2 * a), top: web.y + (-b + sqrt) / (2 * a) };
}

/** The points of the spiral, from the edge in. Each point is on a radial thread: the spiral is straight between them. */
export function spiralPoints(web: Web): Point[] {
  const count = SPIRAL_TURNS * RADIALS;
  const first = startRadial(web);
  return Array.from({ length: count + 1 }, (_, index) => {
    const radial = first + index;
    const part = SPIRAL_OUT - ((SPIRAL_OUT - SPIRAL_IN) * index) / count;
    return webPoint(web, radialAngle(radial), part * rimOf(radial));
  });
}

/** A point between two points. */
function between(from: Point, to: Point, part: number): Point {
  return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
}

/** A point on a list of points: `part` from 0 (the first point) to 1 (the last point). */
function along(points: Point[], part: number): Point {
  const last = points.length - 1;
  const place = Math.min(Math.max(part, 0), 1) * last;
  const index = Math.min(Math.floor(place), last - 1);
  const from = points[index] ?? { x: 0, y: 0 };
  const to = points[index + 1] ?? from;
  return between(from, to, place - index);
}

/**
 * The parts of the spinning at which the weaver is at the hub end and at the edge of a radial thread. The thread grows
 * from the one to the other. The first thread of the bridge grows from the edge to the hub, the second from the hub to
 * the edge. Each other thread grows from the hub out.
 */
export function radialTimes(web: Web, radial: number): { hub: number; rim: number } {
  const first = startRadial(web);
  if (radial === first) return { rim: 0, hub: SPIN.bridge / 2 };
  if (radial === (first + RADIALS / 2) % RADIALS) return { hub: SPIN.bridge / 2, rim: SPIN.bridge };
  const slot = RADIAL_ORDER.indexOf(radial);
  const each = (SPIN.radials - SPIN.toHub) / RADIAL_ORDER.length;
  const hub = SPIN.toHub + slot * each;
  return { hub, rim: hub + each / 2 };
}

/**
 * The place of the weaver on its web while it spins. `built` goes from 0 to 1. The picture shows a thread when the
 * weaver passed it.
 */
export function spinPlaceOf(web: Web, built: number): Point {
  const hub = { x: web.x, y: web.y };
  const first = startRadial(web);
  const start = webPoint(web, radialAngle(first), 1);
  if (built < SPIN.bridge) {
    // The bridge: along the long side to the other end.
    const other = webPoint(web, radialAngle(first + RADIALS / 2), 1);
    return between(start, other, built / SPIN.bridge);
  }
  if (built < SPIN.toHub) {
    const other = webPoint(web, radialAngle(first + RADIALS / 2), 1);
    return between(other, hub, (built - SPIN.bridge) / (SPIN.toHub - SPIN.bridge));
  }
  const spiral = spiralPoints(web);
  if (built < SPIN.radials) {
    // The radial threads: out from the hub, and back. The thread shoots on to the edge.
    const place = ((built - SPIN.toHub) / (SPIN.radials - SPIN.toHub)) * RADIAL_ORDER.length;
    const slot = Math.floor(place);
    const radial = RADIAL_ORDER[slot] ?? 0;
    const part = place - slot;
    const out = part < 0.5 ? part * 2 : (1 - part) * 2;
    return webPoint(web, radialAngle(radial), out * RADIAL_RUN * rimOf(radial));
  }
  const outer = spiral[0] ?? hub;
  if (built < SPIN.toSpiral) {
    return between(hub, outer, (built - SPIN.radials) / (SPIN.toSpiral - SPIN.radials));
  }
  if (built < SPIN.spiral) {
    return along(spiral, (built - SPIN.toSpiral) / (SPIN.spiral - SPIN.toSpiral));
  }
  const inner = spiral.at(-1) ?? hub;
  return between(inner, hub, Math.min((built - SPIN.spiral) / (1 - SPIN.spiral), 1));
}

/** Tears a cell of a web by this damage. At 0, the cell is open: a hole. */
export function tearCell(
  web: Web,
  cell: number,
  damage: number,
  at: Point,
  events: SimEvent[],
): void {
  const torn = web.cells[cell];
  if (torn === undefined || torn.open) return;
  torn.strength = Math.max(torn.strength - damage / WEAVER.cellStrength, 0);
  if (torn.strength > 0) return;
  torn.open = true;
  events.push({ type: "web-torn", id: web.id, cell, x: at.x, y: at.y });
}

/**
 * A finished web catches a stone of Seven: the stone sticks in it and tears its cell a little. A stone in an open cell
 * flies through the hole. A stone that hits the band of a wasp spider bounces back down as a drop. Returns true if a
 * web caught the stone or let it bounce.
 */
export function catchSeed(state: GameState, seed: Seed, events: SimEvent[]): boolean {
  for (const web of state.webs) {
    if (web.built < 1 || !inWeb(web, seed.x, seed.y)) continue;
    const cell = cellAt(web, seed.x);
    const caught = web.cells[cell];
    if (caught?.open !== false) continue;
    if (caught.band) {
      bounce(state, seed, events);
      return true;
    }
    events.push({ type: "web-hit", id: web.id, x: seed.x, y: seed.y });
    tearCell(web, cell, seed.damage, seed, events);
    return true;
  }
  return false;
}

/** A stone bounces off the band of a wasp spider: it flies back down as a drop. */
function bounce(state: GameState, seed: Seed, events: SimEvent[]): void {
  state.drops.push({
    x: seed.x,
    y: seed.y,
    prevX: seed.x,
    prevY: seed.y,
    speedX: 0,
    speedY: -ARGIOPE.bounceSpeed,
    radius: ARGIOPE.bounceRadius,
  });
  events.push({ type: "web-bounce", x: seed.x, y: seed.y });
}

/**
 * The web cell that the beam meets first on its way up from `fromY` at x, and the place where it meets it. A beam that
 * starts in a web meets it at once. Open cells and webs that are not finished let the beam through.
 */
export function webInBeam(
  state: GameState,
  x: number,
  fromY: number,
): { web: Web; cell: number; y: number } | null {
  let found: { web: Web; cell: number; y: number } | null = null;
  for (const web of state.webs) {
    const span = webSpanAt(web, x);
    const cell = cellAt(web, x);
    if (web.built < 1 || span === null || web.cells[cell]?.open !== false) continue;
    if (fromY > span.top) continue;
    const y = Math.max(span.bottom, fromY);
    if (found === null || y < found.y) found = { web, cell, y };
  }
  return found;
}

/** A dead weaver leaves its web: the web tears loose and falls. */
export function dropWeb(state: GameState, id: number): void {
  state.webs = state.webs.filter((web) => web.id !== id);
}

/** The anchor threads go up from the ends of the web to over the top edge of the field. */
export const ANCHOR_TOP = FIELD.height / 2 + 40;
