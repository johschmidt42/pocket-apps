import { DRILL_LOG as LOG, DRILLMASTER as BOSS } from "../content/drillmaster.ts";
import { BOT_SPEED, cheapest, placesAround } from "./bot-places.ts";
import {
  canJam,
  drillmasterOf,
  drillPhase,
  isDrillUntouchable,
  isInWood,
  openHoles,
} from "./drillmaster-body.ts";
import { drillLogsOf, grubsOf, logRadius, logSpec } from "./drillmaster-things.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import {
  PLAYER_HIT_RADIUS,
  type DrillLog,
  type Drillmaster,
  type DrillSeam,
  type GameState,
} from "./state.ts";

/**
 * How the bot (`bot.ts`) fights the Drillmaster: it looks a moment ahead and flies to a place that nothing hits on the way
 * or there. While he is in the wood, it shoots into an open hole. Else it flies under him.
 */

/** It looks this far ahead, in these steps. */
const AHEAD_SECONDS = 1.2;
const STEP_SECONDS = 0.05;
const MARGIN = 9;
const EDGE = 40;
const DIRECTIONS = 16;
const DISTANCES = [45, 95, 170, 270, 400];
const HEIGHT = -290;
/** It fires while a hole or he is this near to its column. */
const HOLE_WIDTH = 32;
const BODY_WIDTH = 75;

/** What is dangerous now: one time for each tick, not for each place. */
type Dangers = {
  boss: Drillmaster;
  drops: GameState["drops"];
  logs: DrillLog[];
  grubs: Point[];
};

/** True if a log is at this place after `seconds`. */
function logHits(log: DrillLog, at: Point, seconds: number): boolean {
  const { warnSeconds, speed, half } = logSpec(log);
  const rocks = log.state === "rocking" ? warnSeconds - log.stateTicks * TICK_SECONDS : 0;
  const way = speed * Math.max(seconds - rocks, 0);
  const dx = at.x - log.x - log.aimX * way;
  const dy = at.y - log.y - log.aimY * way;
  const along = Math.abs(dx * log.aimX + dy * log.aimY);
  const across = Math.abs(dy * log.aimX - dx * log.aimY);
  const room = PLAYER_HIT_RADIUS + MARGIN;
  return along < logRadius(log) + room && across < half + room;
}

/** True if a splinter of a seam that is not open yet hits this place after `seconds`, or the tip of his drill does. */
function seamHits(boss: Drillmaster, seam: DrillSeam, at: Point, seconds: number): boolean {
  const { warnSeconds, speed, apart, opensSeconds, splinterSpeed } = BOSS.seam;
  const long = Math.hypot(seam.toX - seam.fromX, seam.toY - seam.fromY);
  const alongX = (seam.toX - seam.fromX) / long;
  const alongY = (seam.toY - seam.fromY) / long;
  const dx = at.x - seam.fromX;
  const dy = at.y - seam.fromY;
  const along = dx * alongX + dy * alongY;
  const off = Math.abs(dy * alongX - dx * alongY);
  const waits =
    boss.seams.at(-1) === seam && boss.state === "seaming"
      ? Math.max(warnSeconds - boss.stateTicks * TICK_SECONDS, 0)
      : 0;
  // The way of the tip.
  const cut = seam.cut + speed * Math.max(seconds - waits, 0);
  if (off < 58 && Math.abs(cut - along) < 60 && seam.cut < long) return true;
  return seam.knots.some((knot, number) => {
    if (knot.burl || knot.ticks === 0) return false;
    if (Math.abs(number * apart - along) > BOSS.bore.splinter + PLAYER_HIT_RADIUS + MARGIN)
      return false;
    const opens =
      knot.ticks > 0
        ? knot.ticks * TICK_SECONDS
        : waits + Math.max(number * apart - seam.cut, 0) / speed + opensSeconds;
    const flown = (seconds - opens) * splinterSpeed;
    return flown > -20 && Math.abs(flown - off) < 34;
  });
}

/** True if his body hits this place after `seconds`: his tail in the air, the tip of his drill, or his slam. */
function bodyHits(boss: Drillmaster, at: Point, seconds: number): boolean {
  const far = Math.hypot(at.x - boss.x, at.y - boss.y);
  switch (boss.state) {
    case "tunneling": {
      const { huntSpeed } = drillPhase(boss);
      const ahead = Math.min(seconds, 0.5) * huntSpeed;
      const tip = Math.hypot(at.x - boss.x - boss.aimX * ahead, at.y - boss.y - boss.aimY * ahead);
      return tip < BOSS.bore.tipRadius + PLAYER_HIT_RADIUS + 34;
    }
    case "seaming":
    case "jamming":
      return false;
    case "bulging":
      return far < 130;
    case "aiming": {
      const { aimSeconds, lockSeconds, fallSeconds, reach } = BOSS.dive;
      const now = boss.stateTicks * TICK_SECONDS;
      // As a player, it needs a moment to see that the mark is fixed.
      if (now < aimSeconds - lockSeconds + 0.06) return false;
      return now + seconds > aimSeconds && now + seconds < aimSeconds + fallSeconds + 0.4
        ? far < reach + PLAYER_HIT_RADIUS + 12
        : false;
    }
    case "diving":
      return far < BOSS.dive.reach + PLAYER_HIT_RADIUS + 12;
    case "sawing": {
      const x = boss.x - boss.side * ((2 * BOSS.saw.side) / BOSS.saw.seconds) * seconds;
      return Math.hypot(at.x - x, at.y - boss.y) < 125;
    }
    case "flying":
    case "hovering":
    case "setting":
    case "bursting":
    case "stuck":
    case "loading":
    case "knocking":
    case "breaking":
    case "rising":
    case "waiting":
    case "entering":
    case "noticing":
    case "roaring":
    case "raging":
      return far < 125;
  }
}

/** True if something of the fight hits this place after `seconds` from now. */
function hitsAt({ boss, drops, logs, grubs }: Dangers, at: Point, seconds: number): boolean {
  for (const drop of drops) {
    const x = drop.x + drop.speedX * seconds;
    const y = drop.y + drop.speedY * seconds;
    if (Math.hypot(x - at.x, y - at.y) < drop.radius + PLAYER_HIT_RADIUS + MARGIN) return true;
  }
  if (logs.some((log) => logHits(log, at, seconds))) return true;
  if (grubs.some((grub) => Math.hypot(grub.x - at.x, grub.y - at.y) < 65)) return true;
  if (boss.seams.some((seam) => seamHits(boss, seam, at, seconds))) return true;
  return bodyHits(boss, at, seconds);
}

/** The free lane of the next row of trunks: the gap, or the hollow piece if it is much nearer. Else null. */
function laneOfTrunks(logs: readonly DrillLog[], player: Point): number | null {
  const row = logs.filter((log) => log.piece !== "core" && log.y > player.y - 90);
  if (row.length === 0) return null;
  const lowest = Math.min(...row.map((log) => log.y));
  const next = row.filter((log) => log.y < lowest + 60);
  const { half, pieces } = LOG.trunk;
  const lanes = Array.from({ length: pieces }, (_, piece) => (piece - (pieces - 1) / 2) * half * 2);
  const free = lanes.filter((x) => !next.some((log) => Math.abs(log.x - x) < half));
  return free.reduce<number | null>(
    (best, x) => (best === null || Math.abs(x - player.x) < Math.abs(best - player.x) ? x : best),
    null,
  );
}

/** The place that the bot wants when nothing is dangerous. */
function aimPlace(state: GameState, { boss, logs, grubs }: Dangers): Point {
  const { player } = state;
  const lane = laneOfTrunks(logs, player);
  if (lane !== null) return { x: lane, y: HEIGHT };
  if (boss.state === "sawing") {
    // The nearest gap in the curtain of splinters.
    const gap = Math.min(...boss.gaps.map((x) => Math.abs(x - player.x)));
    const x = boss.gaps.find((each) => Math.abs(each - player.x) === gap) ?? player.x;
    return { x, y: HEIGHT };
  }
  if (canJam(boss)) {
    const free = openHoles(boss).filter(
      (hole) => !grubs.some((grub) => Math.hypot(grub.x - hole.x, grub.y - hole.y) < 30),
    );
    const near = free.reduce<Point | null>(
      (best, hole) =>
        best === null || Math.abs(hole.x - player.x) < Math.abs(best.x - player.x) ? hole : best,
      null,
    );
    if (near !== null) return { x: near.x, y: HEIGHT };
  }
  const grub = grubs[0];
  if (grub !== undefined && (isInWood(boss) || boss.state === "aiming"))
    return { x: grub.x, y: HEIGHT };
  if (isInWood(boss)) return { x: boss.exitX, y: HEIGHT };
  // He sticks low in the field: it goes under him.
  return { x: boss.x, y: Math.min(HEIGHT, boss.y - 165) };
}

/** What the bot wants in the fight with the Drillmaster; `undefined` if its usual way is good. */
export function fightDrillmaster(state: GameState): (Point & { fire: boolean }) | undefined {
  const boss = drillmasterOf(state);
  if (boss === undefined || isDrillUntouchable(boss)) return undefined;
  const { player } = state;
  const dangers: Dangers = {
    boss,
    drops: state.drops,
    logs: drillLogsOf(state),
    grubs: grubsOf(state),
  };
  const want = aimPlace(state, dangers);
  const costOf = (place: Point) => {
    const far = Math.hypot(place.x - player.x, place.y - player.y);
    let cost = 0;
    for (let seconds = 0; seconds <= AHEAD_SECONDS; seconds += STEP_SECONDS) {
      const part = Math.min((seconds * BOT_SPEED) / Math.max(far, 1), 1);
      const at = {
        x: player.x + (place.x - player.x) * part,
        y: player.y + (place.y - player.y) * part,
      };
      if (hitsAt(dangers, at, seconds)) cost += 1.5 - seconds;
    }
    const wide = Math.max(Math.abs(place.x) - (FIELD.width / 2 - EDGE), 0);
    const high = Math.max(Math.abs(place.y) - (FIELD.height / 2 - EDGE), 0);
    const off = Math.abs(place.x - want.x) + Math.abs(place.y - want.y) * 0.5;
    return cost * 4000 + (wide + high) * 100 + off;
  };
  const places = [
    { x: player.x, y: player.y },
    { x: want.x, y: player.y },
    ...placesAround(player, DIRECTIONS, DISTANCES),
  ];
  const best = cheapest(want, places, costOf);
  return { ...best, fire: firesNow(state, dangers) };
}

/** It fires under a hole while his drill turns, under a grub or a log, and under him. */
function firesNow({ player }: GameState, { boss, logs, grubs }: Dangers): boolean {
  const near = (at: Point, width: number) => Math.abs(player.x - at.x) < width && at.y > player.y;
  if (canJam(boss) && openHoles(boss).some((hole) => near(hole, HOLE_WIDTH))) return true;
  if (grubs.some((grub) => near(grub, HOLE_WIDTH))) return true;
  if (logs.some((log) => log.piece !== "solid" && near(log, logSpec(log).half))) return true;
  return !isInWood(boss) && boss.air < 0.5 && near(boss, BODY_WIDTH);
}
