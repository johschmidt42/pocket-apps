import { STAG_BEETLE } from "../content/stagbeetle.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { isStagOpen, snapMark } from "./stagbeetle.ts";
import { PLAYER_HIT_RADIUS, type GameState, type StagBeetle, type YearRing } from "./state.ts";
import { gapsOf } from "./year-rings.ts";

/**
 * How the bot (`bot.ts`) fights the stag beetle: it gets out of the reach of his antlers, flies through the gaps of the
 * waves in the year rings, and flies low under him while his antlers stick in the wood. The lanes of his flight and his
 * pieces of bark are lines (`inLine`): the bot knows them already.
 */

/** The bot flies at least this far under the middle of the stag beetle: its stones hit him, his antlers do not reach it. */
const UNDER = 235;
/** The bot stays this far from the edges of the field. */
const EDGE = 45;
/** The bot keeps this far out of the reach of the antlers. */
const SNAP_MARGIN = 55;
/** The bot goes to a gap when the wave is at most this far from it (in seconds of its way). */
const LOOK_AHEAD_SECONDS = 2.2;

/** A point in the field, away from its edges. */
function inField(point: Point): Point {
  const x = FIELD.width / 2 - EDGE;
  const y = FIELD.height / 2 - EDGE;
  return {
    x: Math.min(Math.max(point.x, -x), x),
    y: Math.min(Math.max(point.y, -y), y),
  };
}

/** The next wave that comes at the bot: the nearest one that is not past it. */
function nextWave(player: Point, rings: readonly YearRing[]): YearRing | undefined {
  const { half, speed } = STAG_BEETLE.ring;
  let next: { ring: YearRing; way: number } | undefined;
  for (const ring of rings) {
    const way = Math.hypot(player.x - ring.x, player.y - ring.y) - ring.radius;
    if (way < -half - PLAYER_HIT_RADIUS - speed * TICK_SECONDS * 3) continue;
    if (way > speed * LOOK_AHEAD_SECONDS) continue;
    if (next === undefined || way < next.way) next = { ring, way };
  }
  return next?.ring;
}

/** The place of the nearest gap of a wave, as far from its middle as the bot is now. */
function gapPlace(player: Point, ring: YearRing): Point {
  const distance = Math.hypot(player.x - ring.x, player.y - ring.y);
  const places = gapsOf(ring).map((angle) =>
    inField({ x: ring.x + Math.cos(angle) * distance, y: ring.y + Math.sin(angle) * distance }),
  );
  const far = (place: Point) => Math.hypot(place.x - player.x, place.y - player.y);
  return places.reduce((best, place) => (far(place) < far(best) ? place : best));
}

/** The way out of the reach of his antlers: to the side that has more room, and not up into him. */
function outOfReach(player: Point, boss: StagBeetle): Point | undefined {
  const mark =
    snapMark(boss) ?? (boss.state === "biting" ? { x: boss.markX, y: boss.markY } : null);
  if (mark === null || (boss.state === "opening" && "locked" in mark && !mark.locked))
    return undefined;
  const keep = STAG_BEETLE.snap.reach + SNAP_MARGIN;
  const dx = player.x - mark.x;
  if (Math.hypot(dx, player.y - mark.y) >= keep) return undefined;
  const side = Math.abs(dx) > 25 ? Math.sign(dx) : mark.x > 0 ? -1 : 1;
  const x = mark.x + side * (keep + 20);
  const most = FIELD.width / 2 - EDGE;
  return { x: Math.abs(x) > most ? mark.x - side * (keep + 20) : x, y: player.y };
}

/** The place that the bot wants in the fight with the stag beetle; `undefined` without him. */
export function fightStag(state: GameState, want: Point): Point | undefined {
  const boss = state.enemies.find((enemy): enemy is StagBeetle => enemy.kind === "stagbeetle");
  if (boss === undefined) return undefined;
  const { player } = state;
  const escape = outOfReach(player, boss);
  if (escape !== undefined) return escape;
  const wave = nextWave(player, boss.rings);
  if (wave !== undefined) return gapPlace(player, wave);
  // Under him: while he is low in the field, the bot flies lower too.
  const low = isStagOpen(boss) && boss.state === "stuck";
  if (!low) return undefined;
  return inField({ x: want.x, y: Math.min(want.y, boss.y - UNDER) });
}
