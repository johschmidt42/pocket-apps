import { IRON_PART, IRON_WOODLOUSE as BOSS } from "../content/ironwoodlouse.ts";
import { createPilot, type Danger, LOOK_STEP, lookTimes, near } from "./bot-pilot.ts";
import { clamp } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import { isIronBall, plateCircles, plateValue } from "./iron-armor.ts";
import { ironBossOf } from "./iron-parts.ts";
import { homeWay, rollOn, wheelPlace, wheelStep } from "./iron-ways.ts";
import { PLAYER_HIT_RADIUS, type Enemy, type GameState, type IronWoodlouse } from "./state.ts";

/**
 * How the bot (`bot.ts`) fights the Iron Woodlouse: it looks at the ways of the ball, of the discs, of the bricks and of the
 * rust, as a player does, and flies to a place where nothing hits it soon. There it is under the plate that it can hurt
 * best: the soft half, a bare place, or the plate with the most cracks. In phase 4 it shoots the young at their mother.
 */

/** The bot looks this far ahead, in seconds. */
const AHEAD = 0.48;
const TIMES = lookTimes(AHEAD);
/** The bot keeps this far more from each danger than it must. */
const MARGIN = 6;
/** The bot fights from this height. */
const LOW = -305;

/** The middle of the ball in the next moments, one place for each of `TIMES`. Null in the air. */
function ballWay(boss: IronWoodlouse): (Point | null)[] {
  const now = boss.stateTicks * TICK_SECONDS;
  if (boss.state === "winding") {
    // It rolls off at the end of this state: the bot knows the direction when it is fixed.
    const left = BOSS.roll.windSeconds - now;
    const { rollSpeed } = BOSS.phases[boss.phase];
    const ball = { x: boss.x, y: boss.y, speedX: 0, speedY: 0 };
    ball.speedX = boss.aimX * rollSpeed;
    ball.speedY = boss.aimY * rollSpeed;
    return TIMES.map((seconds) => {
      if (seconds > left) rollOn(ball, LOOK_STEP);
      return { x: ball.x, y: ball.y };
    });
  }
  if (boss.state === "rolling") {
    const { x, y, speedX, speedY } = boss;
    const ball = { x, y, speedX, speedY };
    return TIMES.map((seconds) => {
      if (seconds > 0) rollOn(ball, LOOK_STEP);
      const over = boss.well && near(ball, BOSS.well, BOSS.well.radius * 0.8);
      return over ? null : { x: ball.x, y: ball.y };
    });
  }
  if (boss.state === "homing") {
    const { fromX: x, fromY: y, speedX, speedY, toX, toY } = boss;
    return TIMES.map((seconds) =>
      homeWay(
        { x, y, speedX, speedY },
        { x: toX, y: toY },
        (now + seconds) / BOSS.roll.homeSeconds,
      ),
    );
  }
  if (boss.state === "wheeling") {
    let { lap } = boss;
    return TIMES.map((seconds) => {
      if (seconds > 0)
        lap += (wheelStep(boss.turnFrom, lap, boss.lapSide) * LOOK_STEP) / TICK_SECONDS;
      return wheelPlace(boss.turnFrom, lap, boss.lapSide);
    });
  }
  if (boss.state === "leaping") {
    const seconds = boss.heat > 0 ? BOSS.wheel.leapSeconds : BOSS.well.leapSeconds;
    return TIMES.map((at) => (at + now > seconds - 0.2 ? { x: boss.toX, y: boss.toY } : null));
  }
  return TIMES.map(() => ({ x: boss.x, y: boss.y }));
}

/** Its body: a ball on its way, or its plates in a row. */
function bossDanger(boss: IronWoodlouse): Danger {
  const reach = PLAYER_HIT_RADIUS + MARGIN;
  if (isIronBall(boss)) {
    const way = ballWay(boss);
    return (at, seconds) => {
      const place = way[Math.round(seconds / LOOK_STEP)];
      return place != null && near(at, place, BOSS.radius * 0.8 + reach + 10);
    };
  }
  const plates = plateCircles(boss);
  const down = boss.state === "pushing" ? (boss.y - boss.prevY) / TICK_SECONDS : 0;
  return (at, seconds) =>
    plates.some(({ x, y, radius }) =>
      near(at, { x, y: y + down * seconds }, radius * 0.8 + reach + 25),
    );
}

/** Another enemy of the fight: a disc on its loop, or one of its young. */
function otherDanger(enemy: Enemy): Danger | null {
  if (enemy.kind === "ironpart") {
    if (enemy.state === "lying") return null;
    // It sees where the disc flies now. The curve of its loop it only finds out on the way, as a player does.
    const speed = { x: enemy.x - enemy.prevX, y: enemy.y - enemy.prevY };
    return (at, seconds) => {
      const ticks = seconds / TICK_SECONDS;
      const place = { x: enemy.x + speed.x * ticks, y: enemy.y + speed.y * ticks };
      return near(at, place, IRON_PART.radius + PLAYER_HIT_RADIUS + MARGIN);
    };
  }
  if (enemy.kind !== "woodlouse") return null;
  const keep = 23 + PLAYER_HIT_RADIUS + MARGIN;
  return (at, seconds) =>
    near(at, { x: enemy.x + enemy.speedX * seconds, y: enemy.y + enemy.speedY * seconds }, keep);
}

/** All that can hit the bot soon. */
function dangersOf(state: GameState, boss: IronWoodlouse): Danger[] {
  const bricks = boss.bricks.filter(({ ticks, fallTicks }) => ticks < fallTicks);
  return [
    bossDanger(boss),
    ...state.enemies.map((enemy) => otherDanger(enemy)).filter((danger) => danger !== null),
    ...state.drops.map((drop): Danger => {
      const keep = drop.radius + PLAYER_HIT_RADIUS + MARGIN;
      return (at, seconds) =>
        near(at, { x: drop.x + drop.speedX * seconds, y: drop.y + drop.speedY * seconds }, keep);
    }),
    ...bricks.map((brick): Danger => {
      const lands = (brick.fallTicks - brick.ticks) * TICK_SECONDS;
      return (at, seconds) =>
        Math.abs(seconds - lands) < LOOK_STEP * 1.5 &&
        near(at, brick, brick.radius + PLAYER_HIT_RADIUS + MARGIN);
    }),
    ...boss.flames.map(
      (flame): Danger =>
        (at, seconds) =>
          flame.ticks * TICK_SECONDS > seconds &&
          near(at, flame, BOSS.wheel.trackRadius + PLAYER_HIT_RADIUS),
    ),
  ];
}

/** The place under the plate that the bot can hurt best. A plate near it is better than one far away. */
function underPlate(boss: IronWoodlouse, player: Point): Point {
  const lead = ((boss.x - boss.prevX) / TICK_SECONDS) * 0.3;
  const places = plateCircles(boss).map(({ x }, plate) => ({
    x: x + lead,
    value: plateValue(boss, plate) - Math.abs(x - player.x) / 900,
  }));
  const best = places.reduce((one, other) => (other.value > one.value ? other : one));
  return { x: best.x, y: LOW };
}

/** The place under one of its young, so that the stone sends it at its mother. Null without a good one. */
function underYoung(state: GameState, boss: IronWoodlouse): Point | null {
  if (boss.phase < 4) return null;
  let best: { at: Point; far: number } | null = null;
  for (const enemy of state.enemies) {
    if (enemy.kind !== "woodlouse" || enemy.y < -170 || enemy.y > boss.y - 60) continue;
    if (Math.abs(enemy.x - boss.x) > 330) continue;
    const far = Math.abs(enemy.x - state.player.x);
    if (best !== null && far >= best.far) continue;
    // A stone beside its middle sends it to the other side.
    const off = clamp((boss.x - enemy.x) / 25, -14, 14);
    best = { at: { x: enemy.x + enemy.speedX * 0.25 - off, y: LOW }, far };
  }
  return best?.at ?? null;
}

/** The place where the bot wants to be. */
function goalOf(state: GameState, boss: IronWoodlouse): Point {
  // The wheel runs around the arena: the middle is free.
  if (boss.state === "heating" || boss.state === "wheeling")
    return { x: clamp(boss.x * 0.3, -110, 110), y: -10 };
  const help = state.loot.find(({ kind }) => kind === "drop");
  if (help !== undefined) return { x: help.x, y: Math.max(help.y, LOW) };
  return underYoung(state, boss) ?? underPlate(boss, state.player);
}

/** What the bot does: where it flies, and if it fires. */
export type IronPlan = Point & { fire: boolean };

/**
 * Makes the part of a bot that fights the Iron Woodlouse. It remembers the place to which it flies. It returns `undefined`
 * without it.
 */
export function createIronPilot(): (state: GameState) => IronPlan | undefined {
  const pilot = createPilot<IronWoodlouse>({
    bossOf: ironBossOf,
    goalOf,
    dangersOf,
    reaches: [60, 130, 220, 330],
    ahead: AHEAD,
    lookSeconds: 0.32,
  });
  return (state) => {
    const place = pilot(state);
    if (place === undefined) return undefined;
    const { player } = state;
    const over = state.enemies.some(
      ({ x, y, kind }) =>
        y > player.y && Math.abs(x - player.x) < (kind === "ironwoodlouse" ? 215 : 45),
    );
    return { ...place, fire: over };
  };
}
