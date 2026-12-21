import { APHID, type AphidGroup } from "../content/enemies.ts";
import { ABOVE_FIELD, backFromTop, rowX, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import { dropPollen } from "./loot.ts";
import type { Aphid, Enemy, GameState } from "./state.ts";

// The aphid ("Blattlaus"): the target of the first lesson of the tutorial. It floats in a loose row and does nothing:
// no attack, and its body does not hurt Seven. One stone kills it, and it always drops a grain of pollen. See `APHID`
// in `content/enemies.ts`.

/** Adds the aphids of a group to the list. They wait over the top edge, over their places. */
export function addAphids(group: AphidGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const x = rowX(group.count, group.width ?? APHID.rowWidth, slot);
    enemies.push({
      kind: "aphid",
      id: enemies.length + 1,
      x,
      y: ABOVE_FIELD,
      prevX: x,
      prevY: ABOVE_FIELD,
      hitPoints: APHID.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(slot * APHID.entryGapSeconds),
      gasTicks: 0,
      slot,
      gasOnly: group.gasOnly === true,
    });
  }
}

/** The place of an aphid in its row at a tick. Each one floats a little around it, in its own rhythm. */
export function aphidPlaceOf(group: AphidGroup, aphid: Aphid, tick: number): Point {
  const time = tick * TICK_SECONDS;
  return {
    x:
      rowX(group.count, group.width ?? APHID.rowWidth, aphid.slot) +
      Math.sin(time * 0.7 + aphid.slot * 1.9) * APHID.floatX,
    y: group.top + Math.sin(time * 1.3 + aphid.slot * 2.3) * APHID.floatY,
  };
}

/** Moves one aphid for one tick: in from the top edge, then it floats at its place. */
export function moveAphid(state: GameState, aphid: Aphid, group: AphidGroup): void {
  const place = aphidPlaceOf(group, aphid, state.tick);
  switch (aphid.state) {
    case "waiting":
      if (aphid.stateTicks < aphid.delayTicks) return;
      setState(aphid, "entering");
      if (backFromTop(aphid, place, APHID.entrySeconds)) setState(aphid, "floating");
      return;
    case "entering":
      if (backFromTop(aphid, place, APHID.entrySeconds)) setState(aphid, "floating");
      return;
    case "floating":
      aphid.x = place.x;
      aphid.y = place.y;
      return;
  }
}

/**
 * A dead aphid drops one grain of pollen: the lesson teaches Seven to collect it. In the campaign, the last aphids of a
 * group can drop nothing: the group has a fixed sum (`openGrains()`). An aphid that is a guest of a hazard level drops
 * nothing: its hazard pays its share (`sim/guests.ts`).
 */
export function aphidDied(state: GameState, aphid: Aphid): void {
  if (aphid.guest === true) return;
  dropPollen(state, aphid.x, aphid.y, 1);
}
