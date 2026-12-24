import {
  GREAT_WEAVER as BOSS,
  WEAVER_COCOON as COCOON,
  WEAVER_NET as NET,
  WEAVERLING as YOUNG,
} from "../content/greatweaver.ts";
import { createPilot, type Danger, isUnderTarget, LOOK_STEP, near } from "./bot-pilot.ts";
import { clamp } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import {
  hasWeaverStopped,
  isWeaverAloft,
  isWeaverHarmless,
  isWeaverWeak,
  onWeaverLane,
  rushIn,
  weaverBody,
  weaverLandsIn,
} from "./greatweaver-body.ts";
import { meetsIn, pulsesOf, strikesIn } from "./greatweaver-strings.ts";
import { greatWeaverOf, offThread, webPlace } from "./greatweaver-web.ts";
import { PLAYER_HIT_RADIUS, type Enemy, type GameState, type GreatWeaver } from "./state.ts";

/**
 * How the bot (`bot.ts`) fights the Great Weaver: it gets off the threads that she plucked, out of her lane and out of her
 * shadow, and it keeps away from her nets and her young. It flies under her when she hangs in a hole, as a player does.
 */

/** The bot keeps this far more from each danger than it must. */
const KEEP = PLAYER_HIT_RADIUS + 8;
/** The bot fights from this height. */
const LOW = -320;

/** The threads that strike, and the pulses that run around a ring. */
function harpDangers(boss: GreatWeaver): Danger[] {
  const strings = boss.strings.map((string): Danger => {
    const strikes = strikesIn(string);
    return (at, seconds) =>
      seconds >= strikes - LOOK_STEP &&
      seconds <= strikes + BOSS.harp.strikeSeconds &&
      offThread(boss, string.spoke, at) < BOSS.harp.half + KEEP;
  });
  const rings = boss.rings.map((ring): Danger => {
    const meets = meetsIn(ring);
    const star = webPlace(boss.hub, ring.angle, ring.part);
    return (at, seconds) =>
      (seconds >= meets - LOOK_STEP && near(at, star, 60 + KEEP)) ||
      pulsesOf(boss, ring, seconds).some((pulse) => near(at, pulse, BOSS.ring.radius + KEEP));
  });
  return [...strings, ...rings];
}

/** Her rush: her body and her claws pass along the lane. */
function rushDanger(boss: GreatWeaver): Danger | null {
  const { lane } = boss;
  const starts = rushIn(boss);
  if (lane === null || starts === null) return null;
  const { rushSpeed } = BOSS.phases[boss.phase];
  const done = onWeaverLane(lane, boss).along;
  return (at, seconds) => {
    if (seconds < starts - LOOK_STEP) return false;
    const { along, across } = onWeaverLane(lane, at);
    const middle = Math.min(done + rushSpeed * Math.max(seconds - starts, 0), lane.long);
    const ahead = along - middle;
    return across < BOSS.rush.width + KEEP && ahead > -190 && ahead < 190 + rushSpeed * LOOK_STEP;
  };
}

/** The place where she lands. */
function landingDanger(boss: GreatWeaver): Danger | null {
  const starts = weaverLandsIn(boss);
  if (starts === null || !hasWeaverStopped(boss)) return null;
  const { x, y } = boss;
  return (at, seconds) =>
    seconds >= starts - LOOK_STEP && near(at, { x, y }, BOSS.climb.radius + KEEP);
}

/** Her body, and where it is soon. */
function bodyDanger(boss: GreatWeaver): Danger | null {
  if (boss.state === "rushing" || isWeaverAloft(boss)) return null;
  if (isWeaverHarmless(boss) && boss.state !== "raging") return null;
  const speedX = (boss.x - boss.prevX) / TICK_SECONDS;
  const speedY = (boss.y - boss.prevY) / TICK_SECONDS;
  const circles = weaverBody(boss);
  return (at, seconds) =>
    circles.some((circle) =>
      near(
        at,
        { x: circle.x + speedX * seconds, y: circle.y + speedY * seconds },
        circle.radius + KEEP,
      ),
    );
}

/** A net, a cocoon or one of her young. */
function preyDanger(enemy: Enemy): Danger | null {
  if (enemy.kind === "weavernet") {
    if (enemy.state === "fading") return null;
    const place = { x: enemy.toX, y: enemy.toY };
    const opens =
      enemy.state === "lying" ? 0 : BOSS.throwing.flySeconds - enemy.stateTicks * TICK_SECONDS;
    return (at, seconds) => seconds >= opens - LOOK_STEP && near(at, place, NET.radius + KEEP);
  }
  if (enemy.kind === "weavercocoon")
    return (at) => near(at, { x: enemy.toX, y: enemy.toY }, COCOON.radius + KEEP + 14);
  if (enemy.kind !== "weaverling" || enemy.delayTicks > 30) return null;
  const speed = enemy.state === "hunting" ? YOUNG.huntSpeed : YOUNG.runSpeed;
  return (at, seconds) =>
    near(
      at,
      { x: enemy.x + enemy.aimX * speed * seconds, y: enemy.y + enemy.aimY * speed * seconds },
      YOUNG.radius + KEEP + 4,
    );
}

/** All that can hit the bot soon. */
function dangersOf(state: GameState, boss: GreatWeaver): Danger[] {
  const found = [
    rushDanger(boss),
    landingDanger(boss),
    bodyDanger(boss),
    ...state.enemies.map(preyDanger),
  ].filter((danger) => danger !== null);
  const pearls = state.drops.map((drop): Danger => {
    const keep = drop.radius + KEEP;
    return (at, seconds) =>
      near(at, { x: drop.x + drop.speedX * seconds, y: drop.y + drop.speedY * seconds }, keep);
  });
  return [...found, ...harpDangers(boss), ...pearls];
}

/** The place where the bot wants to be. */
function goalOf(state: GameState, boss: GreatWeaver): Point {
  const { player } = state;
  const under = (at: Point) => ({
    x: clamp(at.x, -720, 720),
    y: Math.max(Math.min(LOW, at.y - 210), -405),
  });
  if (isWeaverWeak(boss)) return under(boss);
  const help = state.loot.find(({ kind }) => kind === "drop");
  if (help !== undefined) return { x: help.x, y: Math.max(help.y, LOW) };
  // Near the camera her shadow hunts him: the bot runs away from it to the middle.
  if (isWeaverAloft(boss))
    return { x: player.x > boss.x ? boss.x + 320 : boss.x - 320, y: LOW + 90 };
  const cocoon = state.enemies.find(({ kind }) => kind === "weavercocoon");
  return under(cocoon ?? boss);
}

/** What the bot does: where it flies, and if it fires. */
export type GreatWeaverPlan = Point & { fire: boolean };

/**
 * Makes the part of a bot that fights the Great Weaver. It remembers the place to which it flies. It returns `undefined`
 * without her.
 */
export function createGreatWeaverPilot(): (state: GameState) => GreatWeaverPlan | undefined {
  const pilot = createPilot<GreatWeaver>({
    bossOf: greatWeaverOf,
    goalOf,
    dangersOf,
    reaches: [60, 130, 220, 340],
    ahead: 0.6,
    lookSeconds: 0.18,
    // It looks again when she does something new, when her lane is fixed, and at each new stroke.
    doing: (state, boss) => {
      const locked = boss.state === "bracing" && (rushIn(boss) ?? 1) <= BOSS.rush.lockSeconds;
      return `${boss.state}-${String(locked)}-${String(hasWeaverStopped(boss))}-${String(boss.stroke)}-${String(state.enemies.length)}`;
    },
  });
  return (state) => {
    const boss = greatWeaverOf(state);
    const place = pilot(state);
    if (boss === undefined || place === undefined) return undefined;
    return { ...place, fire: isUnderTarget(state, weaverBody(boss), "greatweaver") };
  };
}
