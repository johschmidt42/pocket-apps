import { ROACH_COURT as COURT, ROACH_SERVANT as SERVANT } from "../content/roachking.ts";
import { clamp } from "./curves.ts";
import { aimAt, joinFight, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { lightAt, switchOff } from "./lamps.ts";
import type { Cockroach, GameState, Lamp } from "./state.ts";

/**
 * The court of the Cockroach King (`roachking.ts`): files of small cockroaches that march through the field, and the servant
 * who switches the light off. They are cockroaches (`cockroaches.ts`) with a `duty`: they go their own ways, and they drop
 * nothing.
 */

const SIDE = FIELD.width / 2;
const TOP = FIELD.height / 2;
/** One out of the field by this much is gone. */
const GONE = 70;

/** A cockroach of the court at this place: it looks out first. It starts after `delayTicks`. */
function newMember(
  duty: "file" | "servant",
  at: Point,
  aim: { aimX: number; aimY: number },
  delayTicks: number,
  hitPoints: number,
): Cockroach {
  return {
    kind: "cockroach",
    ...{ id: 0, x: at.x, y: at.y, prevX: at.x, prevY: at.y, hitPoints },
    ...{ state: "waiting", stateTicks: 0, delayTicks, gasTicks: 0 },
    ...{ goalX: at.x, goalY: at.y, lastTicks: 0, fromSide: true, duty },
    phase: (delayTicks * 0.0618) % 1,
    ...aim,
  };
}

/** A file comes out of a place: one after the other, all in the same direction. The first one looks out longest. */
function sendFile(
  state: GameState,
  from: Point,
  aim: { aimX: number; aimY: number },
  count: number,
  events: SimEvent[],
): void {
  const members = Array.from({ length: count }, (_, index) =>
    newMember("file", from, aim, ticksOf(index * COURT.apartSeconds), COURT.hitPoints),
  );
  joinFight(state, members);
  events.push({ type: "roachking-squad", ...from });
}

/** A parade: files come down out of the flanges of the pipe. One of them comes out over Seven. */
export function callParade(state: GameState, files: number, events: SimEvent[]): void {
  const { player } = state;
  const lanes = [...COURT.lanes].sort(
    (one, other) => Math.abs(one - player.x) - Math.abs(other - player.x),
  );
  // The nearest lane, then the other ones with a gap between them.
  const chosen = [lanes[0], lanes[3], lanes[5], lanes[1], lanes[2], lanes[4]].slice(0, files);
  for (const x of chosen) {
    if (x === undefined) continue;
    sendFile(state, { x, y: COURT.pipeY }, { aimX: 0, aimY: -1 }, COURT.inFile, events);
  }
}

/** A stampede: rows run in from the left and from the right, in turns. */
export function callStampede(state: GameState, round: number, events: SimEvent[]): void {
  COURT.rows.forEach((y, index) => {
    const side = (index + round) % 2 === 0 ? -1 : 1;
    sendFile(state, { x: side * (SIDE - 6), y }, { aimX: -side, aimY: 0 }, COURT.inRow, events);
  });
}

/** The ball of the lamp, where it hangs now. */
const ballOf = (lamp: Lamp): Point => lamp.ball ?? lamp;

/** A servant comes to the cord. He runs in from the side that is nearer. */
export function sendServant(state: GameState, lamp: Lamp): void {
  const ball = ballOf(lamp);
  const side = ball.x < 0 ? -1 : 1;
  const from = { x: side * (SIDE + 16), y: ball.y - 34 };
  joinFight(state, [newMember("servant", from, { aimX: -side, aimY: 0 }, 0, SERVANT.hitPoints)]);
}

/** True if a servant is on his way to the cord. */
export function hasServant(state: GameState): boolean {
  return state.enemies.some(
    (enemy) =>
      enemy.kind === "cockroach" &&
      enemy.duty === "servant" &&
      enemy.state !== "leaving" &&
      enemy.state !== "headless",
  );
}

/** It runs straight on for one tick. */
function walk(roach: Cockroach, speed: number): void {
  roach.x += roach.aimX * speed * TICK_SECONDS;
  roach.y += roach.aimY * speed * TICK_SECONDS;
}

/** It runs out of the field the shortest way, but not to the bottom edge: Seven is there. */
function leave(roach: Cockroach): void {
  const toSide = SIDE - Math.abs(roach.x);
  const out =
    toSide < TOP - roach.y
      ? { x: Math.sign(roach.x || 1) * SIDE * 2, y: roach.y + 40 }
      : { x: roach.x, y: TOP * 2 };
  aimAt(roach, out);
  setState(roach, "leaving");
}

/** The servant runs to the ball. Returns true when he is there. */
function runToBall(roach: Cockroach, ball: Point): boolean {
  const goal = { x: ball.x + Math.sign(roach.x - ball.x || 1) * 26, y: ball.y - 22 };
  const far = Math.hypot(goal.x - roach.x, goal.y - roach.y);
  aimAt(roach, goal);
  if (far <= SERVANT.speed * TICK_SECONDS) return true;
  walk(roach, SERVANT.speed);
  return false;
}

/** Moves one cockroach of the court for one tick. Its states are the ones of `duty`. */
export function moveCourtRoach(state: GameState, roach: Cockroach, events: SimEvent[]): void {
  const servant = roach.duty === "servant";
  const lamp = state.lamps[0];
  const bright = state.wave.lamps !== undefined && lightAt(state, roach.x, roach.y) > 0.5;
  switch (roach.state) {
    case "waiting":
      if (roach.stateTicks >= roach.delayTicks) setState(roach, "peeking");
      return;
    case "peeking":
      if (!servant && bright) {
        leave(roach);
        return;
      }
      if (roach.stateTicks < ticksOf(servant ? SERVANT.peekSeconds : COURT.peekSeconds)) return;
      setState(roach, servant ? "fetching" : "marching");
      return;
    case "marching":
      if (bright) {
        leave(roach);
        events.push({ type: "cockroach-panic", x: roach.x, y: roach.y });
        return;
      }
      walk(roach, Math.abs(roach.aimX) > 0.5 ? COURT.wildSpeed : COURT.speed);
      return;
    case "fetching":
      if (lamp === undefined || runToBall(roach, ballOf(lamp))) setState(roach, "pulling");
      return;
    case "pulling":
      if (roach.stateTicks < ticksOf(SERVANT.pullSeconds)) return;
      if (lamp !== undefined) switchOff(lamp, events);
      leave(roach);
      return;
    case "leaving":
    case "dashing":
    case "headless":
    case "panicking":
    case "rushing":
    case "shivering":
    case "squeezing":
    case "stopping":
      walk(roach, COURT.fleeSpeed);
      return;
  }
}

/** The ones that ran out of the field are gone. */
export function courtLeaves(state: GameState): void {
  const isGone = ({ x, y }: Point) => Math.abs(x) > SIDE + GONE || Math.abs(y) > TOP + GONE;
  state.enemies = state.enemies.filter(
    (enemy) =>
      enemy.kind !== "cockroach" ||
      enemy.duty === null ||
      (enemy.state !== "marching" && enemy.state !== "leaving") ||
      !isGone(enemy),
  );
}

/** How far the peeking cockroach is out of its pipe, from 0 to 1: only its antennas and its eyes show. */
export function peekPart(roach: Cockroach): number {
  if (roach.state !== "peeking") return roach.state === "waiting" ? 0 : 1;
  return clamp(roach.stateTicks / ticksOf(COURT.peekSeconds), 0, 1);
}

/** One that only looks out or runs away does not hurt, and the servant has only the cord in his head. */
export const isCourtHarmless = (roach: Cockroach): boolean =>
  roach.state === "peeking" ||
  roach.state === "leaving" ||
  (roach.duty === "servant" && roach.state !== "headless");
