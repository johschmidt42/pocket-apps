import { BOTTLES, CHASER } from "../content/bottles.ts";
import { searchWay, WAY_STEP_SECONDS, type Hurdle, type Prize } from "./bottle-way.ts";
import { bottleEnds, bottleRadius, isSolid, rushSpeed } from "./bottles.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { PLAYER_HIT_RADIUS, type GameState } from "./state.ts";

/** The bot flies at this height in the bottle run: the wasps of the chase need room behind him. */
const HEIGHT = -190;
/**
 * How well a pilot flies: `margin`: it keeps this far from each solid circle, on top of his own hit area. It looks
 * `aheadSeconds` into the future, and looks again after `everySeconds`. It flies to the side with at most `sideSpeed`.
 */
export type PilotSkill = {
  margin: number;
  aheadSeconds: number;
  everySeconds: number;
  sideSpeed: number;
};
/** The bot: a calm and careful player. */
const BOT_SKILL: PilotSkill = {
  margin: 9,
  aheadSeconds: 1.15,
  everySeconds: WAY_STEP_SECONDS,
  sideSpeed: 620,
};
/** A wasp that buzzes or shoots up: its whole line is closed for this time. */
const LINE_KEEP = CHASER.radius + 34;

/** All that comes to the bot: the solid circles, and the lines of the wasps. */
function hurdlesOf(state: GameState, margin: number): Hurdle[] {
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
        keep: radius * 0.8 + PLAYER_HIT_RADIUS + margin,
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
export function createBottlePilot(
  skill: PilotSkill = BOT_SKILL,
): (state: GameState) => Point | undefined {
  let way: number[] = [];
  let plannedAt = -Infinity;
  return (state) => {
    if (state.wave.bottles === undefined || rushSpeed(state) === 0) return undefined;
    const { player, tick } = state;
    if (tick - plannedAt >= ticksOf(skill.everySeconds) || tick < plannedAt) {
      plannedAt = tick;
      ({ way } = searchWay({
        ...{ x: player.x, y: player.y },
        hurdles: hurdlesOf(state, skill.margin),
        prizes: prizesOf(state),
        seconds: skill.aheadSeconds,
        sideSpeed: skill.sideSpeed,
      }));
    }
    // It flies along its plan until it looks again.
    const now = Math.floor((tick - plannedAt) / ticksOf(WAY_STEP_SECONDS));
    return { x: way[now] ?? player.x, y: HEIGHT };
  };
}
