import { PAPER_WALL, WASP_GUARD, WASP_QUEEN } from "../content/waspqueen.ts";
import { BOARD, burstTimes, cellAt, cellCenter, cellsApart } from "./comb-cells.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { WALL_LENGTH, wallX } from "./paper-walls.ts";
import { PLAYER_HIT_RADIUS, type GameState, type WaspQueen } from "./state.ts";
import { isParrying, isWaspHarmless, waspLane } from "./waspqueen.ts";

/**
 * How the bot (`bot.ts`) fights the wasp queen. So much comes at the same time (the lane of her lunge, the cells, the
 * stings, the paper, the lanes of her guard) that a rule for each one is not enough: the bot looks at many places around
 * it and takes the one with the least danger that is nearest to the place that it wants. It shoots a hole into each wall
 * of paper, and it does not shoot at her parry.
 */

/** The speed of the bot, as in `bot.ts`. */
const SPEED = 700;
/** The bot stays this far from the edges of the field. */
const EDGE = 40;
/** The bot looks in this many directions, at these distances. */
const DIRECTIONS = 12;
const REACHES = [45, 100, 190];
/** The way from the bot counts nearly as much as the way to the goal: else it turns back and forth between two places. */
const OWN_WAY = 0.85;
/** The bot keeps this far more from each danger than it must. */
const MARGIN = 14;
/** The distance that it keeps from the middle of the lane of her lunge. */
const LANE_KEEP = WASP_QUEEN.lunge.half + PLAYER_HIT_RADIUS + MARGIN;
/** It stays at a place for this time at least: no cell may burst there in this time. */
const STAY_SECONDS = 0.5;
/** It looks this far ahead on the way of a sting, in these steps. */
const STING_STEPS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6];

/** The distance of a point from the line between two points. */
function fromLine(point: Point, from: Point, to: Point): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = dx * dx + dy * dy;
  if (length === 0) return Math.hypot(point.x - from.x, point.y - from.y);
  const part = ((point.x - from.x) * dx + (point.y - from.y) * dy) / length;
  const near = Math.min(Math.max(part, 0), 1);
  return Math.hypot(point.x - from.x - dx * near, point.y - from.y - dy * near);
}

/** The place of the bot on its way to `to` after some seconds. */
function onWay(from: Point, to: Point, seconds: number): Point {
  const way = Math.hypot(to.x - from.x, to.y - from.y);
  const part = way < 1 ? 1 : Math.min((seconds * SPEED) / way, 1);
  return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
}

/** The danger of a place and of the way to it: 0 for a safe one. */
function dangerOf(state: GameState, boss: WaspQueen, to: Point): number {
  const { player } = state;
  if (Math.abs(to.x) > FIELD.width / 2 - EDGE || Math.abs(to.y) > FIELD.height / 2 - EDGE)
    return 5000;
  const arrive = Math.hypot(to.x - player.x, to.y - player.y) / SPEED;
  let danger = 0;

  // The cells: none may burst under the bot, at the place or on the way.
  for (const burst of burstTimes(boss.cells, cellAt(to)))
    if (burst > arrive - 0.3 && burst < arrive + STAY_SECONDS) danger += 1000;
  for (const part of [0.15, 0.35, 0.65]) {
    const seconds = arrive * part;
    for (const burst of burstTimes(boss.cells, cellAt(onWay(player, to, seconds))))
      if (Math.abs(burst - seconds) < 0.12) danger += 700;
  }

  // The lane of her lunge, when it is fixed.
  const lane = waspLane(boss);
  if (lane !== null && lane.locked && !lane.feint) {
    const tip = {
      x: lane.to.x + boss.aimX * WASP_QUEEN.parts.sting,
      y: lane.to.y + boss.aimY * WASP_QUEEN.parts.sting,
    };
    const off = fromLine(to, boss, tip);
    if (off < LANE_KEEP) danger += 1500 + (LANE_KEEP - off) * 5;
  }

  for (const enemy of state.enemies) {
    if (enemy.kind === "waspguard") {
      const keep = WASP_GUARD.radius + PLAYER_HIT_RADIUS + MARGIN;
      const inLane =
        (enemy.state === "aiming" || enemy.state === "thrusting") && to.y < enemy.y + 40;
      if (inLane && Math.abs(to.x - enemy.x) < keep) danger += 1200;
      else if (Math.hypot(to.x - enemy.x, to.y - enemy.y) < keep + 10) danger += 900;
    }
    if (enemy.kind === "paperwall") {
      const y = enemy.y - (enemy.state === "sinking" ? PAPER_WALL.speed * arrive : 0);
      const keep = PAPER_WALL.radius + PLAYER_HIT_RADIUS;
      if (Math.abs(to.x - enemy.x) < keep && Math.abs(to.y - y) < keep + 30) danger += 900;
    }
  }
  // In her lunge, the lane says it all.
  const near = Math.hypot(to.x - boss.x, to.y - boss.y) < WASP_QUEEN.hover.keep - 40;
  if (near && boss.state !== "lunging" && !isWaspHarmless(boss)) danger += 900;

  // The stings: the place of each one while the bot flies.
  for (const drop of state.drops) {
    const keep = drop.radius + PLAYER_HIT_RADIUS + MARGIN;
    const hits = STING_STEPS.some((seconds) => {
      const at = onWay(player, to, seconds);
      const x = drop.x + drop.speedX * seconds;
      const y = drop.y + drop.speedY * seconds;
      return Math.hypot(at.x - x, at.y - y) < keep;
    });
    if (hits) danger += 1100;
  }
  return danger;
}

/**
 * The place under a hole of the next wall of paper, or under the hexagon that the bot tears: the one with the least hit
 * points that is near. Null without a wall over the bot.
 */
function holeOf(state: GameState): { x: number } | null {
  const { player } = state;
  const papers = state.enemies.filter(
    (enemy) => enemy.kind === "paperwall" && enemy.y > player.y - 100,
  );
  const lowest = Math.min(...papers.map((paper) => paper.y));
  if (!Number.isFinite(lowest) || lowest > player.y + 520) return null;
  const row = papers.filter((paper) => paper.y < lowest + 30);
  const places = Array.from({ length: WALL_LENGTH }, (_, index) => {
    const x = wallX(index);
    const paper = row.find((each) => Math.abs(each.x - x) < 30);
    const work = paper === undefined ? 0 : 60 + paper.hitPoints * 3;
    return { x, cost: work + Math.abs(x - player.x) };
  }).filter(({ x }) => Math.abs(x) < FIELD.width / 2 - EDGE);
  return places.reduce((best, place) => (place.cost < best.cost ? place : best));
}

/** The two nearest places beside the lane of her lunge. */
function laneExits(boss: WaspQueen, player: Point): Point[] {
  if (waspLane(boss) === null) return [];
  const across = (player.x - boss.x) * -boss.aimY + (player.y - boss.y) * boss.aimX;
  const keep = LANE_KEEP + 6;
  return [keep, -keep].map((side) => ({
    x: player.x - boss.aimY * (side - across),
    y: player.y + boss.aimX * (side - across),
  }));
}

/** What the bot does in the fight with the wasp queen; `undefined` without her. `fire` null: as it wants. */
export function fightWaspQueen(
  state: GameState,
  want: Point,
): { x: number; y: number; fire: boolean | null } | undefined {
  const boss = state.enemies.find((enemy): enemy is WaspQueen => enemy.kind === "waspqueen");
  if (boss === undefined) return undefined;
  const { player } = state;
  const hole = holeOf(state);
  const goal = {
    x: hole === null ? want.x : hole.x,
    y: hole === null ? want.y : -300,
  };
  const own = cellAt(player);
  const places: Point[] = [
    goal,
    player,
    ...laneExits(boss, player),
    ...BOARD.filter((cell) => cellsApart(cell, own) <= 2).map(cellCenter),
  ];
  for (let direction = 0; direction < DIRECTIONS; direction++) {
    const angle = (direction / DIRECTIONS) * 2 * Math.PI;
    for (const reach of REACHES)
      places.push({
        x: player.x + Math.cos(angle) * reach,
        y: player.y + Math.sin(angle) * reach,
      });
  }
  let best: { place: Point; cost: number } | undefined;
  for (const place of places) {
    const way =
      Math.hypot(place.x - goal.x, place.y - goal.y) +
      OWN_WAY * Math.hypot(place.x - player.x, place.y - player.y);
    // A place that is farther than the best one is not looked at.
    if (best !== undefined && way >= best.cost) continue;
    const cost = way + dangerOf(state, boss, place);
    if (best === undefined || cost < best.cost) best = { place, cost };
  }
  const place = best?.place ?? goal;
  // It tears the paper over it: also the one of the next wall, through the hole of the first one.
  const tears =
    hole !== null &&
    Math.abs(player.x - hole.x) < 60 &&
    state.enemies.some(
      (enemy) =>
        enemy.kind === "paperwall" && enemy.y > player.y && Math.abs(enemy.x - player.x) < 50,
    );
  return { ...place, fire: isParrying(boss) ? false : tears ? true : null };
}
