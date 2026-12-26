import { SOLDIER, type SoldierGroup } from "../content/enemies.ts";
import { ABOVE_FIELD, OUT_OF_FIELD, setState, ticksOf, type Heading } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Enemy, GameState, Soldier } from "./state.ts";
import type { SimEvent } from "./events.ts";
import { aimPointOf } from "./target.ts";

/**
 * The soldiers of the queen of the ants: they fly out of her when she commands them, dive at Seven, and come back from
 * the top until a weapon kills them. See `SOLDIER` in `content/enemies.ts`.
 */

/**
 * Adds the soldiers of a group: they wait over the middle of the field, then fly to their places. The boss fight has
 * none at the start: only the queen brings them.
 */
export function addSoldiers(group: SoldierGroup, enemies: Enemy[]): void {
  for (let index = 0; index < group.count; index++) {
    enemies.push(newSoldier(enemies.length + 1, { x: 0, y: ABOVE_FIELD }, index, 0));
  }
}

/**
 * The place of a soldier over the field for its turn `index`. The golden ratio spreads the places over the width: two
 * turns that come one after the other are never near each other.
 */
export function soldierPlace(index: number): { x: number; y: number } {
  const part = (index * 0.618034 + 0.2) % 1;
  return { x: (part - 0.5) * (FIELD.width - 300), y: SOLDIER.placeY };
}

/**
 * The first turn from `turn` on with a place where no other soldier is or flies to: two soldiers never wait one on the
 * other. The places of the next turns are spread: one of them is free.
 */
export function freeTurn(state: GameState, turn: number, self?: Soldier): number {
  const isTaken = (x: number) =>
    state.enemies.some(
      (enemy) =>
        enemy.kind === "soldier" &&
        enemy !== self &&
        enemy.state !== "diving" &&
        Math.abs(enemy.toX - x) < SOLDIER.radius * 3,
    );
  let free = turn;
  while (isTaken(soldierPlace(free).x)) free += 1;
  return free;
}

/** A new soldier: it waits for `delaySeconds` at `from` (in the queen), then flies out to its place for turn `index`. */
export function newSoldier(
  id: number,
  from: { x: number; y: number },
  index: number,
  delaySeconds: number,
): Soldier {
  const to = soldierPlace(index);
  return {
    kind: "soldier",
    id,
    x: from.x,
    y: from.y,
    prevX: from.x,
    prevY: from.y,
    hitPoints: SOLDIER.hitPoints,
    state: "waiting",
    stateTicks: 0,
    delayTicks: ticksOf(delaySeconds),
    gasTicks: 0,
    fromX: from.x,
    fromY: from.y,
    toX: to.x,
    toY: to.y,
    aimX: 0,
    aimY: -1,
    dives: index,
  };
}

/** The flight from `from` to its place in `seconds`: fast at first, slow at the end. Returns true at its place. */
function flyToPlace(soldier: Soldier, seconds: number): boolean {
  const part = Math.min(soldier.stateTicks / ticksOf(seconds), 1);
  const ease = 1 - (1 - part) ** 3;
  soldier.x = soldier.fromX + (soldier.toX - soldier.fromX) * ease;
  soldier.y = soldier.fromY + (soldier.toY - soldier.fromY) * ease;
  return part >= 1;
}

/** True when it is out of the field after its dive. */
function isOut(soldier: Soldier): boolean {
  return (
    soldier.y < -FIELD.height / 2 - OUT_OF_FIELD ||
    soldier.y > ABOVE_FIELD ||
    Math.abs(soldier.x) > FIELD.width / 2 + OUT_OF_FIELD
  );
}

/** Moves one soldier for one tick. */
export function moveSoldier(state: GameState, soldier: Soldier, events: SimEvent[]): void {
  switch (soldier.state) {
    case "waiting":
      if (soldier.stateTicks >= soldier.delayTicks) setState(soldier, "out");
      return;
    case "out":
      if (flyToPlace(soldier, SOLDIER.outSeconds)) setState(soldier, "aiming");
      return;
    case "returning":
      if (flyToPlace(soldier, SOLDIER.returnSeconds)) setState(soldier, "aiming");
      return;
    case "aiming": {
      // It aims at Seven all the time. Its last aim is the line of its dive.
      const target = aimPointOf(state, soldier);
      const dx = target.x - soldier.x;
      const dy = target.y - soldier.y;
      const distance = Math.hypot(dx, dy);
      // On Seven itself, it has no direction: it dives straight down.
      soldier.aimX = distance < 1 ? 0 : dx / distance;
      soldier.aimY = distance < 1 ? -1 : dy / distance;
      if (soldier.stateTicks >= ticksOf(SOLDIER.aimSeconds)) {
        setState(soldier, "diving");
        events.push({ type: "enemy-dive", id: soldier.id });
      }
      return;
    }
    case "diving": {
      const step = SOLDIER.diveSpeed * TICK_SECONDS;
      soldier.x += soldier.aimX * step;
      soldier.y += soldier.aimY * step;
      if (!isOut(soldier)) return;
      // It comes back from the top to a new place.
      soldier.dives = freeTurn(state, soldier.dives + 1, soldier);
      const place = soldierPlace(soldier.dives);
      soldier.fromX = place.x;
      soldier.fromY = ABOVE_FIELD;
      soldier.toX = place.x;
      soldier.toY = place.y;
      soldier.x = place.x;
      soldier.y = ABOVE_FIELD;
      soldier.prevX = soldier.x;
      soldier.prevY = soldier.y;
      setState(soldier, "returning");
      return;
    }
  }
}

/** The line of its attack: while it aims and while it dives. The bot gets out of it. */
export function soldierLine(soldier: Soldier): Heading | null {
  return soldier.state === "aiming" || soldier.state === "diving" ? soldier : null;
}
