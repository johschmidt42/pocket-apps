import { STAG_BRANCH } from "../content/stagbeetle.ts";
import { OUT_OF_FIELD, type Circle, type Heading, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { GameState, StagBranch } from "./state.ts";

// The pieces of bark of the stag beetle (`stagbeetle.ts`): he hooks them with his antlers and throws them at Seven. A
// piece flies in a straight line, turns and leaves the field. It catches the shots of Seven, and some stones break it.
// See `STAG_BRANCH`. A piece moves only in a wave with the group `stagBranches`: the wave of the boss fight has it
// (`BOSS_WAVES`).

/** A wave of the stag beetle has no pieces of bark at its start: they come when he throws them. */
export function addStagBranches(): void {
  // Nothing to add.
}

/** A new piece of bark at a place, on its way to the point `to`. */
export function newStagBranch(id: number, from: Point, to: Point): StagBranch {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  return {
    kind: "stagbranch",
    id,
    x: from.x,
    y: from.y,
    prevX: from.x,
    prevY: from.y,
    hitPoints: STAG_BRANCH.hitPoints,
    state: "flying",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    speedX: Math.cos(angle) * STAG_BRANCH.speed,
    speedY: Math.sin(angle) * STAG_BRANCH.speed,
    spin: 0,
    turnSide: to.x >= from.x ? -1 : 1,
  };
}

/** Moves a piece of bark for one tick: on its line. It turns. */
export function moveStagBranch(branch: StagBranch): void {
  branch.x += branch.speedX * TICK_SECONDS;
  branch.y += branch.speedY * TICK_SECONDS;
  branch.spin += 2 * Math.PI * STAG_BRANCH.spin * TICK_SECONDS * branch.turnSide;
}

/** Its two ends: they reach out of the circle of its middle and hurt Seven too. */
export function branchEnds(branch: StagBranch): Circle[] {
  const { end, endRadius } = STAG_BRANCH;
  return [1, -1].map((side) => ({
    x: branch.x + Math.cos(branch.spin) * end * side,
    y: branch.y + Math.sin(branch.spin) * end * side,
    radius: endRadius,
  }));
}

/** Its way now: the bot gets out of it. */
export function branchLine(branch: StagBranch): Heading {
  const { speed } = STAG_BRANCH;
  return { x: branch.x, y: branch.y, aimX: branch.speedX / speed, aimY: branch.speedY / speed };
}

/** True for a piece out of the field. */
function isOut(branch: StagBranch): boolean {
  const reach = STAG_BRANCH.end + OUT_OF_FIELD;
  return (
    Math.abs(branch.x) > FIELD.width / 2 + reach || Math.abs(branch.y) > FIELD.height / 2 + reach
  );
}

/** The pieces for one tick (`startAttacks` of the kind "stagbranch"): a piece out of the field is gone. */
export function branchesLeave(state: GameState): void {
  state.enemies = state.enemies.filter((enemy) => enemy.kind !== "stagbranch" || !isOut(enemy));
}
