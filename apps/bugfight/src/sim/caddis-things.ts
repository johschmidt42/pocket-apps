import { CADDIS as BOSS, CADDIS_THING as THING, type CaddisLook } from "../content/caddis.ts";
import { caddisOf, fitPiece, houseOf, isNaked, lifeOf, pieceAt } from "./caddis-house.ts";
import { followPath, loopAt } from "./caddis-ways.ts";
import { clamp, smooth } from "./curves.ts";
import { joinFight, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Caddis, CaddisThing, GameState } from "./state.ts";

/**
 * All that lies in the water or flies in the fight with the Master Builder (`caddis.ts`): the pieces that a shot broke off
 * its house, the pieces that it pulls back with a thread of silk, its skipping stones, its button, its marble and its
 * sticks. Seven can destroy each one. The loose pieces do not hurt: they are its building stones. See `CADDIS_THING`.
 */

/** A wave of the Master Builder has no things at its start. */
export function addCaddisThings(): void {
  // Nothing to add.
}

/** A thing at a place, with the fields that its state needs. */
function newThing(
  look: CaddisLook,
  state: CaddisThing["state"],
  at: Point,
  more: Partial<CaddisThing> = {},
): CaddisThing {
  return {
    kind: "caddisthing",
    id: 0,
    x: at.x,
    y: at.y,
    prevX: at.x,
    prevY: at.y,
    hitPoints: THING.hitPoints,
    state,
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    look,
    fromX: at.x,
    fromY: at.y,
    toX: at.x,
    toY: at.y,
    path: [],
    leg: 0,
    high: 0,
    spin: 0,
    turning: 0,
    side: 1,
    slot: -1,
    drift: THING.drift,
    ...more,
  };
}

/** The pieces that broke off in the last tick fly into the water beside the house. */
export function dropFallen(state: GameState, boss: Caddis): void {
  const { least, most, down } = THING.splash;
  for (const { look, x, y } of boss.fallen) {
    const side = random(state) < 0.5 ? -1 : 1;
    const far = least + (most - least) * random(state);
    joinFight(state, [
      newThing(
        look,
        "flying",
        { x, y },
        {
          toX: clamp(x + side * far, -FIELD.width / 2 + 50, FIELD.width / 2 - 50),
          toY: y - down * (0.4 + random(state)),
          hitPoints: lifeOf(look) * BOSS.piece.loose,
          turning: side * -5,
        },
      ),
    ]);
  }
  boss.fallen = [];
}

/** The brook brings a new thing from the top edge, for the house. */
export function bringThing(state: GameState, boss: Caddis, look: CaddisLook, index: number): void {
  const house = houseOf(boss);
  const side = index % 2 === 0 ? -1 : 1;
  const x = clamp(house.x + side * (90 + 170 * random(state)), -700, 700);
  joinFight(state, [
    newThing(
      look,
      "drifting",
      { x, y: FIELD.height / 2 + 35 },
      {
        drift: 190,
        hitPoints: lifeOf(look) * BOSS.piece.loose,
        turning: side * 0.8,
      },
    ),
  ]);
}

/** A skipping stone: it lands at each point of its way. */
export function throwStone(state: GameState, from: Point, way: Point[]): void {
  joinFight(state, [
    newThing("slate", "hopping", from, {
      path: way,
      hitPoints: THING.stone.hitPoints,
      turning: 11,
    }),
  ]);
}

/** A button (or the bottle cap) in its loop. */
export function throwDisc(
  state: GameState,
  look: CaddisLook,
  from: Point,
  to: Point,
  side: number,
): void {
  joinFight(state, [
    newThing(look, "looping", from, {
      toX: to.x,
      toY: to.y,
      side,
      hitPoints: look === "cap" ? THING.cap.hitPoints : THING.button.hitPoints,
      turning: side * 13,
    }),
  ]);
}

/** The marble on its way. */
export function flickMarble(state: GameState, from: Point, way: Point[]): void {
  joinFight(state, [
    newThing("marble", "bouncing", from, {
      path: way,
      hitPoints: THING.marble.hitPoints,
      turning: 7,
    }),
  ]);
}

/** A row of sticks flies from its head to its places across the brook, with one gap near Seven. */
export function laySticks(state: GameState, from: Point, y: number): void {
  const { apart, gap, reach } = BOSS.sticks;
  const most = FIELD.width / 2 - gap;
  const middle = clamp(state.player.x + (random(state) * 2 - 1) * reach, -most, most);
  const count = Math.ceil(FIELD.width / apart) + 1;
  const sticks: CaddisThing[] = [];
  for (let index = 0; index < count; index++) {
    const x = (index - (count - 1) / 2) * apart;
    if (Math.abs(x - middle) < gap / 2 + THING.stick.radius * 0.7) continue;
    sticks.push(
      newThing("stick", "laying", from, {
        toX: x,
        toY: y + (index % 2 === 0 ? 9 : -9),
        hitPoints: THING.stick.hitPoints,
        // They come to rest across the brook, each one a little askew.
        spin: (random(state) - 0.5) * 0.7 - 4 * Math.PI,
        turning: (4 * Math.PI) / BOSS.sticks.laySeconds,
      }),
    );
  }
  joinFight(state, sticks);
}

/** True while a thread can pull the thing to the house. */
export function isLoose(thing: CaddisThing): boolean {
  return thing.state === "drifting" && Math.abs(thing.x) < FIELD.width / 2 && thing.y > -390;
}

/** A thread of silk pulls the thing to this place of the house. */
export function reelIn(thing: CaddisThing, slot: number): void {
  setState(thing, "reeling");
  thing.slot = slot;
  thing.fromX = thing.x;
  thing.fromY = thing.y;
  thing.turning = 4;
}

/** The row and the column of a place of the house. */
export function rowAndColumn(index: number): { row: number; column: number } {
  const { columns } = BOSS.house;
  return { row: Math.floor(index / columns), column: index % columns };
}

/** The part of its way that is over, from 0 to 1. */
const partOf = (thing: CaddisThing, seconds: number): number =>
  Math.min(thing.stateTicks / ticksOf(seconds), 1);

/** A thread pulls it to its place: there it is a piece of the house again. */
function reel(thing: CaddisThing, boss: Caddis, events: SimEvent[]): void {
  const part = partOf(thing, THING.reelSeconds);
  const { row, column } = rowAndColumn(thing.slot);
  const to = pieceAt(boss, houseOf(boss), row, column);
  const way = part * part;
  thing.x = thing.fromX + (to.x - thing.fromX) * way;
  thing.y = thing.fromY + (to.y - thing.fromY) * way;
  thing.high = 0.35 * Math.sin(Math.PI * part);
  if (part < 1 || boss.pieces[thing.slot]?.look !== null) return;
  fitPiece(boss, thing.slot, thing.look, BOSS.piece.mended);
  events.push({ type: "caddis-clack", x: thing.x, y: thing.y });
}

/** A skipping stone for one tick: it lands at the end of each hop. */
function hop(thing: CaddisThing, events: SimEvent[]): void {
  const ticks = ticksOf(BOSS.skip.hopSeconds);
  const leg = Math.floor((thing.stateTicks - 1) / ticks);
  const part = (thing.stateTicks - leg * ticks) / ticks;
  const from = leg === 0 ? { x: thing.fromX, y: thing.fromY } : thing.path[leg - 1];
  const to = thing.path[leg];
  if (from === undefined || to === undefined) return;
  thing.x = from.x + (to.x - from.x) * part;
  thing.y = from.y + (to.y - from.y) * part;
  thing.high = 4 * part * (1 - part);
  if (part < 1) return;
  thing.leg = leg + 1;
  events.push({ type: "caddis-skip", ...to });
  events.push({ type: "water-ring", ...to, size: 0.75 });
}

/** The place of a button in its loop `ahead` ticks from now: it comes back to the head. */
export function loopPlace(thing: CaddisThing, home: Point, ahead = 0): Point {
  const part = Math.min((thing.stateTicks + ahead) / ticksOf(BOSS.button.loopSeconds), 1);
  const to = { x: thing.toX, y: thing.toY };
  const out = loopAt({ x: thing.fromX, y: thing.fromY }, to, thing.side, part);
  // On its way back, it turns to the place where the head is now.
  const back = smooth((part - 0.55) / 0.45);
  return { x: out.x + (home.x - thing.fromX) * back, y: out.y + (home.y - thing.fromY) * back };
}

/** The speed of a row of sticks now. */
export function rowSpeed(thing: CaddisThing): number {
  const { slow, fast, fasterSeconds } = BOSS.sticks;
  return slow + (fast - slow) * partOf(thing, fasterSeconds);
}

/** Moves a thing for one tick. */
export function moveCaddisThing(state: GameState, thing: CaddisThing, events: SimEvent[]): void {
  const boss = caddisOf(state);
  if (boss === undefined) return;
  thing.spin += thing.turning * TICK_SECONDS;
  switch (thing.state) {
    case "flying": {
      const part = partOf(thing, THING.offSeconds);
      thing.x = thing.fromX + (thing.toX - thing.fromX) * part;
      thing.y = thing.fromY + (thing.toY - thing.fromY) * part;
      thing.high = 4 * part * (1 - part);
      if (part < 1) return;
      thing.turning *= 0.12;
      setState(thing, "drifting");
      events.push({ type: "water-ring", x: thing.x, y: thing.y, size: 0.8 });
      return;
    }
    case "drifting":
      // A new thing comes fast, then it slows down in the quiet water over the gravel.
      if (thing.y < BOSS.entrance.floorY) thing.drift += (THING.drift - thing.drift) * 0.03;
      thing.y -= thing.drift * TICK_SECONDS;
      thing.x += 9 * Math.sin(state.tick * 0.011 + thing.id) * TICK_SECONDS;
      return;
    case "reeling":
      reel(thing, boss, events);
      return;
    case "hopping":
      hop(thing, events);
      return;
    case "looping": {
      const at = loopPlace(thing, boss);
      thing.x = at.x;
      thing.y = at.y;
      return;
    }
    case "bouncing":
      for (const at of followPath(thing, BOSS.marble.speed * TICK_SECONDS)) {
        events.push({ type: "caddis-bounce", ...at });
        events.push({ type: "water-ring", ...at, size: 0.9 });
      }
      return;
    case "laying": {
      const part = partOf(thing, BOSS.sticks.laySeconds);
      const way = smooth(part);
      thing.x = thing.fromX + (thing.toX - thing.fromX) * way;
      thing.y = thing.fromY + (thing.toY - thing.fromY) * way;
      thing.high = 4 * part * (1 - part);
      if (part < 1) return;
      thing.turning = 0;
      setState(thing, "floating");
      events.push({ type: "water-ring", x: thing.x, y: thing.y, size: 0.8 });
      return;
    }
    case "floating":
      thing.y -= rowSpeed(thing) * TICK_SECONDS;
      return;
  }
}

/** True when the way of a thing is over: the house has it, it sank, or the brook took it away. */
function isOver(thing: CaddisThing): boolean {
  switch (thing.state) {
    case "reeling":
      return thing.stateTicks >= ticksOf(THING.reelSeconds);
    case "hopping":
    case "bouncing":
      return thing.leg >= thing.path.length;
    case "looping":
      return thing.stateTicks >= ticksOf(BOSS.button.loopSeconds);
    case "drifting":
    case "floating":
      return thing.y < -FIELD.height / 2 - 60;
    case "flying":
    case "laying":
      return false;
  }
}

/** Its thrown button comes back: a hole of the house gets it. */
function catchDisc(thing: CaddisThing, boss: Caddis, events: SimEvent[]): void {
  if (isNaked(boss)) return;
  const hole = boss.pieces.findIndex(({ look }) => look === null);
  if (hole !== -1) fitPiece(boss, hole, thing.look, 1);
  events.push({ type: "caddis-clack", x: thing.x, y: thing.y });
}

/** The things for one tick (`startAttacks` of their kind): the ones whose way is over are gone. */
export function thingsLeave(
  state: GameState,
  things: readonly CaddisThing[],
  events: SimEvent[],
): void {
  const over = things.filter(isOver);
  if (over.length === 0) return;
  const boss = caddisOf(state);
  for (const thing of over) {
    if (thing.state === "looping" && boss !== undefined) catchDisc(thing, boss, events);
    if (thing.state === "bouncing")
      events.push({ type: "water-splash", x: thing.x, y: thing.y, size: 0.9 });
  }
  const gone = new Set(over.map(({ id }) => id));
  state.enemies = state.enemies.filter((enemy) => !gone.has(enemy.id));
}

/** At a new phase, all that flies falls into the water and is gone. */
export function sinkThings(state: GameState, events: SimEvent[]): void {
  state.enemies = state.enemies.filter((enemy) => {
    if (enemy.kind !== "caddisthing") return true;
    events.push({ type: "water-splash", x: enemy.x, y: enemy.y, size: 0.6 });
    return false;
  });
}

/** The states in which a thing hurts Seven. */
const HURTS: ReadonlySet<CaddisThing["state"]> = new Set([
  "hopping",
  "looping",
  "bouncing",
  "floating",
]);
/** Higher than this, a skipping stone flies over Seven. */
const OVER_SEVEN = 0.4;

/** True while a thing can hurt Seven on its way: the view gives it a pink rim. */
export const isWeapon = (thing: CaddisThing): boolean =>
  HURTS.has(thing.state) || thing.state === "laying";

/** True while a thing does not hurt Seven. */
export function isThingHarmless(thing: CaddisThing): boolean {
  return !HURTS.has(thing.state) || thing.high > OVER_SEVEN;
}

/** The radius of a thing: a button is larger than a pebble. */
export function thingRadius(thing: Pick<CaddisThing, "look" | "state">): number {
  switch (thing.state) {
    case "hopping":
      return THING.stone.radius;
    case "looping":
      return thing.look === "cap" ? THING.cap.radius : THING.button.radius;
    case "bouncing":
      return THING.marble.radius;
    case "laying":
    case "floating":
      return THING.stick.radius;
    case "flying":
    case "drifting":
    case "reeling":
      return THING.radius;
  }
}
