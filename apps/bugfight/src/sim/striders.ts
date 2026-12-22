import { STRIDER, type StriderGroup } from "../content/swimmers.ts";
import { clamp, smooth } from "./curves.ts";
import { aimAt, RETRY_SECONDS, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, Strider } from "./state.ts";
import { breakRings, knocksFor, moveRings, ringSize, spoutsOf } from "./strider-rings.ts";
import { aimPointOf } from "./target.ts";

// The water strider ("Wasserläufer", chapter 4). It stands on the water, then it jerks to another place. Two or three of
// them raise their front legs and knock on the water, each one at its own time. Where their rings cross, the water shoots
// up (`strider-rings.ts`). When one of them dies, its ring breaks. The last one alone sends a wave with a gap, or leaps at
// Seven. See `STRIDER` in `content/swimmers.ts`.

/** It waits this far out of the field. */
const OUTSIDE = 110;
/** It tries this many places for its next jerk, and takes the best one. */
const TRIES = 7;
/** Seven is never nearer to the mark of its leap to the edge than this. */
const LEAP_EDGE = 60;

const between = ([from = 0, to = 0]: number[], part: number) => from + (to - from) * part;

/** The places of the striders at the start: two loose rows over the width of the field. */
function homeOf(group: StriderGroup, slot: number): Point {
  const { area } = STRIDER;
  const part = (slot + 0.5) / group.count - 0.5;
  return {
    x: part * 2 * area.x * 0.92,
    y: group.top - (slot % 2 === 0 ? 0.25 : 0.7) * area.down,
  };
}

/** Adds the water striders of a wave to the list. They wait out of the field, at the sides and over the top edge. */
export function addStriders(group: StriderGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const home = homeOf(group, slot);
    // The outer ones come from the sides, the others from the top.
    const aside = Math.abs(home.x) > STRIDER.area.x * 0.5;
    const x = aside ? Math.sign(home.x) * (FIELD.width / 2 + OUTSIDE) : home.x * 1.3;
    const y = aside ? home.y + 90 : FIELD.height / 2 + OUTSIDE;
    const strider: Strider = {
      kind: "strider",
      id: enemies.length + 1,
      x,
      y,
      prevX: x,
      prevY: y,
      hitPoints: STRIDER.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(0.3 + slot * STRIDER.entryGapSeconds),
      gasTicks: 0,
      fromX: x,
      fromY: y,
      goalX: home.x,
      goalY: home.y,
      lastTicks: 0,
      watchedTicks: 0,
      shyTicks: 0,
      aimX: 0,
      aimY: -1,
    };
    aimAt(strider, home);
    enemies.push(strider);
  }
}

/** It stands for a while, and looks at Seven. */
function stand(state: GameState, strider: Strider, events: SimEvent[]): void {
  setState(strider, "standing");
  strider.lastTicks = ticksOf(between(STRIDER.standSeconds, random(state)));
  events.push({ type: "water-ring", x: strider.x, y: strider.y, size: 0.6 });
}

/** It jerks to a place. It glides there over the water. */
function jerk(strider: Strider, goal: Point): void {
  strider.fromX = strider.x;
  strider.fromY = strider.y;
  strider.goalX = goal.x;
  strider.goalY = goal.y;
  setState(strider, "jerking");
}

/** The way of a jerk: fast at first, then it glides out. */
const glide = (part: number) => 1 - (1 - clamp(part, 0, 1)) ** 3;

function moveOnLine(strider: Strider, part: number): void {
  strider.x = strider.fromX + (strider.goalX - strider.fromX) * part;
  strider.y = strider.fromY + (strider.goalY - strider.fromY) * part;
}

/** A place inside the area of the striders. */
function inArea(group: StriderGroup, { x, y }: Point): Point {
  const { area } = STRIDER;
  return { x: clamp(x, -area.x, area.x), y: clamp(y, group.top - area.down, group.top) };
}

/** Its next place: a random one, as far from the other striders as it can be. */
function nextPlace(state: GameState, strider: Strider, group: StriderGroup): Point {
  const { least, most } = STRIDER.jerk;
  const others = state.enemies.filter(
    (enemy): enemy is Strider => enemy.kind === "strider" && enemy.id !== strider.id,
  );
  let best: Point = { x: strider.x, y: strider.y };
  let bestRoom = -Infinity;
  for (let tried = 0; tried < TRIES; tried++) {
    const angle = random(state) * 2 * Math.PI;
    const far = least + (most - least) * random(state);
    const place = inArea(group, {
      x: strider.x + Math.cos(angle) * far,
      y: strider.y + Math.sin(angle) * far * 0.7,
    });
    const way = Math.hypot(place.x - strider.x, place.y - strider.y);
    const room = Math.min(
      STRIDER.area.apart,
      ...others.map((other) => Math.hypot(place.x - other.goalX, place.y - other.goalY)),
    );
    const score = room + Math.min(way, least);
    if (score > bestRoom) {
      best = place;
      bestRoom = score;
    }
  }
  return best;
}

/** Seven hangs under it for too long: it jerks aside, to the side with more room. Returns true when it does. */
function shyAway(state: GameState, strider: Strider, group: StriderGroup): boolean {
  const { near, seconds, waitSeconds, distance } = STRIDER.shy;
  const { player } = state;
  strider.shyTicks = Math.max(strider.shyTicks - 1, 0);
  const under = Math.abs(player.x - strider.x) < near && player.y < strider.y;
  strider.watchedTicks = under ? strider.watchedTicks + 1 : 0;
  if (strider.watchedTicks < ticksOf(seconds) || strider.shyTicks > 0) return false;
  const away = strider.x >= player.x ? 1 : -1;
  const hasRoom = Math.abs(strider.x + away * distance) < STRIDER.area.x;
  jerk(
    strider,
    inArea(group, { x: strider.x + (hasRoom ? away : -away) * distance, y: strider.y }),
  );
  strider.shyTicks = ticksOf(waitSeconds);
  return true;
}

/** Moves one water strider for one tick. */
export function moveStrider(
  state: GameState,
  strider: Strider,
  group: StriderGroup,
  events: SimEvent[],
): void {
  switch (strider.state) {
    case "waiting":
      if (strider.stateTicks >= strider.delayTicks) setState(strider, "entering");
      return;
    case "entering": {
      const jerks = (strider.stateTicks / ticksOf(STRIDER.entrySeconds)) * STRIDER.entryJerks;
      const done = Math.floor(jerks);
      moveOnLine(strider, (done + glide((jerks - done) * 1.35)) / STRIDER.entryJerks);
      const each = ticksOf(STRIDER.entrySeconds / STRIDER.entryJerks);
      if (strider.stateTicks % each === 0 && done < STRIDER.entryJerks)
        events.push({ type: "water-ring", x: strider.x, y: strider.y, size: 0.7 });
      if (done >= STRIDER.entryJerks) stand(state, strider, events);
      return;
    }
    case "standing":
      aimAt(strider, aimPointOf(state, strider));
      if (shyAway(state, strider, group)) return;
      if (strider.stateTicks >= strider.lastTicks) jerk(strider, nextPlace(state, strider, group));
      return;
    case "jerking":
      moveOnLine(strider, glide(strider.stateTicks / ticksOf(STRIDER.jerk.seconds)));
      if (strider.stateTicks >= ticksOf(STRIDER.jerk.seconds)) stand(state, strider, events);
      return;
    case "raising":
      // It stands still until a moment after its knock (`startConcerts`).
      aimAt(strider, aimPointOf(state, strider));
      if (strider.stateTicks >= strider.lastTicks + ticksOf(0.4)) stand(state, strider, events);
      return;
    case "crouching":
      aimAt(strider, { x: strider.goalX, y: strider.goalY });
      if (strider.stateTicks < ticksOf(STRIDER.leap.crouchSeconds)) return;
      setState(strider, "leaping");
      return;
    case "leaping":
      moveOnLine(strider, smooth(strider.stateTicks / ticksOf(STRIDER.leap.flightSeconds)));
      if (strider.stateTicks < ticksOf(STRIDER.leap.flightSeconds)) return;
      setState(strider, "landed");
      events.push({ type: "water-splash", x: strider.x, y: strider.y, size: 1.6 });
      return;
    case "landed":
      if (strider.stateTicks < ticksOf(STRIDER.leap.restSeconds)) return;
      // Back to the middle of its area, in one long jerk.
      jerk(strider, inArea(group, { x: strider.x * 0.6, y: group.top - STRIDER.area.down * 0.4 }));
      return;
  }
}

/** How high it is in its leap, from 0 to 1. */
export function leapOfStrider(strider: Strider): number {
  if (strider.state !== "leaping") return 0;
  return Math.sin(Math.PI * clamp(strider.stateTicks / ticksOf(STRIDER.leap.flightSeconds), 0, 1));
}

/** The place where the last strider will land, from its crouch on. Null: it does not leap. */
export function landingOf(strider: Strider): Point | null {
  if (strider.state !== "crouching" && strider.state !== "leaping") return null;
  return { x: strider.goalX, y: strider.goalY };
}

/** The striders that knock together: those whose rings can meet at Seven best (about equally far from him). */
function chooseSingers(state: GameState, standing: Strider[], count: number): Strider[] {
  const { player } = state;
  const far = (strider: Strider) => Math.hypot(strider.x - player.x, strider.y - player.y);
  // A random one starts, and its nearest ones in the distance to Seven join it.
  const first = standing[Math.floor(random(state) * standing.length)];
  if (first === undefined) return [];
  const others = standing
    .filter((strider) => strider !== first)
    .toSorted((one, other) => Math.abs(far(one) - far(first)) - Math.abs(far(other) - far(first)));
  return [first, ...others.slice(0, count - 1)];
}

/** They feel how fast Seven flies: the mean of the last ticks. */
function feelSeven({ player, attacks }: GameState): void {
  const { seven } = attacks.strider;
  seven.paceX += (player.x - seven.x - seven.paceX) * 0.06;
  seven.paceY += (player.y - seven.y - seven.paceY) * 0.06;
  seven.x = player.x;
  seven.y = player.y;
}

/** The place where the rings of the next concert meet: the place of Seven, and by turns, the place that he flies to. */
function goalOf(state: GameState): Point {
  // The bark doll does not fly: then they aim at its place.
  if (state.doll !== null) return { x: state.doll.x, y: state.doll.y };
  const { player, attacks } = state;
  const ahead = attacks.strider.concerts % 2 === 1 ? STRIDER.leadSeconds * TICKS_PER_SECOND : 0;
  const { width, height } = FIELD;
  const { seven } = attacks.strider;
  return {
    x: clamp(player.x + seven.paceX * ahead, 60 - width / 2, width / 2 - 60),
    y: clamp(player.y + seven.paceY * ahead, 60 - height / 2, height / 2 - 60),
  };
}

/** The striders of a concert raise their legs. Their knocks and all spouts of it are fixed now. */
function startConcert(state: GameState, singers: Strider[]): void {
  const attack = state.attacks.strider;
  const goal = goalOf(state);
  const knocks = knocksFor(singers, goal, ticksOf(STRIDER.raiseSeconds));
  // The rings of the concert before are still on their way: they cross the new ones too.
  const older = attack.rings
    .filter((ring) => ring.fadeTicks === null && ring.gap === null)
    .map(({ owner, x, y, ticks }) => ({ owner, x, y, ticks: -ticks }));
  for (const knock of knocks) {
    attack.rings.push({
      owner: knock.owner,
      x: knock.x,
      y: knock.y,
      ticks: -knock.ticks,
      gap: null,
      fadeTicks: null,
    });
    const singer = singers.find((strider) => strider.id === knock.owner);
    if (singer === undefined) continue;
    setState(singer, "raising");
    singer.lastTicks = knock.ticks;
  }
  attack.spouts.push(...spoutsOf(knocks, goal, older));
  attack.concerts += 1;
}

/** The last strider alone: by turns, a wave with a gap, and a leap at Seven. */
function attackAlone(state: GameState, strider: Strider): void {
  const attack = state.attacks.strider;
  const player = aimPointOf(state, strider);
  attack.concerts += 1;
  if (attack.concerts % 2 === 0) {
    const maxX = FIELD.width / 2 - LEAP_EDGE;
    const maxY = FIELD.height / 2 - LEAP_EDGE;
    strider.fromX = strider.x;
    strider.fromY = strider.y;
    strider.goalX = clamp(player.x, -maxX, maxX);
    strider.goalY = clamp(player.y, -maxY, maxY);
    setState(strider, "crouching");
    return;
  }
  const { aside } = STRIDER.wave;
  // The gap is beside Seven, on the side of the middle of the field: there is always room to fly to it.
  const toSeven = Math.atan2(player.y - strider.y, player.x - strider.x);
  const toMiddle = Math.atan2(-200 - strider.y, -strider.x);
  const turn = Math.atan2(Math.sin(toMiddle - toSeven), Math.cos(toMiddle - toSeven));
  const side = turn >= 0 ? 1 : -1;
  const ticks = ticksOf(STRIDER.raiseSeconds);
  attack.rings.push({
    owner: strider.id,
    x: strider.x,
    y: strider.y,
    ticks: -ticks,
    gap: toSeven + side * between(aside, random(state)),
    fadeTicks: null,
  });
  setState(strider, "raising");
  strider.lastTicks = ticks;
}

/** A dead strider: its ring breaks, and the crossings of it do not come. */
export function striderDied(state: GameState, strider: Strider): void {
  breakRings(state, strider.id);
}

/** The time of the first concert. */
export function firstConcert(): GameState["attacks"]["strider"] {
  return {
    ticks: ticksOf(STRIDER.firstConcertSeconds),
    concerts: 0,
    rings: [],
    spouts: [],
    seven: { x: 0, y: 0, paceX: 0, paceY: 0 },
  };
}

/**
 * Moves the rings and the spouts, and starts the next concert. Only one concert is near Seven at a time: the next one
 * starts when the rings of the last one are far out (`STRIDER.ring.free`).
 */
export function startConcerts(
  state: GameState,
  free: Strider[],
  _group: StriderGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.strider;
  feelSeven(state);
  moveRings(state, events);
  if (state.over !== null) return;
  const busy = attack.rings.some((ring) => ringSize(ring.ticks) < STRIDER.ring.free);
  if (busy) return;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const all = state.enemies.filter((enemy) => enemy.kind === "strider");
  const standing = free.filter((strider) => strider.state === "standing");
  const [only] = standing;
  if (all.length === 1 && only !== undefined) {
    attackAlone(state, only);
    attack.ticks = ticksOf(STRIDER.aloneEverySeconds);
    return;
  }
  const trio = all.length >= STRIDER.trioFrom;
  const count = trio ? 3 : 2;
  if (all.length < 2 || standing.length < count) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  startConcert(state, chooseSingers(state, standing, count));
  attack.ticks = ticksOf(STRIDER.concertEverySeconds);
}
