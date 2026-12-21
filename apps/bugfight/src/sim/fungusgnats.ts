import { FUNGUS_GNAT, type FungusGnatGroup } from "../content/pests.ts";
import { clamp, smooth } from "./curves.ts";
import {
  aimAt,
  RETRY_SECONDS,
  setState,
  ticksOf,
  type Heading,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Enemy, Fungusgnat, GameState, GnatColumn } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The fungus gnat ("Trauermücke", chapter 6): the only enemy that comes from below. A column rises out of the soil at the
// bottom edge, dances past Seven and turns at the top to the places of the gnats. From there, they dive at Seven and go on
// into the soil, and a later column brings them up again. See `FUNGUS_GNAT` in `content/pests.ts`.

const { column: COLUMN, rise, dive, spit, dance } = FUNGUS_GNAT;

/** The gnats in the soil wait this low: under the bottom edge. */
export const SOIL_Y = -FIELD.height / 2 - COLUMN.under;
/** The crumbs of the warning jump at this height: on the bottom edge. */
const CRUMB_Y = -FIELD.height / 2 + 12;
/** A column of the warning stays in the list for this long: the warning, and the rise of its last gnat. */
export const COLUMN_TICKS = ticksOf(COLUMN.warnSeconds + COLUMN.size * COLUMN.gapSeconds + 0.3);
/** A rising gnat turns this far over the top of its rows. */
const OVER_TOP = 40;
/** The curve of the turn goes this far up over its start. */
const TURN_BOW = 110;
/** In the last part of its warning, the line of its dive does not change: Seven can get out of it. */
const LOCK_PART = 0.7;
/** A dive goes down at least this steeply (the y of its direction): a gnat never dives up or along the field. */
const LEAST_DOWN = 0.55;

/** The same number from 0 to 1 for the same gnat, in each game. */
const diceOf = (index: number) => {
  const value = Math.sin((index + 1) * 12.9898 + 4.1) * 43758.5453;
  return value - Math.floor(value);
};

const isGnat = (enemy: Enemy): enemy is Fungusgnat => enemy.kind === "fungusgnat";

/** The place of a gnat at the top: rows across the middle of the field. */
export function placeOfGnat(group: FungusGnatGroup, slot: number): Point {
  const rows = Math.min(FUNGUS_GNAT.rows, Math.max(group.count, 1));
  const perRow = Math.ceil(group.count / rows);
  const row = Math.floor(slot / perRow);
  const inRow = slot % perRow;
  // Each second row is shifted by a half: the gnats of two rows are not in one line.
  const shift = row % 2 === 0 ? 0 : 0.5;
  const x = (inRow - (perRow - 1) / 2 + shift - 0.25) * FUNGUS_GNAT.spacing;
  const most = FIELD.width / 2 - COLUMN.edge;
  return { x: clamp(x, -most, most), y: group.top - row * FUNGUS_GNAT.rowGap };
}

/** Adds the fungus gnats of a wave to the list. All wait in the soil: the columns bring them up. */
export function addFungusgnats(group: FungusGnatGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const x = 0;
    enemies.push({
      kind: "fungusgnat",
      id: enemies.length + 1,
      x,
      y: SOIL_Y,
      prevX: x,
      prevY: SOIL_Y,
      hitPoints: FUNGUS_GNAT.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: 0,
      gasTicks: 0,
      slot,
      phase: diceOf(slot),
      columnX: x,
      fromX: x,
      fromY: SOIL_Y,
      aimX: 0,
      aimY: 1,
    });
  }
}

/** The start of the attacks of the gnats. */
export function firstGnatAttack(): GameState["attacks"]["fungusgnat"] {
  return {
    columnTicks: ticksOf(COLUMN.firstSeconds),
    diveTicks: ticksOf(dive.firstSeconds),
    spitTicks: ticksOf(spit.firstSeconds),
    columns: [],
    nextColumn: 1,
  };
}

/** The middle of a new column: near Seven, a little to a random side, never at the edge of the field. */
function columnX(state: GameState): number {
  const most = FIELD.width / 2 - COLUMN.edge;
  const { x } = aimPointOf(state, null);
  return clamp(x + (random(state) * 2 - 1) * COLUMN.aside, -most, most);
}

/** A column comes out of the soil: the gnats in the soil wait under the crumbs, then rise one after the other. */
function startColumn(state: GameState, free: Fungusgnat[], events: SimEvent[]): boolean {
  const inSoil = free.filter((gnat) => gnat.state === "waiting").slice(0, COLUMN.size);
  if (inSoil.length === 0) return false;
  const { fungusgnat } = state.attacks;
  const x = columnX(state);
  inSoil.forEach((gnat, order) => {
    setState(gnat, "warning");
    gnat.x = x;
    gnat.y = SOIL_Y;
    gnat.columnX = x;
    gnat.delayTicks = ticksOf(COLUMN.warnSeconds + order * COLUMN.gapSeconds);
  });
  fungusgnat.columns.push({ id: fungusgnat.nextColumn, x, ticks: 0 });
  fungusgnat.nextColumn += 1;
  events.push({ type: "gnat-column", x, y: CRUMB_Y });
  return true;
}

/** The crumbs of soil jump over each column in its warning. A column whose gnats all rose goes. */
function moveColumns(state: GameState, events: SimEvent[]): void {
  const { fungusgnat } = state.attacks;
  const every = ticksOf(COLUMN.crumbSeconds);
  for (const column of fungusgnat.columns) {
    column.ticks += 1;
    if (column.ticks < ticksOf(COLUMN.warnSeconds) && column.ticks % every === 0)
      events.push({ type: "gnat-crumbs", x: column.x, y: CRUMB_Y });
  }
  fungusgnat.columns = fungusgnat.columns.filter(({ ticks }) => ticks < COLUMN_TICKS);
}

/** The gnat at its place that is nearest over Seven, or none. */
function diver(state: GameState, free: Fungusgnat[]): Fungusgnat | undefined {
  const { x } = aimPointOf(state, null);
  let best: Fungusgnat | undefined;
  for (const gnat of free) {
    if (gnat.state !== "hovering") continue;
    if (best === undefined || Math.abs(gnat.x - x) < Math.abs(best.x - x)) best = gnat;
  }
  return best;
}

/** One gnat at its place spits a small, slow drop at Seven. */
function spitDrop(state: GameState, free: Fungusgnat[]): boolean {
  const hovering = free.filter((gnat) => gnat.state === "hovering");
  const gnat = hovering[Math.floor(random(state) * hovering.length)];
  if (gnat === undefined) return false;
  const target = aimPointOf(state, gnat);
  const dx = target.x - gnat.x;
  const dy = target.y - gnat.y;
  const length = Math.max(Math.hypot(dx, dy), 1);
  state.drops.push({
    x: gnat.x,
    y: gnat.y,
    prevX: gnat.x,
    prevY: gnat.y,
    speedX: (dx / length) * spit.speed,
    speedY: (dy / length) * spit.speed,
    radius: spit.radius,
  });
  return true;
}

/** The columns, the dives and the spits of the gnats. */
export function startGnatAttacks(
  state: GameState,
  free: Fungusgnat[],
  _group: FungusGnatGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.fungusgnat;
  moveColumns(state, events);
  attack.columnTicks -= 1;
  if (attack.columnTicks <= 0)
    attack.columnTicks = startColumn(state, free, events)
      ? ticksOf(COLUMN.everySeconds)
      : ticksOf(RETRY_SECONDS);
  attack.diveTicks -= 1;
  if (attack.diveTicks <= 0) {
    const gnat = diver(state, free);
    if (gnat === undefined) attack.diveTicks = ticksOf(RETRY_SECONDS);
    else {
      setState(gnat, "quivering");
      aimDown(gnat, state);
      const few = state.enemies.filter(isGnat).length <= dive.fewFrom;
      attack.diveTicks = ticksOf(few ? dive.fewSeconds : dive.everySeconds);
    }
  }
  attack.spitTicks -= 1;
  if (attack.spitTicks <= 0)
    attack.spitTicks = ticksOf(spitDrop(state, free) ? spit.everySeconds : RETRY_SECONDS);
}

/** It aims at Seven, but always down: at least as steep as `LEAST_DOWN`. */
function aimDown(gnat: Fungusgnat, state: GameState): void {
  aimAt(gnat, aimPointOf(state, gnat));
  if (gnat.aimY <= -LEAST_DOWN) return;
  gnat.aimX = (gnat.aimX >= 0 ? 1 : -1) * Math.sqrt(1 - LEAST_DOWN ** 2);
  gnat.aimY = -LEAST_DOWN;
}

/** The dance of a gnat at its place, at a time in seconds. */
function danceAt(gnat: Fungusgnat, seconds: number): Point {
  const turn = 2 * Math.PI * (dance.perSecond * seconds + gnat.phase);
  return { x: Math.sin(turn) * dance.x, y: Math.sin(turn * 2) * dance.y };
}

/** It goes back into the soil at this x: a later column brings it up again. */
function bury(gnat: Fungusgnat): void {
  setState(gnat, "waiting");
  gnat.y = SOIL_Y;
  gnat.columnX = gnat.x;
  gnat.aimX = 0;
  gnat.aimY = 1;
}

/** Moves one fungus gnat for one tick. */
export function moveFungusgnat(
  state: GameState,
  gnat: Fungusgnat,
  group: FungusGnatGroup,
  events: SimEvent[],
): void {
  const seconds = state.tick * TICK_SECONDS;
  const place = placeOfGnat(group, gnat.slot);
  switch (gnat.state) {
    case "waiting":
      return;
    case "warning":
      if (gnat.stateTicks < gnat.delayTicks) return;
      setState(gnat, "rising");
      events.push({ type: "gnat-rise", x: gnat.x, y: gnat.y });
      return;
    case "rising": {
      gnat.y += rise.speed * TICK_SECONDS;
      // The column dances as a snake: each gnat swings with the height.
      const swing = 2 * Math.PI * rise.swaysPerSecond * seconds + gnat.y * 0.011;
      gnat.x = gnat.columnX + Math.sin(swing) * rise.sway;
      gnat.aimX = 0;
      gnat.aimY = 1;
      if (gnat.y < group.top + OVER_TOP) return;
      gnat.fromX = gnat.x;
      gnat.fromY = gnat.y;
      setState(gnat, "turning");
      return;
    }
    case "turning": {
      const part = smooth(gnat.stateTicks / ticksOf(FUNGUS_GNAT.turnSeconds));
      const goal = { x: place.x, y: place.y };
      // A curve over the top: up, then down to its place.
      const lift = Math.sin(part * Math.PI) * TURN_BOW * (1 - part * 0.5);
      const x = gnat.fromX + (goal.x - gnat.fromX) * part;
      const y = gnat.fromY + (goal.y - gnat.fromY) * part + lift;
      aimAt(gnat, { x, y });
      gnat.x = x;
      gnat.y = y;
      if (part >= 1) setState(gnat, "hovering");
      return;
    }
    case "hovering": {
      const offset = danceAt(gnat, seconds);
      gnat.x = place.x + offset.x;
      gnat.y = place.y + offset.y;
      aimAt(gnat, aimPointOf(state, gnat));
      return;
    }
    case "quivering":
      if (gnat.stateTicks < ticksOf(dive.warnSeconds * LOCK_PART)) aimDown(gnat, state);
      if (gnat.stateTicks < ticksOf(dive.warnSeconds)) return;
      setState(gnat, "diving");
      events.push({ type: "gnat-dive", x: gnat.x, y: gnat.y });
      return;
    case "diving": {
      gnat.x += gnat.aimX * dive.speed * TICK_SECONDS;
      gnat.y += gnat.aimY * dive.speed * TICK_SECONDS;
      const out = Math.abs(gnat.x) > FIELD.width / 2 + 30;
      // A dive that goes out at a side ends there too: no gnat flies on out of the field.
      if (gnat.y > SOIL_Y && !out) return;
      gnat.x = clamp(gnat.x, -FIELD.width / 2 + COLUMN.edge, FIELD.width / 2 - COLUMN.edge);
      bury(gnat);
      return;
    }
  }
}

/** True while the gnat is in the soil, also in the warning: no weapon reaches it, and it does not hurt. */
export function isInSoil(gnat: Fungusgnat): boolean {
  return gnat.state === "waiting" || gnat.state === "warning";
}

/** The line of a gnat that rises in its column, quivers or dives, else `null`. The bot gets out of it. */
export function lineOfGnat(gnat: Fungusgnat): Heading | null {
  switch (gnat.state) {
    case "rising":
    case "quivering":
    case "diving":
      return { x: gnat.x, y: gnat.y, aimX: gnat.aimX, aimY: gnat.aimY };
    case "waiting":
    case "warning":
    case "turning":
    case "hovering":
      return null;
  }
}

/** The columns of the warning now (for the view and the bot). */
export function columnsOf(state: GameState): readonly GnatColumn[] {
  return state.attacks.fungusgnat.columns;
}

/** How far a column is in its warning, from 0 (it starts) to 1 (the first gnat comes out); over 1 after it. */
export function warningOf(column: GnatColumn): number {
  return column.ticks / ticksOf(COLUMN.warnSeconds);
}
