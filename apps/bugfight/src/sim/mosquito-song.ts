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

/** The gap of the next tone looks to a point one step to a side. Near the edge, it turns back. */
function stepGap(state: GameState, boss: GiantMosquito): void {
  const { step, most } = BOSS.whine;
  const way = random(state) < 0.5 ? -1 : 1;
  const next = boss.gapX + way * step;
  boss.gapX = Math.abs(next) > most ? boss.gapX - way * step : next;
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
  if (boss.fired > 0) stepGap(state, boss);
  boss.rings.push({
    x: from.x,
    y: from.y,
    radius: BOSS.whine.from,
    pitch,
    gap: Math.atan2(BOSS.whine.gapY - from.y, boss.gapX - from.x),
    echo,
  });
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
