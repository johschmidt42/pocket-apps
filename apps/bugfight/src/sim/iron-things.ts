import { IRON_WOODLOUSE as BOSS } from "../content/ironwoodlouse.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type Drop, type GameState, type IronWoodlouse } from "./state.ts";

// The things that the Iron Woodlouse leaves in the arena: the bricks that its weight shakes out of the vault, its needles of
// rust and the flames on the track of its wheel. See `IRON_WOODLOUSE` in `content/ironwoodlouse.ts`.

const { brick: BRICK, rust: RUST, wheel: WHEEL } = BOSS;

/** The middle of a brick stays in this box. */
const REACH = { x: FIELD.width / 2 - 70, y: FIELD.height / 2 - 70 };

/** `count` bricks fall from the vault: the first one on Seven, the others around him, and never close to each other. */
export function dropBricks(state: GameState, boss: IronWoodlouse, count: number): void {
  const falling = boss.bricks.filter((brick) => brick.ticks < brick.fallTicks);
  const places: Point[] = falling.map(({ x, y }) => ({ x, y }));
  const spread = () => (random(state) * 2 - 1) * BRICK.spread;
  for (let number = 0; number < count; number++) {
    // Some tries: a place that is too near to another one is no place.
    const tries = Array.from({ length: 4 }, () => ({
      x: clamp(state.player.x + spread(), -REACH.x, REACH.x),
      y: clamp(state.player.y + 60 + spread() * 0.6, -REACH.y, REACH.y - 150),
    }));
    const wanted = number === 0 ? [{ x: state.player.x, y: state.player.y }, ...tries] : tries;
    const free = wanted.find((place) =>
      places.every((other) => Math.hypot(other.x - place.x, other.y - place.y) >= BRICK.apart),
    );
    if (free === undefined) continue;
    places.push(free);
    boss.bricks.push({
      ...free,
      radius: BRICK.radius,
      // They come one after the other.
      ticks: -Math.round(number * ticksOf(0.09)),
      fallTicks: ticksOf(BOSS.phases[boss.phase].brickSeconds),
      look: random(state),
    });
  }
}

/** The bricks and the flames for one tick. A brick that lands is an event. */
export function moveIronThings(boss: IronWoodlouse, events: SimEvent[]): void {
  for (const brick of boss.bricks) {
    brick.ticks += 1;
    if (brick.ticks === brick.fallTicks)
      events.push({ type: "iron-brick", x: brick.x, y: brick.y });
  }
  boss.bricks = boss.bricks.filter(
    ({ ticks, fallTicks }) => ticks < fallTicks + ticksOf(BRICK.rubbleSeconds),
  );
  for (const flame of boss.flames) flame.ticks -= 1;
  boss.flames = boss.flames.filter(({ ticks }) => ticks > 0);
}

/** The wheel leaves a flame on its track, `trackEvery` behind the last one. */
export function layFlame(boss: IronWoodlouse): void {
  const last = boss.flames.at(-1);
  if (last !== undefined && Math.hypot(last.x - boss.x, last.y - boss.y) < WHEEL.trackEvery) return;
  boss.flames.push({ x: boss.x, y: boss.y, ticks: ticksOf(WHEEL.trackSeconds) });
}

/** True if a brick lands on Seven in this tick, or a flame of the track burns him. */
export function ironStrikes(state: GameState): boolean {
  const { player } = state;
  const near = (place: Point, radius: number) =>
    Math.hypot(place.x - player.x, place.y - player.y) < radius + PLAYER_HIT_RADIUS;
  return state.enemies.some(
    (enemy) =>
      enemy.kind === "ironwoodlouse" &&
      (enemy.bricks.some((brick) => brick.ticks === brick.fallTicks && near(brick, brick.radius)) ||
        enemy.flames.some(
          (flame) =>
            flame.ticks > ticksOf(WHEEL.trackColdSeconds) && near(flame, WHEEL.trackRadius * 0.8),
        )),
  );
}

function needle(from: Point, way: Point, speed: number): Drop {
  return {
    ...{ x: from.x, y: from.y, prevX: from.x, prevY: from.y },
    ...{ speedX: way.x * speed, speedY: way.y * speed },
    radius: RUST.radius,
    look: "rust",
  };
}

/** A ring of needles flies from under its plates. One of its gaps is beside Seven, at the other side than the last one. */
export function shootRing(state: GameState, boss: IronWoodlouse): void {
  const { rustSpeed: speed } = BOSS.phases[boss.phase];
  const { needles, from, gaps, gap, least, most } = RUST;
  const atSeven = Math.atan2(state.player.y - boss.y, state.player.x - boss.x);
  // Near a wall, the gap is on the side of the middle.
  const side = Math.abs(state.player.x) > 560 ? Math.sign(state.player.x) * -1 : boss.gapSide;
  const first = atSeven + side * (least + (most - least) * random(state));
  boss.gapSide = -side;
  const apart = (2 * Math.PI) / gaps;
  for (let number = 0; number < needles; number++) {
    const angle = (number / needles) * 2 * Math.PI;
    const turns = (angle - first) / apart;
    const off = Math.abs(turns - Math.round(turns)) * apart;
    if (off < gap / 2) continue;
    const way = { x: Math.cos(angle), y: Math.sin(angle) };
    state.drops.push(
      needle({ x: boss.x + way.x * from * 1.3, y: boss.y + way.y * from * 0.75 }, way, speed),
    );
  }
}

/** A row of needles falls straight down at these places. */
export function dropNeedles(state: GameState, places: Point[]): void {
  for (const place of places) state.drops.push(needle(place, { x: 0, y: -1 }, BOSS.wall.speed));
}

/** An old shell bursts: its pieces fly to all sides. */
export function burstShell(state: GameState, at: Point): void {
  const { shards, shardSpeed } = BOSS.shell;
  for (let number = 0; number < shards; number++) {
    const angle = ((number + 0.5) / shards) * 2 * Math.PI;
    state.drops.push(needle(at, { x: Math.cos(angle), y: Math.sin(angle) }, shardSpeed));
  }
}
