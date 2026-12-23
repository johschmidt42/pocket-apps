import { SEEDHEAD } from "../content/seedheads.ts";
import type { Point } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import { fanAim, isRipe } from "./seedheads.ts";
import type { GameState, Seedhead } from "./state.ts";

// What the bot does with the ripe heads of the sunflower field (chapter 7): it shoots one when its fan of seeds would hit
// several enemies.

/** The bot shoots a head from at least this far under it, and it does not fly farther than this to a side for it. */
const UNDER = 70;
const FAR = 420;
/** The seeds hit well up to this distance. */
const REACH = 720;

/** The enemies that the fan of a head would hit now: they are in its angle and in its reach. */
export function fanCatch(state: GameState, head: Seedhead): number {
  const aim = fanAim(state, head);
  return state.enemies.filter((enemy) => {
    if (!isReachable(enemy)) return false;
    const x = enemy.x - head.x;
    const y = enemy.y - head.y;
    const off = Math.atan2(y, x) - aim;
    const angle = Math.abs(Math.atan2(Math.sin(off), Math.cos(off)));
    return Math.hypot(x, y) < REACH && angle < SEEDHEAD.spread / 2;
  }).length;
}

/** The ripe head whose fan would hit the most enemies, but at least `least`, or null. */
export function headToShoot(state: GameState, least: number): Point | null {
  const { player } = state;
  let best: Point | null = null;
  let most = least - 1;
  for (const head of state.seedheads) {
    if (!isRipe(head) || head.y < player.y + UNDER || Math.abs(head.x - player.x) > FAR) continue;
    const count = fanCatch(state, head);
    if (count <= most) continue;
    most = count;
    best = { x: head.x, y: head.y };
  }
  return best;
}
