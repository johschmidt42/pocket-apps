import {
  GREEN_KNIGHT as BOSS,
  KNIGHT_PLATES,
  type KnightPlateName,
} from "../content/greenknight.ts";
import { isShielded } from "./boss.ts";
import type { Circle, Point } from "./enemy-helpers.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { GameState, GreenKnight, KnightLane } from "./state.ts";

// The body of the Green Knight (`greenknight.ts`): the circles of his body, his lances and his sword, the lane of his ride and
// the arc of his sword. The sim, the bot and the view read them.

const { sword: SWORD, lance: LANCE } = BOSS;

/** The Green Knight of the fight, if there is one. */
export function greenKnightOf(state: GameState): GreenKnight | undefined {
  return state.enemies.find((enemy): enemy is GreenKnight => enemy.kind === "greenknight");
}

/** The point `along` his axis (more: to his head) and `across` it (more: to his left). */
export function knightPoint(
  { x, y, aimX, aimY }: Pick<GreenKnight, "x" | "y" | "aimX" | "aimY">,
  along: number,
  across = 0,
): Point {
  return { x: x + aimX * along - aimY * across, y: y + aimY * along + aimX * across };
}

/** The front of his head. */
export function knightHead(boss: GreenKnight): Point {
  return knightPoint(boss, BOSS.body[0]?.along ?? 0);
}

/** The circles of his body, from his head to his tail. */
export function knightBody(boss: GreenKnight): Circle[] {
  return BOSS.body.map(({ along, radius }) => ({ ...knightPoint(boss, along), radius }));
}

/** The circles of his two lances, as far as they hurt in a ride. */
function lanceCircles(boss: GreenKnight): Circle[] {
  const head = BOSS.body[0]?.along ?? 0;
  return [0.4, 0.7, 1].flatMap((part) =>
    [-1, 1].map((side) => ({
      ...knightPoint(boss, head + LANCE.hurts * part, side * LANCE.apart),
      radius: LANCE.radius,
    })),
  );
}

/** The circles of the blade of his sword. */
export function swordCircles(boss: GreenKnight): Circle[] {
  const count = 5;
  return Array.from({ length: count }, (_, index) => ({
    ...knightPoint(boss, -(SWORD.from + ((SWORD.to - SWORD.from) * index) / (count - 1))),
    radius: SWORD.radius,
  }));
}

/** True while his blade is in the fight: a stone finds it. */
export function isSwordOut(boss: GreenKnight): boolean {
  return boss.state === "winding" || boss.state === "swinging" || boss.state === "stuck";
}

/** True while he is out of the picture, high over the field: no weapon reaches him. */
export function isKnightAloft(boss: GreenKnight): boolean {
  return boss.air > 0.8;
}

/** True while nothing hurts him: in his entrance, his salute before the fight, his cries, and out of the picture. */
export function isKnightUntouchable(boss: GreenKnight): boolean {
  return isShielded(boss) || boss.state === "greeting" || isKnightAloft(boss);
}

/** True while his body does not hurt Seven: also from the start of a leap on, and while he turns over in the air. */
export function isKnightHarmless(boss: GreenKnight): boolean {
  if (boss.state === "hopping" || boss.state === "tumbling") return true;
  const rises = boss.state === "soaring" && !hasShadowStopped(boss);
  return isKnightUntouchable(boss) || rises || boss.air > 0.35;
}

/** The length of his cry now, or null. */
export function greenKnightCry(boss: GreenKnight): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/** The parts of his body that hurt Seven: his body, his lances in a ride, his blade in a swing, and the shock of a landing. */
export function greenKnightBodies(boss: GreenKnight): Circle[] {
  const body = knightBody(boss);
  if (boss.state === "riding") return [...body, ...lanceCircles(boss)];
  if (boss.state === "swinging") return [...body, ...swordCircles(boss)];
  if (boss.state === "landed" && boss.stateTicks <= 2)
    return [...body, { x: boss.x, y: boss.y, radius: BOSS.leap.radius }];
  return body;
}

/** The parts of his body that a weapon hits: his body, and his blade while it is in the fight. */
export function greenKnightTargets(boss: GreenKnight): Circle[] {
  return isSwordOut(boss) ? [...knightBody(boss), ...swordCircles(boss)] : knightBody(boss);
}

/** The places of his plates in the field. */
export function knightPlatePlace(boss: GreenKnight, name: KnightPlateName): Point {
  const { along, across } = BOSS.plates[name];
  return knightPoint(boss, along, across);
}

/** The plate nearest to a place. */
export function nearestPlate(boss: GreenKnight, at: Point): KnightPlateName {
  let best: KnightPlateName = "collar";
  let least = Infinity;
  for (const name of KNIGHT_PLATES) {
    const place = knightPlatePlace(boss, name);
    const far = Math.hypot(place.x - at.x, place.y - at.y);
    if (far >= least) continue;
    least = far;
    best = name;
  }
  return best;
}

/** How far a place is from the middle line of a lane, and how far along it (from its start). */
export function onLane(lane: KnightLane, at: Point): { along: number; across: number } {
  const dx = at.x - lane.x;
  const dy = at.y - lane.y;
  return {
    along: dx * lane.aimX + dy * lane.aimY,
    across: Math.abs(dx * lane.aimY - dy * lane.aimX),
  };
}

/** The seconds until his ride starts: the rest of its warning. 0 while he rides. Null when no ride comes now. */
export function rideIn(boss: GreenKnight): number | null {
  if (boss.lane === null) return null;
  if (boss.state === "leveling")
    return Math.max(BOSS.phases[boss.phase].levelSeconds - boss.stateTicks * TICK_SECONDS, 0);
  return boss.state === "riding" ? 0 : null;
}

/** The line of his ride while it comes or runs: the bot gets out of it. Null at other times. */
export function greenKnightLine(boss: GreenKnight) {
  return rideIn(boss) === null ? null : boss.lane;
}

/** The warning of his swing now: the first one is longer than the next ones. */
export function windSecondsOf(boss: GreenKnight): number {
  const { swings, windSeconds } = BOSS.phases[boss.phase];
  return boss.swingsLeft >= swings - 1 ? windSeconds : SWORD.againSeconds;
}

/** The turn of his body from the middle of the arc at the part `part` (0 to 1) of his swing. */
export function swingAngle(boss: GreenKnight, part: number): number {
  return boss.side * SWORD.arc * (2 * part - 1);
}

/** The place of his landing is fixed: his shadow stands still. */
export function hasShadowStopped(boss: GreenKnight): boolean {
  if (boss.state !== "soaring") return false;
  const { upSeconds } = BOSS.leap;
  return boss.stateTicks >= ticksOf(upSeconds + BOSS.phases[boss.phase].huntSeconds);
}

/** The seconds until he lands, or null when he is not up in the air. */
export function landsIn(boss: GreenKnight): number | null {
  if (boss.state !== "soaring") return null;
  const { upSeconds, stopSeconds } = BOSS.leap;
  const all = upSeconds + BOSS.phases[boss.phase].huntSeconds + stopSeconds;
  return Math.max(all - boss.stateTicks * TICK_SECONDS, 0);
}

/** True if a place is in the field, at least `inside` from its edges. */
export function isInField({ x, y }: Point, inside = 0): boolean {
  return Math.abs(x) < FIELD.width / 2 - inside && Math.abs(y) < FIELD.height / 2 - inside;
}
