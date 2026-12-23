import { BIKER_BEE as BEE } from "../content/blackbiker.ts";
import { bikerPhase } from "./blackbiker-body.ts";
import { curveAhead, onRoad, roadLength } from "./blackbiker-roads.ts";
import { clamp, smooth } from "./curves.ts";
import { pushDrop } from "./dragonfly-body.ts";
import {
  aimAt,
  joinFight,
  OUT_OF_FIELD,
  setState,
  ticksOf,
  type Heading,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { BikerBee, BlackBiker, GameState } from "./state.ts";
import { aimPointOf } from "./target.ts";

/**
 * The gang of the Black Biker (`blackbiker.ts`): small black bees. They race behind it in a V. At the end of the road, they
 * circle Seven as a wheel with a gap that gets smaller, and shoot into it. At last, each one darts through the wheel.
 */

/** No bee comes at the start: the biker calls them. */
export function addNoBikerBees(): void {
  // The gang comes in phase 2.
}

/** The bees of the gang in the field. */
export function bikerBeesOf(state: GameState): BikerBee[] {
  return state.enemies.filter((enemy): enemy is BikerBee => enemy.kind === "bikerbee");
}

/** The gang joins the fight: the bees come from over the top edge, and follow the biker in a V. */
export function bringGang(state: GameState, boss: BlackBiker, events: SimEvent[]): void {
  const { gang, straight } = bikerPhase(boss);
  const gone = FIELD.height / 2 + OUT_OF_FIELD;
  const bees = Array.from({ length: gang }, (_, slot): BikerBee => {
    // The V: two bees in each row, one on each side.
    const row = Math.floor(slot / 2) + 1;
    const side = slot % 2 === 0 ? 1 : -1;
    const x = boss.x + side * 160 * row;
    return {
      kind: "bikerbee",
      id: 0,
      ...{ x, y: gone, prevX: x, prevY: gone },
      hitPoints: BEE.hitPoints,
      ...{ state: "riding", stateTicks: 0, delayTicks: 0, gasTicks: 0 },
      ...{ aimX: 0, aimY: -1, slot, road: boss.road, along: -row * BEE.row },
      ...{ speed: straight * 0.5, aside: side * row * BEE.aside },
      ...{ middleX: 0, middleY: 0, angle: 0, fromX: x, fromY: gone, shotTicks: 0 },
    };
  });
  joinFight(state, bees);
  events.push({ type: "blackbiker-gang", x: boss.x, y: gone });
}

/** It races along the road of the V, beside and behind the biker. */
function ride(state: GameState, bee: BikerBee): void {
  const { straight, curve } = { straight: 1080, curve: 660 };
  const goal = curveAhead(bee.road, Math.max(bee.along, 0), 90) ? curve : straight;
  const gain = 3000 * TICK_SECONDS;
  bee.speed += clamp(goal - bee.speed, -gain, gain);
  bee.along += bee.speed * TICK_SECONDS;
  const at = onRoad(bee.road, Math.max(bee.along, 0));
  const place = { x: at.x - at.aimY * bee.aside, y: at.y + at.aimX * bee.aside };
  // From over the top edge, it falls into its place.
  const into = smooth((bee.stateTicks * TICK_SECONDS) / 0.55);
  bee.x = bee.fromX + (place.x - bee.fromX) * into;
  bee.y = bee.fromY + (place.y - bee.fromY) * into;
  bee.aimX = at.aimX;
  bee.aimY = at.aimY;
  if (bee.along < roadLength(bee.road) - 260) return;
  // Near the end of the road, the gang turns off: the wheel around Seven.
  const target = aimPointOf(state, bee);
  setState(bee, "wheeling");
  bee.fromX = bee.x;
  bee.fromY = bee.y;
  bee.middleX = target.x;
  bee.middleY = target.y;
  bee.angle = Math.PI / 2 + bee.slot * BEE.between;
  bee.shotTicks = ticksOf(BEE.joinSeconds + 0.35 + bee.slot * 0.22);
}

/** The radius of the wheel now: it gets smaller. */
export function wheelRadius(bee: BikerBee): number {
  const part = smooth((bee.stateTicks * TICK_SECONDS) / BEE.wheelSeconds);
  return BEE.wide + (BEE.narrow - BEE.wide) * part;
}

/** It circles Seven, and shoots into the wheel. The middle follows him slowly. */
function wheel(state: GameState, bee: BikerBee, events: SimEvent[]): void {
  const target = aimPointOf(state, bee);
  const step = BEE.follow * TICK_SECONDS;
  bee.middleX += clamp(target.x - bee.middleX, -step, step);
  bee.middleY += clamp(target.y - bee.middleY, -step, step);
  bee.angle += BEE.turn * TICK_SECONDS;
  const far = wheelRadius(bee);
  const x = bee.middleX + Math.cos(bee.angle) * far;
  const y = bee.middleY + Math.sin(bee.angle) * far;
  const into = smooth((bee.stateTicks * TICK_SECONDS) / BEE.joinSeconds);
  bee.x = bee.fromX + (x - bee.fromX) * into;
  bee.y = bee.fromY + (y - bee.fromY) * into;
  bee.aimX = -Math.sin(bee.angle);
  bee.aimY = Math.cos(bee.angle);
  bee.shotTicks -= 1;
  if (bee.shotTicks <= 0) {
    bee.shotTicks = ticksOf(BEE.shotSeconds);
    const angle = Math.atan2(bee.middleY - bee.y, bee.middleX - bee.x);
    pushDrop(state, bee, angle, BEE.shotSpeed, BEE.shotRadius);
    events.push({ type: "blackbiker-bee-shot", x: bee.x, y: bee.y });
  }
  if (bee.stateTicks >= ticksOf(BEE.wheelSeconds + bee.slot * BEE.nextSeconds))
    setState(bee, "aiming");
}

/** Moves a bee of the gang for one tick. */
export function moveBikerBee(state: GameState, bee: BikerBee, events: SimEvent[]): void {
  switch (bee.state) {
    case "waiting":
      return;
    case "riding":
      ride(state, bee);
      return;
    case "wheeling":
      wheel(state, bee, events);
      return;
    case "aiming":
      // It stops, turns to Seven, and its line is fixed near the end.
      if (bee.stateTicks < ticksOf(BEE.aimSeconds - 0.2)) aimAt(bee, aimPointOf(state, bee));
      if (bee.stateTicks < ticksOf(BEE.aimSeconds)) return;
      setState(bee, "darting");
      events.push({ type: "blackbiker-dart", x: bee.x, y: bee.y });
      return;
    case "darting":
      bee.x += bee.aimX * BEE.dartSpeed * TICK_SECONDS;
      bee.y += bee.aimY * BEE.dartSpeed * TICK_SECONDS;
  }
}

/** The bees that left the field after their dart are gone. */
export function bikerBeesLeave(state: GameState): void {
  const isOut = (bee: BikerBee) =>
    bee.state === "darting" &&
    (Math.abs(bee.x) > FIELD.width / 2 + OUT_OF_FIELD ||
      Math.abs(bee.y) > FIELD.height / 2 + OUT_OF_FIELD);
  if (!bikerBeesOf(state).some(isOut)) return;
  state.enemies = state.enemies.filter((enemy) => enemy.kind !== "bikerbee" || !isOut(enemy));
}

/** The line of its dart, for the bot and the view. */
export function bikerBeeLine(bee: BikerBee): Heading | null {
  return bee.state === "aiming" || bee.state === "darting" ? bee : null;
}
