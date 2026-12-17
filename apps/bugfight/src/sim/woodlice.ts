import { WOODLOUSE, type WoodlouseEntry, type WoodlouseGroup } from "../content/crawlers.ts";
import { clamp } from "./curves.ts";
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
import { NO_TURN, rolled } from "./roll-turn.ts";
import type { Enemy, GameState, Woodlouse } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The woodlouse ("Assel", chapter 5): it marches in a line around the pools of light. A hit rolls it up and pushes it off, as
// a ball of billiards. What two balls do to each other is in `woodlouse-balls.ts`: it needs `hurt()`. See `WOODLOUSE` in
// `content/crawlers.ts`.

const { ball: BALL, attack: ATTACK, entry: ENTRY, lanes: LANES } = WOODLOUSE;
const TOP = FIELD.height / 2;
const SIDE = FIELD.width / 2;
/** A woodlouse out of the field waits this far behind its edge. */
const OUTSIDE = 45;
/** The distance of two rows of the triangle: the balls lie in the gaps of the row under them. */
const ROW = ENTRY.apart * 0.87;

/** Where a woodlouse starts, and how. */
type Start = Point & {
  delay: number;
  line: number;
  /** The ball rolls in with this speed. Null: it walks in. */
  roll: Point | null;
  /** The ball stands for this time before it unrolls. */
  stand: number;
  pale: boolean;
};

/** The speed with which a ball starts to roll so that it stands after this way. */
const speedFor = (way: number): number => Math.sqrt(2 * BALL.friction * way);

/** A triangle of `count` balls that stops with its tip at `x`. Its lowest ball is the tip. */
function rackOf(count: number, x: number, delay: number, line: number): Start[] {
  const places: { row: number; place: number; inRow: number }[] = [];
  for (let row = 0; places.length < count; row++) {
    const inRow = Math.min(row + 1, count - places.length);
    for (let place = 0; place < inRow; place++) places.push({ row, place, inRow });
  }
  // All balls start with the same speed, and stop after the same way: the triangle keeps its shape.
  const way = TOP + OUTSIDE - ENTRY.tip;
  return places.map(({ row, place, inRow }, index) => ({
    x: x + (place - (inRow - 1) / 2) * ENTRY.apart,
    y: ENTRY.tip + way + row * ROW,
    delay,
    line: line + (index % 2),
    roll: { x: 0, y: -speedFor(way) },
    stand: ENTRY.standSeconds + index * ENTRY.openGapSeconds,
    pale: false,
  }));
}

/** Triangles, one after the other: to the left, to the right, or one in the middle. */
function racksOf(count: number, from = 0): Start[] {
  const racks = Math.ceil(count / ENTRY.rack);
  return Array.from({ length: racks }, (_, rack) => {
    const size = Math.min(ENTRY.rack, count - rack * ENTRY.rack);
    const x = racks === 1 ? 0 : rack % 2 === 0 ? -260 : 260;
    return rackOf(size, x, from + rack * ENTRY.rackEverySeconds, 2 * rack);
  }).flat();
}

/** The triangles, each with a pale ball that breaks it. The pale balls are a part of the number. */
function breaksOf(count: number): Start[] {
  const breaks = Math.ceil(count / (ENTRY.rack + 1));
  const racks = racksOf(Math.max(count - breaks, 1));
  // The way of the triangle takes this time: then it stands.
  const still = speedFor(TOP + OUTSIDE - ENTRY.tip) / BALL.friction;
  const cues = Array.from({ length: Math.min(breaks, count - 1) }, (_, index): Start => {
    const middle = racks[index * ENTRY.rack] ?? { x: 0, delay: 0 };
    const side = index % 2 === 0 ? -1 : 1;
    // It comes flat out of the upper corner into the back of the triangle: the balls roll to all sides, not only at Seven.
    const from = { x: side * (SIDE + OUTSIDE), y: ENTRY.tip + 4.5 * ROW };
    const to = { x: middle.x, y: ENTRY.tip + 2 * ROW };
    const far = Math.hypot(to.x - from.x, to.y - from.y);
    return {
      ...from,
      delay: middle.delay + still + ENTRY.cueAfterSeconds,
      line: 2 * index,
      roll: {
        x: ((to.x - from.x) / far) * ENTRY.cueSpeed,
        y: ((to.y - from.y) / far) * ENTRY.cueSpeed,
      },
      stand: 1,
      pale: true,
    };
  });
  return [...racks, ...cues];
}

/** Rows of balls that touch, by turns from the left and from the right. */
function rowsOf(count: number): Start[] {
  const rows = Math.ceil(count / ENTRY.row);
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / ENTRY.row);
    const inRow = Math.min(ENTRY.row, count - row * ENTRY.row);
    const place = index % ENTRY.row;
    const side = row % 2 === 0 ? -1 : 1;
    // It stops beside the middle, on the side from which it came: the rows overlap as bricks.
    const stop = side * 70 + (place - (inRow - 1) / 2) * ENTRY.apart;
    const way = SIDE + OUTSIDE + ((inRow - 1) * ENTRY.apart) / 2 - 70;
    return {
      x: stop + side * way,
      y: Math.min(330, 70 + (rows - 1) * ENTRY.rowApart) - row * ENTRY.rowApart,
      delay: row * ENTRY.rowGapSeconds,
      line: row,
      roll: { x: -side * speedFor(way), y: 0 },
      stand: ENTRY.standSeconds + (rows - 1 - row) * ENTRY.rowGapSeconds + place * 0.1,
      pale: false,
    };
  });
}

/** Lines that walk in from both sides. */
function caravansOf(count: number, top: number, from = 0, firstLine = 0): Start[] {
  const lines = Math.max(Math.ceil(count / WOODLOUSE.inLine), count > 4 ? 2 : 1);
  return Array.from({ length: count }, (_, index) => {
    const line = index % lines;
    const side = line % 2 === 0 ? -1 : 1;
    return {
      x: side * (SIDE + OUTSIDE),
      y: top - Math.floor(line / 2) * 110 - (line % 2) * 55,
      delay: from + Math.floor(index / lines) * ENTRY.walkGapSeconds,
      line: firstLine + line,
      roll: null,
      stand: 0,
      pale: false,
    };
  });
}

function startsOf({ count, top }: WoodlouseGroup, entry: WoodlouseEntry): Start[] {
  switch (entry) {
    case "rack":
      return racksOf(count);
    case "break":
      return breaksOf(count);
    case "rows":
      return rowsOf(count);
    case "caravans":
      return caravansOf(count, top);
    case "mixed": {
      const inRack = count <= 8 ? count : Math.min(ENTRY.rack, count - 4);
      return [...racksOf(inRack), ...caravansOf(count - inRack, top, ENTRY.mixedAfterSeconds, 2)];
    }
  }
}

/** Adds the woodlice of a wave to the list. They wait out of the field. */
export function addWoodlice(group: WoodlouseGroup, enemies: Enemy[]): void {
  startsOf(group, group.entry ?? "mixed").forEach((start, index) => {
    enemies.push(newWoodlouse(enemies.length + 1, start, index));
  });
}

/** A ball that rolls out of the well of the Iron Woodlouse (`ironwoodlouse.ts`): from here, with this speed. */
export function wellWoodlouse(from: Point, speed: Point, index: number): Woodlouse {
  const start = { ...from, delay: -0.15, line: index % 2, roll: speed, stand: 0.5, pale: false };
  return newWoodlouse(0, start, index);
}

/** A woodlouse at its start, as the member `index` of its group. */
function newWoodlouse(id: number, start: Start, index: number): Woodlouse {
  return {
    kind: "woodlouse",
    id,
    ...{ x: start.x, y: start.y, prevX: start.x, prevY: start.y },
    hitPoints: WOODLOUSE.hitPoints,
    state: "waiting",
    ...{ stateTicks: 0, delayTicks: ticksOf(0.15 + start.delay), gasTicks: 0 },
    line: start.line,
    place: index,
    leg: 0,
    ...{ speedX: start.roll?.x ?? 0, speedY: start.roll?.y ?? 0 },
    // Each ball starts with another side up.
    turn: rolled(rolled(NO_TURN, index * 31, 0, 21), 0, index * 17, 21),
    restTicks: ticksOf(start.stand),
    ...{ struck: false, bowling: false, hitList: [], clinkTicks: ticksOf(1), pale: start.pale },
    ...{
      aimX: start.roll === null ? -Math.sign(start.x) : 0,
      aimY: start.roll === null ? 0 : -1,
    },
  };
}

/** True while it is a ball: it rolls, rests, or winds up. */
export function isWoodlouseBall({ state }: Woodlouse): boolean {
  return state === "rolling" || state === "resting" || state === "winding";
}

/** True while it is out of the field: before its start, and after it rolled out. */
export function isOut({ state }: Woodlouse): boolean {
  return state === "waiting";
}

// The hit.

/** The direction in which a hit at the place `from` pushes it: away from this place. */
function wayFrom(louse: Point, from: Point): Point {
  const dx = louse.x - from.x;
  const dy = louse.y - from.y;
  const far = Math.hypot(dx, dy);
  // A stone from below: only its place from left to right counts, and it counts a little more than on a real ball.
  // Thus the player sees which side of the ball he hit.
  if (dy > 0 && Math.abs(dx) < WOODLOUSE.radius + 12) {
    const x = clamp((dx / (WOODLOUSE.radius + 7)) * BALL.side, -0.92, 0.92);
    return { x, y: Math.sqrt(1 - x * x) };
  }
  return far < 1 ? { x: 0, y: 1 } : { x: dx / far, y: dy / far };
}

/**
 * A weapon hits it at the place `from`: it rolls up, if it is no ball yet, and the push sends it off. A ball that came at the
 * stone first loses this part of its speed: one stone sends back a ball that rolls at Seven.
 */
export function pushWoodlouse(
  louse: Woodlouse,
  from: Point,
  damage: number,
  events: SimEvent[],
): void {
  const way = wayFrom(louse, from);
  if (!isWoodlouseBall(louse)) curlUp(louse, events);
  const into = Math.min(louse.speedX * way.x + louse.speedY * way.y, 0);
  const push = clamp(damage * BALL.pushPerDamage, BALL.least, BALL.push);
  setRolling(louse, {
    x: louse.speedX + way.x * (push - into),
    y: louse.speedY + way.y * (push - into),
  });
  louse.struck = true;
  // Two stones side by side, and the beam in each tick, make one sound only.
  if (louse.clinkTicks >= ticksOf(0.07))
    events.push({ type: "woodlouse-push", x: (louse.x + from.x) / 2, y: (louse.y + from.y) / 2 });
  louse.clinkTicks = 0;
}

/** It closes to a ball, with no speed. */
export function curlUp(louse: Woodlouse, events: SimEvent[]): void {
  louse.speedX = 0;
  louse.speedY = 0;
  louse.turn = NO_TURN;
  setState(louse, "resting");
  louse.restTicks = ticksOf(BALL.restSeconds);
  events.push({ type: "woodlouse-curl", x: louse.x, y: louse.y });
}

/** The ball rolls with this speed now. */
export function setRolling(louse: Woodlouse, speed: Point): void {
  const fast = Math.hypot(speed.x, speed.y);
  const share = fast > BALL.fastest ? BALL.fastest / fast : 1;
  louse.speedX = speed.x * share;
  louse.speedY = speed.y * share;
  louse.bowling = false;
  louse.restTicks = ticksOf(BALL.restSeconds);
  if (louse.state !== "rolling") setState(louse, "rolling");
}

// The ball.

/** It rolls for one tick: slower and slower, and off the sides and the top of the field. */
function roll(louse: Woodlouse, events: SimEvent[]): void {
  const speed = Math.hypot(louse.speedX, louse.speedY);
  if (!louse.bowling) {
    const left = Math.max(speed - BALL.friction * TICK_SECONDS, 0);
    if (left < BALL.rest) {
      louse.speedX = 0;
      louse.speedY = 0;
      louse.struck = false;
      setState(louse, "resting");
      return;
    }
    louse.speedX *= left / speed;
    louse.speedY *= left / speed;
  }
  const way = { x: louse.speedX * TICK_SECONDS, y: louse.speedY * TICK_SECONDS };
  louse.x += way.x;
  louse.y += way.y;
  louse.turn = rolled(louse.turn, way.x, way.y, BALL.radius);
  for (const hit of louse.hitList) hit.ticks -= 1;
  louse.hitList = louse.hitList.filter(({ ticks }) => ticks > 0);
  // A ball that still comes in from outside does not bounce: only one that rolls out.
  const offX = Math.abs(louse.x) > SIDE - BALL.radius && louse.x * louse.speedX > 0;
  const offY = louse.y > TOP - BALL.radius && louse.speedY > 0;
  if (offX) louse.speedX *= -BALL.edge;
  if (offY) louse.speedY *= -BALL.edge;
  if (offX || offY) events.push({ type: "woodlouse-tick", x: louse.x, y: louse.y, speed });
}

/** A ball that rolled out at the bottom: it walks in again at the top, a moment later. */
function comeBack(louse: Woodlouse): void {
  louse.x = clamp(louse.x, -SIDE + 90, SIDE - 90);
  louse.y = TOP + OUTSIDE;
  louse.prevX = louse.x;
  louse.prevY = louse.y;
  setState(louse, "waiting");
  louse.delayTicks = ticksOf(BALL.backSeconds);
  louse.speedX = 0;
  louse.speedY = 0;
  louse.aimX = 0;
  louse.aimY = -1;
  louse.struck = false;
  louse.bowling = false;
}

/** It stands on its legs again and goes to the end of the nearest line. */
function standUp(state: GameState, louse: Woodlouse): void {
  setState(louse, "walking");
  louse.struck = false;
  louse.speedX = 0;
  louse.speedY = 0;
  const others = marching(state).filter(({ id }) => id !== louse.id);
  const last = (line: number) =>
    Math.max(...others.filter((one) => one.line === line).map(({ place }) => place));
  const near = others
    .filter((one) => one.place === last(one.line))
    .filter(({ line }) => others.filter((one) => one.line === line).length < WOODLOUSE.inLine)
    .map((one) => ({ one, far: Math.hypot(one.x - louse.x, one.y - louse.y) }))
    .filter(({ far }) => far < 420)
    .sort((one, other) => one.far - other.far)[0]?.one;
  // With no line near to it, it starts its own one.
  if (near === undefined) {
    louse.line = Math.max(-1, ...others.map(({ line }) => line)) + 1;
    return;
  }
  louse.line = near.line;
  louse.place = near.place + 1;
}

const marching = (state: GameState): Woodlouse[] =>
  state.enemies.filter(
    (enemy): enemy is Woodlouse => enemy.kind === "woodlouse" && enemy.state === "walking",
  );

// The march.

/** A point of the march of a line: it goes from side to side, and down and up again. The lines go against each other. */
export function laneOf(group: WoodlouseGroup, line: number, leg: number): Point {
  const side = (leg + line) % 2 === 0 ? 1 : -1;
  const down = LANES.down[(leg + line) % LANES.down.length] ?? 0;
  return { x: side * (LANES.x - (line % 3) * 45), y: group.top - down };
}

/** The way that a woodlouse wants to go to a point, around the lamps on it. A vector of about the length 1. */
function wayAround(state: GameState, louse: Woodlouse, to: Point): Point {
  const far = Math.max(Math.hypot(to.x - louse.x, to.y - louse.y), 1);
  const way = { x: (to.x - louse.x) / far, y: (to.y - louse.y) / far };
  for (const lamp of state.lamps) {
    const keep = lamp.flareTicks > 0 ? WOODLOUSE.flareKeep : WOODLOUSE.lightKeep;
    const dx = louse.x - lamp.x;
    const dy = louse.y - lamp.y;
    const near = Math.max(Math.hypot(dx, dy), 1);
    if (near > keep * 1.5) continue;
    const strong = clamp((keep * 1.5 - near) / (keep * 0.5), 0, 1.6);
    const off = { x: dx / near, y: dy / near };
    // Along the edge of the light, on the side on which its goal is.
    const side = way.x * -off.y + way.y * off.x >= 0 ? 1 : -1;
    way.x += (off.x + side * -off.y * 0.8) * strong;
    way.y += (off.y + side * off.x * 0.8) * strong;
  }
  if (louse.y < WOODLOUSE.lowest) way.y = Math.abs(way.y) + 1.2;
  // Out of the field at the top, it comes straight down into it.
  if (louse.y > TOP - OUTSIDE) return { x: way.x * 0.3, y: -1 };
  return way;
}

/** It turns to a way and walks on. Returns nothing: its head is its direction. */
function walk(louse: Woodlouse, way: Point, speed: number): void {
  const wanted = Math.atan2(way.y, way.x);
  const now = Math.atan2(louse.aimY, louse.aimX);
  const gap = Math.atan2(Math.sin(wanted - now), Math.cos(wanted - now));
  const most = WOODLOUSE.turn * TICK_SECONDS;
  const next = now + clamp(gap, -most, most);
  louse.aimX = Math.cos(next);
  louse.aimY = Math.sin(next);
  louse.x += louse.aimX * speed * TICK_SECONDS;
  louse.y += louse.aimY * speed * TICK_SECONDS;
}

/** One tick of the march: the first one of a line goes along the lanes, each other one behind the one before it. */
function march(state: GameState, louse: Woodlouse, group: WoodlouseGroup): void {
  const others = marching(state);
  let before: Woodlouse | undefined;
  for (const one of others) {
    if (one.line !== louse.line || one.place >= louse.place) continue;
    if (before === undefined || one.place > before.place) before = one;
  }
  if (before === undefined) {
    const goal = laneOf(group, louse.line, louse.leg);
    if (Math.hypot(goal.x - louse.x, goal.y - louse.y) < 70) louse.leg += 1;
    walk(louse, wayAround(state, louse, goal), WOODLOUSE.speed);
  } else {
    louse.leg = before.leg;
    const { gap, speed, hurry } = WOODLOUSE;
    const behind = { x: before.x - before.aimX * gap * 0.5, y: before.y - before.aimY * gap * 0.5 };
    const far = Math.hypot(before.x - louse.x, before.y - louse.y);
    walk(louse, wayAround(state, louse, behind), speed * clamp(1 + (far - gap) / 45, 0.15, hurry));
  }
  // Two that walk do not lie on each other.
  for (const one of others) {
    const dx = louse.x - one.x;
    const dy = louse.y - one.y;
    const far = Math.hypot(dx, dy);
    if (one.id === louse.id || far >= 38 || far < 0.1) continue;
    const part = Math.min(38 - far, 0.7) / far;
    louse.x += dx * part;
    louse.y += dy * part;
  }
}

/** Moves one woodlouse for one tick. */
export function moveWoodlouse(
  state: GameState,
  louse: Woodlouse,
  group: WoodlouseGroup,
  events: SimEvent[],
): void {
  louse.clinkTicks += 1;
  switch (louse.state) {
    case "waiting":
      if (louse.stateTicks < louse.delayTicks) return;
      if (louse.speedX === 0 && louse.speedY === 0) setState(louse, "walking");
      else setState(louse, "rolling");
      return;
    case "walking":
      march(state, louse, group);
      return;
    case "winding":
      windUp(state, louse);
      return;
    case "rolling":
      roll(louse, events);
      if (louse.y < -TOP - OUTSIDE) comeBack(louse);
      return;
    case "resting":
      if (louse.stateTicks < louse.restTicks) return;
      setState(louse, "opening");
      events.push({ type: "woodlouse-open", x: louse.x, y: louse.y });
      return;
    case "opening":
      if (louse.stateTicks >= ticksOf(BALL.openSeconds)) standUp(state, louse);
      return;
  }
}

// The attack.

/** The warning: the ball shakes on the spot and turns to Seven. Then it rolls at him. */
function windUp(state: GameState, louse: Woodlouse): void {
  const left = ticksOf(ATTACK.warnSeconds) - louse.stateTicks;
  if (left > ticksOf(ATTACK.lockSeconds)) aimAt(louse, aimPointOf(state, louse));
  // It spins on the spot, faster and faster.
  const spin = (1 - left / ticksOf(ATTACK.warnSeconds)) * ATTACK.speed * TICK_SECONDS;
  louse.turn = rolled(louse.turn, louse.aimX * spin, louse.aimY * spin, BALL.radius);
  if (left > 0) return;
  setState(louse, "rolling");
  louse.speedX = louse.aimX * ATTACK.speed;
  louse.speedY = louse.aimY * ATTACK.speed;
  louse.bowling = true;
  louse.struck = false;
}

/** The line of its attack: in the warning, and while it rolls at Seven. */
export function woodlouseLine(louse: Woodlouse): Heading | null {
  return louse.state === "winding" || (louse.state === "rolling" && louse.bowling) ? louse : null;
}

/** The woodlice at the start of a wave: the first attack comes after a time. */
export function firstWoodlouseAttack(): GameState["attacks"]["woodlouse"] {
  return { ticks: ticksOf(ATTACK.firstSeconds), chain: 0, chainTicks: 0, chains: 0 };
}

/** Some of the woodlice that walk over Seven roll at him. And the time of the chain runs. */
export function startWoodlouseAttacks(
  state: GameState,
  free: Woodlouse[],
  _group: WoodlouseGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.woodlouse;
  attack.chainTicks = Math.max(attack.chainTicks - 1, 0);
  if (attack.chainTicks === 0) attack.chain = 0;
  if (state.over !== null) return;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const ready = free.filter(
    ({ state: now, stateTicks, x, y }) =>
      now === "walking" &&
      stateTicks > ticksOf(0.5) &&
      Math.abs(x) < SIDE - 30 &&
      y > state.player.y + ATTACK.above &&
      y < TOP - 20,
  );
  if (ready.length === 0) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  attack.ticks = ticksOf(
    state.enemies.length <= ATTACK.few ? ATTACK.fewSeconds : ATTACK.everySeconds,
  );
  const count = 1 + Math.floor(free.length / ATTACK.onePer);
  for (let number = 0; number < count && ready.length > 0; number++) {
    const [louse] = ready.splice(Math.floor(random(state) * ready.length), 1);
    if (louse === undefined) continue;
    curlUp(louse, events);
    setState(louse, "winding");
    aimAt(louse, aimPointOf(state, louse));
  }
}
