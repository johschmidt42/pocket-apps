import { ANT } from "../content/enemies.ts";
import type { Wave } from "../content/waves.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Ant, Enemy, GameState, Side } from "./state.ts";

/** The corner out of the field from which an ant comes. */
function cornerOf(side: Side): Point {
  return { x: side * (FIELD.width / 2 + 120), y: FIELD.height / 2 + 80 };
}

/** Adds the block of ants of a wave to the list. All wait out of the field. */
export function addAnts(wave: Wave, enemies: Enemy[]): void {
  const half = wave.columns / 2;
  for (let row = 0; row < wave.rows; row++) {
    for (let column = 0; column < wave.columns; column++) {
      const side = column < half ? -1 : 1;
      // The ants of one corner start row by row, the outer column first.
      const order = row * Math.ceil(half) + (side < 0 ? column : wave.columns - 1 - column);
      const corner = cornerOf(side);
      enemies.push({
        kind: "ant",
        id: enemies.length + 1,
        x: corner.x,
        y: corner.y,
        prevX: corner.x,
        prevY: corner.y,
        hitPoints: ANT.hitPoints,
        state: "waiting",
        stateTicks: 0,
        column,
        row,
        side,
        delayTicks: ticksOf(order * wave.entryGapSeconds),
        gasTicks: 0,
      });
    }
  }
}

/** The place of an ant in the block at a tick. The block moves to the left and to the right. */
export function placeOf(wave: Wave, ant: Ant, tick: number): Point {
  const sway = Math.sin((2 * Math.PI * tick * TICK_SECONDS) / wave.swaySeconds) * wave.swayDistance;
  return {
    x: (ant.column - (wave.columns - 1) / 2) * wave.spacingX + sway,
    y: wave.top - ant.row * wave.spacingY,
  };
}

/**
 * The way of an ant from the corner to the place: the ant dives down into the field, then it climbs to its place.
 * `part` goes from 0 (corner) to 1 (place). The way is a Bezier curve with two control points.
 */
function entryPoint(ant: Ant, place: Point, part: number): Point {
  const start = cornerOf(ant.side);
  const dive = { x: ant.side * 450, y: -480 };
  const climb = { x: place.x - ant.side * 150, y: place.y - 380 };
  const rest = 1 - part;
  const a = rest * rest * rest;
  const b = 3 * rest * rest * part;
  const c = 3 * rest * part * part;
  const d = part * part * part;
  return {
    x: a * start.x + b * dive.x + c * climb.x + d * place.x,
    y: a * start.y + b * dive.y + c * climb.y + d * place.y,
  };
}

/** Moves one ant for one tick. An ant in the formation can start to spit. */
export function moveAnt(state: GameState, ant: Ant): void {
  const { wave } = state;
  const place = placeOf(wave, ant, state.tick);

  if (ant.state === "waiting") {
    if (ant.stateTicks < ant.delayTicks) return;
    setState(ant, "entering");
  }
  if (ant.state === "entering") {
    const entryTicks = ticksOf(wave.entrySeconds);
    // Fast at first, slow at the end.
    const rest = 1 - Math.min(ant.stateTicks / entryTicks, 1);
    const point = entryPoint(ant, place, 1 - rest * rest);
    ant.x = point.x;
    ant.y = point.y;
    if (ant.stateTicks >= entryTicks) setState(ant, "formation");
    return;
  }

  ant.x = place.x;
  ant.y = place.y;
  if (ant.state === "formation") {
    if (state.over === null && random(state) < TICK_SECONDS / ANT.spit.everySeconds) {
      setState(ant, "spitting");
    }
    return;
  }
  if (ant.stateTicks === ticksOf(ANT.spit.leaveSeconds)) {
    const y = ant.y - ANT.radius * 0.6;
    state.drops.push({
      x: ant.x,
      y,
      prevX: ant.x,
      prevY: y,
      speedX: 0,
      speedY: -ANT.spit.speed,
      radius: ANT.spit.radius,
    });
  }
  if (ant.stateTicks >= ticksOf(ANT.spit.seconds)) setState(ant, "formation");
}
