import { CADDIS as BOSS, CADDIS_NET as NET } from "../content/caddis.ts";
import { clamp } from "./curves.ts";
import { joinFight, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { CaddisNet, GameState } from "./state.ts";

/**
 * The nets of the Master Builder (`caddis.ts`): some kinds of caddisfly larvae spin nets between stones, and the current
 * brings their food into them. A net hangs across the field between two stones. It stops the shots, and Seven cannot fly
 * through it. It never holds him. A few hits cut a piece out of it. See `CADDIS_NET`.
 */

/** A wave of the Master Builder has no nets at its start. */
export function addCaddisNets(): void {
  // Nothing to add.
}

/** It spins a net around the column `x`, at the height `y`. */
export function spinNet(state: GameState, x: number, y: number): void {
  const half = ((NET.count - 1) / 2) * NET.apart;
  const most = FIELD.width / 2 - half - NET.apart;
  const middle = clamp(x, -most, most);
  const pieces = Array.from({ length: NET.count }, (_, place): CaddisNet => {
    const at = middle - half + place * NET.apart;
    return {
      kind: "caddisnet",
      id: 0,
      x: at,
      y,
      prevX: at,
      prevY: y,
      hitPoints: NET.hitPoints,
      state: "spinning",
      stateTicks: 0,
      delayTicks: 0,
      gasTicks: 0,
      place,
    };
  });
  joinFight(state, pieces);
}

/** The pieces of the nets in the field. */
export function netsOf(state: GameState): CaddisNet[] {
  return state.enemies.filter((enemy): enemy is CaddisNet => enemy.kind === "caddisnet");
}

/** Moves a piece of a net for one tick: at first its threads run, then it hangs. */
export function moveCaddisNet(net: CaddisNet): void {
  if (net.state === "spinning" && net.stateTicks >= ticksOf(BOSS.net.spinSeconds))
    setState(net, "hanging");
}

/** An old net goes away (`startAttacks` of its kind). */
export function netsLeave(state: GameState, nets: readonly CaddisNet[]): void {
  if (!nets.some(isOld)) return;
  state.enemies = state.enemies.filter((enemy) => enemy.kind !== "caddisnet" || !isOld(enemy));
}

const isOld = (net: CaddisNet): boolean =>
  net.state === "hanging" && net.stateTicks >= ticksOf(NET.hangSeconds);

/** All nets are gone: the house burst. */
export function cutNets(state: GameState): void {
  state.enemies = state.enemies.filter((enemy) => enemy.kind !== "caddisnet");
}

/** Seven slides out of a net at this speed, if it was spun on his place. */
const SLIDE = 500;

/**
 * The flight of Seven stops at a net, as at the edge of the field: he slides along it, and he flies through its holes.
 * `from` is his place before this tick.
 */
export function stopAtNets(state: GameState, from: Point): void {
  const { player } = state;
  for (const net of state.enemies) {
    if (net.kind !== "caddisnet" || net.state !== "hanging") continue;
    const half = NET.half + 15;
    if (Math.abs(player.x - net.x) > NET.apart / 2) continue;
    const below = from.y <= net.y;
    const was = Math.abs(from.y - net.y);
    // He is in it, or he jumped over it in this tick.
    const crossed = from.y <= net.y !== player.y <= net.y && was >= half - 1;
    if (Math.abs(player.y - net.y) >= half && !crossed) continue;
    const least = was >= half - 1 ? half : Math.min(was + SLIDE * TICK_SECONDS, half);
    player.y = below ? net.y - least : net.y + least;
  }
}
