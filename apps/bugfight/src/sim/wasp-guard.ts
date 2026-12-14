import { WASP_GUARD } from "../content/waspqueen.ts";
import { isWrapped } from "./cocoons.ts";
import { cellCenter, cellsAround, QUEEN_CELL } from "./comb-cells.ts";
import { clamp } from "./curves.ts";
import {
  ABOVE_FIELD,
  aimAt,
  joinFight,
  OUT_OF_FIELD,
  setState,
  ticksOf,
  type Heading,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { GameState, WaspGuard, WaspQueen } from "./state.ts";

// The guard of the wasp queen (`waspqueen.ts`): 8 slim wasps that fly in a precise formation around her. She commands
// (`formation` in her state), and each wasp keeps its place (`slot`). A dead wasp leaves a gap: a gap in the ring lets the
// shots through, a gap in the phalanx is a free lane.

/** A wave of the wasp queen has no guard at its start: it comes when she calls it. */
export function addWaspGuards(): void {
  // Nothing to add.
}

export const isWaspGuard = (enemy: { kind: string }): enemy is WaspGuard =>
  enemy.kind === "waspguard";

/** The cells out of which the guard climbs: the six cells around the cell of the queen, and two more at the sides. */
export const GUARD_CELLS = [...cellsAround(QUEEN_CELL), { q: 2, r: 0 }, { q: -2, r: 0 }];

/** The guard comes: each missing wasp waits under the cap of its cell for `waitSeconds`. */
export function callGuard(state: GameState, waitSeconds: number): void {
  const taken = new Set(state.enemies.filter(isWaspGuard).map((guard) => guard.slot));
  const members = GUARD_CELLS.flatMap((cell, slot): WaspGuard[] => {
    if (taken.has(slot)) return [];
    const { x, y } = cellCenter(cell);
    return [
      {
        kind: "waspguard",
        id: 0,
        x,
        y,
        prevX: x,
        prevY: y,
        hitPoints: WASP_GUARD.hitPoints,
        state: "waiting",
        stateTicks: 0,
        delayTicks: ticksOf(waitSeconds),
        gasTicks: 0,
        slot,
        aimX: 0,
        aimY: -1,
      },
    ];
  });
  joinFight(state, members);
}

/** The place of a wasp in a formation, and the point to which it looks. */
export function placeOf(queen: WaspQueen, slot: number): { place: Point; look: Point } {
  const { count, ring, fanRadius, fanSpread, apart, phalanxY } = WASP_GUARD;
  const part = slot / (count - 1) - 0.5;
  switch (queen.formation) {
    case "ring": {
      const angle = (slot / count) * 2 * Math.PI + queen.ringTurn;
      const out = { x: Math.cos(angle), y: Math.sin(angle) };
      const place = { x: queen.x + out.x * ring, y: queen.y + out.y * ring };
      return { place, look: { x: place.x + out.x * 100, y: place.y + out.y * 100 } };
    }
    case "fan": {
      const angle = -Math.PI / 2 + part * fanSpread;
      const out = { x: Math.cos(angle), y: Math.sin(angle) };
      const place = { x: queen.x + out.x * fanRadius, y: queen.y + out.y * fanRadius };
      return { place, look: { x: place.x + out.x * 100, y: place.y + out.y * 100 } };
    }
    case "phalanx": {
      const place = { x: part * (count - 1) * apart, y: phalanxY };
      return { place, look: { x: place.x, y: place.y - 100 } };
    }
    case "parade": {
      const side = slot % 2 === 0 ? -1 : 1;
      const row = Math.floor(slot / 2);
      const place = { x: side * (FIELD.width / 2 - 70 - row * 74), y: FIELD.height / 2 - 56 };
      return { place, look: { x: place.x, y: place.y - 100 } };
    }
  }
}

/** It glides to its place: fast when it is far, soft at the end. */
function glide(guard: WaspGuard, place: Point): void {
  const dx = place.x - guard.x;
  const dy = place.y - guard.y;
  const far = Math.hypot(dx, dy);
  if (far < 0.5) return;
  const step = Math.min(WASP_GUARD.speed * TICK_SECONDS, far * 0.16);
  guard.x += (dx / far) * step;
  guard.y += (dy / far) * step;
}

/** True when a wasp of the fan shoots in this tick. */
function shootsNow(queen: WaspQueen): boolean {
  const { fanReadySeconds, fanEverySeconds, fanShots } = WASP_GUARD;
  const since = queen.formationTicks - ticksOf(fanReadySeconds);
  const every = ticksOf(fanEverySeconds);
  return queen.formation === "fan" && since >= 0 && since % every === 0 && since < every * fanShots;
}

/** It shoots a sting along its ray. */
function shoot(state: GameState, guard: WaspGuard): void {
  const { stingSpeed, stingRadius, radius } = WASP_GUARD;
  const x = guard.x + guard.aimX * radius;
  const y = guard.y + guard.aimY * radius;
  state.drops.push({
    x,
    y,
    prevX: x,
    prevY: y,
    speedX: guard.aimX * stingSpeed,
    speedY: guard.aimY * stingSpeed,
    radius: stingRadius,
    look: "spine",
  });
}

/** Moves one wasp of the guard for one tick. */
export function moveWaspGuard(state: GameState, guard: WaspGuard, events: SimEvent[]): void {
  const queen = state.enemies.find((enemy): enemy is WaspQueen => enemy.kind === "waspqueen");
  if (queen === undefined) return;
  const { hatchSeconds, alignSeconds, aimSeconds, thrustSpeed } = WASP_GUARD;
  switch (guard.state) {
    case "waiting":
      if (guard.stateTicks >= guard.delayTicks) setState(guard, "hatching");
      return;
    case "hatching":
      if (guard.stateTicks >= ticksOf(hatchSeconds)) setState(guard, "flying");
      return;
    case "flying": {
      const { place, look } = placeOf(queen, guard.slot);
      glide(guard, place);
      aimAt(guard, look);
      if (shootsNow(queen)) {
        shoot(state, guard);
        events.push({ type: "wasp-queen-thrust", x: guard.x, y: guard.y });
      }
      if (queen.formation === "phalanx" && queen.formationTicks === ticksOf(alignSeconds)) {
        guard.x = place.x;
        guard.y = place.y;
        guard.aimX = 0;
        guard.aimY = -1;
        setState(guard, "aiming");
      }
      return;
    }
    case "aiming":
      if (guard.stateTicks < ticksOf(aimSeconds)) return;
      setState(guard, "thrusting");
      events.push({ type: "wasp-queen-thrust", x: guard.x, y: guard.y });
      return;
    case "thrusting":
      guard.y -= thrustSpeed * TICK_SECONDS;
      if (guard.y > -FIELD.height / 2 - OUT_OF_FIELD) return;
      // It comes back over the top edge to its place.
      guard.x = clamp(guard.x, -FIELD.width / 2, FIELD.width / 2);
      guard.y = ABOVE_FIELD;
      guard.prevX = guard.x;
      guard.prevY = guard.y;
      setState(guard, "flying");
      return;
  }
}

/** The lane of its thrust while it shows and while it thrusts: the bot gets out of it. Null at other times. */
export function guardLine(guard: WaspGuard): Heading | null {
  return guard.state === "aiming" || guard.state === "thrusting" ? guard : null;
}

/** True if the queen has a guard that can still fight. */
export function livingGuards(state: GameState): WaspGuard[] {
  return state.enemies.filter(isWaspGuard).filter((guard) => !isWrapped(state, guard));
}
