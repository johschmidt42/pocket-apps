import { STRIDER } from "../content/swimmers.ts";
import type { Circle, Point } from "./enemy-helpers.ts";
import type { GameState } from "./state.ts";
import { fromGap, ringSize, shownSpouts } from "./strider-rings.ts";
import { landingOf } from "./striders.ts";

/**
 * How the bot (`bot.ts`) gets out of the water of the striders: away from the foam where a spout comes, out of the mark of
 * a leap, and through the gap of the wave of the last strider.
 */

/** The bot keeps this far from the edge of a spout and of the mark of a leap. */
const MARGIN = 42;
/** It goes to the gap while the wave is still this far from it. Behind the wave, it flies where it wants. */
const WAVE_AHEAD = 620;
const WAVE_BEHIND = 70;

/** The circles that the bot keeps out of. */
export function swimmerZones(state: GameState): Circle[] {
  const spouts = shownSpouts(state).map(({ x, y, size }) => ({
    x,
    y,
    radius: STRIDER.spout.radius * size + MARGIN,
  }));
  const landings = state.enemies.flatMap((enemy) => {
    const mark = enemy.kind === "strider" ? landingOf(enemy) : null;
    return mark === null ? [] : [{ ...mark, radius: STRIDER.leap.reach + MARGIN }];
  });
  return [...spouts, ...landings];
}

/** The place in the gap of a wave that comes, or `undefined` if none comes. */
export function dodgeWave({ player, attacks }: GameState): Point | undefined {
  for (const ring of attacks.strider.rings) {
    if (ring.gap === null || ring.fadeTicks !== null) continue;
    const distance = Math.hypot(player.x - ring.x, player.y - ring.y);
    const ahead = distance - ringSize(ring.ticks, true);
    if (ahead > WAVE_AHEAD || ahead < -WAVE_BEHIND) continue;
    if (fromGap(ring, player) < STRIDER.wave.gap * 0.2) return { x: player.x, y: player.y };
    return {
      x: ring.x + Math.cos(ring.gap) * distance,
      y: ring.y + Math.sin(ring.gap) * distance,
    };
  }
  return undefined;
}
