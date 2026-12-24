import type { GameState } from "./state.ts";

/** The bot rests for the next big stone when the drum has fewer stones than this part of a full one. */
const REST_BELOW = 0.5;

/**
 * The bot with the drawn shot (`SeedTrigger` "drawn"): it fires a half drum, then it lets go until the next big stone is
 * ready. The drum fills again meanwhile. With the finale drum, it does not rest: that drum wants to be empty, and a drum that is
 * full again has the big stone too. With each other trigger, it never rests.
 */
export function createTriggerRest(): (state: GameState, full: number) => boolean {
  let resting = false;
  return ({ player }, full) => {
    const never = player.trigger !== "drawn" || player.drum === "finale";
    if (never || player.triggerPull >= 1) resting = false;
    else if (player.gauges.seeds.rounds < full * REST_BELOW) resting = true;
    return resting;
  };
}
