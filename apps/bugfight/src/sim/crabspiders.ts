import { CRAB_SPIDER, type CrabSpiderGroup } from "../content/hunters.ts";
import { clamp } from "./curves.ts";
import { aimAt, rowX, setState, ticksOf, type Circle, type Heading } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Enemy, GameState } from "./state.ts";
import type { CrabPetal, CrabSpider, CrabSpiderAttack, PetalTint } from "./state-hunters.ts";
import { aimPointOf } from "./target.ts";

// The crab spider ("Krabbenspinne", chapter 7): the ambusher of the blossoms. Petals drift down over the field, some with a
// spider in the same color. It leaps at Seven on a thread and climbs back. A petal stops the stones until it curls: then the
// spider hangs in the open, white and weak. See `CRAB_SPIDER` in `content/hunters.ts`. The petals move in
// `startCrabSpiderAttacks()`, before the spiders.

const { petal: PETAL, leap, exposed } = CRAB_SPIDER;
/** A petal starts this far over the top edge, and it is gone this far under the bottom edge. */
const OVER = FIELD.height / 2 + PETAL.long + 20;
const UNDER = -FIELD.height / 2 - PETAL.long - 20;
/** The petals stay this far from the side edges. */
const EDGE = FIELD.width / 2 - 110;
/** A new petal tries this many places, and takes the one with the most room. */
const TRIES = 6;
/** A spider moves only to a petal that is at least this high. */
const HIGH = 130;
/** A leap stays this far inside the field. */
const LEAP_EDGE = { x: FIELD.width / 2 - 40, y: FIELD.height / 2 - 40 };
const CURL_TICKS = ticksOf(PETAL.curlSeconds);
/** In this time, it gets white, or gets its color back. */
const PALE_SECONDS = 0.35;

const isCrab = (enemy: Enemy): enemy is CrabSpider => enemy.kind === "crabspider";

/** Adds the crab spiders of a wave to the list. Each one waits over the top edge for its petal. */
export function addCrabSpiders(group: CrabSpiderGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const x = rowX(group.count, 0.8, slot);
    // The order of the places is mixed: the petals do not come as a row from the left to the right.
    const turn = (slot * 3) % group.count;
    enemies.push({
      kind: "crabspider",
      id: enemies.length + 1,
      x,
      y: OVER,
      prevX: x,
      prevY: OVER,
      hitPoints: CRAB_SPIDER.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(0.2 + turn * CRAB_SPIDER.entryGapSeconds),
      gasTicks: 0,
      petal: null,
      tint: tintOf(slot),
      anchorX: x,
      anchorY: OVER,
      goalX: x,
      goalY: OVER,
      restTicks: 0,
      pale: 0,
      aimX: 0,
      aimY: -1,
    });
  }
}

const TINTS: PetalTint[] = [0, 2, 1];
const tintOf = (index: number): PetalTint => TINTS[index % TINTS.length] ?? 0;

/** The start of the attacks of the crab spiders: no petal yet. */
export function firstCrabSpiderAttack(): CrabSpiderAttack {
  return {
    petals: [],
    nextPetal: 1,
    gapTicks: ticksOf(leap.firstSeconds),
    calmTicks: 0,
    emptyTicks: ticksOf(0.9),
  };
}

/** A new petal over the top edge. */
function addPetal(state: GameState, x: number, tint: PetalTint): CrabPetal {
  const attack = state.attacks.crabspider;
  const petal: CrabPetal = {
    id: attack.nextPetal,
    x,
    y: OVER,
    prevX: x,
    prevY: OVER,
    middleX: x,
    tint,
    // Its tip looks down and a little to a side.
    turn: -Math.PI / 2 + (random(state) - 0.5) * 1.7,
    phase: random(state),
    hitPoints: PETAL.hitPoints,
    ticks: 0,
    hitTicks: ticksOf(1),
    curlTicks: null,
  };
  attack.nextPetal += 1;
  attack.petals.push(petal);
  return petal;
}

/** The place at the top edge with the most room to the other petals. */
function roomyX(state: GameState): number {
  const high = state.attacks.crabspider.petals.filter(({ y }) => y > 0);
  let best = 0;
  let most = -1;
  for (let tried = 0; tried < TRIES; tried++) {
    const x = (random(state) * 2 - 1) * EDGE;
    const room = Math.min(...high.map((petal) => Math.hypot(petal.x - x, (petal.y - OVER) * 0.5)));
    if (room > most) {
      best = x;
      most = room;
    }
  }
  return best;
}

/** The petal of a spider, or a petal with this id, while it is whole. */
export function wholePetal(state: GameState, id: number | null): CrabPetal | undefined {
  return state.attacks.crabspider.petals.find(
    (petal) => petal.id === id && petal.curlTicks === null,
  );
}

/** The petals drift and sway for one tick. The old and the curled ones go. */
function movePetals(state: GameState, group: CrabSpiderGroup): void {
  const attack = state.attacks.crabspider;
  for (const petal of attack.petals) {
    petal.prevX = petal.x;
    petal.prevY = petal.y;
    petal.ticks += 1;
    petal.hitTicks += 1;
    const seconds = petal.ticks * TICK_SECONDS;
    const sway = Math.sin((seconds / PETAL.swaySeconds + petal.phase) * 2 * Math.PI);
    petal.x = petal.middleX + sway * PETAL.sway;
    const coming = Math.max(petal.y - group.top, 0) * PETAL.enter;
    const curling = petal.curlTicks === null ? 0 : 190;
    petal.y -= (PETAL.fall + coming + curling) * TICK_SECONDS;
    if (petal.curlTicks !== null) petal.curlTicks += 1;
  }
  attack.petals = attack.petals.filter(
    ({ y, curlTicks }) => y > UNDER && (curlTicks === null || curlTicks < CURL_TICKS),
  );
}

/** Empty petals come between the ones with a spider: they hide the shots, and the player must look well. */
function addEmpties(state: GameState, crabs: CrabSpider[]): void {
  const attack = state.attacks.crabspider;
  attack.emptyTicks -= 1;
  if (attack.emptyTicks > 0) return;
  attack.emptyTicks = ticksOf(PETAL.everySeconds);
  const wanted = clamp(Math.round(crabs.length * PETAL.emptyShare), PETAL.least, PETAL.most);
  const taken = crabs.map(({ petal }) => petal);
  const empty = attack.petals.filter(({ id, y }) => y > CRAB_SPIDER.lowest && !taken.includes(id));
  if (empty.length < wanted) addPetal(state, roomyX(state), tintOf(Math.floor(random(state) * 3)));
}

/** True while a spider sits on its petal in the field and is rested. */
const canLeap = (crab: CrabSpider): boolean =>
  crab.state === "riding" && crab.restTicks <= 0 && crab.y < FIELD.height / 2 - 40;

/**
 * Moves the petals, and starts the next leap: the spider whose lane Seven is in, or the nearest one after some time with no
 * leap. Without spiders, the last petals curl.
 */
export function startCrabSpiderAttacks(
  state: GameState,
  free: CrabSpider[],
  group: CrabSpiderGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.crabspider;
  movePetals(state, group);
  const crabs = state.enemies.filter(isCrab);
  if (crabs.length === 0) {
    for (const petal of attack.petals) petal.curlTicks ??= 0;
    return;
  }
  addEmpties(state, crabs);
  attack.gapTicks -= 1;
  if (attack.gapTicks > 0) return;
  attack.calmTicks += 1;
  const target = aimPointOf(state, null);
  const lane =
    attack.calmTicks >= ticksOf(leap.impatientSeconds - leap.gapSeconds) ? Infinity : leap.lane;
  const next = free
    .filter((crab) => canLeap(crab) && crab.y > target.y + 90)
    .map((crab) => ({ crab, aside: Math.abs(crab.x - target.x) }))
    .filter(({ aside }) => aside < lane)
    .toSorted((one, other) => one.aside - other.aside)[0]?.crab;
  if (next === undefined) return;
  attack.gapTicks = ticksOf(leap.gapSeconds);
  attack.calmTicks = 0;
  setState(next, "rearing");
  setGoal(next, target);
  events.push({ type: "crabspider-rear", x: next.x, y: next.y });
}

/** The goal of its leap: a little past the target. */
function setGoal(crab: CrabSpider, target: { x: number; y: number }): void {
  aimAt(crab, target);
  crab.goalX = clamp(target.x + crab.aimX * leap.past, -LEAP_EDGE.x, LEAP_EDGE.x);
  crab.goalY = clamp(target.y + crab.aimY * leap.past, -LEAP_EDGE.y, LEAP_EDGE.y);
}

/** Moves a spider to a place with this speed. Returns true when it is there. */
function goTo(crab: CrabSpider, x: number, y: number, speed: number): boolean {
  const dx = x - crab.x;
  const dy = y - crab.y;
  const far = Math.hypot(dx, dy);
  const most = speed * TICK_SECONDS;
  if (far <= most) {
    crab.x = x;
    crab.y = y;
    return true;
  }
  crab.x += (dx / far) * most;
  crab.y += (dy / far) * most;
  return false;
}

/** It sits on this petal, or it goes there. */
function takePetal(crab: CrabSpider, petal: CrabPetal): void {
  crab.petal = petal.id;
  crab.tint = petal.tint;
}

/** Another whole petal high in the field without a spider: the nearest one. */
function freePetal(state: GameState, crab: CrabSpider): CrabPetal | undefined {
  const taken = state.enemies.filter(isCrab).map(({ petal }) => petal);
  return state.attacks.crabspider.petals
    .filter(
      (petal) =>
        petal.curlTicks === null &&
        petal.y > HIGH &&
        petal.y < FIELD.height / 2 - 20 &&
        !taken.includes(petal.id),
    )
    .toSorted(
      (one, other) =>
        Math.hypot(one.x - crab.x, one.y - crab.y) - Math.hypot(other.x - crab.x, other.y - crab.y),
    )[0];
}

/** It climbs back up: to its petal, to another one, or out of the field if it has none. */
function reel(state: GameState, crab: CrabSpider, move: boolean): void {
  const own = wholePetal(state, crab.petal);
  const other = move || own === undefined || own.y < HIGH ? freePetal(state, crab) : undefined;
  const goal = other ?? own;
  if (goal === undefined) {
    crab.petal = null;
    setState(crab, "climbing");
    return;
  }
  takePetal(crab, goal);
  setState(crab, "reeling");
}

/** Its petal is gone: it hangs on a thread from the top edge, in the open. */
function expose(crab: CrabSpider, events: SimEvent[]): void {
  crab.petal = null;
  crab.anchorX = crab.x;
  crab.anchorY = OVER;
  setState(crab, "exposed");
  events.push({ type: "crabspider-exposed", x: crab.x, y: crab.y });
}

/** Moves one crab spider for one tick. */
export function moveCrabSpider(
  state: GameState,
  crab: CrabSpider,
  _group: CrabSpiderGroup,
  events: SimEvent[],
): void {
  crab.restTicks = Math.max(crab.restTicks - 1, 0);
  const bare = crab.state === "exposed" || crab.state === "climbing";
  crab.pale = clamp(crab.pale + (bare ? 1 : -1) * (TICK_SECONDS / PALE_SECONDS), 0, 1);
  const petal = wholePetal(state, crab.petal);
  switch (crab.state) {
    case "waiting": {
      if (crab.stateTicks < crab.delayTicks) return;
      const own = addPetal(state, crab.x, crab.tint);
      takePetal(crab, own);
      crab.restTicks = ticksOf(leap.restSeconds * 0.5);
      setState(crab, "riding");
      return;
    }
    case "riding":
    case "rearing":
      if (petal === undefined) {
        expose(crab, events);
        return;
      }
      crab.x = petal.x;
      crab.y = petal.y;
      if (crab.state === "riding") {
        aimAt(crab, aimPointOf(state, crab));
        // Its petal is too low: up to another one.
        if (petal.y < CRAB_SPIDER.lowest) {
          crab.anchorX = crab.x;
          crab.anchorY = OVER;
          reel(state, crab, true);
          // Its own petal carries it down: without another one, it climbs out.
          if (crab.petal === petal.id) {
            crab.petal = null;
            setState(crab, "climbing");
          }
        }
        return;
      }
      if (crab.stateTicks < ticksOf(leap.warnSeconds * leap.aimPart))
        setGoal(crab, aimPointOf(state, crab));
      if (crab.stateTicks < ticksOf(leap.warnSeconds)) return;
      crab.anchorX = crab.x;
      crab.anchorY = crab.y;
      setState(crab, "leaping");
      events.push({ type: "crabspider-leap", x: crab.x, y: crab.y });
      return;
    case "leaping":
      followPetal(crab, petal);
      if (!goTo(crab, crab.goalX, crab.goalY, leap.speed)) return;
      setState(crab, "snapping");
      events.push({ type: "crabspider-snap", x: crab.x, y: crab.y });
      return;
    case "snapping":
      followPetal(crab, petal);
      if (crab.stateTicks < ticksOf(leap.snapSeconds)) return;
      // Its petal curled meanwhile: it has no way back.
      if (petal === undefined) expose(crab, events);
      else reel(state, crab, random(state) < leap.moveChance);
      return;
    case "reeling":
      if (petal === undefined) {
        expose(crab, events);
        return;
      }
      followPetal(crab, petal);
      if (!goTo(crab, petal.x, petal.y, leap.climbSpeed)) return;
      crab.restTicks = ticksOf(leap.restSeconds);
      setState(crab, "riding");
      return;
    case "exposed": {
      const seconds = crab.stateTicks * TICK_SECONDS;
      const swing = Math.sin(seconds * 3.1) * exposed.swing * Math.exp(-seconds * 0.5);
      crab.x = clamp(crab.anchorX + swing, -EDGE - 60, EDGE + 60);
      crab.y = Math.max(crab.y - exposed.sink * TICK_SECONDS, -LEAP_EDGE.y);
      if (seconds >= exposed.seconds) setState(crab, "climbing");
      return;
    }
    case "climbing":
      crab.anchorX = crab.x;
      crab.anchorY = OVER;
      if (!goTo(crab, crab.x, OVER, leap.climbSpeed)) return;
      setState(crab, "waiting");
      crab.delayTicks = ticksOf(0.4 + random(state) * 0.6);
      crab.x = roomyX(state);
      crab.prevX = crab.x;
      crab.tint = tintOf(Math.floor(random(state) * 3));
      return;
  }
}

/** Its thread starts on its petal, and the petal moves on. */
function followPetal(crab: CrabSpider, petal: CrabPetal | undefined): void {
  if (petal === undefined) return;
  crab.anchorX = petal.x;
  crab.anchorY = petal.y;
}

/** A shot that touches a whole petal stops there. Enough damage curls the petal. Returns true if a petal took the shot. */
export function catchInPetal(
  state: GameState,
  shot: Circle & { damage: number },
  events: SimEvent[],
): boolean {
  const petal = state.attacks.crabspider.petals.find(
    (one) => one.curlTicks === null && isOnPetal(one, shot),
  );
  if (petal === undefined) return false;
  petal.hitPoints -= shot.damage;
  petal.hitTicks = 0;
  if (petal.hitPoints > 0) {
    events.push({ type: "petal-hit", x: shot.x, y: shot.y, tint: petal.tint });
    return true;
  }
  petal.curlTicks = 0;
  events.push({ type: "petal-curl", x: petal.x, y: petal.y, tint: petal.tint });
  return true;
}

/** True if a circle touches the leaf form of a petal. */
export function isOnPetal(petal: CrabPetal, { x, y, radius }: Circle): boolean {
  const dx = x - petal.x;
  const dy = y - petal.y;
  const along = dx * Math.cos(petal.turn) + dy * Math.sin(petal.turn);
  const across = -dx * Math.sin(petal.turn) + dy * Math.cos(petal.turn);
  // A little smaller than the picture: a stone at the pointed tip flies past.
  return Math.hypot(along / (PETAL.long * 0.9 + radius), across / (PETAL.wide * 0.9 + radius)) < 1;
}

/** Without its petal, it takes more damage. */
export function crabSpiderDamage(crab: CrabSpider, damage: number): number {
  return isBare(crab) ? damage * exposed.damage : damage;
}

/** True while it hangs in the open, white and weak. */
export function isBare(crab: CrabSpider): boolean {
  return crab.state === "exposed" || crab.state === "climbing";
}

/** The line of its leap, from the moment at which its goal is fixed: the bot gets out of it. */
export function lineOfCrabSpider(crab: CrabSpider): Heading | null {
  const fixed =
    crab.state === "rearing" && crab.stateTicks >= ticksOf(leap.warnSeconds * leap.aimPart);
  if (!fixed && crab.state !== "leaping") return null;
  const line = { x: crab.x, y: crab.y, aimX: crab.aimX, aimY: crab.aimY };
  aimAt(line, { x: crab.goalX, y: crab.goalY });
  return line;
}

/** The part of its warning that is over, from 0 to 1. 0 in the other states. */
export function rearOf(crab: CrabSpider): number {
  return crab.state === "rearing" ? clamp(crab.stateTicks / ticksOf(leap.warnSeconds), 0, 1) : 0;
}

/** How far a petal is curled, from 0 (whole) to 1 (gone). */
export function curlOf(petal: CrabPetal): number {
  return petal.curlTicks === null ? 0 : clamp(petal.curlTicks / CURL_TICKS, 0, 1);
}
