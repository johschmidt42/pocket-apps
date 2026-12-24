import { CHESTNUTS } from "../content/chestnuts.ts";
import { bodyOf } from "../content/enemies.ts";
import { FROST } from "../content/frost.ts";
import { KITE } from "../content/kite.ts";
import { nutBody, twigEnds } from "./chestnut-nuts.ts";
import { placesAround } from "./bot-places.ts";
import { clamp } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import { isSolid } from "./frost-ice.ts";
import { PLATES } from "./frost-plates.ts";
import { knotsOf, speedOfKnot } from "./kite-tail.ts";
import type { Chestnuts, Frost, GameState, Kite } from "./state.ts";

/**
 * How the bot (`bot.ts`) plays the hazard levels of the autumn garden. It looks at some places around it, and goes to the one
 * where nothing touches it in the next moment. In "Chestnut Rain", it shoots at the things in the air, at the chestnuts on
 * the ground, and at the giant husk. In "The Kite", it shoots off the moths and swings the kite from side to side. In
 * "The First Frost", it keeps to the free place, shoots the ice over it, and the warm things.
 */

const DIRECTIONS = 12;
const DISTANCES = [55, 125, 230];
/** It looks at these moments, in seconds from now. */
const MOMENTS = [0.05, 0.13, 0.22, 0.34, 0.48, 0.64, 0.8];
/** The part of its body that a thing can touch, and a margin. */
const BODY = 15;
const MARGIN = 28;
const EDGE_KEEP = 45;
/** One unit of danger is as bad as this way to the side of its target. */
const DANGER = 60;

/** A danger: a circle and where it is after `seconds`, or `null` while it is no danger then. */
export type Danger = { radius: number; at: (seconds: number) => Point | null };
/** What the bot does in one of the levels: the place that it wants, how high it can go, and the dangers there. */
type Plan = { goal: Point; top: number; dangers: Danger[] };

const moving = (one: Point & { speedX: number; speedY: number }, radius: number): Danger => ({
  radius,
  at: (seconds) => ({ x: one.x + one.speedX * seconds, y: one.y + one.speedY * seconds }),
});

/** The shots of the enemies, and the enemies on their way. */
function commonDangers(state: GameState): Danger[] {
  const enemies = state.enemies.filter(({ state: now }) => now !== "waiting");
  return [
    ...state.drops.map((drop) => moving(drop, drop.radius)),
    ...enemies.map((enemy) => {
      const speedX = (enemy.x - enemy.prevX) / TICK_SECONDS;
      const speedY = (enemy.y - enemy.prevY) / TICK_SECONDS;
      return moving({ x: enemy.x, y: enemy.y, speedX, speedY }, bodyOf(enemy.kind).radius);
    }),
  ];
}

/** How bad the way to `goal` is, from 0. A touch soon is worse than a touch later. */
function badness(from: Point, goal: Point, speed: number, dangers: readonly Danger[]): number {
  const far = Math.hypot(goal.x - from.x, goal.y - from.y);
  let sum = 0;
  for (const seconds of MOMENTS) {
    const part = far === 0 ? 1 : Math.min((seconds * speed) / far, 1);
    const x = from.x + (goal.x - from.x) * part;
    const y = from.y + (goal.y - from.y) * part;
    for (const danger of dangers) {
      const place = danger.at(seconds);
      if (place === null) continue;
      const room = Math.hypot(place.x - x, place.y - y) - danger.radius - BODY;
      if (room < MARGIN) sum += (1 - Math.max(room, 0) / MARGIN) * (1.4 - seconds);
    }
  }
  return sum;
}

/** The seconds until a thing with this height is on the ground. */
const landsIn = (height: number, fall: number): number =>
  (fall / 0.7) * Math.log(1.35 / (1.35 - 0.7 * height));

function chestnutDangers(level: Chestnuts): Danger[] {
  const dangers: Danger[] = [];
  const { giant } = CHESTNUTS;
  for (const nut of level.nuts) {
    const { radius, fall } = CHESTNUTS.nuts[nut.kind];
    const lands = landsIn(nut.height, fall);
    const soon = (seconds: number) => seconds > lands - 0.2 && seconds < lands + 0.12;
    const { from, to } = twigEnds({ x: 0, y: 0 }, nut.turn);
    const parts = nut.kind === "twig" ? [-1, -0.6, -0.2, 0.2, 0.6, 1] : [0];
    for (const part of parts) {
      const end = part < 0 ? from : to;
      const x = nut.x + end.x * Math.abs(part);
      const y = nut.y + end.y * Math.abs(part);
      const way = moving({ x, y, speedX: nut.speedX, speedY: nut.speedY }, radius);
      dangers.push({ radius, at: (seconds) => (soon(seconds) ? way.at(seconds) : null) });
    }
  }
  for (const ball of level.balls) dangers.push(moving(ball, ball.radius));
  if (level.giant !== null && !level.giant.cracked) {
    const falls = level.giant.ticks === null;
    dangers.push({ radius: falls ? giant.splash : giant.radius, at: () => giant });
  }
  return dangers;
}

/** Under a thing whose way up leads to the pests, else under the giant husk or the next best thing. */
function chestnutGoal(state: GameState, level: Chestnuts, want: Point): Point {
  const { player } = state;
  if (level.giant?.ticks != null && !level.giant.cracked) return { x: 0, y: want.y };
  const things = [
    ...level.nuts
      .filter(({ kind, height }) => kind !== "acorn" && height < 0.8)
      .map((nut) => nutBody(nut)),
    ...level.balls.filter(({ speedX, speedY }) => Math.hypot(speedX, speedY) < 260),
  ].filter(({ y }) => y > player.y + 45);
  let best = want.x;
  let least = Math.abs(want.x - player.x) + 150;
  for (const { x, y } of things) {
    const crowd = level.feasters.filter((one) => one.y > y && Math.abs(one.x - x) < 120).length;
    const cost = Math.abs(x - player.x) - crowd * 45 + (crowd === 0 ? 260 : 0);
    if (cost >= least) continue;
    least = cost;
    best = x;
  }
  return { x: best, y: want.y };
}

/** The fast knots of the tail, on their way. */
function kiteDangers(kite: Kite): Danger[] {
  return kite.tail.slice(1, knotsOf(kite.bows)).flatMap((knot) => {
    if (speedOfKnot(knot) < KITE.whip.hurts * 0.6) return [];
    const speedX = (knot.x - knot.prevX) / TICK_SECONDS;
    const speedY = (knot.y - knot.prevY) / TICK_SECONDS;
    return [moving({ x: knot.x, y: knot.y, speedX, speedY }, KITE.whip.radius)];
  });
}

/** Under a moth at a bow, else under the half of the kite whose hit makes it faster or sends it back from its end. */
function kiteGoal(state: GameState, kite: Kite, want: Point): Point {
  const { player } = state;
  const moth = kite.moths
    .filter(({ sits, y }) => sits && y > player.y + 40)
    .toSorted((one, other) => Math.abs(one.x - player.x) - Math.abs(other.x - player.x))[0];
  if (moth !== undefined) return { x: moth.x, y: want.y };
  const far = Math.abs(kite.x) > KITE.across * 0.62;
  const way = far ? -Math.sign(kite.x) : kite.speedX < 0 ? -1 : 1;
  return { x: kite.x + kite.speedX * 0.3 - way * KITE.half.wide * 0.55, y: want.y };
}

/** The ice is a danger where it is thick, and a little where it grows: the bot keeps to its free place. */
function frostDangers(frost: Frost): Danger[] {
  return frost.plates.flatMap((plate, index) => {
    const place = PLATES[index];
    if (place === undefined || plate.growth === 0) return [];
    return [{ radius: isSolid(plate) ? 48 : 12, at: () => place }];
  });
}

/** Under a warm thing, else under the nearest pest in the ice, else under the ice that is nearest to its place. */
function frostGoal(state: GameState, frost: Frost, want: Point): Point {
  const { player } = state;
  const things: Point[] = [
    ...frost.warm.filter(({ y }) => y > player.y + 60),
    ...frost.plates.flatMap((plate, index) => {
      const place = PLATES[index];
      const low = place !== undefined && place.y > player.y && place.y < player.y + 330;
      return low && isSolid(plate) ? [place] : [];
    }),
  ];
  const best = things.toSorted(
    (one, other) =>
      Math.hypot(one.x - player.x, one.y - player.y) -
      Math.hypot(other.x - player.x, other.y - player.y),
  )[0];
  const warm = frost.warm.find(({ y }) => y > player.y + 60 && y < FROST.lantern.melts);
  return { x: warm?.x ?? best?.x ?? want.x, y: want.y };
}

function planOf(state: GameState, want: Point): Plan | null {
  if (state.chestnuts !== null)
    return {
      goal: chestnutGoal(state, state.chestnuts, want),
      top: 60,
      dangers: chestnutDangers(state.chestnuts),
    };
  if (state.kite !== null)
    return {
      goal: kiteGoal(state, state.kite, want),
      top: -40,
      dangers: [
        ...kiteDangers(state.kite),
        ...state.kite.moths.map(({ x, y }) => ({ radius: KITE.moth.radius, at: () => ({ x, y }) })),
      ],
    };
  if (state.frost !== null)
    return {
      goal: frostGoal(state, state.frost, want),
      top: 40,
      dangers: frostDangers(state.frost),
    };
  return null;
}

/** The place that the bot wants in a hazard level of the autumn garden, or `undefined` in all other levels. */
export function fightAutumn(
  state: GameState,
  want: Point,
  speed: number,
): (Point & { fire: boolean }) | undefined {
  const plan = planOf(state, want);
  if (plan === null) return undefined;
  const { player } = state;
  const { left, right, bottom } = state.field;
  const dangers = [...plan.dangers, ...commonDangers(state)];
  let best: Point = player;
  let least = Infinity;
  for (const place of [plan.goal, player, ...placesAround(player, DIRECTIONS, DISTANCES)]) {
    const x = clamp(place.x, left + EDGE_KEEP, right - EDGE_KEEP);
    const y = clamp(place.y, bottom + EDGE_KEEP, plan.top);
    const cost =
      badness(player, { x, y }, speed, dangers) * DANGER +
      Math.hypot(x - plan.goal.x, (y - plan.goal.y) * 0.7) * 0.1;
    if (cost >= least) continue;
    least = cost;
    best = { x, y };
  }
  return { x: best.x, y: best.y, fire: true };
}
