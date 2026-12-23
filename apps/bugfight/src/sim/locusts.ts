import { LOCUST, type LocustGroup } from "../content/hoppers.ts";
import { clamp, smooth } from "./curves.ts";
import { aimAt, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, type Field } from "./field.ts";
import {
  aroundStones,
  COURSE_STEP,
  courseLength,
  courseOf,
  LOCUST_COURSES,
  type LocustCourse,
  onCourse,
  openingOf,
  placeInRiver,
  pointInRiver,
  riverLength,
} from "./locust-river.ts";
import { random } from "./random.ts";
import type { Locust, LocustFlock } from "./state-hoppers.ts";
import type { Enemy, GameState } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The locust ("Wanderheuschrecke", chapter 7). A flock is one river: it flows along a course over the field and through the
// place of Seven (`locust-river.ts`), leaves the field and comes back on another course. It closes its gaps, and it flows
// around a blast. Now and then some locusts land, chew and spit. See `LOCUST` in `content/hoppers.ts`.

const { flock: FLOCK, river, pass, land, spit, stone: STONE } = LOCUST;

const STONE_TICKS = ticksOf(STONE.openSeconds + STONE.holdSeconds + STONE.closeSeconds);
const CHEW_TICKS = ticksOf(land.chewSeconds);
/** Out of the field by this much, no part of a locust shows. */
const OUTSIDE = 50;
/** The river comes in from this far before the edge of the field: its strands lie aside of its course. */
const BEFORE_EDGE = 75;
/** On its way around a stone, a locust stays outside of this part of its radius. */
const CORNER = 0.8;
/** A locust that takes off waits for the next pass when it is this far out of the field. */
const GONE = 60;
/** A locust lands at most this part of half the field to the side, and glides on this far in its direction. */
const LAND_WIDTH = 0.86;
const LAND_WAY = 90;
/** It lands at most this part of half the field high: over that, the bars of the cockpit cover it. */
const LAND_HIGHEST = 0.78;

const isLocust = (enemy: Enemy): enemy is Locust => enemy.kind === "locust";

/** The same number from 0 to 1 for the same locust, in each game. */
const diceOf = (index: number, salt: number) => {
  const value = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

/** The number of flocks of a group. */
export function flocksOfLocusts(group: LocustGroup): number {
  return Math.max(Math.ceil(group.count / FLOCK.most), 1);
}

/** Adds the locusts of a wave to the list. All wait out of the field: the first pass brings them in. */
export function addLocusts(group: LocustGroup, enemies: Enemy[]): void {
  const flocks = flocksOfLocusts(group);
  // This is out of each field.
  const x = -FIELD.width;
  for (let index = 0; index < group.count; index++) {
    const flock = index % flocks;
    const rank = Math.floor(index / flocks);
    enemies.push({
      kind: "locust",
      id: enemies.length + 1,
      x,
      y: 0,
      prevX: x,
      prevY: 0,
      hitPoints: LOCUST.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: 0,
      gasTicks: 0,
      flock,
      ...placeInRiver(rank, Math.ceil(group.count / flocks)),
      phase: diceOf(index, 1),
      fromX: x,
      fromY: 0,
      toX: x,
      toY: 0,
      spits: 0,
      aimX: 1,
      aimY: 0,
    });
  }
}

/** The start of the attacks of the locusts: no flock yet. The first tick makes them. */
export function firstLocustAttack(): GameState["attacks"]["locust"] {
  return { flocks: [], stones: [], landTicks: ticksOf(land.firstSeconds) };
}

/** A new flock: it rests out of the field. The flocks come in from the two sides in turns. */
function createFlock(state: GameState, number: number): LocustFlock {
  // The first flock takes a random side, each next one the side across from the one before.
  const before = state.attacks.locust.flocks.at(-1)?.side ?? (random(state) < 0.5 ? -1 : 1);
  return {
    number,
    phase: "resting",
    ticks: 0,
    restTicks: ticksOf(pass.firstSeconds + number * FLOCK.gapSeconds),
    course: [],
    last: null,
    way: 0,
    passes: 0,
    side: before === 1 ? -1 : 1,
    size: 0,
  };
}

/** The flock with this number, or none. */
export function flockOfLocust(state: GameState, locust: Locust): LocustFlock | undefined {
  return state.attacks.locust.flocks.find(({ number }) => number === locust.flock);
}

/** The first pass of a wave is the plain valley: the player learns the river. Then each pass is another one than the last. */
function nextCourse(state: GameState, flock: LocustFlock): LocustCourse {
  if (flock.number === 0 && flock.passes === 0) return "valley";
  const others = LOCUST_COURSES.filter((course) => course !== flock.last);
  return others[Math.floor(random(state) * others.length)] ?? "valley";
}

/** The next pass of a flock starts with its warning: the course is fixed now, and the player sees it. */
function startPass(state: GameState, flock: LocustFlock, own: Locust[], events: SimEvent[]): void {
  const course = nextCourse(state, flock);
  flock.last = course;
  flock.course = courseOf(course, flock.side, aimPointOf(state, null), state.field);
  flock.phase = "warning";
  flock.ticks = 0;
  flock.way = 0;
  flock.passes += 1;
  // Each second pass comes from the other side.
  if (flock.passes % 2 === 0) flock.side = flock.side === 1 ? -1 : 1;
  // The locusts that wait stand in their order again.
  own
    .filter(({ state: now }) => now === "waiting")
    .forEach((locust, rank, all) => {
      Object.assign(locust, placeInRiver(rank, all.length));
    });
  const { x, y } = onCourse(flock.course, courseEdge(flock, state.field));
  events.push({ type: "locusts-warn", x, y });
}

/** The way along the course to the first point in the field: there, the river comes in. */
export function courseEdge(flock: LocustFlock, field: Field): number {
  const { right, top, bottom } = field;
  const index = flock.course.findIndex(({ x, y }) => Math.abs(x) < right && y < top && y > bottom);
  return Math.max(index, 0) * COURSE_STEP;
}

/** The speed of a flock: the last ones hurry. */
function speedOfFlock(flock: LocustFlock): number {
  return river.speed * (flock.size <= pass.fewFrom ? pass.few : 1);
}

/** Moves one flock for one tick. */
function moveFlock(state: GameState, flock: LocustFlock, own: Locust[], events: SimEvent[]): void {
  flock.ticks += 1;
  switch (flock.phase) {
    case "resting":
      // It waits for the ones that still sit on the floor, but not for long: a new pass comes without them.
      if (flock.ticks >= flock.restTicks) startPass(state, flock, own, events);
      return;
    case "warning":
      if (flock.ticks < ticksOf(pass.warnSeconds)) return;
      flock.phase = "flowing";
      flock.ticks = 0;
      flock.way = courseEdge(flock, state.field) - BEFORE_EDGE;
      {
        const { x, y } = onCourse(flock.course, flock.way);
        events.push({ type: "locusts-come", x, y });
      }
      return;
    case "flowing": {
      flock.way += speedOfFlock(flock) * TICK_SECONDS;
      closeUp(own);
      const flying = own.filter(({ state: now }) => now === "flying");
      const allIn = flock.way > courseEdge(flock, state.field) + riverLength(flock.size) + OUTSIDE;
      if (flying.length > 0 || !allIn) return;
      flock.phase = "resting";
      flock.ticks = 0;
      flock.restTicks = ticksOf(pass.pauseSeconds);
      return;
    }
  }
}

/** The locusts of a river close its gaps: each one glides to the place of its rank. It never flies back. */
function closeUp(own: Locust[]): void {
  const inRiver = own
    .filter(({ state }) => state === "flying" || state === "waiting")
    // Two that wait for the next pass are both `Infinity` behind: their order does not matter.
    .toSorted((one, other) => one.behind - other.behind || 0);
  const most = river.closeSpeed * TICK_SECONDS;
  inRiver.forEach((locust, rank) => {
    const place = placeInRiver(rank, inRiver.length);
    locust.behind = Math.max(locust.behind - most, Math.min(place.behind, locust.behind));
    locust.lane += clamp(place.lane - locust.lane, -2.4 * TICK_SECONDS, 2.4 * TICK_SECONDS);
  });
}

/** Some locusts leave the river over Seven and land. */
function startLanding(state: GameState, free: Locust[], events: SimEvent[]): void {
  const attack = state.attacks.locust;
  attack.landTicks -= 1;
  if (attack.landTicks > 0) return;
  attack.landTicks = ticksOf(land.everySeconds);
  const seven = aimPointOf(state, null);
  const { right, top } = state.field;
  const down = free.filter((locust) => locust.state === "landing" || locust.state === "chewing");
  let room = Math.min(land.group, land.most - down.length);
  for (const locust of free) {
    if (room <= 0) return;
    const x = locust.x + locust.aimX * LAND_WAY;
    const y = locust.y + locust.aimY * LAND_WAY * 0.5;
    const fits =
      locust.state === "flying" &&
      Math.abs(x) < right * LAND_WIDTH &&
      y < top * LAND_HIGHEST &&
      y > seven.y + land.over &&
      down.every((other) => Math.hypot(other.toX - x, other.toY - y) > land.apart);
    if (!fits) continue;
    locust.fromX = locust.x;
    locust.fromY = locust.y;
    locust.toX = x;
    locust.toY = y;
    locust.spits = 0;
    setState(locust, "landing");
    down.push(locust);
    room -= 1;
    events.push({ type: "locust-land", x, y });
  }
}

/** Moves all flocks for one tick, lets the stones in the rivers grow old, and lets some locusts land. */
export function moveLocustFlocks(
  state: GameState,
  free: Locust[],
  group: LocustGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.locust;
  while (attack.flocks.length < flocksOfLocusts(group))
    attack.flocks.push(createFlock(state, attack.flocks.length));
  for (const stone of attack.stones) stone.ticks += 1;
  attack.stones = attack.stones.filter(({ ticks }) => ticks < STONE_TICKS);
  const all = state.enemies.filter(isLocust);
  for (const flock of attack.flocks) {
    const own = all.filter((locust) => locust.flock === flock.number);
    flock.size = own.length;
    if (own.length > 0) moveFlock(state, flock, own, events);
  }
  startLanding(state, free, events);
}

/** True if a place is in the field, or at most `OUTSIDE` out of it. */
function isNearField({ x, y }: Point, { right, top, bottom }: Field): boolean {
  return Math.abs(x) < right + OUTSIDE && y < top + OUTSIDE && y > bottom - OUTSIDE;
}

/** One tick in the river: it follows its place, and turns into its way. */
function flow(state: GameState, locust: Locust, flock: LocustFlock): void {
  const way = flock.way - locust.behind;
  const seconds = state.tick * TICK_SECONDS;
  const place = pointInRiver(flock.course, way, locust.lane, locust.phase, seconds);
  const goal = aroundStones(place, locust.lane, state.attacks.locust.stones);
  if (locust.state === "waiting") {
    // Its place came into the field: it is there at once, and the picture does not draw a way to it.
    locust.x = goal.x;
    locust.y = goal.y;
    locust.prevX = goal.x;
    locust.prevY = goal.y;
    locust.aimX = place.aimX;
    locust.aimY = place.aimY;
    setState(locust, "flying");
    return;
  }
  const share = Math.min(river.follow * TICK_SECONDS, 1);
  // It follows its place, and the place moves on: without this part, it would always be behind it.
  const lead = speedOfFlock(flock) * TICK_SECONDS;
  let dx = (goal.x - locust.x) * share + place.aimX * lead * (1 - share);
  let dy = (goal.y - locust.y) * share + place.aimY * lead * (1 - share);
  // On its way around a stone, it does not cut the corner.
  for (const stone of state.attacks.locust.stones) {
    const room = stone.radius * openingOf(stone) * CORNER;
    const x = locust.x + dx - stone.x;
    const y = locust.y + dy - stone.y;
    const far = Math.max(Math.hypot(x, y), 0.001);
    if (far >= room) continue;
    dx += (x / far) * (room - far);
    dy += (y / far) * (room - far);
  }
  const step = Math.hypot(dx, dy);
  const most = river.fastest * TICK_SECONDS;
  if (step > most) {
    dx *= most / step;
    dy *= most / step;
  }
  locust.x += dx;
  locust.y += dy;
  if (step > 0.5) aimAt(locust, { x: locust.x + dx * 60, y: locust.y + dy * 60 });
}

/** True when the way of a locust along the course of its flock is over: it left the field. */
function isPast(locust: Locust, flock: LocustFlock, field: Field): boolean {
  return flock.way - locust.behind > courseLength(flock.course) && !isNearField(locust, field);
}

/** It spits one pink drop at Seven. */
function spitAtSeven(state: GameState, locust: Locust, events: SimEvent[]): void {
  aimAt(locust, aimPointOf(state, locust));
  state.drops.push({
    x: locust.x,
    y: locust.y,
    prevX: locust.x,
    prevY: locust.y,
    speedX: locust.aimX * spit.speed,
    speedY: locust.aimY * spit.speed,
    radius: spit.radius,
  });
  events.push({ type: "locust-spit", x: locust.x, y: locust.y });
}

/** Moves one locust for one tick. */
export function moveLocust(state: GameState, locust: Locust, events: SimEvent[]): void {
  const flock = flockOfLocust(state, locust);
  if (flock === undefined) return;
  switch (locust.state) {
    case "waiting": {
      if (flock.phase !== "flowing") return;
      // One that left the river already stays out of it until the next pass.
      const inside = flock.way - locust.behind - courseEdge(flock, state.field) + BEFORE_EDGE;
      if (inside >= 0 && inside < BEFORE_EDGE) flow(state, locust, flock);
      return;
    }
    case "flying":
      flow(state, locust, flock);
      if (!isPast(locust, flock, state.field)) return;
      setState(locust, "waiting");
      return;
    case "landing": {
      const part = locust.stateTicks / ticksOf(land.glideSeconds);
      const eased = 1 - (1 - Math.min(part, 1)) ** 2;
      locust.x = locust.fromX + (locust.toX - locust.fromX) * eased;
      locust.y = locust.fromY + (locust.toY - locust.fromY) * eased;
      if (part >= 1) setState(locust, "chewing");
      return;
    }
    case "chewing":
      aimAt(locust, aimPointOf(state, locust));
      if (locust.stateTicks < CHEW_TICKS) return;
      if (locust.spits >= land.spits) {
        setState(locust, "leaving");
        aimAt(locust, {
          x: locust.x < 0 ? -FIELD.width : FIELD.width,
          y: locust.y,
        });
        events.push({ type: "locust-leave", x: locust.x, y: locust.y });
        return;
      }
      spitAtSeven(state, locust, events);
      locust.spits += 1;
      locust.stateTicks = 0;
      return;
    case "leaving": {
      const speed = land.leaveSpeed * smooth(locust.stateTicks / ticksOf(0.3)) * TICK_SECONDS;
      locust.x += locust.aimX * speed;
      locust.y += locust.aimY * speed;
      if (Math.abs(locust.x) < state.field.right + GONE) return;
      setState(locust, "waiting");
      // It comes in again with the next pass, not in this one.
      locust.behind = Infinity;
      return;
    }
  }
}

/**
 * A blast or the burst of a special weapon is a stone in the river. The hole around the bark doll stays open while it stands.
 * The air vortex and the foam are no stones: they catch the locusts that fly into them.
 */
export function stonesInRiver(state: GameState): void {
  const attack = state.attacks.locust;
  if (attack.flocks.length === 0) return;
  const places: Point[] = [
    ...state.specialBursts,
    ...state.blasts,
    ...(state.doll === null ? [] : [state.doll]),
  ];
  for (const { x, y } of places) {
    const near = attack.stones.find(
      (stone) => Math.hypot(stone.x - x, stone.y - y) < STONE.radius / 3,
    );
    if (near === undefined) attack.stones.push({ x, y, radius: STONE.radius, ticks: 0 });
    // It is open: it stays open.
    else near.ticks = Math.min(near.ticks, ticksOf(STONE.openSeconds));
  }
}

/** How high a locust is over the floor, from 0 (it sits) to 1 (in the river). For the picture. */
export function heightOfLocust(locust: Locust): number {
  switch (locust.state) {
    case "landing":
      return 1 - smooth(locust.stateTicks / ticksOf(land.glideSeconds));
    case "chewing":
      return 0;
    case "leaving":
      return smooth(locust.stateTicks / ticksOf(0.4));
    case "waiting":
    case "flying":
      return 1;
  }
}
