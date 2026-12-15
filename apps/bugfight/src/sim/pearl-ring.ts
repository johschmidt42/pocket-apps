import { TALISMAN } from "../content/talismans.ts";
import type { Drop, GameState } from "./state.ts";

// The river pearl (a talisman): still water lies around Seven, and the enemy shots in it fly slower. He has more time to
// get out of their way. It hurts nobody and stops no shot: the user found the first two pearls too strong, or too much
// like the blast stones of the finale drum.

/** The part of its speed that a shot has now: less in the still water around Seven, else all of it. */
export function speedIn(state: GameState, drop: Drop): number {
  const { player } = state;
  if (!player.talismans.includes("pearl") || state.over === "lost") return 1;
  const { radius, slow } = TALISMAN.pearl;
  return Math.hypot(drop.x - player.x, drop.y - player.y) < radius ? slow : 1;
}
