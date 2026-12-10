import { CARPENTER, type AntGroup } from "../content/enemies.ts";
import { spitStep } from "./ants.ts";
import { blockStarts, entryOf, placeOf, waveTick } from "./formations.ts";
import { inView } from "./motions.ts";
import {
  restartOverPlace,
  aimAt,
  backFromTop,
  OUT_OF_FIELD,
  setState,
  ticksOf,
} from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Carpenter, Enemy, GameState } from "./state.ts";
import type { SimEvent } from "./events.ts";

// The carpenter ant ("Rossameise"), a variant of the flying ant. It flies in a block and spits as the flying ants do:
// the block, the way in from the corners, the sway and the spit are the ones of `ants.ts`. Its own part is the dive: a
// hit wakes it, and it dives at Seven.

/** Adds the block of carpenter ants of a wave to the list. All wait out of the field. */
export function addCarpenters(block: AntGroup, enemies: Enemy[]): void {
  for (const { column, row, side, start, delayTicks } of blockStarts(block, "carpenter")) {
    enemies.push({
      kind: "carpenter",
      id: enemies.length + 1,
      x: start.x,
      y: start.y,
      prevX: start.x,
      prevY: start.y,
      hitPoints: CARPENTER.hitPoints,
      state: "waiting",
      stateTicks: 0,
      column,
      row,
      side,
      delayTicks,
      gasTicks: 0,
      aimX: 0,
      aimY: -1,
    });
  }
}

/** True while a carpenter ant rages or dives: then it attacks. */
export function isDiving(carpenter: Carpenter): boolean {
  return carpenter.state === "rage" || carpenter.state === "diving";
}

/** True if one more carpenter ant may start a dive: only a few dive at the same time. */
function mayDive(state: GameState): boolean {
  let diving = 0;
  for (const enemy of state.enemies) {
    if (enemy.kind === "carpenter" && isDiving(enemy)) diving += 1;
  }
  return diving < CARPENTER.mostDiving;
}

/** A carpenter ant in its place opens its jaws and starts its dive. */
function rage(state: GameState, carpenter: Carpenter): void {
  setState(carpenter, "rage");
  aimAt(carpenter, state.player);
}

/** A hit wakes a carpenter ant in its place, also in its spit: it dives at Seven. A dead one does not. */
export function wakeCarpenter(state: GameState, carpenter: Carpenter): void {
  const inPlace = carpenter.state === "formation" || carpenter.state === "spitting";
  if (carpenter.hitPoints <= 0 || !inPlace || !mayDive(state)) return;
  rage(state, carpenter);
}

/** Moves one carpenter ant for one tick. */
export function moveCarpenter(
  state: GameState,
  carpenter: Carpenter,
  block: AntGroup,
  events: SimEvent[],
): void {
  const place = placeOf(block, carpenter, waveTick(state));
  switch (carpenter.state) {
    case "waiting":
      if (carpenter.stateTicks < carpenter.delayTicks) return;
      setState(carpenter, "entering");
      enter(carpenter, block, place);
      return;
    case "entering":
      enter(carpenter, block, place);
      return;
    case "formation":
      carpenter.x = place.x;
      carpenter.y = place.y;
      // Out of the field (a block that flies by), it does not attack.
      if (state.over !== null || !inView(carpenter)) return;
      if (random(state) < TICK_SECONDS / CARPENTER.diveEverySeconds && mayDive(state)) {
        rage(state, carpenter);
      } else if (random(state) < TICK_SECONDS / CARPENTER.spitEverySeconds) {
        setState(carpenter, "spitting");
      }
      return;
    case "spitting":
      carpenter.x = place.x;
      carpenter.y = place.y;
      if (spitStep(state, carpenter, CARPENTER.radius, events)) setState(carpenter, "formation");
      return;
    case "rage":
      // It holds its place and turns to Seven. At the end, its direction is fixed.
      carpenter.x = place.x;
      carpenter.y = place.y;
      aimAt(carpenter, state.player);
      if (carpenter.stateTicks < ticksOf(CARPENTER.rageSeconds)) return;
      // After the end of the game, it does not dive.
      if (state.over === null) {
        setState(carpenter, "diving");
        events.push({ type: "enemy-dive", id: carpenter.id });
      } else {
        setState(carpenter, "formation");
      }
      return;
    case "diving": {
      const way = CARPENTER.diveSpeed * TICK_SECONDS;
      carpenter.x += carpenter.aimX * way;
      carpenter.y += carpenter.aimY * way;
      const out =
        Math.abs(carpenter.x) > FIELD.width / 2 + OUT_OF_FIELD ||
        Math.abs(carpenter.y) > FIELD.height / 2 + OUT_OF_FIELD;
      if (out) {
        // It comes back from the top edge, over its place.
        setState(carpenter, "returning");
        restartOverPlace(carpenter, place);
      }
      return;
    }
    case "returning":
      if (backFromTop(carpenter, place, CARPENTER.returnSeconds)) setState(carpenter, "formation");
      return;
  }
}

/** The way in to the place, as the flying ants fly it. */
function enter(carpenter: Carpenter, block: AntGroup, place: { x: number; y: number }): void {
  const { point, arrived } = entryOf(block, carpenter, place);
  carpenter.x = point.x;
  carpenter.y = point.y;
  if (arrived) setState(carpenter, "formation");
}
