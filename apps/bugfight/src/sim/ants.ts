import { ANT, type AntGroup } from "../content/enemies.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import { blockStarts, entryOf, motionTick, placeOf } from "./formations.ts";
import { mayAttack, volleyOf } from "./motions.ts";
import type { SimEvent } from "./events.ts";
import { random } from "./random.ts";
import type { Ant, Enemy, FireAnt, GameState, Leafcutter } from "./state.ts";

/** Adds the block of ants of a wave to the list. All wait out of the field. */
export function addAnts(block: AntGroup, enemies: Enemy[]): void {
  for (const { column, row, side, start, delayTicks } of blockStarts(block, "ant")) {
    enemies.push({
      kind: "ant",
      id: enemies.length + 1,
      x: start.x,
      y: start.y,
      prevX: start.x,
      prevY: start.y,
      hitPoints: ANT.hitPoints,
      state: "waiting",
      stateTicks: 0,
      column,
      row,
      side,
      delayTicks,
      gasTicks: 0,
    });
  }
}

/** Moves one ant for one tick. An ant in the formation can start to spit. */
export function moveAnt(state: GameState, ant: Ant, block: AntGroup, events: SimEvent[]): void {
  // Calm ants (the first lesson of the tutorial) never spit.
  moveInBlock(state, ant, block, block.calm === true ? Infinity : ANT.spit.everySeconds, events);
}

/**
 * Moves an ant of a block for one tick: the flying ant, the fire ant or the leafcutter ant. In the formation, it starts to spit one time
 * in `spitEverySeconds`, on average.
 */
export function moveInBlock(
  state: GameState,
  ant: Ant | FireAnt | Leafcutter,
  block: AntGroup,
  spitEverySeconds: number,
  events: SimEvent[],
): void {
  const place = placeOf(block, ant, motionTick(state, block));
  // A block that flies by spits a short volley while it is over the field, and nothing out of it.
  const every = spitEverySeconds / volleyOf(block);

  if (ant.state === "waiting") {
    if (ant.stateTicks < ant.delayTicks) return;
    setState(ant, "entering");
  }
  if (ant.state === "entering") {
    const { point, arrived } = entryOf(block, ant, place);
    ant.x = point.x;
    ant.y = point.y;
    if (arrived) setState(ant, "formation");
    return;
  }

  ant.x = place.x;
  ant.y = place.y;
  if (ant.state === "formation") {
    if (mayAttack(state, ant) && random(state) < TICK_SECONDS / every) {
      setState(ant, "spitting");
    }
    return;
  }
  if (spitStep(state, ant, ANT.radius, events)) setState(ant, "formation");
}

/**
 * One tick of a spit, as the flying ant spits: the drop leaves at the moment of the motion "spit" and falls straight
 * down from under the head. The carpenter ant spits the same way. `radius` is the radius of the spitter. Returns true
 * at the end of the spit. The event "enemy-spit" tells the sound.
 */
export function spitStep(
  state: GameState,
  spitter: Point & { stateTicks: number },
  radius: number,
  events: SimEvent[],
): boolean {
  if (spitter.stateTicks === ticksOf(ANT.spit.leaveSeconds)) {
    const y = spitter.y - radius * 0.6;
    state.drops.push({
      x: spitter.x,
      y,
      prevX: spitter.x,
      prevY: y,
      speedX: 0,
      speedY: -ANT.spit.speed,
      radius: ANT.spit.radius,
    });
    events.push({ type: "enemy-spit", x: spitter.x, y });
  }
  return spitter.stateTicks >= ticksOf(ANT.spit.seconds);
}
