import { LEAF_BLADE } from "../content/minibosses.ts";
import { OUT_OF_FIELD, type Heading, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { GameState, LeafBlade } from "./state.ts";

// The leaf blades of the giant leafcutter (`giantcutter.ts`): she throws them in a volley. Each blade flies on an arc
// through the mark at the place of Seven, turns on a little, then flies straight and leaves the field. It spins. See
// `LEAF_BLADE`. A blade moves only in a wave with the group `leafBlades`: the wave of the boss fight has it
// (`BOSS_WAVES`).

/** A wave of the giant leafcutter has no blades at its start: they come when she throws them. */
export function addLeafBlades(): void {
  // Nothing to add.
}

/** The shortest way from the jaws to the mark that the arcs use: a mark right at her jaws would make the arcs tight. */
const LEAST_WAY = 120;

/**
 * The start directions (radians from the straight way) of `count` blades: evenly from `-bend` to `bend`. One blade
 * alone flies straight.
 */
export function bladeBends(count: number, bend: number): number[] {
  if (count < 2) return [0];
  return Array.from({ length: count }, (_, index) => -bend + (2 * bend * index) / (count - 1));
}

/**
 * A new blade from `from` to the mark `to`: it starts `bend` (radians) to the side of the straight way and turns at a
 * fixed rate, so that its arc goes through the mark. It turns on a little past the mark (`overturn`).
 */
export function newLeafBlade(id: number, from: Point, to: Point, bend: number): LeafBlade {
  const way = Math.max(Math.hypot(to.x - from.x, to.y - from.y), LEAST_WAY);
  const straight = Math.atan2(to.y - from.y, to.x - from.x);
  const angle = straight + bend;
  const { speed, overturn } = LEAF_BLADE;
  // On a circle, the way turns by 2 * bend from the start to the mark: the arc is `way * bend / sin(bend)` long.
  const turn = bend === 0 ? 0 : (-2 * speed * Math.sin(bend)) / way;
  return {
    kind: "leafblade",
    id,
    x: from.x,
    y: from.y,
    prevX: from.x,
    prevY: from.y,
    hitPoints: LEAF_BLADE.hitPoints,
    state: "flying",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    speedX: Math.cos(angle) * speed,
    speedY: Math.sin(angle) * speed,
    turn,
    turnLeft: 2 * Math.abs(bend) * (1 + overturn),
    spin: 0,
  };
}

/** Moves a blade for one tick: it turns on its arc while it has turn left, then flies straight. It spins. */
export function moveLeafBlade(blade: LeafBlade): void {
  const step = Math.min(Math.abs(blade.turn) * TICK_SECONDS, blade.turnLeft);
  if (step > 0) {
    const angle = Math.sign(blade.turn) * step;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const speedX = blade.speedX * cos - blade.speedY * sin;
    blade.speedY = blade.speedX * sin + blade.speedY * cos;
    blade.speedX = speedX;
    blade.turnLeft -= step;
  }
  blade.x += blade.speedX * TICK_SECONDS;
  blade.y += blade.speedY * TICK_SECONDS;
  blade.spin += 2 * Math.PI * LEAF_BLADE.spin * TICK_SECONDS * (blade.turn >= 0 ? 1 : -1);
}

/** Its way now: the bot gets out of it. */
export function bladeLine(blade: LeafBlade): Heading {
  const speed = Math.hypot(blade.speedX, blade.speedY);
  return { x: blade.x, y: blade.y, aimX: blade.speedX / speed, aimY: blade.speedY / speed };
}

/** True for a blade out of the field. */
function isOut(blade: LeafBlade): boolean {
  const reach = LEAF_BLADE.radius + OUT_OF_FIELD;
  return (
    Math.abs(blade.x) > FIELD.width / 2 + reach || Math.abs(blade.y) > FIELD.height / 2 + reach
  );
}

/** The blades for one tick (`startAttacks` of the kind "leafblade"): a blade out of the field is gone. */
export function bladesLeave(state: GameState): void {
  state.enemies = state.enemies.filter((enemy) => enemy.kind !== "leafblade" || !isOut(enemy));
}
