import { bodyOf } from "../content/enemies.ts";
import { dartPart, dartPoint } from "./damselflies.ts";
import type { Circle } from "./enemy-helpers.ts";
import type { GameState } from "./state.ts";

/**
 * How the bot (`bot.ts`) gets out of the way of the damselflies: it keeps out of the two lines of a wheel, from the moment at
 * which they show. The place between the lines is safe.
 */

/** The bot keeps this far from the line of a dart. */
const MARGIN = 46;
/** It looks at the line in these steps, and behind a damselfly the line is free again. */
const STEP = 0.04;

/** The circles along the lines of the darts that the bot keeps out of. */
export function dancerZones(state: GameState): Circle[] {
  const { view } = state.field;
  const radius = bodyOf("damselfly").radius + MARGIN;
  return state.enemies.flatMap((enemy) => {
    const from = enemy.kind === "damselfly" ? dartPart(enemy, view) : null;
    if (enemy.kind !== "damselfly" || from === null) return [];
    const zones: Circle[] = [];
    for (let part = from; part <= 1; part += STEP)
      zones.push({ ...dartPoint(enemy, part, view), radius });
    return zones;
  });
}
