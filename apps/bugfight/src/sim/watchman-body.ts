import { WATCHMAN as BOSS, type WatchmanFeeler, type WatchmanPhase } from "../content/watchman.ts";
import { isShielded } from "./boss.ts";
import { clamp, shortestTurn } from "./curves.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import type { GameState, Watchman } from "./state.ts";

/**
 * The body of the Blind Watchman (`watchman.ts`): its parts in the field (his swollen back body, his neck and his head in a
 * line along his aim), his long feelers, his weak moments, and small helpers for his moves.
 */

/** The Watchman in the field, or undefined. */
export function watchmanOf(state: GameState): Watchman | undefined {
  return state.enemies.find((enemy): enemy is Watchman => enemy.kind === "watchman");
}

/** The phase of the Watchman now, with its numbers. */
export function watchmanPhase(boss: Watchman): WatchmanPhase {
  return BOSS.phases[boss.phase];
}

/** True when the time of the state is over: `seconds` after its start. */
export function watchmanAfter(boss: Watchman, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** He turns his head to the direction (`x`, `y`) at most `speed` radians per second. */
export function turnWatchman(boss: Watchman, x: number, y: number, speed: number): void {
  const now = Math.atan2(boss.aimY, boss.aimX);
  const gap = shortestTurn(now, Math.atan2(y, x));
  const angle = now + clamp(gap, -speed * TICK_SECONDS, speed * TICK_SECONDS);
  boss.aimX = Math.cos(angle);
  boss.aimY = Math.sin(angle);
}

/** His way from his place now to a point, for `moveOnWay()`. */
export function setWatchmanWay(boss: Watchman, toX: number, toY: number): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = toX;
  boss.toY = toY;
}

/** True while nothing hurts him and he hurts nobody: in his entrance and his cries. */
export function isWatchmanUntouchable(boss: Watchman): boolean {
  return isShielded(boss) || boss.state === "toppling";
}

/** True in his weak moment: he lies on his back. */
export function isWatchmanOpen(boss: Watchman): boolean {
  return boss.state === "stunned";
}

/** True while his body hurts nobody: in his entrance and his cries, and while he is dizzy or lies on his back. */
export function isWatchmanHarmless(boss: Watchman): boolean {
  return isWatchmanUntouchable(boss) || isWatchmanOpen(boss) || boss.state === "bumped";
}

/** A place on the line through his body, `far` from the middle of his back body along his aim. */
export function onWatchman(boss: Watchman, far: number): Point {
  return { x: boss.x + boss.aimX * far, y: boss.y + boss.aimY * far };
}

/** The middle of his head. */
export function watchmanHead(boss: Watchman): Point {
  return onWatchman(boss, BOSS.body.head);
}

/** The places where a weapon hits him besides his back body: his neck and his head. */
export function watchmanTargets(boss: Watchman): Circle[] {
  const { neck, neckRadius, headRadius } = BOSS.body;
  return [
    { ...onWatchman(boss, neck), radius: neckRadius },
    { ...watchmanHead(boss), radius: headRadius },
  ];
}

/**
 * The joints of one of his feelers in the field, from its root to its tip. The figure (`models/watchman.ts`) puts its pieces
 * at the same places: each piece turns by `bend` more than the one before it.
 */
export function watchmanFeeler(boss: Watchman, side: "right" | "left"): Point[] {
  const { parts, long, rootX, rootY } = BOSS.feelers;
  const { root, bend } = boss[side];
  const across = side === "right" ? rootX : -rootX;
  // The right side of the figure is at (-aimY, aimX): it looks down the screen at the player.
  const at = {
    x: boss.x + boss.aimX * rootY - boss.aimY * across,
    y: boss.y + boss.aimY * rootY + boss.aimX * across,
  };
  let angle = Math.atan2(boss.aimY, boss.aimX) + root;
  const joints = [{ ...at }];
  for (let part = 0; part < parts; part++) {
    at.x += Math.cos(angle) * long;
    at.y += Math.sin(angle) * long;
    joints.push({ ...at });
    angle += bend;
  }
  return joints;
}

/** True while his feelers hurt: they search, and they are out. */
export function areFeelersOut(boss: Watchman): boolean {
  return boss.state === "groping" && watchmanAfter(boss, BOSS.grope.readySeconds);
}

/** True while the crystals of this burst stand out of the floor and hurt. */
export function isBurstUp(burst: { ticks: number }): boolean {
  return burst.ticks <= 0;
}

/** The parts that hurt Seven besides his back body: his neck, his head, his feelers in a search, and the crystals of his echo. */
export function watchmanParts(boss: Watchman): Circle[] {
  const { hurtsFrom, radius } = BOSS.feelers;
  const feelers = areFeelersOut(boss)
    ? [...watchmanFeeler(boss, "right"), ...watchmanFeeler(boss, "left")]
        .filter((_, index) => index % (BOSS.feelers.parts + 1) >= hurtsFrom)
        .map((joint) => ({ ...joint, radius }))
    : [];
  const bursts = boss.bursts
    .filter(isBurstUp)
    .map(({ x, y }) => ({ x, y, radius: BOSS.echo.burstRadius }));
  return [...watchmanTargets(boss), ...feelers, ...bursts];
}

/** True for a hit that glances off his hard head: he runs. */
export function watchmanSparks(boss: Watchman): boolean {
  return boss.state === "charging";
}

/** The damage of a hit: less while he runs, much more while he lies on his back. */
export function watchmanDamage(boss: Watchman, damage: number): number {
  if (isWatchmanUntouchable(boss)) return 0;
  if (isWatchmanOpen(boss)) return damage * BOSS.damage.open;
  return damage * (watchmanSparks(boss) ? BOSS.damage.charge : BOSS.damage.body);
}

/** The length of his cry now, or null. */
export function watchmanCry(boss: Watchman): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  if (boss.state === "raging") return BOSS.rageSeconds;
  return boss.state === "toppling" ? BOSS.rampage.screamSeconds : null;
}

/** How high his front feet are now, from 0 to 1: they rise slowly before each stomp, and slam down fast. */
export function watchmanRise(boss: Watchman): number {
  const { stomps, rings, ringEverySeconds } = watchmanPhase(boss);
  const stomping = boss.state === "stomping";
  if (!stomping && boss.state !== "echoing") return 0;
  if (boss.fired >= (stomping ? stomps : rings)) return 0;
  const { upSeconds } = stomping ? BOSS.stomp : BOSS.echo;
  const next = upSeconds + (stomping ? upSeconds : ringEverySeconds) * boss.fired;
  const left = next - boss.stateTicks * TICK_SECONDS;
  const up = clamp(1 - (left - 0.12) / (Math.min(upSeconds, 0.6) - 0.12), 0, 1);
  return up * up * (3 - 2 * up) * clamp(left / 0.12, 0, 1);
}

/** The angle from his aim to a point, seen from the root of his feelers: more than 0 is to the left of his way. */
function angleTo(boss: Watchman, at: Point): number {
  const root = onWatchman(boss, BOSS.feelers.rootY);
  return shortestTurn(Math.atan2(boss.aimY, boss.aimX), Math.atan2(at.y - root.y, at.x - root.x));
}

/** How far his search is now: the turn of his feelers from the middle, and how fast it changes, both from -1 to 1. */
export function sweepOf(boss: Watchman): { turn: number; swing: number } {
  const { readySeconds, sweepSeconds } = BOSS.grope;
  const seconds = Math.max(boss.stateTicks * TICK_SECONDS - readySeconds, 0);
  const phase = (seconds / sweepSeconds) * Math.PI;
  const side = boss.attacks % 2 === 0 ? 1 : -1;
  return { turn: Math.cos(phase) * side, swing: -Math.sin(phase) * side };
}

/**
 * His feelers in a search: side by side they sweep from one side to the other one. As scissors, they close from both sides
 * and open again. The tips drag behind.
 */
export function searchFeelers(boss: Watchman): [right: WatchmanFeeler, left: WatchmanFeeler] {
  const { turn, swing } = sweepOf(boss);
  if (watchmanPhase(boss).scissors) {
    const { open, close } = BOSS.scissors;
    const root = close + (open - close) * turn * turn;
    // More than 0 while they close.
    const bend = turn * swing * -0.05;
    return [
      { root, bend },
      { root: -root, bend: -bend },
    ];
  }
  const middle = turn * BOSS.grope.wide;
  // The two feelers keep a gap between them.
  return [
    { root: middle + 0.2, bend: -swing * 0.05 },
    { root: middle - 0.2, bend: -swing * 0.05 },
  ];
}

/** The wanted pose of both feelers. `root` turns more than 0 to the left (counter-clockwise), also for the right one. */
function wantedFeelers(
  boss: Watchman,
  time: number,
): [right: WatchmanFeeler, left: WatchmanFeeler] {
  const idle = 0.1 * Math.sin(time * 1.7);
  /** The two feelers as mirror pictures: `open` to the outside, and the bend back. */
  const mirrored = (open: number, bend: number): [WatchmanFeeler, WatchmanFeeler] => [
    { root: open, bend },
    { root: -open, bend: -bend },
  ];
  switch (boss.state) {
    case "waiting":
    case "entering":
      // They rest around his body.
      return mirrored(1.15, 0.24);
    case "noticing":
    case "listening":
    case "charging":
    case "stomping": {
      // They point at the noise: straight, close together. While he only listens for it, they search.
      if (boss.heard === null) return mirrored(0.5 + 0.35 * Math.sin(time * 6), 0.03);
      const turn = clamp(angleTo(boss, boss.heard), -1.5, 1.5);
      const shake = 0.05 * Math.sin(time * 31);
      return [
        { root: turn + 0.13 + shake, bend: -0.022 },
        { root: turn - 0.13 + shake, bend: 0.022 },
      ];
    }
    case "roaring":
    case "raging":
    case "toppling":
      return mirrored(0.85 + 0.16 * Math.sin(time * 27), -0.05);
    case "groping":
      return searchFeelers(boss);
    case "bumped":
      return mirrored(1.2 + 0.2 * Math.sin(time * 9), 0.12);
    case "stunned":
      // They lie in a tangle.
      return [
        { root: 0.7 + 0.12 * Math.sin(time * 5), bend: -0.4 },
        { root: -0.35 + 0.12 * Math.sin(time * 4.3), bend: 0.46 },
      ];
    case "echoing":
      return mirrored(0.62, -0.03);
    case "braking":
    case "standing":
    case "returning":
      return mirrored(0.55 + idle, 0.075 + 0.02 * Math.sin(time * 2.3));
  }
}

/** Moves his feelers softly to their wanted pose. In a search, they follow it at once: the danger is where they are. */
export function moveFeelers(boss: Watchman, tick: number): void {
  const [right, left] = wantedFeelers(boss, tick * TICK_SECONDS);
  const part = Math.min(BOSS.feelers.follow * TICK_SECONDS, 1);
  for (const [now, wanted] of [
    [boss.right, right],
    [boss.left, left],
  ] as const) {
    now.root += (wanted.root - now.root) * part;
    now.bend += (wanted.bend - now.bend) * part;
  }
}
