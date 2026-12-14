import { COMB, PAPER_WALL, WASP_QUEEN } from "../content/waspqueen.ts";
import { joinFight, OUT_OF_FIELD, setState, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { GameState, PaperWall, WaspQueen } from "./state.ts";

// The walls of paper of the wasp queen (`waspqueen.ts`): she lays one hexagon after the other along the top of the field.
// The complete wall sinks through the field. It catches the shots, and a few stones tear a hole into it. Her lunge tears
// the hexagons on her lane. A hexagon moves only in a wave with the group `paperWalls` (`BOSS_WAVES`).

/** A wave of the wasp queen has no walls at its start: they come when she builds them. */
export function addPaperWalls(): void {
  // Nothing to add.
}

/** The hexagons of a wall: they close the field from side to side. */
export const WALL_LENGTH = 11;

/** The distance of two hexagons of a wall: the rows of her comb have the same one. */
const APART = Math.sqrt(3) * COMB.size;

/** The place of a hexagon in its wall along the field. */
export function wallX(index: number): number {
  return (index - (WALL_LENGTH - 1) / 2) * APART;
}

/** She lays a hexagon of paper. It waits until the wall is complete: `holdSeconds`. */
export function layPaper(
  state: GameState,
  index: number,
  holdSeconds: number,
  events: SimEvent[],
): void {
  const x = wallX(index);
  const y = WASP_QUEEN.build.top;
  const wall: PaperWall = {
    kind: "paperwall",
    id: 0,
    x,
    y,
    prevX: x,
    prevY: y,
    hitPoints: PAPER_WALL.hitPoints,
    state: "building",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    holdTicks: ticksOf(holdSeconds),
  };
  joinFight(state, [wall]);
  events.push({ type: "wasp-queen-build", x, y });
}

/** Moves a hexagon for one tick. */
export function movePaper(wall: PaperWall): void {
  if (wall.state === "building" && wall.stateTicks >= wall.holdTicks) setState(wall, "sinking");
  if (wall.state === "sinking") wall.y -= PAPER_WALL.speed * TICK_SECONDS;
}

/** The hexagons out of the field are gone, and the ones on the lane of a lunge tear (`startAttacks` of the kind). */
export function papersLeave(state: GameState, events: SimEvent[]): void {
  const queen = state.enemies.find(
    (enemy): enemy is WaspQueen => enemy.kind === "waspqueen" && enemy.state === "lunging",
  );
  const torn = (wall: PaperWall) =>
    queen !== undefined &&
    Math.hypot(wall.x - queen.x, wall.y - queen.y) < PAPER_WALL.radius + WASP_QUEEN.lunge.half;
  state.enemies = state.enemies.filter((enemy) => {
    if (enemy.kind !== "paperwall") return true;
    if (torn(enemy)) {
      events.push({ type: "enemy-died", id: enemy.id, kind: enemy.kind, x: enemy.x, y: enemy.y });
      return false;
    }
    return enemy.y > -FIELD.height / 2 - OUT_OF_FIELD;
  });
}
