import { lampLightAt } from "./lamps.ts";
import { SILVERFISH, type SilverfishGroup } from "../content/lightfolk.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { columnNear, corner, groundStep, pointOfWay, rowNear, rowY, straight } from "./joints.ts";
import { random } from "./random.ts";
import type { GameState, Shoal, Side, Silverfish } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The shoals of the silverfish ("Silberfischchen", chapter 5). The head of a shoal runs on the net of joints
// (`joints.ts`), as in the old games with a maze: it turns only at the crossings. It hunts Seven through the lanes, warns
// with a glitter, and rushes. `silverfish.ts` moves each fish on the way of its shoal. See `SILVERFISH` in
// `content/lightfolk.ts`.

/** A shoal starts and ends its way this far out of the field. */
const OUTSIDE = 60;
/** A shoal roams in the rows up to this height. */
const HIGHEST = 425;
/**
 * A shoal can stop for a rush at a column at most this far beside Seven: one that hunts for his own column is nearer. It
 * stops at least this far over him.
 */
const COLUMN_REACH = { own: 100, aside: 190 };
const RUSH_ROOM = 225;
/** From the warning in a row to the rush in front of Seven, the row goes down with the ground by about this much. */
const COMING_DOWN = 45;
/** It wants to roam at this height over Seven. */
const HUNT_HEIGHT = 330;
/** At a crossing, a turn costs a little, and the way of another shoal costs more. The rest is luck. */
const TURN_COST = 45;
const CROWD_COST = 320;
const LUCK = { roam: 420, hunt: 90 };
/** Under its lowest row, each unit costs this much. */
const LOW_COST = 8;
/** Each shoal hunts for another column: his own one, and the ones at both sides. Thus they cut off his way. */
const OFFSETS = [0, -1, 1];
const offsetOf = ({ number, rushes }: Shoal) => OFFSETS[(number + rushes) % OFFSETS.length] ?? 0;
/** The trail keeps this much way behind the last fish: its body and its threads. */
const TAIL = 110;
/** A shoal starts to run with this part of the new speed per second. */
const HURRY = 6;

const DIRECTIONS: readonly Point[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

/** The number of shoals of a group. */
export function shoalsOf(group: SilverfishGroup): number {
  return Math.max(Math.round(group.count / SILVERFISH.inShoal), 1);
}

/** The attacks at the start of a wave. */
export function firstShoals(): GameState["attacks"]["silverfish"] {
  return { ticks: ticksOf(SILVERFISH.firstRushSeconds), drift: 0, shoals: [] };
}

/** The shoal with this number, or `undefined` before its first tick. */
export function shoalOf(state: GameState, number: number): Shoal | undefined {
  return state.attacks.silverfish.shoals.find((shoal) => shoal.number === number);
}

/** The head of a shoal on the ground. */
export function headOf(shoal: Shoal): Point {
  const last = shoal.trail.at(-1);
  return { x: last?.x ?? 0, y: last?.y ?? 0 };
}

/** The next crossing in front of the head of a shoal, on the ground. */
const crossingOf = (shoal: Shoal): Point => ({
  x: shoal.column * SILVERFISH.cell.x,
  y: shoal.row * SILVERFISH.cell.y,
});

function enter(shoal: Shoal, state: Shoal["state"], lastTicks = 0): void {
  shoal.state = state;
  shoal.ticks = 0;
  shoal.lastTicks = lastTicks;
}

/** A number between the two values of a pair. */
const within = (state: GameState, [from = 0, to = 0]: readonly number[]) =>
  from + (to - from) * random(state);

/** The shoal starts a new way out of the field, at `start` (on the ground). Its fish stand in a line behind it. */
function startWay(shoal: Shoal, start: Point, dir: Point, length: number): void {
  const tail = { x: start.x - dir.x * length, y: start.y - dir.y * length };
  shoal.dirX = dir.x;
  shoal.dirY = dir.y;
  shoal.crawled = length;
  shoal.ahead = [];
  shoal.trail = [
    { ...tail, at: 0 },
    { ...start, at: length },
  ];
}

/** The length of a shoal, from the head to the end of the last threads. */
const lengthOf = (fish: Silverfish[]) => fish.length * SILVERFISH.gap + TAIL;

/** A shoal comes in to roam: by turns on a high row from a side, or on a column over the top edge. */
function comeIn(state: GameState, shoal: Shoal, fish: Silverfish[]): void {
  const { drift } = state.attacks.silverfish;
  const fromTop = (shoal.number + shoal.rushes) % 3 === 2;
  if (fromTop) {
    shoal.column = columnNear((random(state) - 0.5) * FIELD.width);
    const y = FIELD.height / 2 + OUTSIDE;
    shoal.row = Math.floor((y + drift - SILVERFISH.corner) / SILVERFISH.cell.y);
    startWay(shoal, { x: crossingOf(shoal).x, y: y + drift }, { x: 0, y: -1 }, lengthOf(fish));
  } else {
    const side: Side = (shoal.number + shoal.rushes) % 2 === 0 ? -1 : 1;
    startRow(shoal, side, rowNear(HUNT_HEIGHT, drift), lengthOf(fish));
  }
  enter(shoal, "roaming", ticksOf(within(state, SILVERFISH.roamSeconds)));
}

/** The shoal stands at the edge `side`, at the start of this row. */
function startRow(shoal: Shoal, side: Side, row: number, length: number): void {
  shoal.row = row;
  shoal.column = side * SILVERFISH.columns;
  const start = { x: side * (FIELD.width / 2 + OUTSIDE), y: crossingOf(shoal).y };
  startWay(shoal, start, { x: -side, y: 0 }, length);
}

/** True if a shoal can start a rush now. */
function mayRush(state: GameState): boolean {
  return state.attacks.silverfish.ticks <= 0 && state.over === null;
}

/** A rush starts: the next one waits. With few fish left, they come faster. */
function countRush(state: GameState, shoal: Shoal): void {
  const { silverfish } = state.attacks;
  shoal.rushes += 1;
  const few = silverfish.shoals.length < 2 ? 0.5 : 1;
  silverfish.ticks = ticksOf(SILVERFISH.rushEverySeconds * few);
}

/** A hidden shoal comes back through the row of Seven, from the side that is farther from him. */
function comeThroughRow(
  state: GameState,
  shoal: Shoal,
  fish: Silverfish[],
  events: SimEvent[],
): void {
  const { attacks } = state;
  const player = aimPointOf(state, null);
  const row = rowNear(player.y + COMING_DOWN, attacks.silverfish.drift);
  const side: Side = player.x >= 0 ? -1 : 1;
  startRow(shoal, side, row, lengthOf(fish));
  shoal.lane = { axis: "y", at: crossingOf(shoal).y, sign: side === 1 ? -1 : 1 };
  enter(shoal, "warning", ticksOf(SILVERFISH.rowWarnSeconds));
  countRush(state, shoal);
  events.push({ type: "silverfish-glint", x: side * FIELD.width * 0.45, y: player.y });
}

/** The lowest height at which a shoal roams: over Seven, so that his stones reach it. */
function lowestOf({ player }: GameState): number {
  return clamp(player.y + SILVERFISH.over, -250, 215);
}

/** What it costs a shoal to go from its crossing in this direction. The least cost wins. */
function costOf(state: GameState, shoal: Shoal, dir: Point): number {
  const { cell, columns, lightWay } = SILVERFISH;
  const { drift, shoals } = state.attacks.silverfish;
  const column = shoal.column + dir.x;
  const x = column * cell.x;
  const y = rowY(shoal.row + dir.y, drift);
  if (Math.abs(column) > columns) return Infinity;
  const turn = dir.x === shoal.dirX && dir.y === shoal.dirY ? 0 : TURN_COST;
  const high = Math.max(y - HIGHEST, 0) * LOW_COST * 4;
  const low = Math.max(lowestOf(state) - y, 0) * LOW_COST;
  if (shoal.state === "fleeing") {
    // Away from the brightest light: the darkest crossing, and the farthest one.
    const lamp = state.lamps
      .filter(({ flareTicks }) => flareTicks > 0)
      .toSorted(
        (one, other) => Math.hypot(one.x - x, one.y - y) - Math.hypot(other.x - x, other.y - y),
      )[0];
    const far = lamp === undefined ? 0 : Math.hypot(lamp.x - x, lamp.y - y);
    return lampLightAt(state, { x, y }, true) * lightWay * 2 - far * 2 + high + low * 0.3;
  }
  const hunts = shoal.ticks >= shoal.lastTicks;
  const wanted = columnNear(aimPointOf(state, null).x) + offsetOf(shoal);
  const goalX = clamp(wanted, -columns, columns) * cell.x;
  const goalY = Math.max(HUNT_HEIGHT, lowestOf(state));
  const way = hunts ? Math.abs(goalX - x) * 1.6 + Math.abs(goalY - y) * 0.5 : 0;
  const crowd = shoals.some((other) => {
    if (other === shoal || other.state === "hidden") return false;
    const head = headOf(other);
    return Math.hypot(head.x - x, head.y - drift - y) < cell.x * 0.9;
  });
  return (
    way +
    turn +
    high +
    low +
    lampLightAt(state, { x, y }) * lightWay +
    (crowd ? CROWD_COST : 0) +
    random(state) * (hunts ? LUCK.hunt : LUCK.roam)
  );
}

/** The best direction at the crossing: each one but back. */
function choose(state: GameState, shoal: Shoal, aside = false): Point {
  let best: Point = { x: shoal.dirX, y: shoal.dirY };
  let least = Infinity;
  for (const dir of DIRECTIONS) {
    if (dir.x === -shoal.dirX && dir.y === -shoal.dirY) continue;
    if (aside && dir.x === shoal.dirX && dir.y === shoal.dirY) continue;
    const cost = costOf(state, shoal, dir);
    if (cost >= least) continue;
    least = cost;
    best = dir;
  }
  return best;
}

/** True if the shoal can stop at its crossing and rush down this column at Seven. */
function canRush(state: GameState, shoal: Shoal): boolean {
  const { drift, shoals } = state.attacks.silverfish;
  if (shoal.state !== "roaming" || shoal.ticks < shoal.lastTicks || !mayRush(state)) return false;
  const { x } = crossingOf(shoal);
  const y = rowY(shoal.row, drift);
  // It cannot turn back. Another shoal in the same column is in the way.
  if (shoal.dirY > 0 || y > HIGHEST || y < state.player.y + RUSH_ROOM) return false;
  const reach = offsetOf(shoal) === 0 ? COLUMN_REACH.own : COLUMN_REACH.aside;
  if (Math.abs(x - state.player.x) > reach || lampLightAt(state, { x, y }, true) > SILVERFISH.fear)
    return false;
  return !shoals.some(
    (other) => other !== shoal && other.lane?.axis === "x" && other.lane.at === x,
  );
}

/** The head goes on at its crossing in this direction. */
function turnTo(shoal: Shoal, dir: Point): void {
  const old = { x: shoal.dirX, y: shoal.dirY };
  if (dir.x !== old.x || dir.y !== old.y) shoal.ahead.push(...corner(crossingOf(shoal), old, dir));
  shoal.dirX = dir.x;
  shoal.dirY = dir.y;
  shoal.column += dir.x;
  shoal.row += dir.y;
}

/** Finds the next part of the way of the head: straight on to the corner of the next crossing, or over the crossing. */
function plan(state: GameState, shoal: Shoal, events: SimEvent[]): void {
  const head = headOf(shoal);
  const crossing = crossingOf(shoal);
  const size = SILVERFISH.corner;
  const left = (crossing.x - head.x) * shoal.dirX + (crossing.y - head.y) * shoal.dirY;
  if (left > size + 1) {
    const to = { x: crossing.x - shoal.dirX * size, y: crossing.y - shoal.dirY * size };
    shoal.ahead.push(...straight(head, to));
    return;
  }
  switch (shoal.state) {
    case "hidden":
    case "warning":
      return;
    case "rushing": {
      const { drift } = state.attacks.silverfish;
      const bright = lampLightAt(
        state,
        {
          x: crossing.x + shoal.dirX * SILVERFISH.cell.x,
          y: crossing.y - drift + shoal.dirY * SILVERFISH.cell.y,
        },
        true,
      );
      // It runs out of the field, unless a flare blocks its lane: a light is a shield.
      if (bright < SILVERFISH.fear) {
        turnTo(shoal, { x: shoal.dirX, y: shoal.dirY });
        return;
      }
      flee(state, shoal, events);
      turnTo(shoal, choose(state, shoal, true));
      return;
    }
    case "roaming":
    case "fleeing":
      if (!canRush(state, shoal)) {
        turnTo(shoal, choose(state, shoal));
        return;
      }
      shoal.lane = { axis: "x", at: crossing.x, sign: -1 };
      enter(shoal, "warning", ticksOf(SILVERFISH.columnWarnSeconds));
      countRush(state, shoal);
      events.push({
        type: "silverfish-glint",
        x: crossing.x,
        y: rowY(shoal.row, state.attacks.silverfish.drift),
      });
  }
}

/** A flare reached the shoal: it lets go of its rush and runs. */
function flee(state: GameState, shoal: Shoal, events: SimEvent[]): void {
  const head = headOf(shoal);
  shoal.lane = null;
  enter(shoal, "fleeing");
  events.push({
    type: "silverfish-flee",
    x: head.x,
    y: head.y - state.attacks.silverfish.drift,
  });
}

/** The head runs on by `way`. */
function run(state: GameState, shoal: Shoal, way: number, events: SimEvent[]): void {
  let left = way;
  // Each round takes one point. A plan adds points, or the shoal stands still (a warning).
  for (let round = 0; left > 0 && round < 40; round++) {
    if (shoal.ahead.length === 0) plan(state, shoal, events);
    const [next] = shoal.ahead;
    // It stands still (a warning), or it goes straight over a crossing: the next round finds its way.
    if (next === undefined) {
      if (shoal.state === "warning" || shoal.state === "hidden") return;
      continue;
    }
    const head = headOf(shoal);
    const distance = Math.hypot(next.x - head.x, next.y - head.y);
    const step = Math.min(left, distance);
    const part = distance < 0.01 ? 1 : step / distance;
    shoal.crawled += step;
    shoal.trail.push({
      x: head.x + (next.x - head.x) * part,
      y: head.y + (next.y - head.y) * part,
      at: shoal.crawled,
    });
    if (part >= 1) shoal.ahead.shift();
    left -= step;
  }
}

/** True if a place on the ground is out of the field. */
function isOut({ x, y }: Point, drift: number): boolean {
  return (
    Math.abs(x) > FIELD.width / 2 + OUTSIDE * 0.6 ||
    Math.abs(y - drift) > FIELD.height / 2 + OUTSIDE * 0.6
  );
}

/** The wanted speed of a shoal now. */
function speedOf(shoal: Shoal, fish: Silverfish[]): number {
  const { speed, fleeSpeed, rushSpeed, dull } = SILVERFISH;
  const tired = 1 - (dull * fish.filter((one) => one.dull).length) / Math.max(fish.length, 1);
  switch (shoal.state) {
    case "hidden":
    case "warning":
      return 0;
    case "roaming":
      return speed * tired;
    case "fleeing":
      return fleeSpeed * tired;
    case "rushing":
      return rushSpeed * tired;
  }
}

/** Moves one shoal for one tick. `fish`: its living fish, the first one leads. */
function moveShoal(state: GameState, shoal: Shoal, fish: Silverfish[], events: SimEvent[]): void {
  const { drift } = state.attacks.silverfish;
  shoal.ticks += 1;
  const head = headOf(shoal);
  const place = { x: head.x, y: head.y - drift };
  switch (shoal.state) {
    case "hidden":
      if (shoal.ticks < shoal.lastTicks) return;
      // Out of the field after a rush: by turns it comes through the row of Seven, or it roams again.
      if (shoal.rushes % 2 === 1 && mayRush(state)) comeThroughRow(state, shoal, fish, events);
      else comeIn(state, shoal, fish);
      return;
    case "warning":
      if (shoal.lane?.axis === "x" && lampLightAt(state, place, true) > SILVERFISH.fear) {
        flee(state, shoal, events);
        break;
      }
      if (shoal.ticks < shoal.lastTicks) return;
      enter(shoal, "rushing");
      if (shoal.lane?.axis === "x") turnTo(shoal, { x: 0, y: -1 });
      events.push({ type: "silverfish-rush", ...place });
      break;
    case "roaming":
      if (lampLightAt(state, place, true) > SILVERFISH.fear) flee(state, shoal, events);
      break;
    case "fleeing":
      if (lampLightAt(state, place, true) < SILVERFISH.fear * 0.4) enter(shoal, "roaming");
      break;
    case "rushing":
      break;
  }
  const wanted = speedOf(shoal, fish);
  const start =
    shoal.state === "rushing" ? Math.min(0.25 + shoal.ticks * TICK_SECONDS * HURRY, 1) : 1;
  run(state, shoal, wanted * start * TICK_SECONDS, events);
  // The whole shoal is out: it hides, and it comes back on another way. A rush through a row also starts out of the field:
  // only the far side counts.
  const now = headOf(shoal);
  const far = now.x * shoal.dirX + (now.y - drift) * shoal.dirY > 0;
  const out = far && fish.every((one) => isOut(pointOfWay(shoal, one.at), drift));
  if (shoal.state === "rushing" && out) {
    shoal.lane = null;
    enter(shoal, "hidden", ticksOf(within(state, SILVERFISH.hiddenSeconds)));
  }
}

/** The old points of the way that no fish needs any more are gone. */
function trim(shoal: Shoal, fish: Silverfish[]): void {
  const last = Math.min(...fish.map((one) => one.at)) - TAIL;
  while (shoal.trail.length > 2 && (shoal.trail[1]?.at ?? Infinity) < last) shoal.trail.shift();
}

function createShoal(number: number): Shoal {
  return {
    number,
    state: "hidden",
    ticks: 0,
    lastTicks: ticksOf(number * 0.45),
    trail: [],
    ahead: [],
    crawled: 0,
    column: 0,
    row: 0,
    dirX: 0,
    dirY: -1,
    lane: null,
    rushes: 0,
  };
}

/**
 * Moves all shoals for one tick. `free` are the fish that are not in silk: a shoal with a fish in silk waits for it.
 */
export function moveShoals(
  state: GameState,
  free: Silverfish[],
  group: SilverfishGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.silverfish;
  const first = attack.drift === 0 && attack.shoals.length === 0;
  attack.drift += groundStep(state, TICK_SECONDS);
  attack.ticks -= 1;
  if (first)
    for (let number = 0; number < shoalsOf(group); number++)
      attack.shoals.push(createShoal(number));
  const all = state.enemies.filter((enemy): enemy is Silverfish => enemy.kind === "silverfish");
  attack.shoals = attack.shoals.filter((shoal) => all.some((one) => one.shoal === shoal.number));
  for (const shoal of attack.shoals) {
    const fish = all.filter((one) => one.shoal === shoal.number);
    if (fish.some((one) => !free.includes(one))) continue;
    // A dead fish leaves a gap in the order: the ones behind it close up.
    fish
      .toSorted((one, other) => one.behind - other.behind)
      .forEach((one, index) => {
        const gap = index * SILVERFISH.gap - one.behind;
        one.behind += gap * Math.min(2 * TICK_SECONDS, 1);
      });
    moveShoal(state, shoal, fish, events);
    // On a new way, the fish have no place yet.
    trim(
      shoal,
      fish.filter((one) => one.at >= 0),
    );
  }
}
