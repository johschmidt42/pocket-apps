import { roundSeconds } from "./enemy-helpers.ts";
import { distanceOf, distanceToLine } from "./geometry.ts";
import { FROG } from "../content/frog.ts";
import { STORM } from "../content/storm.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { frogsOf, isWatching, mouthOf, onTongue, secondsToLook } from "./frog.ts";
import type { Cleg, FrogTongue, GameState, Midge } from "./state.ts";
import { boltsOf } from "./storm.ts";

// What the bot does in the two hazard levels of the pond (chapter 4): it stands still while the frog looks, and it keeps
// off the lines of the lightning.

/** The speed of the bot in units per second, with some time to think. */
const PACE = 520;
/** It sees a new mark after this time, as a person. */
const SEES_AFTER = 0.24;
/** It stays this far inside of the field. */
const EDGE = 50;

const isInside = ({ x, y }: Point) =>
  Math.abs(x) < FIELD.width / 2 - EDGE && Math.abs(y) < FIELD.height / 2 - EDGE;

/** The directions that it tries: sixteen around it. */
const WAYS = Array.from({ length: 16 }, (_, index) => {
  const turn = (index / 16) * 2 * Math.PI;
  return { x: Math.cos(turn), y: Math.sin(turn) };
});

/** The place with the lowest cost: here, or near here. Each step costs a little too. */
export function bestPlace(
  from: Point,
  steps: readonly number[],
  costOf: (at: Point) => number,
): Point {
  let best: Point = { x: from.x, y: from.y };
  let lowest = costOf(best);
  for (const step of steps) {
    for (const way of WAYS) {
      const at = { x: from.x + way.x * step, y: from.y + way.y * step };
      if (!isInside(at)) continue;
      const cost = costOf(at) + step * 0.02;
      if (cost >= lowest) continue;
      best = at;
      lowest = cost;
    }
  }
  return best;
}

/** The grain that is the nearest one. */
export function nearestGrain(state: GameState): Point | undefined {
  return state.loot
    .filter((grain) => isInside(grain))
    .toSorted((one, other) => distanceOf(one, state.player) - distanceOf(other, state.player))[0];
}

/** What a place costs because of the midges and the caltrops: their way in the next moment counts. */
function swarmCost(state: GameState, at: Point): number {
  let cost = 0;
  for (const enemy of state.enemies) {
    if (enemy.kind !== "midge" && enemy.kind !== "waternut") continue;
    const ticks = enemy.kind === "midge" ? 42 : 20;
    const next = {
      x: enemy.x + (enemy.x - enemy.prevX) * ticks,
      y: enemy.y + (enemy.y - enemy.prevY) * ticks,
    };
    const near = distanceToLine({ from: enemy, to: next }, at) - (enemy.kind === "midge" ? 10 : 34);
    if (near < 46) cost += (46 - near) * 2;
  }
  return cost;
}

/** True while a mark is so new that a person does not see it yet. */
function isNew({ phase, ticks }: FrogTongue): boolean {
  return phase === "aim" && ticks * TICK_SECONDS < SEES_AFTER;
}

/** The frog: undefined in other levels. */
function underFrog(state: GameState): Point | undefined {
  if (state.wave.frog === undefined) return undefined;
  const { player } = state;
  const now = roundSeconds(state);
  const frogs = frogsOf(state);
  const tongues = frogs.flatMap((frog) =>
    frog.tongue === null || frog.tongue.phase === "back" || isNew(frog.tongue)
      ? []
      : [{ frog, tongue: frog.tongue }],
  );
  const onMark = (at: Point) =>
    tongues.some(({ frog, tongue }) => onTongue(frog, tongue, 1, at, 34)) ? 400 : 0;
  const costOf = (at: Point) => onMark(at) + swarmCost(state, at);
  // While the eyes are open, only a real danger moves it.
  const watched = frogs.some((frog) => isWatching(frog, now)) || secondsToLook(state) < 0.1;
  if (watched && onMark(player) === 0) {
    const swarm = state.enemies.filter((enemy): enemy is Midge => enemy.kind === "midge");
    // Many midges are on the line to a frog: it moves, so that the tongue comes through them.
    const lure = frogs.some(
      (frog) =>
        isWatching(frog, now) &&
        swarm.filter(
          (midge) =>
            distanceToLine({ from: mouthOf(frog), to: player }, midge) < FROG.tongue.half + 30,
        ).length >= 4,
    );
    if (lure) return { x: player.x + (state.tick % 30 < 15 ? 60 : -60), y: player.y };
    if (swarmCost(state, player) < 30) return { x: player.x, y: player.y };
    return bestPlace(player, [50, 90, 140], costOf);
  }
  if (costOf(player) > 20) return bestPlace(player, [60, 110, 170, 240], costOf);
  const grain = nearestGrain(state);
  if (grain !== undefined && distanceOf(grain, player) < PACE * secondsToLook(state) + 60)
    return grain;
  return undefined;
}

/** The thunderstorm: undefined in other levels. */
function underStorm(state: GameState): Point | undefined {
  if (state.wave.storm === undefined) return undefined;
  const { player } = state;
  const bolts = boltsOf(state).filter(({ phase }) => phase !== "fade");
  const clegs = state.enemies.filter(
    (enemy): enemy is Cleg => enemy.kind === "cleg" && enemy.state !== "fleeing",
  );
  const costOf = (at: Point) => {
    let cost = 0;
    const seconds = distanceOf(at, player) / PACE;
    for (const bolt of bolts) {
      const left = bolt.phase === "glow" ? bolt.left * TICK_SECONDS : 0;
      // A long time before the lightning, the bot does not mind its line, as a player.
      if (left > 0.62) continue;
      const gap = Math.min(
        ...bolt.links.map(({ from, to }) => {
          const one = bolt.places[from] ?? at;
          const other = bolt.places[to] ?? at;
          // On the way there, the bot crosses the line only if it has the time.
          const way =
            left < seconds + 0.1
              ? distanceToLine({ from: player, to: at }, midOf(one, other, at))
              : 999;
          return Math.min(distanceToLine({ from: one, to: other }, at) - STORM.half, way);
        }),
        ...bolt.places.map((place) => distanceOf(place, at) - STORM.rod),
        999,
      );
      if (gap < 34) cost += 300 + (34 - gap) * 4;
    }
    for (const cleg of clegs) {
      const next = { x: cleg.x + cleg.aimX * 60, y: cleg.y + cleg.aimY * 60 };
      const near = distanceToLine({ from: cleg, to: next }, at);
      if (near < 72) cost += (72 - near) * 5;
    }
    for (const drop of state.drops) {
      const next = { x: drop.x + drop.speedX * 0.45, y: drop.y + drop.speedY * 0.45 };
      const near = distanceToLine({ from: drop, to: next }, at);
      if (near < 44) cost += (44 - near) * 5;
    }
    return cost;
  };
  if (costOf(player) > 15) return bestPlace(player, [50, 90, 140, 200, 270], costOf);
  const grain = nearestGrain(state);
  if (grain !== undefined && distanceOf(grain, player) < 330 && costOf(grain) < 15) return grain;
  return undefined;
}

/** The point of the line between two cattails that is the nearest one to this place. */
function midOf(one: Point, other: Point, at: Point): Point {
  const dx = other.x - one.x;
  const dy = other.y - one.y;
  const long = Math.max(dx * dx + dy * dy, 1);
  const part = Math.min(Math.max(((at.x - one.x) * dx + (at.y - one.y) * dy) / long, 0), 1);
  return { x: one.x + dx * part, y: one.y + dy * part };
}

/** Where the bot flies in the two hazard levels of the pond, or undefined when it has nothing special to do. */
export function fightWeather(state: GameState): Point | undefined {
  return underFrog(state) ?? underStorm(state);
}
