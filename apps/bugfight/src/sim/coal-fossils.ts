import { COAL, type FossilName } from "../content/coal.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import { sendPollen } from "./loot.ts";
import type { FossilSlab, FossilWake, GameState } from "./state.ts";

// The fossils of the coal chute (`coal.ts`). A lump with a print breaks down to its slab. The slab sinks in a bubble.
// Seven catches it, and the creature wakes for a moment, 300 million years later: it crushes the coal on its way and gives
// its pollen. The fern unrolls around Seven, the millipede runs through the field in front of him as a wall, and the
// dragonfly sweeps the whole field.

/** The seconds that a creature is awake. */
export function wakeSeconds(fossil: FossilName): number {
  return COAL.wake[fossil].seconds;
}

/** A slab gets free at this place. */
export function freeSlab(state: GameState, fossil: FossilName, { x, y }: Point): void {
  const id = state.nextId;
  state.nextId += 1;
  state.attacks.lump.slabs.push({ id, fossil, x, y, prevX: x, prevY: y, ticks: 0 });
}

/** The slabs sink for one tick. Seven pulls a near one to him and catches it. A slab under the bottom edge is lost. */
export function moveSlabs(state: GameState, events: SimEvent[]): void {
  const director = state.attacks.lump;
  const { player } = state;
  const { fall, reach, pull, radius } = COAL.slab;
  const most = FIELD.width / 2 - radius - 20;
  director.slabs = director.slabs.filter((slab) => {
    slab.prevX = slab.x;
    slab.prevY = slab.y;
    slab.ticks += 1;
    const far = distanceOf(slab, player);
    if (far < reach) {
      wake(state, slab, events);
      return false;
    }
    const part = far < pull ? (430 * TICK_SECONDS) / far : 0;
    slab.x += (player.x - slab.x) * part;
    slab.y += (player.y - slab.y) * part;
    slab.x = clamp(slab.x, -most, most);
    if (part === 0) slab.y -= fall * TICK_SECONDS;
    return slab.y > -FIELD.height / 2 - radius;
  });
}

function wake(state: GameState, { id, fossil, x, y }: FossilSlab, events: SimEvent[]): void {
  // The creature comes from the side that is farther from Seven.
  state.attacks.lump.wakes.push({ id, fossil, x, y, ticks: 0, side: x > 0 ? -1 : 1 });
  for (let rest = COAL.pollen[fossil]; rest > 0; rest -= 3)
    sendPollen(state, x, y, Math.min(rest, 3));
  events.push({ type: "fossil-wake", x, y, fossil });
}

/** The time of the creatures runs for one tick. */
export function moveWakes(state: GameState): void {
  const director = state.attacks.lump;
  for (const one of director.wakes) one.ticks += 1;
  director.wakes = director.wakes.filter(
    ({ fossil, ticks }) => ticks < ticksOf(wakeSeconds(fossil)),
  );
}

/** A part of the body of a creature: its place, and the way on which it goes (a unit vector). */
export type WakePart = Circle & { aimX: number; aimY: number };

/** The place of the head of the millipede after `way` units: it runs through the whole field, in bows. */
function millipedeAt({ y, side }: FossilWake, way: number): Point {
  const { height, bow } = COAL.wake.millipede;
  const x = -side * (FIELD.width / 2 + 60) + side * way;
  return { x, y: clamp(y + height, -60, 190) + bow * Math.sin(way / 150) };
}

/** The place of the dragonfly: from its slab, it sweeps the field in wide bows, and it leaves over the top edge. */
function dragonflyAt({ x, y, side }: FossilWake, seconds: number): Point {
  const part = seconds / COAL.wake.dragonfly.seconds;
  const turn = 2 * Math.PI * (part * 1.75);
  const bow = { x: side * 610 * Math.sin(turn), y: 40 - 270 * Math.sin(turn * 1.5) };
  const start = smooth(part / 0.16);
  const out = Math.max(part - 0.86, 0) / 0.14;
  return {
    x: x + (bow.x - x) * start,
    y: y + (bow.y - y) * start + out * out * 900,
  };
}

/** The parts of a creature now. They crush the coal that they touch. */
export function wakeParts(one: FossilWake, alpha = 1): WakePart[] {
  const seconds = (one.ticks - 1 + alpha) / TICKS_PER_SECOND;
  switch (one.fossil) {
    case "fern": {
      const { seconds: all, reach } = COAL.wake.fern;
      // Its fronds unroll fast, then they stay for a moment.
      const part = 1 - (1 - clamp(seconds / (all * 0.6), 0, 1)) ** 2;
      return [{ x: one.x, y: one.y, radius: reach * part, aimX: 0, aimY: 1 }];
    }
    case "millipede": {
      const { seconds: all, parts, gap, reach } = COAL.wake.millipede;
      const speed = (FIELD.width + 120 + parts * gap) / all;
      return Array.from({ length: parts }, (_, index) => {
        const way = seconds * speed - index * gap;
        const at = millipedeAt(one, way);
        const ahead = millipedeAt(one, way + 4);
        const length = distanceOf(at, ahead);
        const aim = { aimX: (ahead.x - at.x) / length, aimY: (ahead.y - at.y) / length };
        return { ...at, ...aim, radius: reach };
      });
    }
    case "dragonfly": {
      const at = dragonflyAt(one, seconds);
      const ahead = dragonflyAt(one, seconds + 0.02);
      const length = Math.max(distanceOf(at, ahead), 0.001);
      const aim = { aimX: (ahead.x - at.x) / length, aimY: (ahead.y - at.y) / length };
      return [{ ...at, ...aim, radius: COAL.wake.dragonfly.reach }];
    }
  }
}
