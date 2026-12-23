import {
  GREEN_KNIGHT as BOSS,
  KNIGHT_PLATES,
  type KnightPlateName,
} from "../content/greenknight.ts";
import type { Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import {
  isKnightUntouchable,
  isSwordOut,
  knightPlatePlace,
  nearestPlate,
  swordCircles,
} from "./greenknight-body.ts";
import type { GreenKnight, KnightPlate } from "./state.ts";

// The armor of the Green Knight: which plate a hit finds, how much of the hit goes through, and how a plate cracks and breaks
// off. His moves are in `greenknight.ts`. See `GREEN_KNIGHT` in `content/greenknight.ts`.

const whole = (): KnightPlate => ({ wear: 0, broken: false });

/** Five whole plates. */
export function newKnightPlates(): Record<KnightPlateName, KnightPlate> {
  return { helm: whole(), collar: whole(), right: whole(), left: whole(), croup: whole() };
}

/** The states in which he is open: he fell, his sword bounced off, or he has no breath left. */
const WEAK: ReadonlySet<GreenKnight["state"]> = new Set(["fallen", "reeling", "kneeling"]);

/** True in his weak moments. */
export function isKnightWeak(boss: GreenKnight): boolean {
  return WEAK.has(boss.state);
}

/** The state of a plate for the picture: 0 whole, 1 and 2 cracked, 3 gone. */
export function plateStage(boss: GreenKnight, name: KnightPlateName): number {
  const { wear, broken } = boss.plates[name];
  if (broken) return 3;
  const part = wear / BOSS.plates[name].hitPoints;
  if (part >= 0.66) return 2;
  return part >= 0.3 ? 1 : 0;
}

/** The part of the damage of a hit on this part of him now. */
export function knightFactor(boss: GreenKnight, part: GreenKnight["hitPart"]): number {
  const { damage } = BOSS;
  if (isKnightUntouchable(boss)) return 0;
  if (boss.air > 0.35) return damage.air;
  if (part === "sword") return damage.sword;
  if (isKnightWeak(boss)) return damage.weak;
  const covered = boss.plates[part].broken ? damage.bare : damage.plate;
  if (boss.state === "riding" && part !== "helm" && part !== "collar") return damage.behind;
  if (boss.state === "returning") return Math.max(covered, damage.tired);
  if (boss.state === "singing" && part !== "helm") return Math.max(covered, damage.song);
  return covered;
}

/** A weapon hits him at the place `from`: the part there gets the hit. It comes just before the damage. */
export function hitKnight(boss: GreenKnight, from: Point, damage: number): void {
  boss.hitForce = damage;
  const blade =
    isSwordOut(boss) &&
    swordCircles(boss).some(({ x, y, radius }) => Math.hypot(from.x - x, from.y - y) < radius + 14);
  boss.hitPart = blade ? "sword" : nearestPlate(boss, from);
}

/** The damage that he takes from the last hit (`hitKnight()` came before). */
export function greenKnightDamage(boss: GreenKnight, damage: number): number {
  return damage * knightFactor(boss, boss.hitPart);
}

/** True while the last hit found iron: it makes sparks. */
export function greenKnightSparks(boss: GreenKnight): boolean {
  return !isKnightUntouchable(boss) && knightFactor(boss, boss.hitPart) <= BOSS.damage.air;
}

/** The number of the plates that he still wears. */
export function knightPlatesLeft(boss: GreenKnight): number {
  return KNIGHT_PLATES.filter((name) => !boss.plates[name].broken).length;
}

/** A plate breaks off: a loud moment. It stays off for the whole fight. */
export function breakKnightPlate(
  boss: GreenKnight,
  name: KnightPlateName,
  events: SimEvent[],
): void {
  const plate = boss.plates[name];
  if (plate.broken) return;
  plate.broken = true;
  events.push({
    type: "greenknight-plate",
    ...knightPlatePlace(boss, name),
    plate: name,
    angle: Math.atan2(boss.aimY, boss.aimX),
  });
}

/**
 * The last hit wears the plate that it found. It never takes the hit away from his body. A hit on his blade counts for the
 * parry.
 */
export function wearKnight(boss: GreenKnight, events: SimEvent[]): void {
  const force = boss.hitForce;
  boss.hitForce = 0;
  if (force <= 0 || isKnightUntouchable(boss)) return;
  if (boss.hitPart === "sword") {
    if (boss.state !== "stuck") boss.parried += force;
    return;
  }
  const name = boss.hitPart;
  const plate = boss.plates[name];
  if (plate.broken) return;
  const before = plateStage(boss, name);
  plate.wear += force;
  if (plate.wear >= BOSS.plates[name].hitPoints) {
    breakKnightPlate(boss, name, events);
    return;
  }
  if (plateStage(boss, name) > before)
    events.push({ type: "greenknight-crack", ...knightPlatePlace(boss, name) });
}
