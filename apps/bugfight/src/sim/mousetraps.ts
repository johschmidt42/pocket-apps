import {
  MOUSETRAPS,
  type CricketGroup,
  type MousetrapGroup,
  type TrapTable,
} from "../content/mousetraps.ts";
import type { Jar, Paw, Trap, TrapFloor } from "./cellar-hazards-state.ts";
import { addCricket, addCrickets, isCricketGone, isFed, knockCrickets } from "./crickets.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import { isPollenFlying, sendPollen } from "./loot.ts";
import { openGrains } from "./pollen-budget.ts";
import { addPaw, movePaw } from "./mouse-paw.ts";
import type { Cricket, GameState } from "./state.ts";
import { tickChain, trapFloorOf, wayOfStretch } from "./trap-chain.ts";
import { addTrap, isGone, moveTrap, snap, throwBait } from "./traps.ts";
import { cellPlace, columnPlace, isOpen, throwsOf, wayFrom, wayOf } from "./trap-ways.ts";

// The mousetraps ("Die Mausefallen"): a hazard level in the pantry of the cellar. The floor runs under Seven and brings rows
// of open traps and lines of crickets. What snaps flies, and it sets off the next things: a chain. At the end, the floor
// stands still, and Seven leads the paw of the mouse onto the giant trap. See `MOUSETRAPS` in `content/mousetraps.ts`.

/** A row comes in this far over the top edge. */
const OVER = FIELD.height / 2 + 80;

/** The first state of the level: the first stretch is next. */
export function firstTrapFloor(): TrapFloor {
  return {
    ...{ phase: "run", stretch: -1, ticks: 0, speed: 0, travelled: 0, way: 0, rows: 0 },
    ...{ strokes: 0, thieves: [], traps: [], jars: [], paws: [], pause: 0 },
    ...{ chain: null, chains: 0, longest: 0, wordTicks: 0, bitten: false },
  };
}

/** True until the crumbs of the giant trap fell and Seven has his pollen. */
export function areTrapsThere(state: GameState): boolean {
  const floor = trapFloorOf(state);
  if (floor === null) return false;
  return (
    floor.phase !== "end" || floor.ticks < ticksOf(MOUSETRAPS.endSeconds) || isPollenFlying(state)
  );
}

/** The hint of the level now, or null. */
export function trapHint(
  state: GameState,
): "greatchain" | "gianttrap" | "paw" | "mousetraps" | null {
  const floor = trapFloorOf(state);
  if (floor === null || floor.phase === "end") return null;
  const seconds = floor.ticks / TICKS_PER_SECOND;
  if (floor.phase === "finale")
    return floor.traps.some(({ kind }) => kind === "giant") ? "gianttrap" : null;
  if (floor.wordTicks > 0) return "greatchain";
  const firstPaw = state.wave.mousetraps?.stretches.findIndex(({ paws }) => paws.length > 0);
  if (floor.stretch === firstPaw && seconds < MOUSETRAPS.hintSeconds) return "paw";
  return floor.stretch <= 0 && seconds < MOUSETRAPS.hintSeconds ? "mousetraps" : null;
}

/** The place in the field from which a table of rows comes in: its last line first. */
function layRow(state: GameState, table: TrapTable, row: number, y: number): void {
  for (const trap of table.traps)
    if (trap.row === row) addTrap(state, trap, { x: columnPlace(trap.column), y }, null);
  for (const jar of table.jars) {
    if (jar.row !== row) continue;
    const x = columnPlace(jar.column);
    state.attacks.cricket.jars.push({ id: state.nextId, x, y, prevX: x, prevY: y });
    state.nextId += 1;
  }
  for (const cricket of table.crickets) {
    if (cricket.row !== row) continue;
    const way = wayOf(cricket.toward);
    const aim = Math.atan2(way.y, way.x);
    // Two of them, one behind the other. They march when the player sees them.
    for (const side of [-1, 1])
      addCricket(
        state,
        { x: columnPlace(cricket.column) + way.x * side * 34, y: y + way.y * side * 34 },
        aim,
        ticksOf(MOUSETRAPS.cricket.march),
      );
  }
}

/** A table of traps falls on the floor, one trap after the other, from the left to the right. */
function dropTable(state: GameState, { traps }: TrapTable): void {
  for (const trap of traps)
    addTrap(
      state,
      trap,
      cellPlace(trap),
      ticksOf((trap.column * 2 + trap.row) * MOUSETRAPS.fall.gap),
    );
}

/**
 * The level for one tick (`startAttacks` of the kind "cricket"): the floor runs, the rows, the crickets and the paw come,
 * and all traps move.
 */
export function trapsPlay(
  state: GameState,
  _free: Cricket[],
  group: MousetrapGroup,
  events: SimEvent[],
): void {
  const floor = state.attacks.cricket;
  floor.ticks += 1;
  tickChain(state);
  if (state.over === null) direct(state, floor, group, events);
  const wanted = floor.phase === "run" ? (group.stretches[floor.stretch]?.speed ?? 0) : 0;
  const change = MOUSETRAPS.floorChange * TICK_SECONDS * (wanted === 0 ? 1.6 : 1);
  floor.speed += clamp(wanted - floor.speed, -change, change);
  const way = floor.speed * TICK_SECONDS;
  floor.travelled += way;
  floor.way += way;
  for (const trap of floor.traps) moveTrap(state, trap, way, events);
  floor.traps = floor.traps.filter((trap) => !isGone(trap));
  for (const jar of floor.jars) moveJar(jar, way);
  floor.jars = floor.jars.filter(({ y }) => y > -OVER);
  floor.paws = floor.paws.filter((paw) => movePaw(state, paw, events));
  const caught = floor.paws.find(({ phase }) => phase === "caught");
  if (caught !== undefined) holdPaw(state, floor, caught);
  state.enemies = state.enemies.filter(
    (enemy) => enemy.kind !== "cricket" || !isCricketGone(enemy),
  );
  catchThieves(state, floor, events);
}

function moveJar(jar: Jar, way: number): void {
  jar.prevX = jar.x;
  jar.prevY = jar.y;
  jar.y -= way;
}

/** Brings what comes now: the next stretch, the rows, the crickets and the paw. */
function direct(
  state: GameState,
  floor: TrapFloor,
  { stretches, finale }: MousetrapGroup,
  events: SimEvent[],
): void {
  const seconds = floor.ticks * TICK_SECONDS;
  switch (floor.phase) {
    case "run": {
      const now = stretches[floor.stretch];
      if (now === undefined || floor.way >= wayOfStretch(now)) {
        const next = stretches[floor.stretch + 1];
        const rest = now === undefined ? 0 : floor.way - wayOfStretch(now);
        Object.assign(floor, { ticks: 0, rows: 0, way: rest, strokes: 0 });
        if (next === undefined) {
          startFinale(state, floor, finale);
          return;
        }
        floor.stretch += 1;
        floor.thieves = next.crickets;
        dropTable(state, next.falls);
        return;
      }
      const { high } = MOUSETRAPS.grid;
      while (floor.rows < now.rows.rows && floor.way >= floor.rows * high) {
        const row = now.rows.rows - 1 - floor.rows;
        layRow(state, now.rows, row, OVER - (floor.way - floor.rows * high));
        floor.rows += 1;
      }
      bringCrickets(state, floor, seconds, events);
      const paw = now.paws[floor.strokes];
      if (paw === undefined || paw.at > seconds) return;
      floor.strokes += 1;
      addPaw(state, { ...paw, aim: paw.aim === "seven" ? "seven" : mostTraps(floor) });
      return;
    }
    case "finale": {
      bringCrickets(state, floor, seconds, events);
      if (floor.paws.length > 0) return;
      floor.pause -= 1;
      if (floor.pause > 0) return;
      const paw = finale.paws[floor.strokes];
      if (paw === undefined) return;
      const { x, y, after, look, pause } = MOUSETRAPS.giant;
      if (floor.strokes === after && !floor.traps.some(({ kind }) => kind === "giant")) {
        addTrap(state, { kind: "giant", toward: 8, awake: false }, { x, y }, 0);
        floor.pause = ticksOf(look);
        return;
      }
      floor.strokes += 1;
      floor.pause = ticksOf(pause);
      // The last time, the mouse cannot resist the cheese.
      const last = floor.strokes === finale.paws.length;
      addPaw(state, { ...paw, aim: last ? { x, y } : "seven" });
      const next = finale.falls[floor.strokes];
      if (next !== undefined) dropTable(state, next);
      return;
    }
    case "end":
      endLevel(state, floor, seconds, events);
      return;
  }
}

function bringCrickets(
  state: GameState,
  floor: TrapFloor,
  seconds: number,
  events: SimEvent[],
): void {
  const here = (group: CricketGroup) => group.at <= seconds;
  for (const group of floor.thieves) if (here(group)) addCrickets(state, group, events);
  floor.thieves = floor.thieves.filter((group) => !here(group));
}

/** The floor stops, and the first traps fall. */
function startFinale(state: GameState, floor: TrapFloor, finale: MousetrapGroup["finale"]): void {
  floor.phase = "finale";
  floor.pause = ticksOf(MOUSETRAPS.giant.first);
  floor.thieves = finale.crickets;
  const around = finale.falls[0];
  if (around !== undefined) dropTable(state, around);
}

/** The open trap with the most other ones around it, in the upper part of the field: there the cheese is. */
function mostTraps({ traps }: TrapFloor): Point {
  const open = traps.filter((trap) => isOpen(trap) && Math.abs(trap.x) < 560 && trap.y > -60);
  const near = (trap: Trap) =>
    open.filter((other) => distanceOf(other, trap) < MOUSETRAPS.paw.shock).length;
  const best = open.toSorted((one, other) => near(other) - near(one))[0];
  return best === undefined ? { x: 0, y: 120 } : { x: best.x, y: best.y - 70 };
}

/** The giant trap holds the paw: it goes where the paw goes. In the first tick, it throws all its cheese. */
function holdPaw(state: GameState, floor: TrapFloor, paw: Paw): void {
  const giant = floor.traps.find(({ kind }) => kind === "giant");
  if (giant === undefined) return;
  if (floor.phase !== "end") {
    Object.assign(floor, { phase: "end", ticks: 0, thieves: [] });
    Object.assign(giant, { phase: "snapped", ticks: 0 });
    for (const toward of throwsOf("giant", 8)) throwBait(state, giant, wayOf(toward), "cheese");
    const { lured, cheese } = MOUSETRAPS.pollen;
    const grains = Math.min(paw.aim === "seven" ? lured : cheese, openGrains(state));
    // In four clumps: all of them fly to Seven.
    for (let clump = 0; clump < 4; clump++)
      sendPollen(state, giant.x, giant.y, Math.floor((grains + clump) / 4));
  }
  // It does not fly off as the other traps do.
  giant.ticks = 0;
  giant.x = paw.x;
  giant.y = paw.y;
}

/** The wave of the giant trap runs over the floor: all that is left goes off. Nothing hurts Seven any more. */
function endLevel(state: GameState, floor: TrapFloor, seconds: number, events: SimEvent[]): void {
  const { x, y, waveSpeed } = MOUSETRAPS.giant;
  const middle = { x, y };
  const reach = seconds * waveSpeed;
  if (reach < FIELD.width * 1.1) {
    knockCrickets(state, { ...middle, radius: reach }, true, events);
    for (const trap of floor.traps) {
      if (trap.kind === "giant" || !isOpen(trap) || distanceOf(trap, middle) > reach) continue;
      const way = wayFrom(middle, trap);
      snap(state, trap, { way, speed: MOUSETRAPS.push.giant, starts: true }, events);
    }
  }
  state.drops = state.drops.filter((drop) => {
    if (drop.bounces === undefined || distanceOf(drop, state.player) > 80) return true;
    events.push({ type: "bait-breaks", x: drop.x, y: drop.y });
    return false;
  });
}

/** A cricket that nibbled long enough sets its trap off: the trap catches it and flies off with it, and the bait flies. */
function catchThieves(state: GameState, floor: TrapFloor, events: SimEvent[]): void {
  state.enemies = state.enemies.filter((enemy) => {
    if (enemy.kind !== "cricket" || !isFed(enemy)) return true;
    const trap = floor.traps.find(({ id }) => id === enemy.trap);
    if (trap === undefined || !isOpen(trap)) return true;
    const { id, x, y } = enemy;
    events.push({ type: "cricket-caught", id, x, y });
    trap.caught = true;
    const way = { x: id % 4 < 2 ? 0.5 : -0.5, y: 0.87 };
    snap(state, trap, { way, speed: MOUSETRAPS.push.caught, starts: false }, events);
    return false;
  });
}
