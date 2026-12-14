import { FRUIT_FLY, type FruitflyGroup } from "../content/flies.ts";
import { clamp } from "./curves.ts";
import { setState, ticksOf } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { placeInShape, swarmOf } from "./fly-swarms.ts";
import type { Enemy, Fruitfly, GameState } from "./state.ts";

// One fruit fly ("Fruchtfliege") of a cloud: it flies to its place in the shape of the cloud (`fly-swarms.ts`), jumps
// out of the way of a stone and comes back: the cloud opens and closes. See `FRUIT_FLY` in `content/flies.ts`.

/** The flies wait this far out of the field, over the upper part of a side edge. */
const OUTSIDE = FIELD.width / 2 + 50;
/** While the cloud rests or makes its shape, its flies keep this distance from Seven: only the attack hurts him. */
const KEEP_FROM_SEVEN = 120;
/** A place that jumps this far in one tick is a new shape, not a motion of the shape. */
const NEW_PLACE = 30;
/** A resting cloud flies slower than one that attacks. */
const REST_SPEED = 760;

/** The same number from 0 to 1 for the same fly, in each game. */
const diceOf = (index: number, salt: number) => {
  const value = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

/** The number of clouds of a group. */
export function cloudsOf(group: FruitflyGroup): number {
  return Math.max(Math.ceil(group.count / FRUIT_FLY.mostInCloud), 1);
}

/** Adds the fruit flies of a wave to the list. Each cloud waits out of the field at one side, high up. */
export function addFruitflies(group: FruitflyGroup, enemies: Enemy[]): void {
  const clouds = cloudsOf(group);
  const each = Math.ceil(group.count / clouds);
  for (let index = 0; index < group.count; index++) {
    const swarm = Math.floor(index / each);
    const place = index % each;
    const side = swarm % 2 === 0 ? -1 : 1;
    const phase = diceOf(index, 1);
    const depth = diceOf(index, 2);
    const x = side * OUTSIDE;
    const y = group.top + 120 - depth * 60;
    enemies.push({
      kind: "fruitfly",
      id: enemies.length + 1,
      x,
      y,
      prevX: x,
      prevY: y,
      hitPoints: FRUIT_FLY.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(place * FRUIT_FLY.entryGapSeconds),
      gasTicks: 0,
      swarm,
      part: (place + 0.5) / each,
      phase,
      depth,
      speedX: -side * REST_SPEED,
      speedY: 0,
      goalX: x,
      goalY: y,
      loaded: index % FRUIT_FLY.loadedEach === 0,
      aimX: -side,
      aimY: 0,
    });
  }
}

/** The push of the stones near a fly: to the side, out of their way. */
function shyAway(state: GameState, fly: Fruitfly): { x: number; y: number } {
  const { ahead, side, speed } = FRUIT_FLY.shy;
  let pushX = 0;
  let pushY = 0;
  for (const seed of state.seeds) {
    const fast = Math.hypot(seed.speedX, seed.speedY);
    if (fast === 0) continue;
    const alongX = seed.speedX / fast;
    const alongY = seed.speedY / fast;
    const dx = fly.x - seed.x;
    const dy = fly.y - seed.y;
    const before = dx * alongX + dy * alongY;
    const across = dx * alongY - dy * alongX;
    if (before < -ahead / 2 || before > ahead || Math.abs(across) > side) continue;
    const force = (1 - Math.abs(across) / side) * speed * (across >= 0 ? 1 : -1);
    pushX += alongY * force;
    pushY -= alongX * force;
  }
  return { x: pushX, y: pushY };
}

/** Moves one fruit fly for one tick. */
export function moveFruitfly(state: GameState, fly: Fruitfly, group: FruitflyGroup): void {
  if (fly.state === "waiting") {
    if (fly.stateTicks < fly.delayTicks) return;
    setState(fly, "swarming");
  }
  const swarm = swarmOf(state, fly.swarm);
  // Only for a fly whose whole cloud is in silk: then it waits.
  if (swarm === undefined) return;
  const goal = placeInShape(group, swarm, fly, state.tick);
  const calm = swarm.phase === "resting" || swarm.phase === "gathering";
  if (calm) {
    // It flies around Seven, not through him.
    const dx = fly.x - state.player.x;
    const dy = fly.y - state.player.y;
    const far = Math.max(Math.hypot(dx, dy), 1);
    if (far < KEEP_FROM_SEVEN) {
      goal.x = state.player.x + (dx / far) * KEEP_FROM_SEVEN * 1.2;
      goal.y = state.player.y + (dy / far) * KEEP_FROM_SEVEN * 1.2;
    }
  }
  const stepX = goal.x - fly.goalX;
  const stepY = goal.y - fly.goalY;
  const follows = Math.hypot(stepX, stepY) < NEW_PLACE;
  fly.goalX = goal.x;
  fly.goalY = goal.y;
  // The speed that it wants: the speed of its place, and a part of the way to it.
  let wantX = (goal.x - fly.x) * FRUIT_FLY.pull + (follows ? stepX / TICK_SECONDS : 0);
  let wantY = (goal.y - fly.y) * FRUIT_FLY.pull + (follows ? stepY / TICK_SECONDS : 0);
  const most = swarm.phase === "resting" ? REST_SPEED : FRUIT_FLY.speed;
  const wanted = Math.hypot(wantX, wantY);
  if (wanted > most) {
    wantX *= most / wanted;
    wantY *= most / wanted;
  }
  const shy = shyAway(state, fly);
  const turn = clamp(FRUIT_FLY.turn * TICK_SECONDS, 0, 1);
  fly.speedX += (wantX + shy.x - fly.speedX) * turn;
  fly.speedY += (wantY + shy.y - fly.speedY) * turn;
  fly.x += (fly.speedX + shy.x) * TICK_SECONDS;
  fly.y += (fly.speedY + shy.y) * TICK_SECONDS;
  const speed = Math.hypot(fly.speedX, fly.speedY);
  if (speed < 40) return;
  // Its head follows its flight, softly.
  const aimX = fly.aimX + (fly.speedX / speed - fly.aimX) * 0.12;
  const aimY = fly.aimY + (fly.speedY / speed - fly.aimY) * 0.12;
  const length = Math.max(Math.hypot(aimX, aimY), 0.01);
  fly.aimX = aimX / length;
  fly.aimY = aimY / length;
}
