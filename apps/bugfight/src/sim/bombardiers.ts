import { BOMBARDIER, type BombardierGroup } from "../content/enemies.ts";
import {
  ABOVE_FIELD,
  aimAt,
  nextInRow,
  rowX,
  setState,
  ticksOf,
  type Point,
  type RowAttack,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import type { Bombardier, Enemy, GameState } from "./state.ts";

/** Adds the bombardier beetles of a wave to the list. They wait over the field and come one after the other. */
export function addBombardiers(group: BombardierGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const x = slotX(group, slot);
    enemies.push({
      kind: "bombardier",
      id: enemies.length + 1,
      x,
      y: ABOVE_FIELD,
      prevX: x,
      prevY: ABOVE_FIELD,
      hitPoints: BOMBARDIER.hitPoints,
      state: "waiting",
      stateTicks: 0,
      slot,
      volleys: 0,
      // The tip of its back part points up: its head looks down, to the field.
      aimX: 0,
      aimY: 1,
      delayTicks: ticksOf(slot * BOMBARDIER.entryGapSeconds),
      gasTicks: 0,
    });
  }
}

/** The middle of the place of a bombardier in its row. */
function slotX(group: BombardierGroup, slot: number): number {
  return rowX(group.count, BOMBARDIER.rowWidth, slot);
}

/** The place of a bombardier at a tick. It floats around its place. */
export function bombardierPlaceOf(
  group: BombardierGroup,
  bombardier: Bombardier,
  tick: number,
): Point {
  const time = tick * TICK_SECONDS;
  return {
    x: slotX(group, bombardier.slot) + Math.sin(time * 0.5 + bombardier.id) * BOMBARDIER.floatX,
    y: group.top + Math.sin(time * 1.1 + bombardier.id * 1.7) * BOMBARDIER.floatY,
  };
}

/**
 * The fan of hot drops: `BOMBARDIER.shots` drops around the direction of the tip. From one shot to the next of
 * the same beetle, the fan turns by `fanShift`: to the left, in the middle, to the right, and again.
 */
function shoot(state: GameState, bombardier: Bombardier, events: SimEvent[]): void {
  const turn = ((bombardier.volleys % 3) - 1) * BOMBARDIER.fanShift;
  const middle = Math.atan2(bombardier.aimY, bombardier.aimX) + turn;
  const x = bombardier.x + bombardier.aimX * BOMBARDIER.tipDistance;
  const y = bombardier.y + bombardier.aimY * BOMBARDIER.tipDistance;
  for (let shot = 0; shot < BOMBARDIER.shots; shot++) {
    const angle = middle + (shot - (BOMBARDIER.shots - 1) / 2) * BOMBARDIER.spread;
    state.drops.push({
      x,
      y,
      prevX: x,
      prevY: y,
      speedX: Math.cos(angle) * BOMBARDIER.dropSpeed,
      speedY: Math.sin(angle) * BOMBARDIER.dropSpeed,
      radius: BOMBARDIER.dropRadius,
    });
  }
  bombardier.volleys += 1;
  events.push({ type: "bombard", x, y });
}

/** Moves one bombardier for one tick. */
export function moveBombardier(
  state: GameState,
  bombardier: Bombardier,
  group: BombardierGroup,
  events: SimEvent[],
): void {
  const place = bombardierPlaceOf(group, bombardier, state.tick);
  switch (bombardier.state) {
    case "waiting":
      if (bombardier.stateTicks < bombardier.delayTicks) return;
      setState(bombardier, "entering");
      return;
    case "entering": {
      // From the top edge down to its place: fast at first, slow at the end.
      const entryTicks = ticksOf(BOMBARDIER.entrySeconds);
      const rest = 1 - Math.min(bombardier.stateTicks / entryTicks, 1);
      bombardier.x = place.x;
      bombardier.y = ABOVE_FIELD + (place.y - ABOVE_FIELD) * (1 - rest * rest);
      if (bombardier.stateTicks >= entryTicks) setState(bombardier, "hovering");
      return;
    }
    case "hovering":
      // It floats at its place, with its head down to the field and the tip of its back part up.
      bombardier.x = place.x;
      bombardier.y = place.y;
      bombardier.aimX = 0;
      bombardier.aimY = 1;
      return;
    case "aiming":
      // It floats on at its place and turns its back to Seven. It follows him until the bang.
      bombardier.x = place.x;
      bombardier.y = place.y;
      aimAt(bombardier, state.player);
      if (bombardier.stateTicks < ticksOf(BOMBARDIER.aimSeconds)) return;
      // After the end of a game, it does not shoot any more.
      if (state.over === null) shoot(state, bombardier, events);
      setState(bombardier, "recoiling");
      return;
    case "recoiling":
      // It floats on at its place. Thus it does not jump when it floats again.
      bombardier.x = place.x;
      bombardier.y = place.y;
      if (bombardier.stateTicks >= ticksOf(BOMBARDIER.recoilSeconds)) {
        setState(bombardier, "hovering");
      }
      return;
  }
}

/** The first shot of the bombardiers: the bombardier at the left shoots after a time. */
export function firstBombardierAttack(): RowAttack {
  return { ticks: ticksOf(BOMBARDIER.firstAttackSeconds), slot: 0 };
}

/**
 * The bombardiers shoot one after the other, in the order of the row. When it is time, the next bombardier at its
 * place starts to aim. A bombardier that is not at its place lets the next one go. `free` are the bombardiers that
 * are not wrapped.
 */
export function startBombardierAttacks(
  state: GameState,
  free: Bombardier[],
  group: BombardierGroup,
): void {
  if (state.over !== null) return;
  const every = BOMBARDIER.shotEverySeconds / group.count;
  const ready = nextInRow(state.attacks.bombardier, group.count, every, (slot) =>
    free.find((bombardier) => bombardier.slot === slot && bombardier.state === "hovering"),
  );
  if (ready !== undefined) setState(ready, "aiming");
}
