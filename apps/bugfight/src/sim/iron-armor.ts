import { IRON_PLATES, IRON_WOODLOUSE as BOSS, ironPlatePlaces } from "../content/ironwoodlouse.ts";
import { isShielded } from "./boss.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import type { GameState, IronPlate, IronWoodlouse } from "./state.ts";

// The armor of the Iron Woodlouse: where its seven plates are now, which one a hit finds, how much of the hit goes through,
// and how a plate wears and breaks off. Its moves are in `ironwoodlouse.ts`. See `IRON_WOODLOUSE` in
// `content/ironwoodlouse.ts`.

/** Seven new plates. */
export function newPlates(): IronPlate[] {
  return Array.from({ length: IRON_PLATES }, () => ({ wear: 0, broken: false, away: false }));
}

/** True while it is rolled up: its ball is one circle. */
export function isIronBall(boss: IronWoodlouse): boolean {
  return boss.curl > 0.5;
}

/** The places of its plates in the field, from the head to the tail. */
export function plateCircles(boss: IronWoodlouse): Circle[] {
  return ironPlatePlaces(boss).map(({ x, y, radius }) => ({
    x: boss.x + x * boss.aimX - y * boss.aimY,
    y: boss.y + x * boss.aimY + y * boss.aimX,
    radius,
  }));
}

/** The circles of its body besides the one of its middle: none while it is a ball. */
export function ironParts(boss: IronWoodlouse): Circle[] {
  return isIronBall(boss) ? [] : plateCircles(boss);
}

/** The radius of the circle in its middle: small while its plates stand side by side. */
export function ironRadius(boss: IronWoodlouse): number {
  return BOSS.radius + (BOSS.wall.radius - BOSS.radius) * boss.spread;
}

/** True while nothing can hurt it: in its entrance, its cries, and high in the air. */
export function isIronUntouchable(boss: IronWoodlouse): boolean {
  return isShielded(boss) || boss.state === "rising" || boss.air > 0.25;
}

/** The states in which the gaps between its plates are open. */
const OPEN: ReadonlySet<IronWoodlouse["state"]> = new Set([
  "turning",
  "homing",
  "dizzy",
  "rearing",
  "slamming",
  "spiking",
  "retreating",
  "straining",
  "choking",
  "cooling",
]);

/** True while the gaps between its plates are open: its weak moments. */
export function isIronOpen(boss: IronWoodlouse): boolean {
  return !isIronUntouchable(boss) && (OPEN.has(boss.state) || boss.openTicks > 0);
}

/** True for a plate that is soft after the moult: the back half is the larger one. */
export function isSoftPlate(boss: IronWoodlouse, plate: number): boolean {
  if (boss.soft === "none") return false;
  return boss.soft === "front" ? plate < IRON_PLATES / 2 - 1 : plate >= IRON_PLATES / 2 - 1;
}

/** How soft its soft half still is: 1 just after the moult, 0 when it is hard again. */
export function softness(boss: IronWoodlouse): number {
  return boss.soft === "none" ? 0 : boss.softTicks / ticksOf(BOSS.moult.softSeconds);
}

/** True for a place where its body is bare: the plate is broken, or it flies as a disc. */
export function isBare(plate: IronPlate | undefined): boolean {
  return plate !== undefined && (plate.broken || plate.away);
}

/** The part of the damage of a hit on one of its plates, when no gap is open. */
function factorOf(boss: IronWoodlouse, plate: number): number {
  const { closed, bare, soft, hardening, hot } = BOSS.damage;
  const drinks = boss.state === "drinking" || boss.state === "bending";
  let factor = isBare(boss.plates[plate]) ? bare : closed;
  if (isSoftPlate(boss, plate))
    factor = Math.max(factor, hardening + (soft - hardening) * softness(boss));
  // Its wet face.
  if (drinks && plate < 2) factor = Math.max(factor, bare);
  if (boss.heat > 0.5) factor = Math.max(factor, hot);
  return factor;
}

/** How good a target one of its plates is now, for the bot: the part of a hit that goes in, and its cracks. */
export function plateValue(boss: IronWoodlouse, plate: number): number {
  const wears =
    boss.phase >= 2 && !isSoftPlate(boss, plate) && platesLeft(boss) > BOSS.plates.least;
  const wear = wears ? (boss.plates[plate]?.wear ?? 0) / BOSS.plates.hitPoints : 0;
  return factorOf(boss, plate) + 0.4 * wear;
}

/** The part of the damage of the last hit that it takes. */
function hitFactor(boss: IronWoodlouse): number {
  if (isIronUntouchable(boss)) return 0;
  if (isIronOpen(boss) || boss.hitJoint) return BOSS.damage.open;
  if (!isIronBall(boss)) return factorOf(boss, boss.hitPlate);
  // The ball turns: a hit finds each plate once in a while.
  const sum = boss.plates.reduce((all, _, plate) => all + factorOf(boss, plate), 0);
  return sum / boss.plates.length;
}

/** A weapon hits it at the place `from`: the plate there gets the hit. It comes just before the damage. */
export function hitIron(boss: IronWoodlouse, from: Point, damage: number): void {
  boss.hitForce = damage;
  boss.hitJoint = false;
  if (isIronBall(boss)) {
    boss.hitPlate = Math.floor(Math.abs(boss.x + 2 * boss.y) / 60) % IRON_PLATES;
    return;
  }
  const places = plateCircles(boss);
  const far = places.map(({ x, y }) => Math.hypot(from.x - x, from.y - y));
  boss.hitPlate = far.indexOf(Math.min(...far));
  const place = places[boss.hitPlate];
  if (boss.spread > 0.6 && place !== undefined)
    boss.hitJoint = Math.abs(from.x - place.x) > BOSS.wall.gap / 2 - BOSS.wall.joint;
}

/** The damage that it takes from the last hit (`hitIron()` came before). */
export function ironDamage(boss: IronWoodlouse, damage: number): number {
  return damage * hitFactor(boss);
}

/** True while the last hit found closed iron: it makes sparks. */
export function ironSparks(boss: IronWoodlouse): boolean {
  return !isIronUntouchable(boss) && hitFactor(boss) <= BOSS.damage.hot;
}

/** The number of the plates that are still on it, or fly as discs. */
export function platesLeft(boss: IronWoodlouse): number {
  return boss.plates.filter(({ broken }) => !broken).length;
}

/** The stage of the cracks of a plate: 0 (whole) to 3 (nearly broken). */
export function cracksOf(plate: IronPlate): number {
  return Math.min(Math.floor((plate.wear / BOSS.plates.hitPoints) * 4), 3);
}

/** A plate breaks off for the whole fight, if enough of them are left. Returns true if it did. */
export function breakPlate(
  boss: IronWoodlouse,
  plate: IronPlate,
  at: Point,
  events: SimEvent[],
): boolean {
  if (plate.broken || platesLeft(boss) <= BOSS.plates.least) return false;
  plate.broken = true;
  plate.away = false;
  events.push({ type: "iron-break", x: at.x, y: at.y });
  return true;
}

/**
 * The last hit wears the plate that it found, from phase 2 on: only closed iron wears, a hit in a gap goes into the body. It
 * never takes the hit away from the body. A coat on the stones helps: iron does not burn, but it wears faster.
 */
export function wearPlate(state: GameState, boss: IronWoodlouse, events: SimEvent[]): void {
  const force = boss.hitForce;
  boss.hitForce = 0;
  const plate = boss.plates[boss.hitPlate];
  if (plate === undefined || force <= 0 || boss.phase < 2 || isBare(plate)) return;
  if (isIronUntouchable(boss) || isIronOpen(boss) || boss.hitJoint) return;
  if (isSoftPlate(boss, boss.hitPlate)) return;
  const { hitPoints, coat, wall } = BOSS.plates;
  const before = cracksOf(plate);
  const helped = state.player.coat === "none" ? 1 : coat;
  plate.wear += force * helped * (boss.spread > 0.6 ? wall : 1);
  const at = isIronBall(boss) ? boss : (plateCircles(boss)[boss.hitPlate] ?? boss);
  if (plate.wear >= hitPoints) {
    if (!breakPlate(boss, plate, at, events)) plate.wear = hitPoints - 1;
    return;
  }
  if (cracksOf(plate) > before)
    events.push({ type: "iron-crack", x: at.x, y: at.y, part: plate.wear / hitPoints });
}
