import { THORN_KING as BOSS } from "../content/thornking.ts";
import { createPilot, type Danger, isUnderTarget, LOOK_STEP, near } from "./bot-pilot.ts";
import { clamp } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import { PLAYER_HIT_RADIUS, type GameState, type ThornKing } from "./state.ts";
import {
  isRakeSet,
  isThornDug,
  isThornUntouchable,
  isThornWeak,
  laneLength,
  onThornLane,
  rollsIn,
  thornKingBodies,
  thornKingOf,
  thornKingTargets,
  thornNose,
  thornRollSpeed,
} from "./thornking-body.ts";

/**
 * How the bot (`bot.ts`) fights the Thorn King: it tickles his nose while he sniffs, it lures his ball over the rake, it gets
 * out of the lane of his ball and off his marks, and it flies under him in his weak moments, as a player does.
 */

/** The bot keeps this far more from each danger than it must. */
const MARGIN = 8;
/** The bot fights from this height. */
const LOW = -320;

const KEEP = PLAYER_HIT_RADIUS + MARGIN;

/** His ball: it passes along its lane to the next edge. */
function ballDanger(boss: ThornKing): Danger | null {
  const { lane } = boss;
  const starts = rollsIn(boss);
  if (lane === null || starts === null) return null;
  const rollSpeed = thornRollSpeed(boss);
  const done = onThornLane(lane, boss).along;
  const long = laneLength(lane) + BOSS.ball.radius + KEEP;
  return (at, seconds) => {
    if (seconds < starts - LOOK_STEP) return false;
    const { along, across } = onThornLane(lane, at);
    const ahead = along - done - rollSpeed * Math.max(seconds - starts, 0);
    const reach = BOSS.ball.radius + KEEP;
    return (
      across < reach && along < long && ahead > -reach && ahead < reach + rollSpeed * LOOK_STEP
    );
  };
}

/** His body where it is, and where it is soon. */
function bodyDanger(boss: ThornKing): Danger | null {
  if (isThornUntouchable(boss) || boss.state === "rolling") return null;
  const speed = {
    x: (boss.x - boss.prevX) / TICK_SECONDS,
    y: (boss.y - boss.prevY) / TICK_SECONDS,
  };
  const more = isThornDug(boss) ? 34 : 0;
  const circles = thornKingBodies({ ...boss, husks: [] });
  return (at, seconds) =>
    circles.some(({ x, y, radius }) =>
      near(at, { x: x + speed.x * seconds, y: y + speed.y * seconds }, radius + KEEP + more),
    );
}

/** All that can hit the bot soon. */
function dangersOf(state: GameState, boss: ThornKing): Danger[] {
  const dangers: Danger[] = [];
  for (const danger of [ballDanger(boss), bodyDanger(boss)])
    if (danger !== null) dangers.push(danger);
  for (const husk of boss.husks) {
    const left = (husk.all - husk.ticks) * TICK_SECONDS;
    const mark = { x: husk.toX, y: husk.toY };
    dangers.push(
      (at, seconds) =>
        seconds > left - 0.1 && seconds < left + 0.2 && near(at, mark, BOSS.heave.burst + KEEP),
    );
  }
  for (const drop of state.drops) {
    const keep = drop.radius + KEEP;
    dangers.push((at, seconds) =>
      near(at, { x: drop.x + drop.speedX * seconds, y: drop.y + drop.speedY * seconds }, keep),
    );
  }
  return dangers;
}

/** The place behind the rake: from here, the lane of his ball leads over its teeth. */
function behindRake(boss: ThornKing): Point | null {
  const { rake } = boss;
  if (!isRakeSet(boss)) return null;
  const far = Math.hypot(rake.x - boss.x, rake.y - boss.y);
  const behind = {
    x: rake.x + ((rake.x - boss.x) / far) * 190,
    y: rake.y + ((rake.y - boss.y) / far) * 190,
  };
  return Math.abs(behind.x) < 730 && Math.abs(behind.y) < 400 ? behind : null;
}

/** The place where the bot wants to be. */
function goalOf(state: GameState, boss: ThornKing): Point {
  const { player } = state;
  const help = state.loot.find(({ kind }) => kind === "drop");
  if (help !== undefined) return { x: help.x, y: Math.max(help.y, LOW) };
  const next = boss.next === "ball" && boss.bounces >= 0;
  if (
    next &&
    (boss.state === "crawling" || boss.state === "curling" || boss.state === "bouncing")
  ) {
    const behind = behindRake(boss);
    if (behind !== null) return behind;
  }
  if (boss.state === "rolling" || boss.state === "bouncing")
    return { x: clamp(player.x, -500, 500), y: -230 };
  // His crown is low: the bot flies to the other side. Else it shoots at it from below.
  if (isThornDug(boss) && boss.y < -40) return { x: boss.x > 0 ? -480 : 480, y: LOW };
  if (isThornWeak(boss)) return { x: clamp(boss.x, -720, 720), y: Math.min(LOW, boss.y - 300) };
  const nose = thornNose(boss);
  return { x: clamp(nose.x, -720, 720), y: LOW };
}

/** What the bot does: where it flies, and if it fires. */
export type ThornKingPlan = Point & { fire: boolean };

/** Makes the part of a bot that fights the Thorn King. It returns `undefined` without him. */
export function createThornKingPilot(): (state: GameState) => ThornKingPlan | undefined {
  const pilot = createPilot<ThornKing>({
    bossOf: thornKingOf,
    goalOf,
    dangersOf,
    reaches: [60, 130, 220, 340],
    ahead: 0.54,
    lookSeconds: 0.2,
    // It looks again when he does something new, and when the lane of his ball is fixed.
    doing: (_state, boss) => {
      const locked = boss.state === "curling" && (rollsIn(boss) ?? 1) <= BOSS.ball.lockSeconds;
      return `${boss.state}-${String(locked)}-${String(boss.bounces)}`;
    },
  });
  return (state) => {
    const boss = thornKingOf(state);
    const place = pilot(state);
    if (boss === undefined || place === undefined) return undefined;
    return { ...place, fire: isUnderTarget(state, thornKingTargets(boss), "thornking") };
  };
}
