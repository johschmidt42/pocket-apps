import { WATCH_CRYSTAL, WATCHMAN as BOSS } from "../content/watchman.ts";
import { BOT_SPEED, cheapest, placesAround } from "./bot-places.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { distanceToLine } from "./geometry.ts";
import type { GameState, WatchCrystal, Watchman } from "./state.ts";
import { crystalInWay, loudestCrystal, standingCrystals } from "./watch-crystals.ts";
import { chargeEnd, isWatchmanLocked } from "./watchman-attacks.ts";
import {
  isWatchmanHarmless,
  isWatchmanOpen,
  onWatchman,
  searchFeelers,
  watchmanFeeler,
  watchmanHead,
  watchmanOf,
} from "./watchman-body.ts";

/**
 * How the bot (`bot.ts`) fights the Blind Watchman: as a player, it makes a crystal ring while he listens, so that he runs
 * into it, and it shoots at him while he lies on his back. It keeps off the lane of his charge, off his feelers in a search,
 * off the marks of his echo, and out of the way of the splinters.
 */

/** An area that the bot keeps out of: all places that are nearer than `keep` to the line from `from` to `to`. */
type Danger = { from: Point; to: Point; keep: number };

/** Where the bot wants to be, and whether it fires; without `fire`, it fires as usual. */
export type WatchmanPlan = Point & { fire?: boolean };

/** The bot stays this far from the edges of the field. */
const EDGE = 45;
/** It looks for a place in this many directions, at these distances. */
const DIRECTIONS = 16;
const DISTANCES = [70, 150, 260, 380];
/** It looks this far ahead at a search, in seconds. */
const AHEAD = [0, 0.14, 0.28];
/** Under a crystal: the stones are there at once, and the crystal is far enough. */
const UNDER_CRYSTAL = 170;
/** This far to the side of a crystal, its stones fly past it. */
const PAST_CRYSTAL = WATCH_CRYSTAL.radius + 34;
/** From a crystal that rings, it keeps this distance: it breaks soon. */
const FROM_SPLINTERS = 215;

/** The feelers of a search, now and in a moment. */
function feelerDangers(boss: Watchman): Danger[] {
  const { hurtsFrom, radius } = BOSS.feelers;
  return AHEAD.flatMap((seconds) => {
    const then = { ...boss, stateTicks: boss.stateTicks + ticksOf(seconds) };
    const [right, left] = searchFeelers(then);
    return (["right", "left"] as const).flatMap((side) => {
      const joints = watchmanFeeler({ ...then, right, left }, side);
      const [from, to] = [joints[hurtsFrom], joints.at(-1)];
      return from === undefined || to === undefined ? [] : [{ from, to, keep: radius + 48 }];
    });
  });
}

/** All areas that he hits now or soon. */
function dangersOf(state: GameState, boss: Watchman): Danger[] {
  const dangers: Danger[] = [];
  const lane = BOSS.radius + 58;
  if (isWatchmanLocked(boss) && boss.next === "charge")
    dangers.push({ from: boss, to: chargeEnd(boss), keep: lane });
  if (boss.state === "charging")
    dangers.push({ from: boss, to: { x: boss.toX, y: boss.toY }, keep: lane });
  if (!isWatchmanHarmless(boss))
    dangers.push({ from: boss, to: watchmanHead(boss), keep: BOSS.radius + 70 });
  if (boss.state === "groping") dangers.push(...feelerDangers(boss));
  for (const burst of boss.bursts)
    dangers.push({ from: burst, to: burst, keep: BOSS.echo.burstRadius + 52 });
  const ringing = loudestCrystal(state);
  if (ringing !== undefined && (boss.state === "charging" || isWatchmanLocked(boss)))
    dangers.push({ from: ringing, to: ringing, keep: FROM_SPLINTERS });
  return dangers;
}

/** The crystal that the bot makes ring now: the nearest one to its side, or undefined. */
function crystalToRing(state: GameState, boss: Watchman): WatchCrystal | undefined {
  const calls =
    (boss.state === "listening" && !isWatchmanLocked(boss) && boss.next === "charge") ||
    boss.state === "groping";
  if (!calls || loudestCrystal(state) !== undefined) return undefined;
  const { x } = state.player;
  return standingCrystals(state).sort(
    (one, other) => Math.abs(one.x - x) - Math.abs(other.x - x),
  )[0];
}

/** The place from which its stones reach him: under his body, or to the side of a crystal that is in the way. */
function underHim(state: GameState, boss: Watchman, usual: Point): Point {
  const aim = isWatchmanOpen(boss) ? onWatchman(boss, 20) : boss;
  const near = isWatchmanOpen(boss) ? Math.max(aim.y - 260, usual.y) : usual.y;
  const at = { x: aim.x, y: near };
  const block = crystalInWay(state, at, { x: aim.x, y: aim.y }, 12);
  if (block === undefined) return at;
  const side = aim.x >= block.x ? 1 : -1;
  return { x: block.x + side * PAST_CRYSTAL, y: near };
}

/** The place that the bot wants in the fight with the Watchman; `undefined` without him. */
export function fightWatchman(state: GameState, usual: Point): WatchmanPlan | undefined {
  const boss = watchmanOf(state);
  if (boss === undefined || boss.state === "waiting") return undefined;
  const { player } = state;
  const crystal = crystalToRing(state, boss);
  const want =
    crystal === undefined
      ? underHim(state, boss, usual)
      : { x: crystal.x, y: Math.min(crystal.y - UNDER_CRYSTAL, usual.y + 60) };
  const target = crystal ?? boss;
  const wide = crystal === undefined ? BOSS.radius : WATCH_CRYSTAL.radius * 0.7;
  const fire = Math.abs(player.x - target.x) < wide && player.y < target.y;
  const dangers = dangersOf(state, boss);
  const dangerAt = (place: Point, seconds: number) => {
    let sum = 0;
    for (const danger of dangers) sum += Math.max(danger.keep - distanceToLine(danger, place), 0);
    sum += Math.max(Math.abs(place.x) - (FIELD.width / 2 - EDGE), 0) * 3;
    sum += Math.max(Math.abs(place.y) - (FIELD.height / 2 - EDGE), 0) * 3;
    for (const drop of state.drops) {
      const x = drop.x + drop.speedX * seconds;
      const y = drop.y + drop.speedY * seconds;
      sum += Math.max(drop.radius + 40 - Math.hypot(x - place.x, y - place.y), 0) * 1.5;
    }
    return sum;
  };
  // The danger at a place and on the way to it, where the drops will be then.
  const dangerOf = (place: Point) => {
    const far = Math.hypot(place.x - player.x, place.y - player.y);
    const onWay = (part: number) =>
      dangerAt(
        { x: player.x + (place.x - player.x) * part, y: player.y + (place.y - player.y) * part },
        (far * part) / BOT_SPEED,
      );
    return (
      dangerAt(place, far / BOT_SPEED) + onWay(0.5) + onWay(Math.min(30 / Math.max(far, 30), 1))
    );
  };
  if (dangerOf(want) === 0) return { ...want, fire };
  const places = [{ x: player.x, y: player.y }, ...placesAround(player, DIRECTIONS, DISTANCES)];
  const best = cheapest(
    want,
    places,
    (place) => dangerOf(place) * 100 + Math.hypot(place.x - want.x, place.y - want.y),
  );
  return { ...best, fire };
}
