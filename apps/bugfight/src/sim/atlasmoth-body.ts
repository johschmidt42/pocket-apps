import { ATLAS_MOTH as BOSS, type AtlasMothPhase, type WingSpec } from "../content/atlasmoth.ts";
import { isShielded } from "./boss.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import type { AtlasMoth, GameState, Side } from "./state.ts";

/**
 * The body of the Atlas Moth (`atlasmoth.ts`): its parts in the field (the thorax, the head, the abdomen and the four
 * wings), the snake heads at the tips of its fore wings, and the damage of a hit. Its parts turn with its aim: at rest its
 * head points down the screen.
 */

/** The Atlas Moth in the field, or undefined. */
export function atlasMothOf(state: GameState): AtlasMoth | undefined {
  return state.enemies.find((enemy): enemy is AtlasMoth => enemy.kind === "atlasmoth");
}

/** The phase of the Atlas Moth now, with its numbers. */
export function atlasMothPhase(boss: AtlasMoth): AtlasMothPhase {
  return BOSS.phases[boss.phase];
}

/** True when the time of the state is over: `seconds` after its start. */
export function after(boss: AtlasMoth, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** The part of the time `seconds` of the state that is over, from 0 to 1. */
export function partOf(boss: AtlasMoth, seconds: number): number {
  return clamp((boss.stateTicks * TICK_SECONDS) / seconds, 0, 1);
}

/**
 * A place of its figure in the field: `x` to its right side and `y` to its back. Its head points along its aim (at rest
 * down the screen), and its right side is then at +x.
 */
export function toField(boss: AtlasMoth, x: number, y: number): Point {
  return {
    x: boss.x - x * boss.aimY - y * boss.aimX,
    y: boss.y + x * boss.aimX - y * boss.aimY,
  };
}

/** True while nothing hurts it: in its entrance, its cries, and while it flies up to its line. */
export function isAtlasMothUntouchable(boss: AtlasMoth): boolean {
  return isShielded(boss) || boss.state === "rising";
}

/** Its weak moments: it lies dazed on the floor, or it shows its snakes there. */
const OPEN: ReadonlySet<AtlasMoth["state"]> = new Set(["displaying", "grounded", "dazed"]);

/** True in a weak moment: its body takes much more damage. */
export function isAtlasMothOpen(boss: AtlasMoth): boolean {
  return OPEN.has(boss.state);
}

/**
 * The damage of a hit: less on a wing (`wingHit`, from the place of the hit in `markHit()`), more in a weak moment.
 * Nothing in its entrance and its cries.
 */
export function atlasMothDamage(boss: AtlasMoth, damage: number): number {
  const onWing = boss.wingHit;
  boss.wingHit = false;
  if (isAtlasMothUntouchable(boss)) return 0;
  const { body, wing, openBody, openWing } = BOSS.damage;
  const open = isAtlasMothOpen(boss);
  if (onWing) return damage * (open ? openWing : wing);
  return damage * (open ? openBody : body);
}

/** Its thorax, its head and its abdomen: its body. A hit there is not a hit on a wing. */
export function bodyCircles(boss: AtlasMoth): Circle[] {
  const { headY, headRadius, tailY, tailRadius } = BOSS.body;
  return [
    { x: boss.x, y: boss.y, radius: BOSS.radius },
    { ...toField(boss, 0, headY), radius: headRadius },
    { ...toField(boss, 0, tailY), radius: tailRadius },
  ];
}

/** A hit at this place: it is on a wing if it is not on the body (`atlasMothDamage()` reads it). */
export function markHit(boss: AtlasMoth, from: Point): void {
  boss.wingHit = !bodyCircles(boss).some(
    (part) => Math.hypot(from.x - part.x, from.y - part.y) < part.radius + 12,
  );
}

/**
 * A point on a wing in the field: at the part `along` of the line from its root to its tip, `behind` field units behind
 * that line. `turn` turns the wing at its root (less than 0: to the head). The left wing is the mirror picture of the right
 * one.
 */
export function alongWing(
  boss: AtlasMoth,
  wing: WingSpec,
  side: Side,
  along: number,
  turn = 0,
  behind = 0,
): Point {
  const angle = wing.angle + turn;
  const reach = wing.length * along;
  const x = wing.rootX + Math.cos(angle) * reach - Math.sin(angle) * behind;
  const y = wing.rootY + Math.sin(angle) * reach + Math.cos(angle) * behind;
  return toField(boss, side * x, y);
}

/** The circles of its four wings where a stone hits them. A striking wing is turned. */
export function wingCircles(boss: AtlasMoth): Circle[] {
  const cobra = cobraPose(boss);
  const circles: Circle[] = [];
  for (const side of [1, -1] as const) {
    const turn = cobra !== null && cobra.side === side ? cobra.turn : 0;
    for (const { along, behind, radius } of BOSS.wingTargets.fore)
      circles.push({ ...alongWing(boss, BOSS.wings.fore, side, along, turn, behind), radius });
    for (const { along, behind, radius } of BOSS.wingTargets.hind)
      circles.push({ ...alongWing(boss, BOSS.wings.hind, side, along, 0, behind), radius });
  }
  return circles;
}

/** The places where a weapon hits it besides its thorax: its head, its abdomen and its wings. */
export function atlasMothTargets(boss: AtlasMoth): Circle[] {
  return [...bodyCircles(boss).slice(1), ...wingCircles(boss)];
}

/**
 * A snake head that rears or strikes now: its side, the turn of its wing from its rest (less than 0: to the head), and how
 * far it rears up, from 0 to 1. `null` while no head rears.
 */
export type CobraPose = { side: Side; turn: number; rear: number };

/** The wing pulls back this far while its head rears up: it gets ready to strike. */
const WIND_UP = 0.2;

/** The snake head that rears or strikes now, or null. */
export function cobraPose(boss: AtlasMoth): CobraPose | null {
  const { cobra } = BOSS;
  const { side } = boss;
  if (boss.state !== "rearing" && boss.state !== "striking" && boss.state !== "recoiling")
    return null;
  switch (boss.state) {
    case "rearing": {
      const rear = smooth(partOf(boss, atlasMothPhase(boss).rearSeconds) / 0.6);
      return { side, turn: WIND_UP * rear, rear };
    }
    case "striking": {
      const part = smooth(partOf(boss, cobra.strikeSeconds));
      return { side, turn: WIND_UP + (boss.turn - WIND_UP) * part, rear: 1 };
    }
    case "recoiling": {
      const back = smooth((boss.stateTicks * TICK_SECONDS - cobra.holdSeconds) / cobra.backSeconds);
      return { side, turn: boss.turn * (1 - back), rear: 1 - back };
    }
  }
}

/** The place of a snake head now: at the tip of its fore wing. */
export function cobraHead(boss: AtlasMoth, pose: CobraPose): Point {
  return alongWing(boss, BOSS.wings.fore, pose.side, 1, pose.turn);
}

/** True while a snake head hurts Seven: in its strike, and while it is out. */
export function isCobraOut(boss: AtlasMoth): boolean {
  if (boss.state === "striking") return true;
  return boss.state === "recoiling" && !after(boss, BOSS.cobra.holdSeconds);
}

/** The parts of its body that hurt Seven besides its thorax: its head, its abdomen, a snake head that strikes. */
export function atlasMothParts(boss: AtlasMoth): Circle[] {
  const parts = bodyCircles(boss).slice(1);
  const pose = cobraPose(boss);
  if (pose !== null && isCobraOut(boss))
    parts.push({ ...cobraHead(boss, pose), radius: BOSS.cobra.headRadius });
  // It lands on the floor with its whole weight.
  if (boss.state === "displaying" && !after(boss, 0.12))
    parts.push({ x: boss.x, y: boss.y, radius: BOSS.display.slamRadius });
  return parts;
}

/** The length of its cry now, or null. */
export function atlasMothCry(boss: AtlasMoth): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/**
 * The turn of a fore wing at its root that points the tip of its snake head to the place `to`, while the moth looks down
 * the screen. The left wing is the mirror picture of the right one.
 */
export function turnTo(boss: AtlasMoth, side: Side, to: Point): number {
  const { angle, rootX, rootY } = BOSS.wings.fore;
  const x = side * (to.x - boss.x) - rootX;
  const y = to.y - boss.y - rootY;
  const wanted = Math.atan2(y, x) - angle;
  const turn = Math.atan2(Math.sin(wanted), Math.cos(wanted));
  return clamp(turn, -BOSS.cobra.mostTurn, BOSS.cobra.mostTurn * 0.4);
}
