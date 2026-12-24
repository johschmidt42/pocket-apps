import { COUNT_MOTH, THE_COUNT as BOSS } from "../content/count.ts";
import { countAfter, countNose, countPhase } from "./count-body.ts";
import { shortestTurn } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import type { Count, CountMoth, GameState, SoundRing } from "./state.ts";

/**
 * The sound of the Count (`count.ts`): he sees with it. A ring grows from his nose. A living moth swallows its part of the
 * ring: behind it, no one is heard. Where the ring meets Seven, an echo comes back. The dust of a dead moth echoes louder.
 */

/** The herald moths in the field. */
export function countMothsOf(state: GameState): CountMoth[] {
  return state.enemies.filter((enemy): enemy is CountMoth => enemy.kind === "countmoth");
}

/** He cries: a new ring starts at his nose. */
export function countCries(boss: Count, events: SimEvent[]): void {
  const { x, y } = countNose(boss);
  boss.rings.push({ x, y, radius: 40, gaps: [], passed: [], echoed: false });
  boss.fooled = false;
  events.push({ type: "count-ping", x, y });
}

/** True if this place lies behind a moth, seen from the middle of the ring: the ring has a gap there. */
export function isInGap(ring: SoundRing, at: Point): boolean {
  const angle = Math.atan2(at.y - ring.y, at.x - ring.x);
  return ring.gaps.some((gap) => Math.abs(shortestTurn(gap.angle, angle)) < gap.half);
}

/** True if the ring passed over this place in this tick. */
function passes(ring: SoundRing, before: number, at: Point): boolean {
  const far = Math.hypot(at.x - ring.x, at.y - ring.y);
  return far > before && far <= ring.radius;
}

/** The living moths that the ring met in this tick swallow their part of it. */
function swallow(state: GameState, ring: SoundRing, events: SimEvent[]): void {
  for (const moth of countMothsOf(state)) {
    const far = Math.hypot(moth.x - ring.x, moth.y - ring.y);
    if (far > ring.radius || ring.passed.includes(moth.id)) continue;
    ring.passed.push(moth.id);
    // A moth that the ring passed long ago flew into it from behind: it swallows nothing.
    if (far < ring.radius - 2 * BOSS.sound.speed * TICK_SECONDS - 1) continue;
    ring.gaps.push({
      angle: Math.atan2(moth.y - ring.y, moth.x - ring.x),
      half: Math.atan2(BOSS.sound.shade, Math.max(far, COUNT_MOTH.radius)),
    });
    events.push({ type: "count-hush", x: moth.x, y: moth.y });
  }
}

/** True while he can still hear a louder echo: until shortly before his strike. */
function isListening(boss: Count): boolean {
  if (boss.state === "crying" || boss.state === "hanging") return true;
  const { strikeSeconds } = countPhase(boss);
  const waits = boss.state === "pointing" || boss.state === "loosening";
  return waits && !boss.fooled && !countAfter(boss, strikeSeconds - BOSS.sound.lockSeconds);
}

/** An echo comes back from this place: he will strike there. */
function echoFrom(boss: Count, ring: SoundRing, at: Point, dust: boolean, events: SimEvent[]) {
  ring.echoed = true;
  boss.markX = at.x;
  boss.markY = at.y;
  boss.fooled = dust;
  events.push({ type: dust ? "count-fooled" : "count-echo", x: at.x, y: at.y });
}

/** The rings grow for one tick, and he hears their echoes. The dust sinks away. */
export function moveCountSound(state: GameState, boss: Count, events: SimEvent[]): void {
  const { speed, reach } = BOSS.sound;
  for (const ring of boss.rings) {
    const before = ring.radius;
    ring.radius += speed * TICK_SECONDS;
    swallow(state, ring, events);
    if (!isListening(boss)) continue;
    const dust = boss.dust.find((each) => passes(ring, before, each));
    if (dust !== undefined) echoFrom(boss, ring, dust, true, events);
    else if (!ring.echoed && passes(ring, before, state.player) && !isInGap(ring, state.player))
      echoFrom(boss, ring, state.player, false, events);
  }
  boss.rings = boss.rings.filter((ring) => ring.radius < reach);
  for (const dust of boss.dust) dust.ticks -= 1;
  boss.dust = boss.dust.filter((dust) => dust.ticks > 0);
}

/** True if an echo of the last ring came back. */
export function hasCountHeard(boss: Count): boolean {
  return boss.rings.at(-1)?.echoed === true;
}

/** True if the last ring left the field, and no one was heard. */
export function isCountRingOver(state: GameState, boss: Count): boolean {
  const ring = boss.rings.at(-1);
  if (ring === undefined) return true;
  const { player } = state;
  const far = Math.hypot(player.x - ring.x, player.y - ring.y);
  // It passed Seven, and no dust is still before it.
  return (
    ring.radius > far + 60 &&
    !boss.dust.some((dust) => Math.hypot(dust.x - ring.x, dust.y - ring.y) > ring.radius)
  );
}
