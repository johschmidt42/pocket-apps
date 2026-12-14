import { BOTTLES, CHASER } from "../content/bottles.ts";
import { searchWay, WAY_STEP_SECONDS, type Hurdle, type Prize } from "./bottle-way.ts";
import { bottleEnds, bottleRadius, isSolid, rushSpeed } from "./bottles.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { PLAYER_HIT_RADIUS, type GameState } from "./state.ts";

/** The bot flies at this height in the bottle run: the wasps of the chase need room behind him. */
const HEIGHT = -190;
/** It keeps this far from each solid circle, on top of his own hit area. */
const MARGIN = 9;
/** It looks this far into the future, and looks again after `EVERY` ticks. */
const AHEAD_SECONDS = 1.15;
const EVERY = ticksOf(WAY_STEP_SECONDS);
/** It flies to the side with at most this speed, as a calm player does. */
const SIDE_SPEED = 620;
/** A wasp that buzzes or shoots up: its whole line is closed for this time. */
const LINE_KEEP = CHASER.radius + 34;

/** All that comes to the bot: the solid circles, and the lines of the wasps. */
function hurdlesOf(state: GameState): Hurdle[] {
  const rush = rushSpeed(state);
  return state.enemies.flatMap((enemy): Hurdle[] => {
    if (enemy.kind === "bottle") {
      if (!isSolid(enemy) || enemy.y < state.player.y - 150) return [];
      const speed = { speedX: enemy.slant * rush, speedY: -rush };
      const circles = [
        { x: enemy.x, y: enemy.y, radius: bottleRadius(enemy) },
        ...bottleEnds(enemy),
      ];
      return circles.map(({ x, y, radius }) => ({
        ...{ x, y, ...speed },
        keep: radius * 0.8 + PLAYER_HIT_RADIUS + MARGIN,
      }));
    }
    if (enemy.kind !== "chaser" || enemy.y > state.player.y + 60) return [];
    const { x, y } = enemy;
    if (enemy.state === "hunting") return [{ x, y, speedX: 0, speedY: 0, keep: LINE_KEEP }];
    if (enemy.state !== "buzzing" && enemy.state !== "dashing") return [];
    // While it buzzes, it comes soon.
    return [{ x, y, speedX: 0, speedY: BOTTLES.chaser.dashSpeed, keep: LINE_KEEP }];
  });
}

/** The grains that lie on the way. */
function prizesOf(state: GameState): Prize[] {
  const speed = rushSpeed(state);
  return state.loot.flatMap((piece) =>
    piece.kind === "pollen" && piece.lies === true
      ? [{ x: piece.x, y: piece.y, speed, worth: 20 * piece.grains }]
      : [],
  );
}

/**
 * The flight of the bot through the bottle run: it searches the best way through the things that come (`searchWay()`), with
 * as many grains as possible. Undefined in all other levels.
 */
export function createBottlePilot(): (state: GameState) => Point | undefined {
  let way: number[] = [];
  let plannedAt = -Infinity;
  return (state) => {
    if (state.wave.bottles === undefined || rushSpeed(state) === 0) return undefined;
    const { player, tick } = state;
    if (tick - plannedAt >= EVERY || tick < plannedAt) {
      plannedAt = tick;
      ({ way } = searchWay({
        ...{ x: player.x, y: player.y },
        hurdles: hurdlesOf(state),
        prizes: prizesOf(state),
        seconds: AHEAD_SECONDS,
        sideSpeed: SIDE_SPEED,
      }));
    }
    return { x: way[0] ?? player.x, y: HEIGHT };
  };
}
