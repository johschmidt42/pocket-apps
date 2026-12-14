import { MEAL_MOTH, type MealmothGroup } from "../content/lightfolk.ts";
import { clamp, smooth } from "./curves.ts";
import { ABOVE_FIELD, setState, ticksOf, type Heading, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { layDust } from "./moth-dust.ts";
import { flockOf, flocksOf, lightOf } from "./moth-flocks.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, Mealmoth } from "./state.ts";

// One meal moth. It flies as a real one: it keeps the light at a fixed angle (`flyRound()`), and the angle makes the way: a
// circle around a calm lamp, a spiral into a flare. `moth-flocks.ts` tells it which light. See `MEAL_MOTH` in
// `content/lightfolk.ts`.

/** The moths wait this far out of the field. */
const OUTSIDE = 70;
/** The rings of the moths stay this far in the field. */
const INSIDE = 30;
/** A moth turns to its new way with this part per second. */
const TURN = 7;
/** The flare holds the moths tight: they turn faster there. */
const LURED_TURN = 18;
/** Far from its ring (this far and more), a moth flies with `farSpeed`. */
const FAR = 260;
/** The size of the flutter: in a flare and in the line, the moths hold still; a dizzy one flutters wildly. */
const FLIT = { calm: 1, lured: 0.3, line: 0.12, dizzy: 1.9 };
/** A moth leaves the field this far behind the edge. Then it comes back over the top edge. */
const GONE = 70;
/** A moth back from its line comes in at most this far to the side. */
const BACK_WIDTH = 560;

/** The same number from 0 to 1 for the same moth, in each game. */
const diceOf = (index: number, salt: number) => {
  const value = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

/** The places where the flocks come in: by turns from the left, from the right and over the top edge. */
function entryOf(flock: number): Point {
  const high = 120 + 130 * diceOf(flock, 3);
  switch (flock % 3) {
    case 0:
      return { x: -FIELD.width / 2 - OUTSIDE, y: high };
    case 1:
      return { x: FIELD.width / 2 + OUTSIDE, y: high };
    default:
      return { x: (diceOf(flock, 4) - 0.5) * 700, y: FIELD.height / 2 + OUTSIDE };
  }
}

/** Adds the meal moths of a wave to the list: each flock waits as a line out of the field. */
export function addMealmoths(group: MealmothGroup, enemies: Enemy[]): void {
  const flocks = flocksOf(group);
  for (let index = 0; index < group.count; index++) {
    const flock = index % flocks;
    const place = Math.floor(index / flocks);
    const { x, y } = entryOf(flock);
    enemies.push({
      kind: "mealmoth",
      id: enemies.length + 1,
      x,
      y,
      prevX: x,
      prevY: y,
      hitPoints: MEAL_MOTH.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(flock * MEAL_MOTH.flockGapSeconds + place * MEAL_MOTH.entryGapSeconds),
      gasTicks: 0,
      flock,
      place,
      phase: diceOf(index, 1),
      depth: diceOf(index, 2),
      baseX: x,
      baseY: y,
      speedX: 0,
      speedY: 0,
      flit: FLIT.calm,
      lure: null,
      dizzyTicks: 0,
      fullTicks: 0,
      moon: false,
      lineX: 0,
      lineY: 0,
      wayX: 0,
      wayY: -1,
      aimX: 0,
      aimY: -1,
    });
  }
}

/**
 * One tick of the flight around a light: the moth keeps the light at an angle to its way. On its ring (`radius`), the
 * angle is a quarter turn: it circles. Farther out, the angle is smaller: it spirals in. Nearer, it spirals out.
 */
function flyRound(
  moth: Mealmoth,
  light: Point,
  radius: number,
  spin: number,
  speed: number,
  turning = TURN,
): void {
  const dx = moth.baseX - light.x;
  const dy = moth.baseY - light.y;
  const distance = Math.max(Math.hypot(dx, dy), 1);
  const { steer, steepest } = MEAL_MOTH;
  const inward = clamp((distance - radius) / steer, -steepest, steepest);
  const around = Math.sqrt(1 - inward * inward) * spin;
  const wantX = ((-dx * inward - dy * around) / distance) * speed;
  const wantY = ((-dy * inward + dx * around) / distance) * speed;
  const turn = Math.min(turning * TICK_SECONDS, 1);
  moth.speedX += (wantX - moth.speedX) * turn;
  moth.speedY += (wantY - moth.speedY) * turn;
  moth.baseX += moth.speedX * TICK_SECONDS;
  moth.baseY += moth.speedY * TICK_SECONDS;
}

/** Its own ring around a calm lamp. It breathes: the moth winds out and in again. Near an edge, the rings are smaller. */
function ringOf(moth: Mealmoth, light: Point, tick: number): number {
  const { least, most, breath } = MEAL_MOTH.ring;
  const own =
    least +
    (most - least) * moth.depth +
    breath * Math.sin(tick * TICK_SECONDS * 1.1 + moth.phase * 6.28);
  const room = Math.min(FIELD.width / 2 - Math.abs(light.x), FIELD.height / 2 - light.y) - INSIDE;
  return Math.min(own, Math.max(room, least * 0.7));
}

/** The place of its line after `along` units: it winds as a snake around the straight way. */
function pointOfLine(moth: Mealmoth, spin: number, along: number): Point {
  const { wave, waveLength } = MEAL_MOTH.line;
  const aside =
    spin * wave * Math.min(along / waveLength, 1) * Math.sin((2 * Math.PI * along) / waveLength);
  return {
    x: moth.lineX + moth.wayX * along - moth.wayY * aside,
    y: moth.lineY + moth.wayY * along + moth.wayX * aside,
  };
}

/** True if a moth in "diving" is on its line, and not behind the others at the lamp. */
export function isOnLine(moth: Mealmoth): boolean {
  return moth.state === "diving" && moth.stateTicks > moth.delayTicks;
}

/** One tick on its line. Out of the field, it comes back over the top edge and flies to its lamp again. */
function dive(state: GameState, moth: Mealmoth, spin: number): void {
  const seconds = (moth.stateTicks - moth.delayTicks) * TICK_SECONDS;
  const along = seconds * MEAL_MOTH.line.speed;
  const goal = pointOfLine(moth, spin, along);
  const share = smooth(seconds / MEAL_MOTH.line.joinSeconds);
  moth.baseX += (goal.x - moth.baseX) * share;
  moth.baseY += (goal.y - moth.baseY) * share;
  moth.speedX = moth.wayX * MEAL_MOTH.line.speed;
  moth.speedY = moth.wayY * MEAL_MOTH.line.speed;
  if (along > MEAL_MOTH.dust.every) layDust(state, moth.baseX, moth.baseY);
  const out =
    Math.abs(goal.x) > FIELD.width / 2 + GONE || Math.abs(goal.y) > FIELD.height / 2 + GONE;
  if (!out) return;
  moth.baseX = (random(state) - 0.5) * 2 * BACK_WIDTH;
  moth.baseY = ABOVE_FIELD;
  moth.speedX = 0;
  moth.speedY = -MEAL_MOTH.speed;
  moth.prevX = moth.baseX;
  moth.prevY = moth.baseY;
  setState(moth, "circling");
}

/** The flutter around its way: a soft zigzag. */
function flutterOf(moth: Mealmoth, tick: number): Point {
  const time = tick * TICK_SECONDS;
  const size = MEAL_MOTH.flutter * moth.flit;
  return {
    x: size * Math.sin(2 * Math.PI * (time * 1.7 + moth.phase)),
    y: size * 0.8 * Math.sin(2 * Math.PI * (time * 2.3 + moth.depth)),
  };
}

const flitOf = (moth: Mealmoth): number => {
  if (moth.dizzyTicks > 0) return FLIT.dizzy;
  if (moth.state === "lured") return FLIT.lured;
  return moth.state === "circling" ? FLIT.calm : FLIT.line;
};

/** The light is over: the moth is dizzy, and for a time no flare draws it. */
function letGo(moth: Mealmoth): void {
  setState(moth, "circling");
  moth.lure = null;
  moth.dizzyTicks = ticksOf(MEAL_MOTH.flare.dizzySeconds);
  moth.fullTicks = ticksOf(MEAL_MOTH.flare.fullSeconds);
}

/** Moves one meal moth for one tick. */
export function moveMealmoth(state: GameState, moth: Mealmoth): void {
  if (moth.state === "waiting") {
    if (moth.stateTicks < moth.delayTicks) return;
    setState(moth, "circling");
  }
  const flock = flockOf(state, moth.flock);
  // Only for a flock that was in silk since the start: then it waits.
  if (flock === undefined) return;
  moth.dizzyTicks = Math.max(moth.dizzyTicks - 1, 0);
  moth.fullTicks = Math.max(moth.fullTicks - 1, 0);
  const { speed, farSpeed, luredSpeed, gather, flare } = MEAL_MOTH;
  switch (moth.state) {
    case "circling": {
      const ring = moth.moon ? 0 : ringOf(moth, flock, state.tick);
      const far = Math.hypot(moth.baseX - flock.x, moth.baseY - flock.y) - ring;
      const hurry = smooth((far - MEAL_MOTH.steer) / FAR);
      flyRound(moth, flock, ring, flock.spin, speed + (farSpeed - speed) * hurry);
      break;
    }
    case "lured": {
      const light = moth.lure === null ? null : lightOf(state, moth.lure);
      if (light?.flaring !== true) {
        letGo(moth);
        break;
      }
      const { least, most } = flare.ball;
      const ring = least + (most - least) * moth.depth;
      flyRound(moth, light, ring, moth.phase < 0.5 ? 1 : -1, luredSpeed, LURED_TURN);
      break;
    }
    case "waiting":
      return;
    case "lining":
      flyRound(moth, flock, gather.radius, flock.spin, gather.speed);
      break;
    case "diving":
      if (isOnLine(moth)) dive(state, moth, flock.spin);
      else flyRound(moth, flock, gather.radius, flock.spin, gather.speed);
      break;
  }
  moth.flit += (flitOf(moth) - moth.flit) * Math.min(5 * TICK_SECONDS, 1);
  const flutter = flutterOf(moth, state.tick);
  moth.x = moth.baseX + flutter.x;
  moth.y = moth.baseY + flutter.y;
  face(moth);
}

/** Its head follows its way, softly. */
function face(moth: Mealmoth): void {
  const x = moth.x - moth.prevX;
  const y = moth.y - moth.prevY;
  const step = Math.hypot(x, y);
  if (step < 0.2) return;
  const aimX = moth.aimX + (x / step - moth.aimX) * 0.09;
  const aimY = moth.aimY + (y / step - moth.aimY) * 0.09;
  const length = Math.max(Math.hypot(aimX, aimY), 0.01);
  moth.aimX = aimX / length;
  moth.aimY = aimY / length;
}

/** The line of its attack, from its start on: also the moths that still wait for their turn. */
export function lineOfMoth(moth: Mealmoth): Heading | null {
  if (moth.state !== "diving") return null;
  const { x, y } = isOnLine(moth) ? moth : { x: moth.lineX, y: moth.lineY };
  return { x, y, aimX: moth.wayX, aimY: moth.wayY };
}
