import { CADDIS as BOSS, CADDIS_PART as PART, type CaddisPartGroup } from "../content/caddis.ts";
import {
  caddisDied,
  clearWater,
  hurtBody,
  hurtPiece,
  isCaddisHarmless,
  isCaddisOpen,
  isCaddisUntouchable,
} from "./caddis.ts";
import {
  caddisOf,
  frontPiece,
  frontRow,
  houseOf,
  isNaked,
  pieceAt,
  tubeRadius,
} from "./caddis-house.ts";
import { isWrapped } from "./cocoons.ts";
import { setState, type Circle, type Point } from "./enemy-helpers.ts";
import type { HitBy } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import type { Caddis, CaddisPart, Enemy, GameState } from "./state.ts";

/**
 * The targets of the Master Builder (`caddis.ts`) besides its head: one for each column of its house. A target is the
 * piece of its column that looks to Seven. When that piece is gone, the target is the soft body in the hole: only there it
 * loses its life. Without a house, the six targets are its soft body, which follows the head as a chain.
 */

/** Adds the columns to the list. They wait until their boss starts. */
export function addCaddisParts(group: CaddisPartGroup, enemies: Enemy[]): void {
  for (let column = 0; column < group.count; column++) {
    enemies.push({
      kind: "caddispart",
      id: enemies.length + 1,
      x: 0,
      y: 2000,
      prevX: 0,
      prevY: 2000,
      hitPoints: PART.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: 0,
      gasTicks: 0,
      column,
      open: false,
      harmless: true,
      tube: null,
      angle: 0,
    });
  }
}

/** A hole is deeper in the tube than the pieces around it. */
const HOLE_DEPTH = 0.3;

/** The state of a column now. */
function stateOf(boss: Caddis, part: CaddisPart): CaddisPart["state"] {
  if (boss.state === "waiting") return "waiting";
  if (isCaddisUntouchable(boss)) return "calm";
  if (isNaked(boss)) return boss.hat === null ? "body" : "hidden";
  return frontPiece(boss, part.column)?.look === null ? "hole" : "piece";
}

/** The part before this one: the head for the first one. With the direction from it to the one before it. */
function leaderOf(state: GameState, boss: Caddis, part: CaddisPart): Point & { angle: number } {
  const before = state.enemies.find(
    (enemy): enemy is CaddisPart => enemy.kind === "caddispart" && enemy.column === part.column - 1,
  );
  return before ?? { x: boss.x, y: boss.y, angle: Math.atan2(-boss.aimY, -boss.aimX) };
}

/** Its soft body without a house: the part follows the one before it, as a link of a chain, and bends in a wave. */
function follow(state: GameState, boss: Caddis, part: CaddisPart, fresh: boolean): void {
  const { naked } = BOSS;
  const leader = leaderOf(state, boss, part);
  const time = state.tick * TICK_SECONDS;
  const phase = time * naked.wavesPerSecond * 2 * Math.PI - part.column * naked.bend;
  const wanted = leader.angle + naked.wave * Math.sin(phase);
  const now = fresh ? wanted : Math.atan2(part.y - leader.y, part.x - leader.x);
  const gap = Math.atan2(Math.sin(wanted - now), Math.cos(wanted - now));
  part.angle = now + gap * Math.min(naked.stiff * TICK_SECONDS, 1);
  const far = part.column === 0 ? naked.neck : naked.apart;
  part.x = leader.x + Math.cos(part.angle) * far;
  part.y = leader.y + Math.sin(part.angle) * far;
}

/** Moves one column for one tick: to its place on the house. */
export function moveCaddisPart(state: GameState, part: CaddisPart): void {
  const boss = caddisOf(state);
  if (boss === undefined) return;
  const before = part.state;
  if (isNaked(boss)) {
    follow(state, boss, part, part.tube !== null);
    part.tube = null;
  } else {
    const house = houseOf(boss);
    const hole = frontPiece(boss, part.column)?.look === null;
    const at = pieceAt(boss, house, frontRow(boss), part.column, hole ? HOLE_DEPTH : 1);
    part.x = at.x;
    part.y = at.y;
    const middle = pieceAt(boss, house, 0, part.column, 0);
    part.tube = { x: middle.x, y: middle.y, radius: tubeRadius(part.column) };
  }
  const now = stateOf(boss, part);
  if (now !== before) setState(part, now);
  part.open = isCaddisOpen(boss);
  part.harmless = now === "hidden" || isCaddisHarmless(boss) || isWrapped(state, boss);
  // Out of sight, it did not move in the picture: the view draws no way to its new place.
  if (before === "waiting") {
    part.prevX = part.x;
    part.prevY = part.y;
  }
}

/** The radius in which a weapon hits a column. */
export function partTarget(part: CaddisPart): number {
  return part.state === "piece" ? PART.piece : PART.soft;
}

/** The tube of its column hurts Seven too. */
export const partTube = (part: CaddisPart): Circle[] => (part.tube === null ? [] : [part.tube]);

/** The part of the damage of a hit on a column that counts. */
export function partDamage(part: CaddisPart, by: HitBy, damage: number): number {
  const { hole, open, naked, blast } = BOSS.damage;
  switch (part.state) {
    case "piece":
      return damage;
    case "hole":
      return damage * (part.open ? open : hole) * (by === "blast" ? blast : 1);
    case "body":
      return damage * (part.open ? open : naked) * (by === "blast" ? blast : 1);
    case "waiting":
    case "calm":
    case "hidden":
      return 0;
  }
}

/** A hit on a column: the piece, or the soft body, loses the life. The target itself is whole again. */
export function hurtPart(
  state: GameState,
  part: CaddisPart,
  before: number,
  events: SimEvent[],
): void {
  const loss = before - part.hitPoints;
  part.hitPoints = PART.hitPoints;
  const boss = caddisOf(state);
  if (boss === undefined || loss <= 0) return;
  if (part.state === "piece") hurtPiece(boss, part.column, loss, events);
  else hurtBody(state, boss, loss, events);
}

/**
 * The columns for one tick (`startAttacks` of the kind): a Master Builder that lost its last life through a column dies
 * here. At the start of a new phase, the water gets clear.
 */
export function clearCaddis(state: GameState, events: SimEvent[]): void {
  const boss = caddisOf(state);
  if (boss === undefined) return;
  if (boss.hitPoints > 0) {
    clearWater(state, events);
    return;
  }
  state.enemies = state.enemies.filter((enemy) => enemy !== boss);
  events.push({ type: "enemy-died", id: boss.id, kind: boss.kind, x: boss.x, y: boss.y });
  caddisDied(state, boss);
}
