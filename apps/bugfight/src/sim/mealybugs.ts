import type { AntGroup } from "../content/enemies.ts";
import { HERDER, MEALYBUG } from "../content/mealybugs.ts";
import { spitStep } from "./ants.ts";
import {
  aimAt,
  backFromTop,
  OUT_OF_FIELD,
  restartOverPlace,
  RETRY_SECONDS,
  setState,
  ticksOf,
  type Circle,
  type Countdown,
  type Heading,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { blockStarts, enterBlock, motionTick, placeOf } from "./formations.ts";
import { dropLoot } from "./loot.ts";
import { inView, mayAttack } from "./motions.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, Herder, Mealybug } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The mealybug ("Wolllaus", chapter 6) and the black garden ant that carries it. The bug is the member of the block:
// it flies the ways in and the motions of a block. Its ant holds it from above and follows it. See `MEALYBUG` and
// `HERDER` in `content/mealybugs.ts`.

/** Adds the block of mealybugs of a wave to the list. They wait out of the field. */
export function addMealybugs(block: AntGroup, enemies: Enemy[]): void {
  for (const { column, row, side, start, delayTicks } of blockStarts(block, "mealybug")) {
    enemies.push({
      kind: "mealybug",
      id: enemies.length + 1,
      x: start.x,
      y: start.y,
      prevX: start.x,
      prevY: start.y,
      hitPoints: MEALYBUG.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks,
      gasTicks: 0,
      column,
      row,
      side,
      wax: MEALYBUG.wax,
      curve: (column + row) % 2 === 0 ? 1 : -1,
      fromX: start.x,
      fromY: start.y,
    });
  }
}

/**
 * Adds an ant for each mealybug of the block: it holds its bug from above. The bugs are in the list before it
 * (`ENEMY_KINDS` has "mealybug" before "herder").
 */
export function addHerders(_block: AntGroup, enemies: Enemy[]): void {
  const bugs = enemies.filter((enemy): enemy is Mealybug => enemy.kind === "mealybug");
  for (const bug of bugs) {
    const y = bug.y + HERDER.above;
    enemies.push({
      kind: "herder",
      id: enemies.length + 1,
      x: bug.x,
      y,
      prevX: bug.x,
      prevY: y,
      hitPoints: HERDER.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: 0,
      gasTicks: 0,
      bugId: bug.id,
      column: bug.column,
      row: bug.row,
      side: bug.side,
      aimX: 0,
      aimY: -1,
    });
  }
}

/** True while a mealybug falls or lies on the floor: it is out of the fight. */
export function isDown(bug: Mealybug): boolean {
  return bug.state === "falling" || bug.state === "fallen";
}

/** The part of its fall that is over, from 0 to 1. 0 for a bug that does not fall. */
export function fallOf(bug: Mealybug): number {
  if (bug.state === "fallen") return 1;
  if (bug.state !== "falling") return 0;
  return Math.min(bug.stateTicks / ticksOf(MEALYBUG.fall.seconds), 1);
}

/** The part of its wax that a mealybug has left, from 0 (bare) to 1. */
export function waxLeft(bug: Mealybug): number {
  return bug.wax / MEALYBUG.wax;
}

const isBurning = (state: GameState, enemy: Enemy): boolean =>
  state.burns.some((burn) => burn.id === enemy.id);

/** A fire burns all the wax of a mealybug at once. */
function burnWax(bug: Mealybug, events: SimEvent[]): void {
  bug.wax = 0;
  events.push({ type: "mealybug-wax", x: bug.x, y: bug.y, left: 0, burnt: true });
}

/**
 * The wax coat takes a hit before the body. Returns true if it took the hit: then the body loses only a part of it
 * (`MEALYBUG.through`), and no hit kills the bug while it has wax. The hit that takes the last wax goes through to the
 * body with all its damage. A burning bug has no wax: the fire takes it at once.
 */
export function waxTakes(
  state: GameState,
  bug: Mealybug,
  damage: number,
  events: SimEvent[],
): boolean {
  if (bug.wax <= 0) return false;
  if (isBurning(state, bug)) {
    burnWax(bug, events);
    return false;
  }
  if (damage >= bug.wax) {
    bug.wax = 0;
    events.push({ type: "mealybug-wax", x: bug.x, y: bug.y, left: 0, burnt: false });
    return false;
  }
  bug.wax -= damage;
  bug.hitPoints = Math.max(bug.hitPoints - damage * MEALYBUG.through, 1);
  events.push({ type: "enemy-hit", id: bug.id, kind: bug.kind });
  events.push({ type: "mealybug-wax", x: bug.x, y: bug.y, left: waxLeft(bug), burnt: false });
  return true;
}

/** The place of a member of the block of mealybugs now: the place of the bug, or of a dead bug for its ant. */
function placeNow(state: GameState, block: AntGroup, member: Mealybug | Herder): Point {
  return placeOf(
    block,
    { kind: "mealybug", column: member.column, row: member.row, side: member.side, stateTicks: 0 },
    motionTick(state, block),
  );
}

/** Moves one mealybug for one tick. */
export function moveMealybug(
  state: GameState,
  bug: Mealybug,
  block: AntGroup,
  events: SimEvent[],
): void {
  if (bug.state === "falling") {
    fall(state, bug, events);
    return;
  }
  if (bug.state === "fallen") return;
  if (bug.wax > 0 && isBurning(state, bug)) burnWax(bug, events);
  const place = placeOf(block, bug, motionTick(state, block));
  if (bug.state === "waiting") {
    if (bug.stateTicks < bug.delayTicks) return;
    setState(bug, "entering");
  }
  if (bug.state === "entering") {
    enterBlock(bug, block, place, events);
    return;
  }
  bug.x = place.x;
  bug.y = place.y;
  if (bug.state !== "flicking") return;
  const warn = ticksOf(MEALYBUG.honeydew.warnSeconds);
  if (bug.stateTicks === warn && state.over === null) flick(state, bug, events);
  if (bug.stateTicks >= warn + ticksOf(0.25)) setState(bug, "formation");
}

/**
 * The bug flicks a drop of honeydew from its back end to the place of Seven. The drop leaves to one side of the straight
 * line (`curve` of the bug) and bends back to it: it reaches the place on a curve, as an arc. A circle through both
 * points with this angle at the start: its way is `chord * bend / sin(bend)`, and it turns by `2 * bend` on it.
 */
function flick(state: GameState, bug: Mealybug, events: SimEvent[]): void {
  const { honeydew } = MEALYBUG;
  const x = bug.x;
  const y = bug.y - MEALYBUG.radius * 0.8;
  const target = aimPointOf(state, bug);
  const chord = Math.max(Math.hypot(target.x - x, target.y - y), 1);
  const straight = Math.atan2(target.y - y, target.x - x);
  const start = straight + bug.curve * honeydew.bend;
  const way = (chord * honeydew.bend) / Math.sin(honeydew.bend);
  const seconds = way / honeydew.speed;
  state.drops.push({
    x,
    y,
    prevX: x,
    prevY: y,
    speedX: Math.cos(start) * honeydew.speed,
    speedY: Math.sin(start) * honeydew.speed,
    radius: honeydew.radius,
    bend: {
      rate: (-bug.curve * 2 * honeydew.bend) / seconds,
      ticks: Math.round(seconds / TICK_SECONDS),
    },
  });
  bug.curve = bug.curve === 1 ? -1 : 1;
  events.push({ type: "mealybug-flick", x, y });
}

/** The fall of a bug whose ant died. At its end, it lands and drops its pollen there. */
function fall(state: GameState, bug: Mealybug, events: SimEvent[]): void {
  if (bug.stateTicks === 1) events.push({ type: "mealybug-fall", x: bug.x, y: bug.y });
  const part = fallOf(bug);
  bug.x = bug.fromX + Math.sin(part * Math.PI * 1.5) * 14;
  bug.y = bug.fromY - MEALYBUG.fall.sink * part * part;
  if (part < 1) return;
  setState(bug, "fallen");
  bug.hitPoints = 0;
  dropLoot(state, bug.x, bug.y, events);
  events.push({ type: "mealybug-land", x: bug.x, y: bug.y });
}

/** The ant of a bug died: the bug falls from where it is. */
export function dropBug(state: GameState, ant: Herder): void {
  const bug = bugOf(state, ant);
  if (bug === undefined || isDown(bug)) return;
  setState(bug, "falling");
  bug.fromX = bug.x;
  bug.fromY = bug.y;
}

/** The bug of an ant, or undefined when it is dead. */
function bugOf(state: GameState, ant: Herder): Mealybug | undefined {
  return state.enemies.find(
    (enemy): enemy is Mealybug => enemy.kind === "mealybug" && enemy.id === ant.bugId,
  );
}

// The attacks.

/** The first drop of honeydew comes after a time. */
export function firstHoneydew(): Countdown {
  return { ticks: ticksOf(MEALYBUG.honeydew.firstSeconds) };
}

/**
 * One bug in its place, well over Seven, flicks a drop of honeydew, in turns. With few bugs left, the drops come
 * faster. The bugs that landed on the floor go here: they dropped their pollen.
 */
export function startMealybugAttacks(
  state: GameState,
  free: Mealybug[],
  _block: AntGroup,
  events: SimEvent[],
): void {
  if (free.some((bug) => bug.state === "fallen")) {
    state.enemies = state.enemies.filter(
      (enemy) => enemy.kind !== "mealybug" || enemy.state !== "fallen",
    );
  }
  if (state.over !== null) return;
  const attack = state.attacks.mealybug;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const carried = free.filter((bug) => !isDown(bug));
  const ready = carried.filter(
    (bug) => mayAttack(state, bug) && bug.y > state.player.y + MEALYBUG.honeydew.over,
  );
  const bug = ready[Math.floor(random(state) * ready.length)];
  if (bug === undefined) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  setState(bug, "flicking");
  events.push({ type: "mealybug-warn", x: bug.x, y: bug.y - MEALYBUG.radius * 0.8 });
  const { everySeconds, fewBugs, fewFaster } = MEALYBUG.honeydew;
  attack.ticks = ticksOf(carried.length <= fewBugs ? everySeconds / fewFaster : everySeconds);
}

// The ant.

/** Its place over its bug. */
const overBug = (point: Point): Point => ({ x: point.x, y: point.y + HERDER.above });

/** Moves the ant that carries a mealybug for one tick. Without its bug, it rages and dives at Seven. */
export function moveHerder(
  state: GameState,
  ant: Herder,
  block: AntGroup,
  events: SimEvent[],
): void {
  const bug = bugOf(state, ant);
  const holds = bug !== undefined && bug.hitPoints > 0 && !isDown(bug);
  switch (ant.state) {
    case "waiting":
    case "carrying":
      if (!holds) {
        rage(state, ant);
        return;
      }
      follow(ant, bug);
      if (bug.state !== "waiting") ant.state = "carrying";
      return;
    case "rage": {
      const place = overBug(placeNow(state, block, ant));
      ant.x += (place.x - ant.x) * 0.1;
      ant.y += (place.y - ant.y) * 0.1;
      aimAt(ant, aimPointOf(state, ant));
      if (ant.stateTicks < ticksOf(HERDER.rageSeconds)) return;
      if (state.over === null) {
        setState(ant, "diving");
        events.push({ type: "enemy-dive", id: ant.id });
      } else setState(ant, "free");
      return;
    }
    case "diving": {
      const way = HERDER.diveSpeed * TICK_SECONDS;
      ant.x += ant.aimX * way;
      ant.y += ant.aimY * way;
      const out =
        Math.abs(ant.x) > FIELD.width / 2 + OUT_OF_FIELD ||
        Math.abs(ant.y) > FIELD.height / 2 + OUT_OF_FIELD;
      if (!out) return;
      setState(ant, "returning");
      restartOverPlace(ant, overBug(placeNow(state, block, ant)));
      return;
    }
    case "returning":
      if (backFromTop(ant, overBug(placeNow(state, block, ant)), HERDER.returnSeconds))
        setState(ant, "free");
      return;
    case "free": {
      const place = overBug(placeNow(state, block, ant));
      ant.x = place.x;
      ant.y = place.y;
      if (state.over !== null || !inView(ant)) return;
      if (random(state) < TICK_SECONDS / HERDER.diveEverySeconds) rage(state, ant);
      else if (random(state) < TICK_SECONDS / HERDER.spitEverySeconds) setState(ant, "spitting");
      return;
    }
    case "spitting": {
      const place = overBug(placeNow(state, block, ant));
      ant.x = place.x;
      ant.y = place.y;
      if (spitStep(state, ant, HERDER.radius, events)) setState(ant, "free");
      return;
    }
  }
}

/** The ant holds its bug: it flies over it. */
function follow(ant: Herder, bug: Mealybug): void {
  const place = overBug(bug);
  ant.x = place.x;
  ant.y = place.y;
}

/** The ant lost its bug, or rages again: it turns to Seven before it dives. */
function rage(state: GameState, ant: Herder): void {
  setState(ant, "rage");
  aimAt(ant, aimPointOf(state, ant));
}

/** Its wings over the wool, at both sides: while it carries its bug, a weapon finds them there. */
export function herderWings(ant: Herder): Circle[] {
  if (ant.state !== "carrying") return [];
  const { x, y, radius } = HERDER.wings;
  return [
    { x: ant.x - x, y: ant.y + y, radius },
    { x: ant.x + x, y: ant.y + y, radius },
  ];
}

/** The line of its dive. */
export function herderLine(ant: Herder): Heading | null {
  return ant.state === "diving" ? ant : null;
}
