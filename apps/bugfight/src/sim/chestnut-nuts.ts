import { CHESTNUTS, type NutFall, type NutKind } from "../content/chestnuts.ts";
import { bodyOf } from "../content/enemies.ts";
import { addBall, pushSpeed, wayAfter } from "./chestnut-balls.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { distanceToLine } from "./geometry.ts";
import { damageOf, hurt } from "./hits.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type Chestnuts, type GameState, type Nut } from "./state.ts";
import { onThing } from "./thing-damage.ts";

// The things in the air of "Chestnut Rain": husks, chestnuts, acorns and twigs. A thing falls to the place of its shade. A
// stone knocks it aside, and it goes up a little again. On the ground, it hits all in its circle.

/** Tells the level that a nut killed a pest: `count` in a row of the nut with this key. */
export type Struck = (
  enemy: { id: number; x: number; y: number },
  count: number,
  key: number,
) => void;

/** Where a thing in the air is on the screen: higher and a little to the left of its shade. */
export function nutBody({ x, y, height }: Pick<Nut, "x" | "y" | "height">): Point {
  const { rise } = CHESTNUTS;
  return { x: x + rise.x * height, y: y + rise.y * height };
}

/** The two ends of a twig over this middle. */
export function twigEnds(at: Point, turn: number): { from: Point; to: Point } {
  const { twigHalf } = CHESTNUTS;
  const way = { x: Math.cos(turn) * twigHalf, y: Math.sin(turn) * twigHalf };
  return { from: { x: at.x - way.x, y: at.y - way.y }, to: { x: at.x + way.x, y: at.y + way.y } };
}

/** The distance from a place to a thing with this middle: a twig is a line. */
function farFrom(nut: Pick<Nut, "kind" | "turn">, middle: Point, place: Point): number {
  return nut.kind === "twig"
    ? distanceToLine(twigEnds(middle, nut.turn), place)
    : Math.hypot(middle.x - place.x, middle.y - place.y);
}

/** The place on the ground for the next thing. */
export function placeOfNut(state: GameState, level: Chestnuts, aim: NutFall["aim"]): Point {
  if (typeof aim === "object") return aim;
  const { player } = state;
  const wide = state.field.right - 130;
  switch (aim) {
    case "seven":
      return { x: clamp(player.x, -wide, wide), y: player.y };
    case "near":
      return {
        x: clamp(player.x + (random(state) - 0.5) * 330, -wide, wide),
        y: player.y + (random(state) - 0.4) * 180,
      };
    case "pests": {
      const pests = level.feasters.filter(({ x }) => Math.abs(x) < wide);
      const pest = pests[Math.floor(random(state) * pests.length)];
      // It falls just before the crowd: the player knocks it on.
      if (pest !== undefined) return { x: pest.homeX, y: pest.homeY - 170 };
      return { x: 0, y: 0 };
    }
    case "any":
      return { x: (random(state) - 0.5) * 2 * wide, y: -160 + random(state) * 260 };
  }
}

export function addNut(
  state: GameState,
  level: Chestnuts,
  kind: NutKind,
  at: Point,
  more: Partial<Nut> = {},
): void {
  const id = state.nextId;
  state.nextId += 1;
  level.nuts.push({
    ...{ id, kind, x: at.x, y: at.y, prevX: at.x, prevY: at.y, speedX: 0, speedY: 0 },
    ...{ height: 1, prevHeight: 1, hitPoints: CHESTNUTS.nuts[kind].hitPoints },
    ...{ turn: random(state) * Math.PI - Math.PI / 2, spin: (random(state) - 0.5) * 2.4 },
    ...{ age: 0, hitTicks: 1000, knocked: false },
    ...more,
  });
}

/** All things in the air for one tick. */
export function moveNuts(
  state: GameState,
  level: Chestnuts,
  events: SimEvent[],
  struck: Struck,
): void {
  const across = state.field.right - 40;
  const blows = level.gust === null ? 0 : level.gust.side * level.gust.force * CHESTNUTS.drift;
  const landed: Nut[] = [];
  for (const nut of level.nuts) {
    const { fall, mass } = CHESTNUTS.nuts[nut.kind];
    Object.assign(nut, { prevX: nut.x, prevY: nut.y, prevHeight: nut.height });
    nut.age += 1;
    nut.hitTicks += 1;
    // It gets faster as it falls.
    nut.height -= ((1.35 - 0.7 * nut.height) / fall) * TICK_SECONDS;
    if (!nut.knocked) nut.speedX += (blows / mass) * TICK_SECONDS;
    nut.x += nut.speedX * TICK_SECONDS;
    nut.y += nut.speedY * TICK_SECONDS;
    nut.turn += nut.spin * TICK_SECONDS;
    if (Math.abs(nut.x) > across && nut.x * nut.speedX > 0) nut.speedX *= -0.7;
    if (nut.y > state.field.top - 40 && nut.speedY > 0) nut.speedY *= -0.4;
    if (nut.height <= 0) landed.push(nut);
  }
  level.nuts = level.nuts.filter(({ height }) => height > 0);
  for (const nut of landed) land(state, level, nut, events, struck);
}

/** A thing hits the ground, and all that is under it. */
function land(
  state: GameState,
  level: Chestnuts,
  nut: Nut,
  events: SimEvent[],
  struck: Struck,
): void {
  const { splash, damage, radius } = CHESTNUTS.nuts[nut.kind];
  const { x, y, kind } = nut;
  events.push({ type: "chestnuts-land", x, y, nut: kind });
  let count = 0;
  state.enemies = state.enemies.filter((enemy) => {
    if (enemy.hitPoints <= 0 || !isReachable(enemy)) return true;
    if (farFrom(nut, nut, enemy) > splash + bodyOf(enemy.kind).radius * 0.5) return true;
    if (!hurt(state, enemy, damageOf(enemy, "blast", damage), events)) return true;
    count += 1;
    struck(enemy, count, nut.id);
    return false;
  });
  if (farFrom(nut, nut, state.player) < radius * 0.9 + PLAYER_HIT_RADIUS) level.bitten = true;
  const speed = { x: nut.speedX, y: nut.speedY };
  const { springs, hops } = CHESTNUTS;
  // By itself, a chestnut hops off to a side, and a little toward Seven: he gets it before his barrel.
  const side = random(state) < 0.5 ? -1 : 1;
  const own = (fast: number) => {
    const angle = -Math.PI / 2 + side * (0.5 + random(state) * 0.6);
    return { x: Math.cos(angle) * fast, y: Math.sin(angle) * fast };
  };
  switch (kind) {
    case "husk": {
      for (const turn of [nut.turn, nut.turn + Math.PI])
        level.shells.push({
          x: x + Math.cos(turn) * 34,
          y: y + Math.sin(turn) * 34,
          turn,
          ticks: 0,
        });
      const hop = own(springs);
      const to = nut.knocked ? { x: speed.x * 0.75, y: speed.y * 0.75 + springs * 0.5 } : hop;
      addBall(state, level, nut, to);
      events.push({ type: "chestnuts-spring", x, y });
      return;
    }
    case "chestnut":
      addBall(
        state,
        level,
        nut,
        nut.knocked ? { x: speed.x * 0.85, y: speed.y * 0.85 } : own(hops),
      );
      return;
    case "acorn":
    case "twig":
      return;
  }
}

/**
 * A stone (or a burst) hits the first thing in the air at this place. Returns the thing, or undefined. `away`: the whole
 * thing flies in the direction `way`.
 */
export function knockNutAt(
  state: GameState,
  level: Chestnuts,
  shot: Point,
  way: Point,
  size: number,
  damage: number,
  events: SimEvent[],
): Nut | undefined {
  const nut = level.nuts.find((one) => {
    if (one.height > 0.88) return false;
    const { radius } = CHESTNUTS.nuts[one.kind];
    const large = radius * (1 + CHESTNUTS.rise.size * 0.5 * one.height);
    return farFrom(one, nutBody(one), shot) < large + size;
  });
  if (nut === undefined) return undefined;
  const { mass, radius } = CHESTNUTS.nuts[nut.kind];
  const body = nutBody(nut);
  const half = nut.kind === "twig" ? CHESTNUTS.twigHalf : radius;
  const to = wayAfter(body, shot, way, half, 0.7);
  const speed = pushSpeed(CHESTNUTS.push, damage) / mass;
  nut.speedX += to.x * speed;
  nut.speedY += to.y * speed;
  const slower = Math.min(CHESTNUTS.fastest / (Math.hypot(nut.speedX, nut.speedY) || 1), 1);
  nut.speedX *= slower;
  nut.speedY *= slower;
  nut.height = Math.min(
    nut.height + CHESTNUTS.lift / mass,
    Math.max(CHESTNUTS.highest, nut.height),
  );
  // A stone at the end of a twig turns it.
  const lever = ((shot.x - body.x) * way.y - (shot.y - body.y) * way.x) / half;
  nut.spin = clamp(nut.spin + (lever / (Math.hypot(way.x, way.y) || 1)) * (3 / mass), -9, 9);
  Object.assign(nut, { hitTicks: 0, knocked: true });
  nut.hitPoints -= onThing(state, damage);
  events.push({ type: "chestnuts-hit", x: shot.x, y: shot.y, nut: nut.kind });
  if (nut.hitPoints <= 0) burst(state, level, nut, events);
  return nut;
}

/** A thing bursts in the air: a husk throws its spines, and its chestnut falls out. */
function burst(state: GameState, level: Chestnuts, nut: Nut, events: SimEvent[]): void {
  level.nuts = level.nuts.filter(({ id }) => id !== nut.id);
  const at = nutBody(nut);
  events.push({ type: "chestnuts-burst", x: at.x, y: at.y, nut: nut.kind });
  if (nut.kind === "acorn") throwSpines(level, at, 4, nut.turn);
  if (nut.kind === "twig") {
    throwSpines(level, at, 8, nut.turn);
    for (const end of Object.values(twigEnds(nut, nut.turn)))
      addNut(state, level, "acorn", end, {
        ...{ height: 0.5, prevHeight: 0.5, speedX: nut.speedX, speedY: nut.speedY, knocked: true },
      });
  }
  if (nut.kind !== "husk") return;
  throwSpines(level, at, CHESTNUTS.spines.count, nut.turn);
  addNut(state, level, "chestnut", nut, {
    ...{ height: Math.max(nut.height, 0.3), prevHeight: nut.height, knocked: true },
    ...{ speedX: nut.speedX, speedY: Math.max(nut.speedY, 160) },
  });
}

/** Spines fly in all directions. */
export function throwSpines(level: Chestnuts, at: Point, count: number, turn: number): void {
  const { speed } = CHESTNUTS.spines;
  for (let index = 0; index < count; index++) {
    const angle = turn + (index / count) * 2 * Math.PI;
    level.spines.push({
      ...{ x: at.x, y: at.y, prevX: at.x, prevY: at.y, ticks: 0 },
      ...{ speedX: Math.cos(angle) * speed, speedY: Math.sin(angle) * speed },
    });
  }
}

/** The spines fly, and each one hurts the first enemy that it meets. */
export function moveSpines(
  state: GameState,
  level: Chestnuts,
  events: SimEvent[],
  struck: Struck,
): void {
  const { seconds, damage, radius } = CHESTNUTS.spines;
  level.spines = level.spines.filter((spine) => {
    Object.assign(spine, { prevX: spine.x, prevY: spine.y, ticks: spine.ticks + 1 });
    spine.x += spine.speedX * TICK_SECONDS;
    spine.y += spine.speedY * TICK_SECONDS;
    if (spine.ticks > ticksOf(seconds)) return false;
    const index = state.enemies.findIndex(
      (enemy) =>
        enemy.hitPoints > 0 &&
        isReachable(enemy) &&
        Math.hypot(enemy.x - spine.x, enemy.y - spine.y) < bodyOf(enemy.kind).radius + radius,
    );
    const enemy = state.enemies[index];
    if (enemy === undefined) return true;
    if (hurt(state, enemy, damageOf(enemy, "stone", damage), events)) {
      state.enemies.splice(index, 1);
      struck(enemy, 1, enemy.id);
    }
    return false;
  });
}
