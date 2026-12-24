import { DRILL_GRUB as GRUB, DRILL_LOG as LOG } from "../content/drillmaster.ts";
import { clamp } from "./curves.ts";
import { pushDrop } from "./dragonfly-body.ts";
import { drillmasterOf, holeNear } from "./drillmaster-body.ts";
import {
  aimAt,
  joinFight,
  OUT_OF_FIELD,
  setState,
  ticksOf,
  type Circle,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { DrillGrub, DrillLog, GameState } from "./state.ts";
import { aimPointOf } from "./target.ts";

/**
 * The things of the Drillmaster (`drillmaster.ts`): the grubs that look out of his holes and spit, his cores, and the
 * trunks that roll through the field.
 */

/** None of his things is there at the start: they come in the fight. */
export function addNoDrillThings(): void {
  // He wakes the grubs, and he throws the logs.
}

export function grubsOf(state: GameState): DrillGrub[] {
  return state.enemies.filter((enemy): enemy is DrillGrub => enemy.kind === "drillgrub");
}

export function drillLogsOf(state: GameState): DrillLog[] {
  return state.enemies.filter((enemy): enemy is DrillLog => enemy.kind === "drilllog");
}

// ---- The grubs ----

/** Grubs wake in these holes. A hole with a grub gets no second one. */
export function wakeGrubs(
  state: GameState,
  holes: readonly Point[],
  most: number,
  events: SimEvent[],
): void {
  const awake = grubsOf(state);
  const free = holes.filter(
    (hole) => !awake.some((grub) => Math.hypot(grub.x - hole.x, grub.y - hole.y) < 20),
  );
  const grubs = free.slice(0, most).map(({ x, y }, number): DrillGrub => ({
    kind: "drillgrub",
    id: 0,
    ...{ x, y, prevX: x, prevY: y },
    hitPoints: GRUB.hitPoints,
    ...{ state: "peeking", stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    // They spit one after the other.
    ...{ aimX: 0, aimY: -1, age: 0, spitTicks: ticksOf(GRUB.peekSeconds + 0.3 * number) },
  }));
  joinFight(state, grubs);
  for (const { x, y } of grubs) events.push({ type: "drillmaster-grub", x, y });
}

/** Moves a grub for one tick. */
export function moveDrillGrub(state: GameState, grub: DrillGrub, events: SimEvent[]): void {
  grub.age += 1;
  aimAt(grub, aimPointOf(state, grub));
  // The resin closes its hole: it goes back into the wood.
  const boss = drillmasterOf(state);
  const lost = boss === undefined || holeNear(boss, grub) === undefined;
  if (lost && grub.state !== "hiding") {
    setState(grub, "hiding");
    return;
  }
  switch (grub.state) {
    case "waiting":
    case "hiding":
      return;
    case "peeking":
      if (grub.stateTicks >= ticksOf(GRUB.peekSeconds)) setState(grub, "sitting");
      return;
    case "sitting":
      grub.spitTicks -= 1;
      if (grub.age >= ticksOf(GRUB.staySeconds)) setState(grub, "hiding");
      else if (grub.spitTicks <= 0) setState(grub, "chewing");
      return;
    case "chewing":
      if (grub.stateTicks < ticksOf(GRUB.chewSeconds)) return;
      setState(grub, "sitting");
      grub.spitTicks = ticksOf(GRUB.spitSeconds - GRUB.chewSeconds);
      pushDrop(state, grub, Math.atan2(grub.aimY, grub.aimX), GRUB.spitSpeed, GRUB.spitRadius);
      events.push({ type: "drillmaster-spit", x: grub.x, y: grub.y });
  }
}

/** The grubs that went back into the wood, and the logs that left the field, are gone. */
export function drillThingsLeave(state: GameState): void {
  const gone = (enemy: GameState["enemies"][number]) => {
    if (enemy.kind === "drillgrub")
      return enemy.state === "hiding" && enemy.stateTicks >= ticksOf(GRUB.hideSeconds);
    if (enemy.kind !== "drilllog" || enemy.state !== "rolling") return false;
    const out = OUT_OF_FIELD + LOG.trunk.half;
    const fell = enemy.y < -FIELD.height / 2 - OUT_OF_FIELD;
    return fell || (enemy.piece === "core" && Math.abs(enemy.x) > FIELD.width / 2 + out);
  };
  if (state.enemies.some(gone)) state.enemies = state.enemies.filter((enemy) => !gone(enemy));
}

// ---- The logs ----

const PIECE_LIFE: Record<DrillLog["piece"], number> = {
  core: LOG.hitPoints,
  hollow: LOG.hitPoints,
  solid: LOG.solid,
};

function newLog(piece: DrillLog["piece"], at: Point, aimX: number, aimY: number): DrillLog {
  return {
    kind: "drilllog",
    id: 0,
    ...{ x: at.x, y: at.y, prevX: at.x, prevY: at.y },
    hitPoints: PIECE_LIFE[piece],
    ...{ state: "rocking", stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ piece, aimX, aimY, way: 0 },
  };
}

/** A round core of fresh wood falls out of the hole at `at`. It aims at Seven, never up the screen. */
export function throwCore(state: GameState, at: Point, events: SimEvent[]): void {
  const target = state.player;
  const angle = clamp(
    Math.atan2(target.y - at.y, target.x - at.x),
    -Math.PI * 0.86,
    -Math.PI * 0.14,
  );
  // A target over it: straight down.
  const down = target.y > at.y ? -Math.PI / 2 : angle;
  joinFight(state, [newLog("core", at, Math.cos(down), Math.sin(down))]);
  events.push({ type: "drillmaster-core", x: at.x, y: at.y });
}

/** The height at which a row of trunks waits: over the top edge, a part of it shows. */
export const TRUNK_START = FIELD.height / 2 + 8;

/** The middle of a piece of a trunk. */
export function trunkX(piece: number): number {
  return (piece - (LOG.trunk.pieces - 1) / 2) * LOG.trunk.half * 2;
}

/**
 * A row of trunks breaks loose. One piece is missing: not the same place as in the last row (`before`), and not too far
 * from it. The hollow piece lies away from the gap. Returns the number of the gap.
 */
export function rollTrunks(state: GameState, before: number | null, events: SimEvent[]): number {
  const { pieces } = LOG.trunk;
  const start = before ?? Math.floor(random(state) * pieces);
  const step = 2 + Math.floor(random(state) * 2);
  const side = start + step >= pieces || (start - step >= 0 && random(state) < 0.5) ? -1 : 1;
  const gap = clamp(start + side * step, 0, pieces - 1);
  const hollow = (gap + 3 + Math.floor(random(state) * 3)) % pieces;
  const logs = Array.from({ length: pieces }, (_, piece) => piece)
    .filter((piece) => piece !== gap)
    .map((piece) =>
      newLog(piece === hollow ? "hollow" : "solid", { x: trunkX(piece), y: TRUNK_START }, 0, -1),
    );
  joinFight(state, logs);
  events.push({ type: "drillmaster-trunks", x: 0, y: FIELD.height / 2 });
  return gap;
}

/** The time for which a log rocks before it rolls, and its speed. */
export const logSpec = (log: DrillLog) => (log.piece === "core" ? LOG.core : LOG.trunk);

/** Moves a log for one tick. */
export function moveDrillLog(log: DrillLog, events: SimEvent[]): void {
  const { warnSeconds, speed } = logSpec(log);
  if (log.state === "rocking" && log.stateTicks >= ticksOf(warnSeconds)) {
    setState(log, "rolling");
    // A row of trunks rumbles one time.
    if (log.piece !== "solid") events.push({ type: "drillmaster-roll", x: log.x, y: log.y });
  }
  if (log.state !== "rolling") return;
  // It starts slowly.
  const now = speed * Math.min(0.35 + (log.stateTicks * TICK_SECONDS) / 0.4, 1);
  log.x += log.aimX * now * TICK_SECONDS;
  log.y += log.aimY * now * TICK_SECONDS;
  log.way += now * TICK_SECONDS;
}

/** The circles along a log besides the one in its middle: it lies across its way. */
export function logCircles(log: DrillLog): Circle[] {
  const { half } = logSpec(log);
  const radius = logRadius(log);
  const far = half - radius * 0.8;
  return [-far, far].map((along) => ({
    x: log.x - log.aimY * along,
    y: log.y + log.aimX * along,
    radius,
  }));
}

/** The full hit points of a log. */
export const logLife = (log: DrillLog): number => PIECE_LIFE[log.piece];

export function logRadius(log: DrillLog): number {
  return log.piece === "core" ? LOG.radius : LOG.trunk.radius;
}
