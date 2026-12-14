import { CADDIS } from "../content/caddis.ts";
import { isNaked } from "../sim/caddis-house.ts";
import type { Caddis } from "../sim/state.ts";

/**
 * How the head of the Master Builder shows (`sim/caddis.ts`): its turn against its body, and its size. It is a small file of
 * its own, because `enemy-looks.ts` and `caddis-view.ts` use it.
 */

/** The states in which its head looks straight ahead: it swims along its way, or it is in its house. */
const AHEAD: ReadonlySet<Caddis["state"]> = new Set([
  "coiling",
  "darting",
  "tucking",
  "rolling",
  "knocking",
]);

/**
 * The turn of its head against its body, in radians. Its body lies across the picture, and its face looks down to Seven:
 * then the player reads it. While it works on its house at the start, it looks at its house.
 */
export function caddisHeadTurn(boss: Pick<Caddis, "aimX" | "aimY" | "state" | "phase">): number {
  if (AHEAD.has(boss.state)) return 0;
  const { aimX, aimY } = boss;
  // It looks down, with a little of the direction of its body.
  const x = aimX * 0.3;
  const y = aimY * 0.3 - 0.9;
  const turn = Math.atan2(aimX * y - aimY * x, aimX * x + aimY * y);
  return boss.phase === 3 ? turn * 0.75 : turn;
}

/** The size of its head: in the snail shell and in its house, nobody sees it. */
export function caddisSize(boss: Caddis): number {
  if (boss.hat === "shell") {
    if (boss.state === "shelling") {
      const part = (boss.stateTicks / 120) * (1 / CADDIS.top.putSeconds);
      return Math.max(1 - part * 1.4, 0);
    }
    return boss.state === "dizzy" ? 0.75 : 0;
  }
  if (isNaked(boss)) return 1;
  return boss.out < 0.02 ? 0 : 1;
}
