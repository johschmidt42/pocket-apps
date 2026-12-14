import { FRUIT_FLY } from "../content/flies.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { ringRadius, waveWidth } from "./fly-swarms.ts";
import type { FlySwarm, GameState } from "./state.ts";

/**
 * How the bot (`bot.ts`) gets out of the shapes of the fruit flies: under or over the arrow, through the gap of the ring,
 * and around the open end of the wave.
 */

/** The bot keeps this far from the flies of a shape. */
const KEEP = 62;
/** The bot stays this far from the edges of the field. */
const EDGE = 40;

/** The place out of the shape of a cloud, or `undefined` if the bot is out of it. `want`: where the bot wants to fly. */
function outOfShape(swarm: FlySwarm, player: Point, want: Point): Point | undefined {
  // While the cloud makes its shape, it follows the bot: only the wave has its place already.
  if (swarm.phase === "resting") return undefined;
  if (swarm.phase === "gathering" && swarm.shape !== "wave") return undefined;
  switch (swarm.shape) {
    case "arrow": {
      const passed = (player.x - swarm.x) * swarm.side < -FRUIT_FLY.arrow.length;
      const keep = FRUIT_FLY.arrow.halfHeight + KEEP;
      if (passed || Math.abs(want.y - swarm.y) >= keep) return undefined;
      const below = swarm.y - keep;
      // It keeps its side. With no room under the arrow, it goes over it.
      const down = below > -FIELD.height / 2 + EDGE && player.y <= swarm.y + 30;
      return { x: player.x, y: down ? below : swarm.y + keep };
    }
    case "ring": {
      const radius = ringRadius(swarm);
      const inside = Math.hypot(player.x - swarm.x, player.y - swarm.y) < radius + KEEP;
      const way = { x: swarm.x + swarm.side * (FRUIT_FLY.ring.radius + KEEP * 2), y: swarm.y };
      if (inside) return { x: way.x, y: swarm.y };
      // Out of the ring, it waits at the side.
      return Math.hypot(want.x - swarm.x, want.y - swarm.y) < radius + KEEP ? way : undefined;
    }
    case "wave": {
      if (swarm.y < player.y - 120) return undefined;
      const end = waveWidth(swarm.flies) - FIELD.width / 2 + KEEP;
      const free = Math.min(end, FIELD.width / 2 - EDGE);
      // In the free part of the width, the bot flies where it wants.
      return want.x * swarm.side > free ? undefined : { x: free * swarm.side, y: want.y };
    }
    case "whirl":
    case "ribbon":
    case "ball":
      return undefined;
  }
}

/** The place that gets the bot out of the attack of a cloud of fruit flies, or `undefined` if none attacks it. */
export function dodgeSwarms(state: GameState, want: Point): Point | undefined {
  for (const swarm of state.attacks.fruitfly.swarms) {
    const place = outOfShape(swarm, state.player, want);
    if (place !== undefined) return place;
  }
  return undefined;
}
