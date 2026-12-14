import { DEATHWATCH as BOSS } from "../content/deathwatch.ts";
import { clamp } from "./curves.ts";
import { aimAt, ticksOf, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Deathwatch, DeathwatchPart, GameState } from "./state.ts";

/**
 * The flight of the Deathwatch (`deathwatch.ts`): its pendulum, its ram, and its splinters. The pendulum is a thing with
 * weight: it swings always in the same time, and only its chain gets longer or shorter. So the player learns its way.
 */

const SWING = BOSS.pendulum;

/** The length of the chain after this number of swings. */
export const lengthAfter = (swings: number): number =>
  SWING.lengths[swings % SWING.lengths.length] ?? 640;

/** The angle of the chain (0 is straight down) `part` of a swing after its start, from the side `side`. */
function angleAt(part: number, side: number, wide: number): number {
  return side * SWING.widest * wide * Math.cos(Math.PI * part);
}

/** The place of the disc at this angle of the chain. */
export function discAt(angle: number, length: number): Point {
  return { x: SWING.x + Math.sin(angle) * length, y: SWING.y - Math.cos(angle) * length };
}

/** The place of the disc `ahead` ticks from now. The bot and the marks look ahead with it. */
export function discAhead(disc: DeathwatchPart, ahead: number): Point {
  const ticks = ticksOf(SWING.swingSeconds);
  const now = disc.stateTicks + ahead;
  const more = Math.floor(now / ticks);
  const side = more % 2 === 0 ? disc.side : -disc.side;
  const goal = more === 0 ? disc.length : lengthAfter(disc.swings + more);
  return discAt(angleAt((now % ticks) / ticks, side, disc.wide), goal);
}

/** Its swing gets wide (or narrow) at this speed per second. */
const WIDEN = 0.7;

/** Moves the disc for one tick. `quiet`: the beetle plays dead. Returns true when it swings back. */
export function swingDisc(disc: DeathwatchPart, quiet: boolean): boolean {
  const ticks = ticksOf(SWING.swingSeconds);
  const back = disc.stateTicks >= ticks;
  if (back) {
    disc.stateTicks = 0;
    disc.side = -disc.side;
    disc.swings += 1;
  }
  const goal = quiet ? SWING.quiet.length : lengthAfter(disc.swings);
  const chain = SWING.chainSpeed * TICK_SECONDS;
  disc.length += clamp(goal - disc.length, -chain, chain);
  const wide = quiet ? SWING.quiet.widest : 1;
  disc.wide += clamp(wide - disc.wide, -WIDEN * TICK_SECONDS, WIDEN * TICK_SECONDS);
  disc.turn = angleAt(disc.stateTicks / ticks, disc.side, disc.wide);
  const at = discAt(disc.turn, disc.length);
  disc.x = at.x;
  disc.y = at.y;
  return back;
}

/** The disc of the pendulum, if it is there. */
export function discOf({ enemies }: Pick<GameState, "enemies">): DeathwatchPart | undefined {
  return enemies.find(
    (enemy): enemy is DeathwatchPart => enemy.kind === "deathwatchpart" && enemy.role === "disc",
  );
}

/** The end of its ram: past Seven, but in the field. */
export function ramEnd(boss: Point, seven: Point): Point {
  const { beyond, sideEdge, lowest } = BOSS.ram;
  const far = Math.max(Math.hypot(seven.x - boss.x, seven.y - boss.y), 1);
  const way = { x: (seven.x - boss.x) / far, y: (seven.y - boss.y) / far };
  let long = far + beyond;
  // It stays on its line: an edge makes the way shorter.
  if (way.y < 0) long = Math.min(long, (lowest - boss.y) / way.y);
  if (way.x !== 0) long = Math.min(long, (Math.sign(way.x) * sideEdge - boss.x) / way.x);
  return { x: boss.x + way.x * long, y: boss.y + way.y * long };
}

/** Throws one splinter of oak in a direction (an angle: 0 is to the right). */
export function throwSplinter(
  state: GameState,
  from: Point,
  angle: number,
  { speed, radius }: { speed: number; radius: number },
  look: "splinter" | "wine" = "splinter",
): void {
  state.drops.push({
    x: from.x,
    y: from.y,
    prevX: from.x,
    prevY: from.y,
    speedX: Math.cos(angle) * speed,
    speedY: Math.sin(angle) * speed,
    radius,
    look,
  });
}

/** Throws a fan of splinters at a place. */
export function throwFan(
  state: GameState,
  from: Point,
  to: Point,
  fan: { splinters: number; apart: number; speed: number; radius: number },
): void {
  const middle = Math.atan2(to.y - from.y, to.x - from.x);
  for (let index = 0; index < fan.splinters; index++)
    throwSplinter(state, from, middle + (index - (fan.splinters - 1) / 2) * fan.apart, fan);
}

/** Throws a ring of splinters to all sides. */
export function throwRing(
  state: GameState,
  from: Point,
  count: number,
  first: number,
  splinter: { speed: number; radius: number },
): void {
  for (let index = 0; index < count; index++)
    throwSplinter(state, from, first + (index * 2 * Math.PI) / count, splinter);
}

/** In its flight, it follows Seven on its line for one tick. It bobs up and down: it is heavy. */
export function hoverOver(state: GameState, boss: Deathwatch, top: number): void {
  const { speed, side, bob } = BOSS.hover;
  const step = speed * TICK_SECONDS;
  const x = clamp(state.player.x, -side, side);
  const y = top + bob * Math.sin(boss.stateTicks * 0.05);
  boss.x += clamp((x - boss.x) * 2.4 * TICK_SECONDS, -step, step);
  boss.y += clamp((y - boss.y) * 5 * TICK_SECONDS, -step, step);
  aimAt(boss, state.player);
}

/** The field, less a border: a place for it to fall and to lie. */
export const inside = (x: number, border: number): number =>
  clamp(x, -FIELD.width / 2 + border, FIELD.width / 2 - border);
