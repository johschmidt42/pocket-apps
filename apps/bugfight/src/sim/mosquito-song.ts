import { GIANT_MOSQUITO as BOSS, type Pitch } from "../content/giantmosquito.ts";
import type { Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type GameState, type GiantMosquito, type SongRing } from "./state.ts";

/**
 * The whine of the giant mosquito (`giantmosquito.ts`): each tone is a ring of fine lines that grows over the water. It has
 * one gap. A high tone is fast, and its gap is narrow. A low tone is slow, and its gap is wide. The gaps of the tones of a
 * song go to and fro in front of Seven, step by step, as a melody: nobody needs the sound to follow it.
 */

/** The seconds until a ring with this start comes to the point of its gap. */
function secondsTo(ring: Pick<SongRing, "x" | "y" | "pitch" | "radius">, gapX: number): number {
  const far = Math.hypot(gapX - ring.x, BOSS.whine.gapY - ring.y);
  return (far - ring.radius) / BOSS.whine.speed[ring.pitch];
}

/**
 * How many units Seven misses between the gap of a new ring and the gaps of the rings on their way: 0 if he comes from each
 * one to the next one in time. A high tone is faster than a low one, and the two voices sing from two places: so two rings
 * can come at the same time.
 */
function missOf(boss: GiantMosquito, next: Omit<SongRing, "gap">): number {
  const { pace, calmSeconds } = BOSS.whine;
  const at = secondsTo(next, next.gapX);
  const misses = boss.rings.map((ring) => {
    const own = secondsTo(ring, ring.gapX);
    if (own < -calmSeconds) return 0;
    const reach = Math.max(Math.abs(own - at) - calmSeconds, 0) * pace;
    return Math.max(Math.abs(ring.gapX - next.gapX) - reach, 0);
  });
  return Math.max(0, ...misses);
}

/** The gap of the next tone looks to a point one step to a side, if Seven can come there in time. */
function stepGap(state: GameState, boss: GiantMosquito, next: Omit<SongRing, "gap">): void {
  const { step, most } = BOSS.whine;
  const way = random(state) < 0.5 ? -step : step;
  const points = [
    boss.gapX + way,
    boss.gapX - way,
    boss.gapX,
    ...boss.rings.map(({ gapX }) => gapX),
  ].filter((x) => Math.abs(x) <= most);
  const misses = points.map((gapX) => missOf(boss, { ...next, gapX }));
  boss.gapX = points[misses.indexOf(Math.min(...misses))] ?? boss.gapX;
}

/** A new song starts: the gap of its first tone looks to the place of Seven. */
export function startSong(state: GameState, boss: GiantMosquito): void {
  const { most } = BOSS.whine;
  boss.gapX = Math.min(Math.max(state.player.x, -most), most);
  boss.toneTicks = 0;
}

/** A tone out of a place. `echo`: her mirror image sings it. */
export function sing(
  state: GameState,
  boss: GiantMosquito,
  from: Point,
  pitch: Pitch,
  echo: boolean,
  events: SimEvent[],
): void {
  const ring = { x: from.x, y: from.y, radius: BOSS.whine.from, pitch, echo, gapX: boss.gapX };
  if (boss.fired > 0) stepGap(state, boss, ring);
  const { gapX } = boss;
  boss.rings.push({ ...ring, gapX, gap: Math.atan2(BOSS.whine.gapY - from.y, gapX - from.x) });
  events.push({ type: "giant-mosquito-tone", x: from.x, y: from.y, pitch, echo });
}

/** The rings grow for one tick. */
export function moveRings(boss: GiantMosquito): void {
  const { speed, reach } = BOSS.whine;
  for (const ring of boss.rings) ring.radius += speed[ring.pitch] * TICK_SECONDS;
  boss.rings = boss.rings.filter((ring) => ring.radius < reach);
}

/** The angle between a place and the middle of the gap of a ring, as seen from the middle of the ring (0 to π). */
export function offGap(ring: SongRing, { x, y }: Point): number {
  const off = Math.atan2(y - ring.y, x - ring.x) - ring.gap;
  return Math.abs(Math.atan2(Math.sin(off), Math.cos(off)));
}

/** True if the line of a ring of this radius touches this place: not in its gap. `more`: a wider line, for the bot. */
export function ringTouches(ring: SongRing, at: Point, radius = ring.radius, more = 0): boolean {
  const far = Math.hypot(at.x - ring.x, at.y - ring.y);
  if (Math.abs(far - radius) > BOSS.whine.half + PLAYER_HIT_RADIUS + more) return false;
  // The whole body of Seven must fit into the gap.
  const room = (PLAYER_HIT_RADIUS * 0.6 + more) / Math.max(far, 1);
  return offGap(ring, at) > BOSS.whine.gap[ring.pitch] - room;
}

/** True if a ring of her whine hits Seven. */
export function songHurts(boss: GiantMosquito, player: Point): boolean {
  return boss.rings.some((ring) => ringTouches(ring, player));
}
