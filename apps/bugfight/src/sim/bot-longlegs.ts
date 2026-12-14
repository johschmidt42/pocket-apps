import { CELLAR_SPIDER } from "../content/longlegs.ts";
import type { Circle, Point } from "./enemy-helpers.ts";
import { loopNow } from "./silk-loops.ts";
import type { GameState } from "./state.ts";

/**
 * How the bot (`bot.ts`) gets along with the cellar spiders: out of the loops before they close, and through under their
 * rope while it is high.
 */

/** The bot keeps this far from the edge of a loop. */
const MARGIN = 34;
/** It does not look at a rope that is still this far over it. */
const ROPE_AHEAD = 330;
/** It keeps this far from the line of the rope, on both sides: the rope sweeps over this band near the floor. */
const ROPE_KEEP = 128;
/** The part of a turn in which it starts its way through: right after the rope leaves the floor, until it is at its top. */
const ROPE_OPEN = { from: 0.11, to: 0.55 };

/** The circles that the bot keeps out of: the places of the loops, from the moment that they fly. */
export function loopZones({ attacks }: GameState): Circle[] {
  return attacks.cellarspider.loops
    .filter((loop) => loop.slackTicks === null && loopNow(loop).phase !== "back")
    .map(({ x, y }) => ({ x, y, radius: CELLAR_SPIDER.lasso.radius + MARGIN }));
}

/** The place that the bot wants because of the rope, or `undefined` if the rope is no danger. */
export function dodgeRope({ player, attacks }: GameState, want: Point): Point | undefined {
  const { rope } = attacks.cellarspider;
  if (rope?.phase !== "swinging") return undefined;
  const over = rope.y - player.y;
  if (over > ROPE_AHEAD) return undefined;
  // It is through: it stays over the rope.
  if (over < -ROPE_KEEP * 0.75) return { x: want.x, y: Math.max(want.y, rope.y + ROPE_KEEP) };
  const part = (rope.turn / (2 * Math.PI)) % 1;
  const open = part > ROPE_OPEN.from && part < ROPE_OPEN.to;
  // On its way through, it does not turn back.
  const goes = open && over < ROPE_KEEP * 1.6;
  return { x: player.x, y: goes || over < 0 ? rope.y + ROPE_KEEP : rope.y - ROPE_KEEP };
}
