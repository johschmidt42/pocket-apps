import { clamp } from "./curves.ts";
import { KEY_SPEED, TICK_SECONDS } from "./field.ts";
import type { Player } from "./state.ts";

// The swivel barrels (a setting, `content/barrel-aims.ts`). They turn with the flight of Seven to the side: at full
// speed (`KEY_SPEED`), they reach their largest angle. When he stops, they turn back to straight up.

/** The barrel follows the flight with this time: a short delay, so that a jump of the mouse does not flick it. */
const FOLLOW_SECONDS = 0.12;

/**
 * The barrels for one tick: `movedX` is the way of Seven to the side in this tick. With straight barrels
 * (`swivelLimit` 0), they turn back to straight up: the setting can change in a game.
 */
export function swivelBarrel(player: Player, movedX: number): void {
  const wanted = clamp(movedX / TICK_SECONDS / KEY_SPEED, -1, 1) * player.swivelLimit;
  player.swivel += (wanted - player.swivel) * Math.min(TICK_SECONDS / FOLLOW_SECONDS, 1);
}
